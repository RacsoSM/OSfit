import { escapar } from "./tarjetaDia";
import { rueda } from "./ruleta";
import { COLORES, MINIMO_GIRO_LIBRE_MS, anguloActual, colorBajoElPuntero, frenar, girarLibre, type Color } from "./ruletaGiro";
import { celebrar, entrar, pintarGema, vigilar } from "./ruletaEfectos";
import { CARTA, renglon } from "./tiendaArcade";

/**
 * Robos (entrenador, 2026-12-06; plan en `docs/superpowers/plans/2026-12-06-robos-arcade.md`):
 * la lista de lo que otras personas compraron en la tienda, de lo más valioso a lo menos, con su
 * dueño. Robar cuesta la mitad del precio + 1 y se decide con la ruleta roja y negra (50/50, lo
 * decide el servidor). Si sale mal, se pierden las monedas.
 *
 * Vive en su propio nodo (`#robos`), fuera de `#contenido`: un snapshot de Firestore rehace el
 * Arcade y cortaría la ruleta a media vuelta (lo mismo que `ruleta.ts`).
 */

export type TipoRobo = "mascota" | "banner" | "comodin" | "vida";
export interface ObjetoRobable {
  victima: string; dueno: string; tipo: TipoRobo; id: string; nombre: string; cantidad: number; precio: number; costo: number;
}
export interface ListaRobos { monedas: number; objetos: ObjetoRobable[] }
export interface ResultadoRobo { exito: boolean; color: Color; monedas: number; objeto: string }

export interface ApiRobos {
  lista: () => Promise<ListaRobos>;
  robar: (o: ObjetoRobable, color: Color) => Promise<ResultadoRobo>;
  /** Tras un robo: la tienda vuelve a pedir la cartera (monedas y lo ganado). */
  alRobar: () => void;
}

type Fase = "eligiendo" | "girando" | "gano" | "perdio";

interface Estado {
  abierto: boolean;
  lista: ListaRobos | null;
  cargando: boolean;
  fallo: boolean;
  aviso: string | null;
  /** Lo que se está intentando robar (abre la ruleta). */
  objetivo: ObjetoRobable | null;
  color: Color | null;
  fase: Fase;
  resultado: ResultadoRobo | null;
}

const estado: Estado = { abierto: false, lista: null, cargando: false, fallo: false, aviso: null, objetivo: null, color: null, fase: "eligiendo", resultado: null };
let api: ApiRobos | null = null;
let entradaPendiente = false;

const MENSAJES: Record<string, string> = {
  sin_monedas: "No te alcanzan las monedas.",
  ya_no_lo_tiene: "Ya no lo tiene: alguien se te adelantó o lo perdió.",
  a_ti_mismo: "No te puedes robar a ti mismo.",
};

/** Para las pruebas. */
export function _ponerRobos(e: Partial<Estado>): void { Object.assign(estado, e); }

export const ICONO_ROBOS = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 26c0-4 4-8 22-8s22 4 22 8v4H10z"/><rect x="6" y="28" width="52" height="8" rx="4"/><path d="M14 38h14a4 4 0 0 1 4 4v2a6 6 0 0 1-6 6h-4a8 8 0 0 1-8-8zM50 38H36a4 4 0 0 0-4 4v2a6 6 0 0 0 6 6h4a8 8 0 0 0 8-8z"/></svg>`;

function dibujo(o: ObjetoRobable): string {
  if (o.tipo === "mascota") return `<img src="/mascotas/${escapar(o.id)}.webp" alt="" width="64" height="64" loading="lazy">`;
  if (o.tipo === "vida") return `<span class="rb-corazon">❤️</span>`;
  if (o.tipo === "comodin") return CARTA;
  return "";
}

function titulo(o: ObjetoRobable): string {
  return o.nombre.charAt(0).toUpperCase() + o.nombre.slice(1);
}

/** "De Ana López", o "De Ana López · tiene 3" en vidas y comodines. */
function deQuien(o: ObjetoRobable): string {
  return `De ${o.dueno}${o.cantidad > 1 ? ` · tiene ${o.cantidad}` : ""}`;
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
  return `<p class="ar-tienda-nota">Lo más valioso que puedes robar. Si la ruleta cae en tu color te lo llevas; si no, pierdes las monedas.</p>
    <div class="rb-lista">${l.objetos.map(htmlObjeto).join("")}</div>`;
}

function htmlRuleta(): string {
  const o = estado.objetivo;
  if (!o) return "";
  const girando = estado.fase === "girando";
  const terminado = estado.fase === "gano" || estado.fase === "perdio";
  const fichas = COLORES.map((c) => `<button type="button" class="ruleta-ficha ${c} ${estado.color === c ? "elegida" : ""}" data-robos="color" data-color="${c}" ${girando || terminado ? "disabled" : ""} aria-label="Apostar al ${c}"></button>`).join("");
  const r = estado.resultado;
  const acuse = estado.fase === "gano"
    ? `<p class="rb-acuse gano">¡Te lo llevaste! Ahora ${o.tipo === "vida" || o.tipo === "comodin" ? "tienes una" : "es tuyo"}: ${escapar(r?.objeto ?? o.nombre)}.</p>`
    : estado.fase === "perdio"
      ? `<p class="rb-acuse perdio">Te atraparon. Cayó en ${r?.color ?? ""} y perdiste ${o.costo} ${o.costo === 1 ? "moneda" : "monedas"}.</p>`
      : "";
  const botones = terminado
    ? `<button type="button" class="boton" data-robos="listo">Listo</button>`
    : `<button type="button" class="boton" data-robos="intentar" ${estado.color === null || girando ? "disabled" : ""}>${girando ? "Girando…" : `Intentar robo · 🪙 ${o.costo}`}</button>`;
  return `
    <div class="ruleta-fondo rb-ruleta">
      <div class="ruleta-caja" role="dialog" aria-modal="true" aria-label="Intentar robo">
        ${girando ? "" : `<button type="button" class="ruleta-x" data-robos="cancelar" aria-label="Cerrar">✕</button>`}
        <div class="${girando || terminado ? "invisible" : ""}">
          <p class="confirmar-titulo">Robar ${escapar(o.nombre)} a ${escapar(o.dueno)}</p>
          <p class="accion-nota">Elige un color. Si la ruleta cae en él, te lo llevas. Si no, pierdes ${o.costo} ${o.costo === 1 ? "moneda" : "monedas"}.</p>
        </div>
        <div class="ruleta-fichas">${fichas}</div>
        <div class="ruleta-marco">${rueda()}</div>
        ${acuse}
        ${botones}
      </div>
    </div>`;
}

export function htmlRobos(): string {
  if (!estado.abierto) return "";
  const monedas = estado.lista ? estado.lista.monedas : "…";
  return `
    <section class="ar-tienda" role="dialog" aria-modal="true" aria-label="Robos">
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
  // Se rescata el `transform` que `frenar()` le dejó a mano a la rueda (como `pintarRuleta` en
  // main.ts): sin eso, el repintado del acuse la regresaría de golpe a cero.
  const antes = n.querySelector<HTMLElement>("#ruleta-rueda");
  const vivo = antes ? getComputedStyle(antes).transform : null;
  n.innerHTML = htmlRobos();
  const nueva = n.querySelector<HTMLElement>(".ar-tienda-lista");
  if (nueva) nueva.scrollTop = scroll;
  const svg = n.querySelector<SVGSVGElement>(".ruleta-svg");
  const r = n.querySelector<SVGGElement>("#ruleta-rueda");
  if (r && vivo && vivo !== "none") { r.style.transition = "none"; r.style.transform = vivo; }
  if (svg && r) pintarGema(svg, colorBajoElPuntero(anguloActual(r)));
  if (svg && entradaPendiente) { entradaPendiente = false; entrar(svg); }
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

async function girar(resultado: Promise<ResultadoRobo>): Promise<ResultadoRobo> {
  const n = nodo();
  const svg = n.querySelector<SVGSVGElement>(".ruleta-svg");
  const r = n.querySelector<SVGGElement>("#ruleta-rueda");
  if (r) girarLibre(r);
  const parar = svg ? vigilar(svg) : () => {};
  try {
    const [res] = await Promise.all([resultado, esperar(MINIMO_GIRO_LIBRE_MS)]);
    if (r) await esperar(frenar(r, res.color, Math.random()));
    parar();
    if (svg) await esperar(celebrar(svg, res.color));
    return res;
  } finally {
    parar();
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
    estado.objetivo = o; estado.color = null; estado.fase = "eligiendo"; estado.resultado = null; estado.aviso = null;
    entradaPendiente = true;
    pintar();
    return;
  }
  if (que === "cancelar") { if (estado.fase !== "girando") { estado.objetivo = null; pintar(); } return; }
  if (que === "color") { if (estado.fase === "eligiendo") { estado.color = el.dataset.color as Color; pintar(); } return; }
  if (que === "listo") {
    estado.objetivo = null;
    cargar();
    pintar();
    return;
  }
  if (que === "intentar") {
    const o = estado.objetivo;
    if (!o || !api || estado.color === null || estado.fase !== "eligiendo") return;
    estado.fase = "girando";
    pintar();
    try {
      const res = await girar(api.robar(o, estado.color));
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
