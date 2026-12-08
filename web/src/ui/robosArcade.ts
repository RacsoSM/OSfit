import { escapar } from "./tarjetaDia";
import { monedasParaMostrar } from "../monedasGuardadas";
import { MINIMO_GIRO_LIBRE_MS, anguloActual, frenar, girarLibre } from "./ruletaGiro";
import { ruedaAtraco } from "./ruedaAtraco";
import { CARTA, renglon, yaSeVe } from "./tiendaArcade";
import { MASCOTAS_ARCADE } from "../mascotasArcade";
import { CORAZON, MONEDA, faltaPara } from "../semanaArcade";
import { svgAspecto } from "./aspectosJuego";

/**
 * Robos (entrenador, 2026-12-06; plan en `docs/superpowers/plans/2026-12-06-robos-arcade.md`):
 * la lista de lo que otras personas compraron en la tienda, de lo más valioso a lo menos, con su
 * dueño. Robar cuesta la mitad del precio + 1 y se decide con la ruleta del atraco
 * (`ruedaAtraco.ts`; 50/50 exacto, lo decide el servidor). Si sale mal, se pierden las monedas.
 *
 * Vive en su propio nodo (`#robos`), fuera de `#contenido`: un snapshot de Firestore rehace el
 * Arcade y cortaría la ruleta a media vuelta (lo mismo que `ruleta.ts`).
 */

export type TipoRobo = "mascota" | "banner" | "aspecto" | "comodin" | "vida";
export interface ObjetoRobable {
  victima: string; dueno: string; tipo: TipoRobo; id: string; nombre: string; cantidad: number; precio: number; costo: number;
  /** Solo mascotas: su raza (el `id` es el de esa mascota, que tiene nombre). */
  raza?: string;
  /** Lo consiguió robando: sale como "Botín de alguien" (`victima` es un código del servidor). */
  botin?: boolean;
}
export interface ListaRobos { monedas: number; objetos: ObjetoRobable[] }
export interface ResultadoRobo {
  exito: boolean; monedas: number; objeto: string;
  /** Gato negro: lo que se recuperó de un robo ATRAPADO. */
  devuelto?: number;
}

/** GEMELOS de `functions/src/rescateRobo.ts`. */
export interface MensajeVisto { mio: boolean; texto: string; fecha: string }
export type EstadoRescate = "pendiente" | "aceptado" | "rechazado" | "caido" | "vencido";
export interface RescateVisto { monedas: number; estado: EstadoRescate; vence: string }
export interface RoboHecho {
  ref: string; tipo: TipoRobo; objeto: string; a: string; costo: number; exito: boolean; devuelto: number; fecha: string;
  mensajes: MensajeVisto[]; rescate: RescateVisto | null; regresado: boolean; puedeContestar: boolean;
}
/** Lo que te intentaron robar: el servidor nunca manda quién fue. */
export interface RoboRecibido {
  ref: string; tipo: TipoRobo; objeto: string; exito: boolean; ganaste: number; fecha: string;
  mensajes: MensajeVisto[]; rescate: RescateVisto | null; regresado: boolean; puedeEscribir: boolean; puedeOfrecer: boolean;
}
/** GEMELOS de `LARGO_MENSAJE` y `RESCATE_MAXIMO` en `functions/src/rescateRobo.ts`. */
export const LARGO_MENSAJE = 140;
export const RESCATE_MAXIMO = 500;
export interface HistorialRobos { hechos: RoboHecho[]; recibidos: RoboRecibido[] }

/** Las sub pestañas de Robos (entrenador, 2026-12-06). */
export type PestanaRobos = "robar" | "hechos" | "recibidos";

export interface ApiRobos {
  lista: () => Promise<ListaRobos>;
  historial: () => Promise<HistorialRobos>;
  robar: (o: ObjetoRobable) => Promise<ResultadoRobo>;
  mensaje: (robo: string, texto: string) => Promise<unknown>;
  ofrecer: (robo: string, monedas: number) => Promise<unknown>;
  responder: (robo: string, acepta: boolean) => Promise<unknown>;
  /** Tras un robo: la tienda vuelve a pedir la cartera (monedas y lo ganado). */
  alRobar: () => void;
}

/** El cuadro para escribir un mensaje u ofrecer un rescate. */
interface Dialogo { tipo: "mensaje" | "rescate"; ref: string; titulo: string; sub: string; texto: string; monedas: number; enviando: boolean; error: string | null }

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
  pestana: PestanaRobos;
  historial: HistorialRobos | null;
  cargandoHistorial: boolean;
  falloHistorial: boolean;
  dialogo: Dialogo | null;
  /** El robo cuya oferta se está contestando (para no tocar dos veces). */
  respondiendo: string | null;
}

const estado: Estado = {
  abierto: false, lista: null, cargando: false, fallo: false, aviso: null, objetivo: null, fase: "listo", angulo: 0, resultado: null,
  pestana: "robar", historial: null, cargandoHistorial: false, falloHistorial: false, dialogo: null, respondiendo: null,
};
const RECARGAR_TRAS_MS = 60_000;
let api: ApiRobos | null = null;
let listaCargadaEn = 0;
let historialCargadoEn = 0;

const MENSAJES: Record<string, string> = {
  sin_monedas: "No te alcanzan las monedas.",
  ya_no_lo_tiene: "Ya no lo tiene: alguien se te adelantó o lo perdió.",
  a_ti_mismo: "No te puedes robar a ti mismo.",
  sin_mensajes: "Ya mandaste tus 3 mensajes de este robo.",
  mensaje_invalido: `Escribe algo (máximo ${LARGO_MENSAJE} letras).`,
  no_se_puede_ofrecer: "Ya hay una oferta esperando respuesta.",
  monto_invalido: `Ofrece entre 1 y ${RESCATE_MAXIMO} monedas.`,
  sin_oferta: "La oferta ya no está: venció o ya se contestó.",
  rescate_sin_monedas: "Se cayó: ya no le alcanzaban las monedas.",
  rescate_ya_no_lo_tiene: "Se cayó: ya no lo tienes.",
};

/** Para las pruebas. */
export function _ponerRobos(e: Partial<Estado>): void { Object.assign(estado, e); }

export const ICONO_ROBOS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10c2-2 6-2 10 0 4-2 8-2 10 0-1 4-3 6-6 6-2 0-3-1-4-2-1 1-2 2-4 2-3 0-5-2-6-6z"/><circle class="ojo" cx="7.5" cy="11.5" r="1.4"/><circle class="ojo" cx="16.5" cy="11.5" r="1.4"/></svg>`;

function dibujo(o: ObjetoRobable): string {
  if (o.tipo === "mascota") return `<img src="/mascotas/${escapar(o.raza ?? "")}.webp" alt="" width="64" height="64" loading="lazy">`;
  if (o.tipo === "aspecto") return svgAspecto(o.id);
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
  if (o.botin) return `Botín${o.tipo === "mascota" ? ` · ${razaDe(o)}` : ""}${o.cantidad > 1 ? ` · hay ${o.cantidad}` : ""}`;
  if (o.tipo === "mascota") return `${razaDe(o)} de ${o.dueno}`;
  return `De ${o.dueno}${o.cantidad > 1 ? ` · tiene ${o.cantidad}` : ""}`;
}

/** El título de la ruleta: "Robar a Gilberto, el Pug de Ana López" o "Robar banner Sakura a Ana López". */
export function tituloRuleta(o: ObjetoRobable): string {
  if (o.tipo === "mascota") return `Robar a ${o.nombre}, el ${razaDe(o)} de ${o.dueno}`;
  return `Robar ${o.nombre} a ${o.dueno}`;
}

export function htmlObjeto(o: ObjetoRobable, i: number): string {
  const boton = `<button type="button" class="ar-tienda-accion comprar" data-robos="robar" data-i="${i}">Robar · ${MONEDA} ${o.costo}</button>`;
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
  if (o.tipo === "aspecto") return svgAspecto(o.id);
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
      ? `<b>ATRAPADO</b><span>${perdida(o.costo, estado.resultado?.devuelto ?? 0)} ${o.botin ? "Nadie sabrá que fuiste tú." : `${escapar(o.dueno)} no sabrá que fuiste tú.`}</span>`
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

const PATA = `<svg viewBox="0 0 24 24" class="rb-icono-pata" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6" r="2.2"/><circle cx="14.5" cy="6" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/></svg>`;

/** El dibujo chico de cada renglón del historial. */
function iconoHistorial(tipo: TipoRobo): string {
  if (tipo === "banner" || tipo === "aspecto") return RIBETE;
  if (tipo === "vida") return CORAZON;
  if (tipo === "comodin") return CARTA;
  return PATA;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const dosDigitos = (n: number) => String(n).padStart(2, "0");
const mismoDia = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Cuándo fue, en la hora del teléfono: "hoy 14:32", "ayer 09:05" o "3 dic". */
export function cuando(iso: string, ahora: Date = new Date()): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return "";
  const hora = `${dosDigitos(f.getHours())}:${dosDigitos(f.getMinutes())}`;
  if (mismoDia(f, ahora)) return `hoy ${hora}`;
  const ayer = new Date(ahora); ayer.setDate(ayer.getDate() - 1);
  if (mismoDia(f, ayer)) return `ayer ${hora}`;
  return `${f.getDate()} ${MESES[f.getMonth()]}`;
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function renglonHistorial(tipo: TipoRobo, titulo: string, detalle: string, sello: string, exito: boolean, cifra: string, extra = ""): string {
  return `<div class="rb-hist${exito ? " exito" : ""}"><div class="rb-hist-fila"><span class="rb-hist-icono">${iconoHistorial(tipo)}</span>
    <span class="rb-texto"><b>${escapar(titulo)}</b><small>${escapar(detalle)}</small></span>
    <span class="rb-hist-fin"><span class="rb-sello">${sello}</span>${cifra}</span></div>${extra}</div>`;
}

/** La conversación: lo tuyo a la derecha; lo del otro, con quién es ("El ladrón", "Sofía"). */
function htmlCharla(mensajes: readonly MensajeVisto[], otro: string): string {
  if (!mensajes.length) return "";
  return `<div class="rb-charla">${mensajes.map((m) => `<p class="rb-globo${m.mio ? " mio" : ""}">${m.mio ? "" : `<small>${escapar(otro)}</small>`}${escapar(m.texto)}</p>`).join("")}</div>`;
}

const nMon = (n: number) => `${n} ${n === 1 ? "moneda" : "monedas"}`;

/** Cómo va el rescate, visto por la víctima. */
function lineaRescateVictima(r: RescateVisto, ahora?: Date): string {
  if (r.estado === "pendiente") return `Ofreciste ${nMon(r.monedas)} · vence en ${faltaPara(r.vence, ahora?.getTime())}`;
  if (r.estado === "aceptado") return `Te lo regresaron por ${nMon(r.monedas)}.`;
  if (r.estado === "rechazado") return `Rechazaron tus ${nMon(r.monedas)}.`;
  if (r.estado === "vencido") return `Tu oferta de ${nMon(r.monedas)} venció sin respuesta.`;
  return `Tu rescate de ${nMon(r.monedas)} se cayó.`;
}

/** Cómo va el rescate, visto por el ladrón. */
function lineaRescateLadron(r: RescateVisto): string {
  if (r.estado === "aceptado") return `Lo regresaste por ${nMon(r.monedas)}.`;
  if (r.estado === "rechazado") return `Rechazaste ${nMon(r.monedas)} de rescate.`;
  if (r.estado === "vencido") return `Dejaste vencer una oferta de ${nMon(r.monedas)}.`;
  return `El rescate de ${nMon(r.monedas)} se cayó.`;
}

const botonCharla = (accion: string, ref: string, texto: string, clase = "") =>
  `<button type="button" class="rb-mini${clase}" data-robos="${accion}" data-ref="${escapar(ref)}">${texto}</button>`;

/** Un robo que hiciste: "Banner Sakura · a Ana López · hoy 14:32", ROBO o ATRAPADO y lo que pagaste. */
export function htmlHecho(r: RoboHecho, ahora?: Date): string {
  const pagado = r.costo - r.devuelto;
  const detalle = `a ${r.a} · ${cuando(r.fecha, ahora)}${r.devuelto > 0 ? ` · tu Gato negro recuperó ${r.devuelto}` : ""}`;
  const otro = r.a === "alguien" ? "Tu víctima" : r.a;
  let rescate = "";
  if (r.rescate?.estado === "pendiente") {
    const ocupado = estado.respondiendo === r.ref ? " disabled" : "";
    rescate = `<div class="rb-oferta"><p>${escapar(otro)} te ofrece <b>${MONEDA}${r.rescate.monedas}</b> por regresarlo<small>Vence en ${faltaPara(r.rescate.vence, ahora?.getTime())}</small></p>
      <div class="rb-oferta-botones"><button type="button" class="rb-mini" data-robos="rechazar" data-ref="${escapar(r.ref)}"${ocupado}>Rechazar</button><button type="button" class="rb-mini si" data-robos="aceptar" data-ref="${escapar(r.ref)}"${ocupado}>Aceptar</button></div></div>`;
  } else if (r.rescate) {
    rescate = `<p class="rb-estado">${escapar(lineaRescateLadron(r.rescate))}</p>`;
  }
  const botones = r.puedeContestar ? `<div class="rb-acciones">${botonCharla("contestar", r.ref, "Contestar")}</div>` : "";
  return renglonHistorial(r.tipo, mayuscula(r.objeto), detalle, r.regresado ? "REGRESADO" : r.exito ? "ROBO" : "ATRAPADO", r.exito && !r.regresado,
    `<span class="rb-cifra">${MONEDA}-${pagado}</span>`, htmlCharla(r.mensajes, otro) + rescate + botones);
}

/** Algo que te intentaron robar: "Te robaron ..." o "Intentaron robarte ...", sin decir quién. */
export function htmlRecibido(r: RoboRecibido, ahora?: Date): string {
  const mascota = r.tipo === "mascota";
  const titulo = r.exito
    ? (mascota ? `Te robaron a ${r.objeto}` : `Te robaron tu ${r.objeto}`)
    : (mascota ? `Intentaron robarte a ${r.objeto}` : `Intentaron robarte tu ${r.objeto}`);
  const detalle = `${cuando(r.fecha, ahora)}${r.ganaste > 0 ? " · tu Doberman lo atrapó" : ""}`;
  const cifra = r.ganaste > 0 ? `<span class="rb-cifra gana">${MONEDA}+${r.ganaste}</span>` : "";
  const rescate = r.rescate ? `<p class="rb-estado${r.rescate.estado === "pendiente" ? " espera" : ""}">${escapar(lineaRescateVictima(r.rescate, ahora))}</p>` : "";
  const botones = [
    r.puedeEscribir ? botonCharla("escribir", r.ref, "Mandar mensaje") : "",
    r.puedeOfrecer ? botonCharla("ofrecer", r.ref, "Ofrecer rescate", " si") : "",
  ].join("");
  return renglonHistorial(r.tipo, titulo, detalle, r.regresado ? "RECUPERADO" : r.exito ? "PERDIDO" : "A SALVO", !r.exito || r.regresado, cifra,
    htmlCharla(r.mensajes, r.exito ? "El ladrón" : "Quien lo intentó") + rescate + (botones ? `<div class="rb-acciones">${botones}</div>` : ""));
}

/** El cuadro para escribir o para ofrecer el rescate. */
function htmlDialogo(): string {
  const d = estado.dialogo;
  if (!d) return "";
  const cuerpo = d.tipo === "mensaje"
    ? `<textarea class="rb-escribe" data-robos-campo="texto" maxlength="${LARGO_MENSAJE}" rows="3" placeholder="Escribe tu mensaje">${escapar(d.texto)}</textarea>
       <small class="rb-cuenta">${[...d.texto].length}/${LARGO_MENSAJE}</small>`
    : `<div class="rb-monto">
         <button type="button" class="rb-mini" data-robos="monto" data-paso="-5">-5</button><button type="button" class="rb-mini" data-robos="monto" data-paso="-1">-1</button>
         <b>${MONEDA}${d.monedas}</b>
         <button type="button" class="rb-mini" data-robos="monto" data-paso="1">+1</button><button type="button" class="rb-mini" data-robos="monto" data-paso="5">+5</button>
       </div>
       <small class="rb-cuenta">Tienes ${estado.lista ? nMon(estado.lista.monedas) : "…"}. Se cobra solo si acepta.</small>`;
  return `<div class="rb-dialogo" role="dialog" aria-modal="true" aria-label="${escapar(d.titulo)}">
    <div class="rb-dialogo-caja">
      <h3>${escapar(d.titulo)}</h3>
      <p class="rb-dialogo-sub">${escapar(d.sub)}</p>
      ${cuerpo}
      ${d.error ? `<p class="rb-dialogo-error">${escapar(d.error)}</p>` : ""}
      <div class="rb-oferta-botones"><button type="button" class="rb-mini" data-robos="dialogo-cerrar"${d.enviando ? " disabled" : ""}>Cancelar</button>
        <button type="button" class="rb-mini si" data-robos="dialogo-enviar"${d.enviando ? " disabled" : ""}>${d.enviando ? "Enviando…" : d.tipo === "mensaje" ? "Enviar" : "Ofrecer"}</button></div>
    </div></div>`;
}

function htmlHistorial(): string {
  const h = estado.historial;
  if (!h) {
    return `<p class="ar-tienda-nota">${estado.falloHistorial ? "No se pudo cargar tu historial." : "Cargando…"}</p>
      ${estado.falloHistorial ? `<button type="button" class="jd-boton" data-robos="reintentar">Reintentar</button>` : ""}`;
  }
  if (estado.pestana === "hechos") {
    if (!h.hechos.length) return `<p class="ar-tienda-nota">Todavía no has intentado robar nada.</p>`;
    const robados = h.hechos.filter((r) => r.exito).length;
    return `<p class="ar-tienda-nota">Te salieron ${robados} de ${h.hechos.length}.</p>
      <div class="rb-lista">${h.hechos.map((r) => htmlHecho(r)).join("")}</div>`;
  }
  if (!h.recibidos.length) return `<p class="ar-tienda-nota">Nadie ha intentado robarte. Por ahora.</p>`;
  return `<p class="ar-tienda-nota">Nunca sabrás quién fue, pero puedes escribirle u ofrecerle un rescate.</p>
    <div class="rb-lista">${h.recibidos.map((r) => htmlRecibido(r)).join("")}</div>`;
}

const PESTANAS: readonly [PestanaRobos, string][] = [["robar", "Robar"], ["hechos", "Mis robos"], ["recibidos", "Me robaron"]];

function htmlPestanas(): string {
  return `<div class="rb-tabs" role="tablist">${PESTANAS.map(([p, t]) =>
    `<button type="button" class="rb-tab${estado.pestana === p ? " activa" : ""}" data-robos="pestana" data-pestana="${p}" role="tab" aria-selected="${estado.pestana === p}">${t}</button>`).join("")}</div>`;
}

export function htmlRobos(): string {
  if (!estado.abierto) return "";
  const monedas = monedasParaMostrar(estado.lista?.monedas);
  return `
    <section class="ar-tienda${yaSeVe("#robos .ar-tienda") ? " quieta" : ""}" role="dialog" aria-modal="true" aria-label="Robos">
      <div class="ar-tienda-marco">
        <header class="ar-tienda-cabeza">
          <button type="button" class="jd-esquina ar-tienda-cerrar" data-robos="cerrar" aria-label="Regresar al Arcade"><svg class="trazo" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <h2 class="ar-tienda-titulo rb-titulo">Robos</h2>
          <span class="ar-tienda-saldo" aria-label="Mis monedas">${MONEDA} <b>${monedas}</b></span>
        </header>
        ${estado.aviso ? `<p class="ar-tienda-aviso">${escapar(estado.aviso)}</p>` : ""}
        ${htmlPestanas()}
        <div class="ar-tienda-lista">${estado.pestana === "robar" ? htmlLista() : htmlHistorial()}</div>
      </div>
    </section>
    ${htmlRuleta()}
    ${htmlDialogo()}`;
}

function nodo(): HTMLElement {
  let n = document.querySelector<HTMLElement>("#robos");
  if (!n) {
    n = document.createElement("div");
    n.id = "robos";
    document.body.appendChild(n);
    n.addEventListener("click", (ev) => void tocar(ev));
    n.addEventListener("input", (ev) => {
      const t = ev.target as HTMLTextAreaElement;
      if (t.dataset.robosCampo !== "texto" || !estado.dialogo) return;
      estado.dialogo.texto = t.value;
      const c = n!.querySelector(".rb-cuenta");
      if (c) c.textContent = `${[...t.value].length}/${LARGO_MENSAJE}`;
    });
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
  // Un repintado no le quita el teclado a quien está escribiendo.
  const t = n.querySelector<HTMLTextAreaElement>(".rb-escribe");
  if (t && !estado.dialogo?.enviando) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
  document.body.classList.toggle("con-robos", estado.abierto);
}

/** Solo cambia la pestaña activa y el contenido de la lista, sin reconstruir toda la ventana. */
function pintarPestana(): boolean {
  const n = document.querySelector<HTMLElement>("#robos");
  const lista = n?.querySelector<HTMLElement>(".ar-tienda-lista");
  if (!n || !lista) return false;
  n.querySelectorAll<HTMLElement>("[data-robos=\"pestana\"]").forEach((b) => {
    const activa = b.dataset.pestana === estado.pestana;
    b.classList.toggle("activa", activa);
    b.setAttribute("aria-selected", String(activa));
  });
  if (!estado.aviso) n.querySelector(".ar-tienda-aviso")?.remove();
  lista.innerHTML = estado.pestana === "robar" ? htmlLista() : htmlHistorial();
  lista.scrollTop = 0;
  return true;
}

function cargar(): void {
  if (!api || estado.cargando) return;
  estado.cargando = true;
  estado.fallo = false;
  listaCargadaEn = Date.now();
  api.lista().then((l) => { estado.lista = l; }, () => { estado.fallo = true; }).finally(() => {
    estado.cargando = false;
    if (estado.abierto) pintar();
  });
}

function cargarHistorial(): void {
  if (!api || estado.cargandoHistorial) return;
  estado.cargandoHistorial = true;
  estado.falloHistorial = false;
  historialCargadoEn = Date.now();
  api.historial().then((h) => { estado.historial = h; }, () => { estado.falloHistorial = true; }).finally(() => {
    estado.cargandoHistorial = false;
    if (estado.abierto) pintar();
  });
}

/** Precarga lista e historial al entrar al Arcade para que Robos y sus pestañas abran al instante. */
export function precargarRobos(a: ApiRobos): void {
  api = a;
  const ahora = Date.now();
  if ((!estado.lista && !estado.fallo) || (estado.lista && ahora - listaCargadaEn > RECARGAR_TRAS_MS)) cargar();
  if ((!estado.historial && !estado.falloHistorial) || (estado.historial && ahora - historialCargadoEn > RECARGAR_TRAS_MS)) cargarHistorial();
}

export function abrirRobos(a: ApiRobos): void {
  api = a;
  estado.abierto = true;
  estado.pestana = "robar";
  estado.dialogo = null;
  estado.aviso = null;
  estado.objetivo = null;
  const ahora = Date.now();
  if (!estado.lista || ahora - listaCargadaEn > RECARGAR_TRAS_MS) cargar();
  if (!estado.historial || ahora - historialCargadoEn > RECARGAR_TRAS_MS) cargarHistorial();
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
  if (que === "cerrar") { estado.abierto = false; estado.objetivo = null; estado.dialogo = null; pintar(); return; }
  if (que === "reintentar") { if (estado.pestana === "robar") cargar(); else cargarHistorial(); pintar(); return; }
  if (que === "escribir" || que === "contestar" || que === "ofrecer") {
    const ref = el.dataset.ref ?? "";
    const hecho = estado.historial?.hechos.find((r) => r.ref === ref);
    const recibido = estado.historial?.recibidos.find((r) => r.ref === ref);
    if (que === "contestar" && hecho) {
      estado.dialogo = { tipo: "mensaje", ref, titulo: hecho.a === "alguien" ? "Contestarle a tu víctima" : `Contestarle a ${hecho.a}`, sub: "Le llega sin tu nombre. Puedes contestar 3 veces por robo.", texto: "", monedas: 0, enviando: false, error: null };
    } else if (que === "escribir" && recibido) {
      estado.dialogo = { tipo: "mensaje", ref, titulo: recibido.exito ? "Mensaje para quien te robó" : "Mensaje para quien lo intentó", sub: "Puedes mandar 3 mensajes por robo.", texto: "", monedas: 0, enviando: false, error: null };
    } else if (que === "ofrecer" && recibido) {
      const inicial = Math.max(1, Math.min(10, estado.lista?.monedas ?? 10));
      estado.dialogo = { tipo: "rescate", ref, titulo: recibido.tipo === "mascota" ? `Rescate por ${recibido.objeto}` : `Rescate por tu ${recibido.objeto}`, sub: "Tiene 48 horas para aceptar o rechazar.", texto: "", monedas: inicial, enviando: false, error: null };
    }
    pintar();
    return;
  }
  if (que === "monto" && estado.dialogo) {
    estado.dialogo.monedas = Math.max(1, Math.min(RESCATE_MAXIMO, estado.dialogo.monedas + Number(el.dataset.paso ?? 0)));
    estado.dialogo.error = null;
    pintar();
    return;
  }
  if (que === "dialogo-cerrar") { if (!estado.dialogo?.enviando) { estado.dialogo = null; pintar(); } return; }
  if (que === "dialogo-enviar") {
    const d = estado.dialogo;
    if (!d || !api || d.enviando) return;
    const texto = d.texto.replace(/\s+/g, " ").trim();
    if (d.tipo === "mensaje" && !texto) { d.error = "Escribe algo primero."; pintar(); return; }
    if (d.tipo === "rescate" && estado.lista && estado.lista.monedas < d.monedas) { d.error = MENSAJES.sin_monedas!; pintar(); return; }
    d.enviando = true; d.error = null;
    pintar();
    try {
      if (d.tipo === "mensaje") await api.mensaje(d.ref, texto); else await api.ofrecer(d.ref, d.monedas);
      estado.dialogo = null;
      estado.aviso = d.tipo === "mensaje" ? "Mensaje enviado." : "Oferta enviada. Te avisamos cuando conteste.";
      cargarHistorial();
    } catch (e) {
      d.enviando = false;
      d.error = MENSAJES[(e as { message?: string }).message ?? ""] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
    }
    pintar();
    return;
  }
  if (que === "aceptar" || que === "rechazar") {
    const ref = el.dataset.ref ?? "";
    if (!api || !ref || estado.respondiendo) return;
    estado.respondiendo = ref;
    pintar();
    try {
      await api.responder(ref, que === "aceptar");
      estado.aviso = que === "aceptar" ? "Trato hecho: lo regresaste y te pagaron el rescate." : "Rechazaste la oferta.";
      if (que === "aceptar") { cargar(); api.alRobar(); }
    } catch (e) {
      estado.aviso = MENSAJES[(e as { message?: string }).message ?? ""] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
    }
    estado.respondiendo = null;
    cargarHistorial();
    pintar();
    return;
  }
  if (que === "pestana") {
    const p = el.dataset.pestana as PestanaRobos | undefined;
    if (!p || p === estado.pestana) return;
    estado.pestana = p;
    estado.aviso = null;
    if (p !== "robar" && (!estado.historial || Date.now() - historialCargadoEn > RECARGAR_TRAS_MS)) cargarHistorial();
    if (!pintarPestana()) {
      pintar();
      const l = nodo().querySelector<HTMLElement>(".ar-tienda-lista");
      if (l) l.scrollTop = 0;
    }
    return;
  }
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
      historialCargadoEn = 0;
      cargarHistorial();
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
