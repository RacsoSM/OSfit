import { escapar } from "./tarjetaDia";
import { MINIMO_GIRO_LIBRE_MS, anguloActual, frenar, girarLibre } from "./ruletaGiro";
import { ruedaAtraco } from "./ruedaAtraco";
import { CARTA, renglon, yaSeVe } from "./tiendaArcade";
import { MASCOTAS_ARCADE } from "../mascotasArcade";

/**
 * Robos (entrenador, 2026-12-06; plan en `docs/superpowers/plans/2026-12-06-robos-arcade.md`):
 * la lista de lo que otras personas compraron en la tienda, de lo más valioso a lo menos, con su
 * dueño. Robar cuesta la mitad del precio + 1 y se decide con la ruleta del atraco
 * (`ruedaAtraco.ts`; 50/50 exacto, lo decide el servidor). Si sale mal, se pierden las monedas.
 *
 * Vive en su propio nodo (`#robos`), fuera de `#contenido`: un snapshot de Firestore rehace el
 * Arcade y cortaría la ruleta a media vuelta (lo mismo que `ruleta.ts`).
 */

export type TipoRobo = "mascota" | "banner" | "comodin" | "vida";
export interface ObjetoRobable {
  victima: string; dueno: string; tipo: TipoRobo; id: string; nombre: string; cantidad: number; precio: number; costo: number;
  /** Solo mascotas: su raza (el `id` es el de esa mascota, que tiene nombre). */
  raza?: string;
}
export interface ListaRobos { monedas: number; objetos: ObjetoRobable[] }
export interface ResultadoRobo {
  exito: boolean; monedas: number; objeto: string;
  /** Gato negro: lo que se recuperó de un robo ATRAPADO. */
  devuelto?: number;
}

export interface ApiRobos {
  lista: () => Promise<ListaRobos>;
  robar: (o: ObjetoRobable) => Promise<ResultadoRobo>;
  /** Tras un robo: la tienda vuelve a pedir la cartera (monedas y lo ganado). */
  alRobar: () => void;
}

type Fase = "listo" | "girando" | "gano" | "perdio";

interface Estado {
  abierto: boolean;
  lista: ListaRobos | null;
  cargando: boolean;
  fallo: boolean;
  aviso: string | null;
  /** Lo que se está intentando robar (abre la ruleta). */
  objetivo: ObjetoRobable | null;
  fase: Fase;
  /** Dónde quedó la rueda, para que un repintado no la regrese a cero. */
  angulo: number;
  resultado: ResultadoRobo | null;
}

const estado: Estado = { abierto: false, lista: null, cargando: false, fallo: false, aviso: null, objetivo: null, fase: "listo", angulo: 0, resultado: null };
let api: ApiRobos | null = null;

const MENSAJES: Record<string, string> = {
  sin_monedas: "No te alcanzan las monedas.",
  ya_no_lo_tiene: "Ya no lo tiene: alguien se te adelantó o lo perdió.",
  a_ti_mismo: "No te puedes robar a ti mismo.",
};

/** Para las pruebas. */
export function _ponerRobos(e: Partial<Estado>): void { Object.assign(estado, e); }

export const ICONO_ROBOS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10c2-2 6-2 10 0 4-2 8-2 10 0-1 4-3 6-6 6-2 0-3-1-4-2-1 1-2 2-4 2-3 0-5-2-6-6z"/><circle class="ojo" cx="7.5" cy="11.5" r="1.4"/><circle class="ojo" cx="16.5" cy="11.5" r="1.4"/></svg>`;

function dibujo(o: ObjetoRobable): string {
  if (o.tipo === "mascota") return `<img src="/mascotas/${escapar(o.raza ?? "")}.webp" alt="" width="64" height="64" loading="lazy">`;
  if (o.tipo === "vida") return `<span class="rb-corazon">❤️</span>`;
  if (o.tipo === "comodin") return CARTA;
  return "";
}

function titulo(o: ObjetoRobable): string {
  return o.nombre.charAt(0).toUpperCase() + o.nombre.slice(1);
}

const razaDe = (o: ObjetoRobable) => MASCOTAS_ARCADE.find((m) => m.id === o.raza)?.nombre ?? "Mascota";

/** "De Ana López", "Pug de Ana López" en mascotas, o "De Ana López · tiene 3" en vidas y comodines. */
function deQuien(o: ObjetoRobable): string {
  if (o.tipo === "mascota") return `${razaDe(o)} de ${o.dueno}`;
  return `De ${o.dueno}${o.cantidad > 1 ? ` · tiene ${o.cantidad}` : ""}`;
}

/** El título de la ruleta: "Robar a Gilberto, el Pug de Ana López" o "Robar banner Sakura a Ana López". */
export function tituloRuleta(o: ObjetoRobable): string {
  if (o.tipo === "mascota") return `Robar a ${o.nombre}, el ${razaDe(o)} de ${o.dueno}`;
  return `Robar ${o.nombre} a ${o.dueno}`;
}

export function htmlObjeto(o: ObjetoRobable, i: number): string {
  const boton = `<button type="button" class="ar-tienda-accion comprar" data-robos="robar" data-i="${i}">Robar · 🪙 ${o.costo}</button>`;
  if (o.tipo === "banner") {
    return `<div class="rb-item rb-banner">${renglon(o.id, o.dueno)}
      <div class="rb-pie"><span><b>${escapar(titulo(o))}</b><small>${escapar(deQuien(o))}</small></span>${boton}</div></div>`;
  }
  return `<div class="rb-item"><span class="rb-dibujo">${dibujo(o)}</span>
    <span class="rb-texto"><b>${escapar(titulo(o))}</b><small>${escapar(deQuien(o))}</small></span>${boton}</div>`;
}

function htmlLista(): string {
  const l = estado.lista;
  if (!l) {
    return `<p class="ar-tienda-nota">${estado.fallo ? "No se pudo cargar la lista." : "Cargando…"}</p>
      ${estado.fallo ? `<button type="button" class="jd-boton" data-robos="reintentar">Reintentar</button>` : ""}`;
  }
  if (!l.objetos.length) return `<p class="ar-tienda-nota">Nadie tiene nada que robar todavía.</p>`;
  return `<p class="ar-tienda-nota">En este apartado podrás robar los objetos más valiosos de los demás.</p>
    <div class="rb-lista">${l.objetos.map(htmlObjeto).join("")}</div>`;
}

const RIBETE = `<svg viewBox="0 0 24 24" class="rb-icono-banner" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2.5" fill="#7a5cff"/><path d="M5.5 12h8M16.5 12h2" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;

/** Lo que se ve en el centro de la ruleta: lo que se intenta robar. */
function centro(o: ObjetoRobable): string {
  if (o.tipo === "banner") return RIBETE;
  return dibujo(o);
}

/** Chispas doradas del ROBO: cada una sale hacia su lado. */
const CHISPAS = Array.from({ length: 20 }, (_, i) => {
  const a = (i / 20) * Math.PI * 2, d = 110 + (i % 3) * 35;
  return `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;animation-delay:${600 + (i % 4) * 40}ms"></i>`;
}).join("");

const CIUDAD = `<svg class="rb-ciudad" viewBox="0 0 390 170" preserveAspectRatio="none" aria-hidden="true"><path fill="#0b0e1c" d="M0 170V90h30V60h26v30h18V40h34v50h14V75h30v95zM150 170V70h22V30h30v40h18v100zM220 170V95h28V55h40v40h20V80h30v90zM338 170V60h52v110z"/><g fill="#f5c84a" opacity=".55"><rect x="84" y="52" width="5" height="6"/><rect x="96" y="66" width="5" height="6"/><rect x="180" y="40" width="5" height="6"/><rect x="190" y="58" width="5" height="6"/><rect x="262" y="66" width="5" height="6"/><rect x="350" y="74" width="5" height="6"/><rect x="368" y="96" width="5" height="6"/></g></svg>`;

const nMonedas = (n: number) => `${n} ${n === 1 ? "moneda" : "monedas"}`;

/** Lo que se perdió al salir ATRAPADO; con el Gato negro, también lo que se recuperó. */
export function perdida(costo: number, devuelto: number): string {
  return devuelto > 0
    ? `Perdiste ${nMonedas(costo - devuelto)}: tu Gato negro recuperó ${nMonedas(devuelto)}.`
    : `Perdiste ${nMonedas(costo)}.`;
}

function htmlRuleta(): string {
  const o = estado.objetivo;
  if (!o) return "";
  const girando = estado.fase === "girando";
  const terminado = estado.fase === "gano" || estado.fase === "perdio";
  const lado = estado.fase === "gano" ? "robo" : estado.fase === "perdio" ? "atrapado" : null;
  const monedas = `${o.costo} ${o.costo === 1 ? "moneda" : "monedas"}`;
  const resultado = estado.fase === "gano"
    ? `<b>ROBO</b><span>${escapar(o.tipo === "vida" || o.tipo === "comodin" ? `Te llevaste una ${o.nombre}.` : o.tipo === "mascota" ? `${o.nombre} ahora es tuyo.` : `${titulo(o)} ahora es tuyo.`)}</span>`
    : estado.fase === "perdio"
      ? `<b>ATRAPADO</b><span>${perdida(o.costo, estado.resultado?.devuelto ?? 0)} ${escapar(o.dueno)} no sabrá que fuiste tú.</span>`
      : `<span>${girando ? "Girando…" : "Si cae en ROBO, te lo llevas. Si cae en ATRAPADO, pierdes las monedas."}</span>`;
  const boton = terminado
    ? `<button type="button" class="rb-girar" data-robos="listo">Listo</button>`
    : `<button type="button" class="rb-girar" data-robos="intentar" ${girando ? "disabled" : ""}>${girando ? "Girando…" : `Girar · ${monedas}`}</button>`;
  return `
    <div class="rb-atraco${lado ? ` ${lado}` : ""}" role="dialog" aria-modal="true" aria-label="Intentar robo">
      <div class="rb-reflector"></div>${CIUDAD}<div class="rb-torreta"></div>
      <div class="rb-atraco-caja">
        ${girando ? "" : `<button type="button" class="rb-cerrar" data-robos="cancelar" aria-label="Cerrar">✕</button>`}
        <h2 class="rb-atraco-titulo">${escapar(tituloRuleta(o))}</h2>
        <p class="rb-atraco-sub">Esta acción es anónima</p>
        <div class="rb-marco">
          ${ruedaAtraco(estado.angulo, lado)}
          <div class="rb-centro"><span class="rb-centro-dibujo">${centro(o)}</span><span class="rb-reja"></span></div>
          <div class="rb-chispas">${lado === "robo" ? CHISPAS : ""}</div>
        </div>
        <div class="rb-resultado" role="status">${resultado}</div>
        ${boton}
      </div>
    </div>`;
}

export function htmlRobos(): string {
  if (!estado.abierto) return "";
  const monedas = estado.lista ? estado.lista.monedas : "…";
  return `
    <section class="ar-tienda${yaSeVe("#robos .ar-tienda") ? " quieta" : ""}" role="dialog" aria-modal="true" aria-label="Robos">
      <div class="ar-tienda-marco">
        <header class="ar-tienda-cabeza">
          <button type="button" class="jd-esquina ar-tienda-cerrar" data-robos="cerrar" aria-label="Regresar al Arcade"><svg class="trazo" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <h2 class="ar-tienda-titulo rb-titulo">Robos</h2>
          <span class="ar-tienda-saldo" aria-label="Mis monedas">🪙 <b>${monedas}</b></span>
        </header>
        ${estado.aviso ? `<p class="ar-tienda-aviso">${escapar(estado.aviso)}</p>` : ""}
        <div class="ar-tienda-lista">${htmlLista()}</div>
      </div>
    </section>
    ${htmlRuleta()}`;
}

function nodo(): HTMLElement {
  let n = document.querySelector<HTMLElement>("#robos");
  if (!n) {
    n = document.createElement("div");
    n.id = "robos";
    document.body.appendChild(n);
    n.addEventListener("click", (ev) => void tocar(ev));
  }
  return n;
}

function pintar(): void {
  const n = nodo();
  const lista = n.querySelector<HTMLElement>(".ar-tienda-lista");
  const scroll = lista?.scrollTop ?? 0;
  n.innerHTML = htmlRobos();
  const nueva = n.querySelector<HTMLElement>(".ar-tienda-lista");
  if (nueva) nueva.scrollTop = scroll;
  document.body.classList.toggle("con-robos", estado.abierto);
}

function cargar(): void {
  if (!api || estado.cargando) return;
  estado.cargando = true;
  estado.fallo = false;
  api.lista().then((l) => { estado.lista = l; }, () => { estado.fallo = true; }).finally(() => { estado.cargando = false; pintar(); });
}

export function abrirRobos(a: ApiRobos): void {
  api = a;
  estado.abierto = true;
  estado.aviso = null;
  estado.objetivo = null;
  cargar();
  pintar();
}

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

/** Gira libre mientras contesta el servidor y frena en un gajo del lado que tocó. */
async function girar(resultado: Promise<ResultadoRobo>): Promise<ResultadoRobo> {
  const r = nodo().querySelector<SVGGElement>("#rb-rueda");
  if (r) girarLibre(r);
  try {
    const [res] = await Promise.all([resultado, esperar(MINIMO_GIRO_LIBRE_MS)]);
    // Los gajos "rojo" de la geometría compartida son ROBO; los "negro", ATRAPADO.
    if (r) {
      await esperar(frenar(r, res.exito ? "rojo" : "negro", Math.random()));
      estado.angulo = anguloActual(r);
    }
    return res;
  } catch (e) {
    if (r) { r.classList.remove("girando"); estado.angulo = 0; }
    throw e;
  }
}

async function tocar(ev: Event): Promise<void> {
  const el = (ev.target as HTMLElement).closest<HTMLElement>("[data-robos]");
  if (!el) return;
  const que = el.dataset.robos;
  if (que === "cerrar") { estado.abierto = false; estado.objetivo = null; pintar(); return; }
  if (que === "reintentar") { cargar(); pintar(); return; }
  if (que === "robar") {
    const o = estado.lista?.objetos[Number(el.dataset.i)];
    if (!o) return;
    if (estado.lista && estado.lista.monedas < o.costo) { estado.aviso = MENSAJES.sin_monedas!; pintar(); return; }
    estado.objetivo = o; estado.fase = "listo"; estado.resultado = null; estado.aviso = null; estado.angulo = 0;
    pintar();
    return;
  }
  if (que === "cancelar") { if (estado.fase !== "girando") { estado.objetivo = null; pintar(); } return; }
  if (que === "listo") {
    estado.objetivo = null;
    cargar();
    pintar();
    return;
  }
  if (que === "intentar") {
    const o = estado.objetivo;
    if (!o || !api || estado.fase !== "listo") return;
    estado.fase = "girando";
    // Sin repintar la rueda: se cambia solo lo de abajo, para no cortar el giro.
    const caja = nodo().querySelector<HTMLElement>(".rb-atraco");
    caja?.querySelector(".rb-cerrar")?.remove();
    const b = caja?.querySelector<HTMLButtonElement>(".rb-girar");
    if (b) { b.disabled = true; b.textContent = "Girando…"; }
    const txt = caja?.querySelector(".rb-resultado");
    if (txt) txt.innerHTML = "<span>Girando…</span>";
    try {
      const res = await girar(api.robar(o));
      estado.resultado = res;
      estado.fase = res.exito ? "gano" : "perdio";
      if (estado.lista) estado.lista.monedas = res.monedas;
      api.alRobar();
    } catch (e) {
      const m = (e as { message?: string }).message ?? "";
      estado.aviso = MENSAJES[m] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
      estado.objetivo = null;
      cargar();
    }
    pintar();
  }
}
