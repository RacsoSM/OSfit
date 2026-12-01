import { comprarEspacio, desbloquearLugar, guardarEspacio, limpiarEspacio, mejorarLugar, miEspacio, nombrarMascota, recogerMonedas, type EstadoEspacio } from "../acciones";
import { MEJORAS } from "./lugaresMejoras";
import { VEGETACION } from "./vegetacion";
import { EDIFICIOS, ES_EDIFICIO, cajaDe as cajaEdificio, distAlRio, motivoPosicion, type Edificio } from "./edificios";
import { bajoEdificio, edificiosDe } from "./praderaEstilos";
import { escapar } from "./tarjetaDia";
import { p, type Vista } from "./iso";
import { ARBOLES, ARBOLES_RETIRADOS, TRAMOS, vistaPradera, type Lugar, type LugarSecundario, type ObraVilla } from "./pradera";
import { MALEZA, MALEZA_RETIRADA, RADIO_MALEZA } from "./espacioMaleza";
import type { DecoPradera } from "./praderaEstilos";
import { CATEGORIAS, LUCES, OBJETOS, PASTOS, fichaDe, objetoDe, type Categoria } from "./espacioCatalogo";
import { MASCOTAS, TAMANO, acariciar, esMascota, pintarMascota } from "./mascotas";

/**
 * La tienda, el inventario y el acomodo de la pradera de Mi espacio (entrenador, 2026-11-29:
 * "un menú de tienda [...] decoración para el exterior [...] un inventario para lo que compres,
 * decidir qué poner y qué no [...] gestionar cómo está distribuido mi espacio").
 *
 * - Tienda: por categorías, con vista previa, precio y "Comprar" (lo valida el servidor).
 * - Inventario: lo comprado; los objetos se colocan en la pradera y el pasto y la luz se usan.
 * - Acomodar: tocar un objeto de la pradera, arrastrarlo, y "Guardar" (o "Quitar", que lo
 *   regresa al inventario). No se puede soltar sobre la casa, el gimnasio, el camino, la maleza
 *   ni los árboles de siempre.
 * - Limpiar (entrenador, 2026-11-29): tocar un árbol de los de siempre (🪙 1) o un matorral de
 *   maleza (🪙 2) y confirmar para quitarlo. Lo cobra el servidor. Tocar algo tuyo da "Mover" o
 *   "Al inventario". Al comprar, se pregunta si se aplica ya.
 * - Mascotas: se compran una vez y "Que me acompañe" las pone a andar contigo (`mascotas.ts`).
 *
 * `espacio.ts` dibuja la pradera con `decoParaPintar()` y, en cada cuadro, `pintarAcomodo()`.
 */

let estado: EstadoEspacio | null = null;
let sincronizado = false;
let cargando = false;
let error = "";
const CLAVE_CACHE = "osfit:espacio-estado";
function almacen(): Storage | null { try { return globalThis.localStorage ?? null; } catch { return null; } }
export function leerCacheEspacio(st: Storage | null = almacen()): { estado: EstadoEspacio; desfase: number } | null {
  try {
    const raw = st?.getItem(CLAVE_CACHE);
    if (!raw) return null;
    const d = JSON.parse(raw) as { estado?: EstadoEspacio; guardadoEn?: number } | null;
    if (!d?.estado || !Array.isArray(d.estado.colocados)) return null;
    const desfase = typeof d.estado.ahora === "number" && typeof d.guardadoEn === "number" ? d.estado.ahora - d.guardadoEn : 0;
    return { estado: d.estado, desfase };
  } catch { return null; }
}
export function guardarCacheEspacio(e: EstadoEspacio, st: Storage | null = almacen(), ahoraMs = Date.now()): void {
  try { st?.setItem(CLAVE_CACHE, JSON.stringify({ estado: e, guardadoEn: ahoraMs })); } catch { /* cuota llena o modo privado */ }
}
/** El acomodo que se ve (y se edita en "Acomodar"); se guarda con "Guardar". */
type Posiciones = Partial<Record<Edificio, { i: number; j: number }>>;
interface Acomodo { colocados: { item: string; i: number; j: number }[]; suelo: string | null; ambiente: string | null; mascotas: string[]; posiciones: Posiciones }
let deco: Acomodo = { colocados: [], suelo: null, ambiente: null, mascotas: [], posiciones: {} };
const acomodoDe = (e: Pick<EstadoEspacio, "colocados" | "suelo" | "ambiente"> & { mascotas?: string[]; posiciones?: EstadoEspacio["posiciones"] }): Acomodo =>
  ({ colocados: [...e.colocados], suelo: e.suelo, ambiente: e.ambiente, mascotas: [...(e.mascotas ?? [])], posiciones: { ...(e.posiciones ?? {}) } as Posiciones });
/**
 * El edificio elegido en "Acomodar" (entrenador, 2026-12-01: "que la casa se pueda mover, el
 * gimnasio también, la plaza, todo") y, mientras se arrastra, dónde va. Se suelta donde se
 * pueda (`motivoPosicion`); si no, regresa.
 */
let edificioElegido: Edificio | null = null;
let arrastreEdificio: { i: number; j: number; di: number; dj: number } | null = null;
/** Poner baldosas: cada toque en el pasto pone una (o quita la que ya estaba). */
let sendero = false;
let acomodando = false;
/** Lo que se tocó en la pradera: un árbol de siempre o un matorral (para quitarlos) o algo tuyo (para moverlo o guardarlo). */
let limpiando = false;
/** (Para las mascotas, `n` es su lugar en `MASCOTAS`.) */
type Objetivo = { tipo: "arbol" | "maleza" | "objeto" | "mascota"; n: number };
let objetivo: Objetivo | null = null;
/** Lo que se acaba de comprar: se pregunta si se aplica ya. */
let recienComprado: string | null = null;
/** Adoptar una mascota: primero se pide su nombre (y no se cambia). `nombrar`: ya es tuya y no tenía. */
let adoptando: { id: string; modo: "comprar" | "nombrar" } | null = null;
/** El lugar secundario abierto cuya hoja de mejoras se ve; y la mejora que se está comprando. */
let mejorando: LugarSecundario | null = null;
let comprandoMejora: string | null = null;
/** Lugar secundario u obra de la aldea tocada mientras sigue sin desbloquear. */
let abriendoLugar: LugarSecundario | ObraVilla | null = null;
let alEntrarCasa: (() => void) | null = null;
const INFO_LUGAR: Record<LugarSecundario | ObraVilla | "gimnasio", { nombre: string; icono: string; precioDefault: number; obra?: boolean; desc?: string }> = {
  gimnasio: { nombre: "Gimnasio OSFIT", icono: "🏋️", precioDefault: 40, desc: "Tu gimnasio. Puedes entrar." },
  mansion: { nombre: "Mansión", icono: "🏛️", precioDefault: 250, desc: "Con jardines que puedes mejorar." },
  zoologico: { nombre: "Zoológico", icono: "🦁", precioDefault: 200, desc: "Hábitats con animales que puedes mejorar." },
  muelle: { nombre: "Muelle", icono: "⚓", precioDefault: 150, desc: "Va junto al río: lago y playa que puedes mejorar." },
  spa: { nombre: "Termas", icono: "♨️", precioDefault: 180, desc: "Pozas termales que puedes mejorar." },
  casaArreglada: { nombre: "Restaurar Casa", icono: "🏠", precioDefault: 70, obra: true, desc: "Repara la fachada, el techo y las ventanas para poder entrar." },
  gimnasioArreglado: { nombre: "Restaurar Gimnasio", icono: "🏋️", precioDefault: 90, obra: true, desc: "Repara los ventanales, el letrero y el equipo para poder entrar." },
  plaza: { nombre: "Plaza y Fuente", icono: "⛲", precioDefault: 80, desc: "Plaza empedrada con su fuente. Puede ir sobre el camino." },
  puentes: { nombre: "Puentes del Río", icono: "🌉", precioDefault: 60, obra: true, desc: "Repara los tablones y barandales de los puentes del río." },
  alumbrado: { nombre: "Faroles y Flores", icono: "🪔", precioDefault: 50, obra: true, desc: "Enciende faroles y coloca bancas y flores por toda la aldea." },
};
/** Si se está en la pradera (en la casa o el gimnasio solo se tocan las mascotas). */
let enPraderaAhora = true;
/** La diferencia entre el reloj del servidor y el de aquí, para los cronómetros. */
let desfase = 0;
const ahoraServidor = () => Date.now() + desfase;
function fijarEstado(e: EstadoEspacio, guardar = false): void {
  estado = e;
  if (typeof e.ahora === "number") desfase = e.ahora - Date.now();
  if (guardar) guardarCacheEspacio(e);
}
/** El objeto elegido en "Acomodar" (su lugar en `deco.colocados`) y si se está arrastrando. */
let elegido: number | null = null;
let arrastrando = false;
/** Dónde estaba antes de arrastrarlo (si se suelta en un lugar prohibido, regresa). */
let antesDeArrastrar: { i: number; j: number } | null = null;
let hoja: null | "tienda" | "inventario" | "monedas" = null;
let categoria: Categoria = "arboles";
let aviso = "";
let avisoHasta = 0;
let redibujar: () => void = () => {};

const LIMITE = { min: -22, max: 32 };

/**
 * El menú de la pradera (entrenador, 2026-11-29: "un solo botón y que al tocarlo se expandan las
 * demás opciones", en la columna izquierda, dorado, como botón de juego): un cuadro dorado
 * arriba a la izquierda que despliega Tienda, Inventario, Acomodar y Limpiar.
 */
let menuAbierto = false;
const OPCIONES: readonly [string, string][] = [["tienda", "Tienda"], ["inventario", "Inventario"], ["acomodar", "Acomodar"], ["limpiar", "Limpiar"]];
const ICONOS: Record<string, string> = {
  menu: `<svg class="ico-menu" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="8" width="20" height="20" rx="5"/><rect x="36" y="8" width="20" height="20" rx="5"/><rect x="8" y="36" width="20" height="20" rx="5"/><rect x="36" y="36" width="20" height="20" rx="5"/></svg>`,
  cerrar: `<svg class="ico-cerrar" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 20 L20 14 L32 26 L44 14 L50 20 L38 32 L50 44 L44 50 L32 38 L20 50 L14 44 L26 32 Z"/></svg>`,
  tienda: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 22 L14 8 H50 L56 22 Z"/><path d="M8 24 h48 v4 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 Z"/><path d="M12 32 h40 v24 H40 V40 H24 v16 H12 Z"/></svg>`,
  inventario: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 10 a8 8 0 0 1 16 0 v4 h-4 v-4 a4 4 0 0 0 -8 0 v4 h-4 Z"/><path d="M16 22 a10 10 0 0 1 10 -10 h12 a10 10 0 0 1 10 10 v30 a4 4 0 0 1 -4 4 H20 a4 4 0 0 1 -4 -4 Z M22 34 v12 h20 V34 Z"/></svg>`,
  acomodar: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 L42 15 H35 V29 H49 V22 L60 32 L49 42 V35 H35 V49 H42 L32 60 L22 49 H29 V35 H15 V42 L4 32 L15 22 V29 H29 V15 H22 Z"/></svg>`,
  limpiar: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M44 4 l5 5 L33 25 l-5 -5 Z"/><path d="M26 22 l16 16 l-4 4 c-6 6 -14 14 -26 18 c-2 0 -3 -1 -3 -3 c4 -12 12 -20 18 -26 Z"/></svg>`,
};

// Solo en desarrollo (Vite lo quita del build): cargar un estado de prueba sin el servidor.
if (import.meta.env?.DEV) (globalThis as { __espacioTienda?: unknown }).__espacioTienda = {
  cargar(e: EstadoEspacio) { fijarEstado(e); deco = acomodoDe(e); actualizarHud(); redibujar(); },
  adoptar(id: string) { adoptando = { id, modo: "comprar" }; actualizarHud(); },
  abrir(h: typeof hoja, cat?: Categoria) { hoja = h; if (cat) categoria = cat; actualizarHud(); },
  acomodar(k: number | null) { acomodando = true; elegido = k; actualizarHud(); redibujar(); },
  comprado(id: string) { recienComprado = id; actualizarHud(); },
};

// ── Lo que usa espacio.ts ────────────────────────────────────────────────────

// ── Los cronómetros: limpiezas y construcciones ─────────────────────────────

/** Los árboles quitados y la maleza limpia, contando las limpiezas que ya terminaron. */
function hechos(): { quitados: number[]; limpios: number[] } {
  const ahora = ahoraServidor();
  // Los retirados del mapa cuentan como quitados (y la maleza bajo los lugares, como limpia).
  const quitados = [...(estado?.quitados ?? []), ...ARBOLES_RETIRADOS], limpios = [...(estado?.limpios ?? []), ...MALEZA_RETIRADA];
  // Lo que quedó debajo de un edificio tampoco está (ni se toca).
  const eds = edificiosActuales();
  ARBOLES.forEach(([i, j], n) => { if (bajoEdificio(eds, i, j)) quitados.push(n); });
  MALEZA.forEach(([i, j], n) => { if (bajoEdificio(eds, i, j)) limpios.push(n); });
  for (const e of estado?.esperas ?? []) if (e.termina <= ahora) (e.tipo === "arbol" ? quitados : limpios).push(e.n);
  return { quitados, limpios };
}
/** Los edificios que tiene, donde están en el acomodo (la casa siempre). */
function edificiosActuales(): { id: Edificio; i: number; j: number }[] {
  return edificiosDe({ colocados: [], suelo: null, ambiente: null, lugares: estado?.lugares ?? [], posiciones: deco.posiciones });
}
/** Lo que se sigue limpiando. */
function esperasPendientes(): EstadoEspacio["esperas"] {
  const ahora = ahoraServidor();
  return (estado?.esperas ?? []).filter((e) => e.termina > ahora);
}
/**
 * Qué objetos colocados se están construyendo (su lugar en `deco.colocados` → cuándo terminan):
 * de cada cosa, las últimas piezas que se colocaron.
 */
function obrasPorObjeto(): Map<number, number> {
  const ahora = ahoraServidor();
  const res = new Map<number, number>();
  const porItem = new Map<string, number[]>();
  for (const o of estado?.obras ?? []) if (o.termina > ahora) porItem.set(o.item, [...(porItem.get(o.item) ?? []), o.termina]);
  for (const [item, terminas] of porItem) {
    terminas.sort((a, b) => a - b);
    const lugares = deco.colocados.flatMap((c, k) => (c.item === item ? [k] : []));
    const n = Math.min(terminas.length, lugares.length);
    for (let k = 0; k < n; k++) res.set(lugares[lugares.length - n + k]!, terminas[terminas.length - n + k]!);
  }
  return res;
}
// ── Monedas sueltas (entrenador, 2026-12-01) ────────────────────────────────

/**
 * Las monedas que soltó una limpieza ya terminada: giran en el lugar del árbol o la maleza hasta
 * que se tocan. Cuántas suelta lo decide el servidor (`monedasQueSuelta` en functions).
 */
function sueltasVisibles(): NonNullable<EstadoEspacio["sueltas"]> {
  const ahora = ahoraServidor();
  return (estado?.sueltas ?? []).filter((s) => s.termina <= ahora);
}
function dondeSuelta(s: { tipo: "arbol" | "maleza"; n: number }): [number, number] | null {
  return (s.tipo === "arbol" ? ARBOLES[s.n] : MALEZA[s.n]) ?? null;
}
/** Los "+1" que suben al recoger, con cuándo empezaron (ms de `performance.now`). */
let ganancias: { i: number; j: number; texto: string; desde: number }[] = [];

/** Una moneda que gira y flota (`t`: el tiempo, en segundos). */
function pintarMoneda(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  const ancho = Math.max(0.12, Math.abs(Math.cos(t * 2.6)));
  const cara = Math.cos(t * 2.6) >= 0;
  c.save();
  c.fillStyle = "rgba(0, 0, 0, 0.18)"; c.beginPath(); c.ellipse(x, y + r * 1.9, r * 0.8, r * 0.28, 0, 0, Math.PI * 2); c.fill();
  const g = c.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, "rgba(255, 220, 90, 0.45)"); g.addColorStop(1, "rgba(255, 220, 90, 0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#b8860b"; c.beginPath(); c.ellipse(x + r * 0.08, y, r * ancho, r, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = cara ? "#ffd45c" : "#f2b632"; c.beginPath(); c.ellipse(x, y, r * ancho * 0.92, r * 0.92, 0, 0, Math.PI * 2); c.fill();
  if (ancho > 0.45) {
    c.fillStyle = "#c99a1e"; c.font = `900 ${Math.round(r * 1.1)}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    c.save(); c.translate(x, y); c.scale(ancho, 1); c.fillText("$", 0, r * 0.05); c.restore();
  }
  c.fillStyle = "rgba(255, 255, 255, 0.55)"; c.beginPath(); c.ellipse(x - r * ancho * 0.35, y - r * 0.4, r * ancho * 0.18, r * 0.3, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}

function pintarSueltas(c: CanvasRenderingContext2D, v: Vista): void {
  const t = performance.now() / 1000;
  for (const s of sueltasVisibles()) {
    const pos = dondeSuelta(s);
    if (!pos) continue;
    const [x, y] = p(v, pos[0], pos[1]);
    const r = Math.max(10, v.tw * 0.22), sube = Math.sin(t * 2.2 + s.n) * r * 0.35;
    const alto = y - v.tw * 0.55 + sube;
    if (s.cantidad === 2) pintarMoneda(c, x - r * 0.9, alto + r * 0.2, r, t + 0.7);
    pintarMoneda(c, x + (s.cantidad === 2 ? r * 0.5 : 0), alto, r, t);
  }
  const ahora = performance.now();
  ganancias = ganancias.filter((g) => ahora - g.desde < 1200);
  for (const g of ganancias) {
    const f = (ahora - g.desde) / 1200, [x, y] = p(v, g.i, g.j);
    c.save(); c.globalAlpha = 1 - f; c.font = "900 18px system-ui, sans-serif"; c.textAlign = "center";
    c.lineWidth = 4; c.strokeStyle = "rgba(60, 40, 0, 0.7)"; c.fillStyle = "#ffd45c";
    const yy = y - v.tw * 0.7 - f * 40; c.strokeText(g.texto, x, yy); c.fillText(g.texto, x, yy); c.restore();
  }
}

/**
 * Tocar una moneda suelta la recoge: sube el "+1", se suma al saldo al instante y se confirma con
 * el servidor (si dice que no, regresa). Devuelve si se tocó una.
 */
export function tocarMoneda(clientX: number, clientY: number): boolean {
  if (!estado || hoja || acomodando) return false;
  const d = vistaDelCanvas();
  if (!d) return false;
  const x = clientX - d.r.left, y = clientY - d.r.top;
  const radio = Math.max(26, d.v.tw * 0.5);
  let mejor: NonNullable<EstadoEspacio["sueltas"]>[number] | null = null, dist = Infinity;
  for (const s of sueltasVisibles()) {
    const pos = dondeSuelta(s);
    if (!pos) continue;
    const [sx, sy] = p(d.v, pos[0], pos[1]);
    const dd = Math.hypot(x - sx, y - (sy - d.v.tw * 0.55));
    if (dd < radio && dd < dist) { dist = dd; mejor = s; }
  }
  if (!mejor) return false;
  void recoger(mejor);
  return true;
}

async function recoger(s: NonNullable<EstadoEspacio["sueltas"]>[number]): Promise<void> {
  if (!estado) return;
  const previo = estado, pos = dondeSuelta(s);
  estado = { ...estado, saldo: estado.saldo + s.cantidad, sueltas: (estado.sueltas ?? []).filter((x) => x !== s) };
  if (pos) ganancias.push({ i: pos[0], j: pos[1], texto: `+${s.cantidad} 🪙`, desde: performance.now() });
  navigator.vibrate?.(15);
  actualizarHud();
  try {
    const r = await recogerMonedas({ tipo: s.tipo, n: s.n });
    fijarEstado(r.data, true);
  } catch {
    estado = previo;
    avisar("No se pudo recoger la moneda. Intenta de nuevo.");
  }
  actualizarHud();
}

/** "1:05" */
export function reloj(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** El acomodo para pintar la pradera (sin el objeto que se arrastra: ese va en cada cuadro). */
export function decoParaPintar(): DecoPradera {
  const obras = obrasPorObjeto();
  const colocados = deco.colocados.map((c, k) => (obras.has(k) ? { ...c, obra: true } : c));
  const sinArrastrar = acomodando && arrastrando && elegido !== null ? colocados.filter((_, k) => k !== elegido) : colocados;
  return { ...deco, ...hechos(), colocados: sinArrastrar, lugares: estado?.lugares ?? [], preciosLugares: estado?.preciosLugares ?? {}, mejoras: estado?.mejoras ?? {}, posiciones: deco.posiciones };
}

export function lugarDesbloqueado(l: Lugar | ObraVilla): boolean {
  return l === "casa" || l === "gimnasio" || (estado?.lugares?.includes(l) ?? false);
}

export function abrirDialogoLugar(l: LugarSecundario | ObraVilla, entrarCasa?: () => void): void {
  if (!estado) { avisar("Cargando tu espacio…"); return; }
  abriendoLugar = l;
  alEntrarCasa = entrarCasa ?? null;
  actualizarHud();
}

/**
 * Tocar un lugar secundario ya abierto (entrenador, 2026-12-01: "que no sean entrables"): se abre
 * la hoja con sus mejoras.
 */
export function abrirMejoras(l: LugarSecundario): void {
  if (!estado) { avisar("Cargando tu espacio…"); return; }
  mejorando = l; comprandoMejora = null;
  actualizarHud();
}

function htmlMejoras(l: LugarSecundario): string {
  const info = INFO_LUGAR[l];
  const tiene = estado?.mejoras?.[l] ?? [];
  const filas = MEJORAS[l].map((m) => {
    const precio = estado?.preciosMejoras?.[l]?.[m.id] ?? m.precio;
    const falta = m.requiere && !tiene.includes(m.requiere) ? MEJORAS[l].find((x) => x.id === m.requiere)?.nombre : null;
    const boton = tiene.includes(m.id) ? `<span class="espacio-mejora-hecha">✓ Listo</span>`
      : comprandoMejora === m.id ? `<button type="button" class="espacio-boton" disabled>…</button>`
      : falta ? `<span class="espacio-mejora-falta">Antes: ${escapar(falta)}</span>`
      : `<button type="button" class="espacio-boton" data-tienda="mejora:${m.id}">🪙 ${precio}</button>`;
    return `<li class="espacio-mejora"><span><b>${escapar(m.nombre)}</b><small>${escapar(m.desc)}</small></span>${boton}</li>`;
  }).join("");
  return `<div class="espacio-dialogo-caja espacio-mejoras">
      <p class="espacio-dialogo-titulo">${info.icono} ${info.nombre}</p>
      <p class="espacio-dialogo-texto">${tiene.length} de ${MEJORAS[l].length} mejoras. Cada una aparece en tu mapa.</p>
      <ul>${filas}</ul>
      <div><button type="button" class="espacio-boton secundario" data-tienda="mejoras-cerrar">Cerrar</button></div>
    </div>`;
}

async function comprarMejora(l: LugarSecundario, id: string): Promise<void> {
  comprandoMejora = id; actualizarHud();
  try {
    const r = await mejorarLugar({ lugar: l, mejora: id });
    fijarEstado(r.data, true);
    avisar(`¡${MEJORAS[l].find((m) => m.id === id)?.nombre ?? "Mejora"} lista! ✨`);
    redibujar();
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? "");
    avisar(msg.includes("saldo") ? "No te alcanzan las monedas." : msg.includes("requiere") ? "Primero necesitas la otra mejora." : "No se pudo. Intenta de nuevo.");
  }
  comprandoMejora = null; actualizarHud();
}

/** Cambia cuando cambia lo que se ve (para volver a pintar el fondo). */
export function claveDeco(): string {
  return JSON.stringify(decoParaPintar());
}

export function enAcomodo(): boolean { return acomodando || limpiando; }
/** Si el dedo está arrastrando un objeto en "Acomodar" (entonces la cámara no se mueve). */
export function arrastrandoObjeto(): boolean { return acomodando && arrastrando; }
/** Si se están poniendo baldosas (toques seguidos: sin zoom de doble toque). */
export function poniendoBaldosas(): boolean { return acomodando && sendero; }

/** Las mascotas que andan contigo (las dibuja espacio.ts donde estés). */
export function mascotasActivas(): readonly string[] { return deco.mascotas; }
export function nombreDeMascota(id: string): string { return estado?.nombres?.[id] ?? ""; }
/** La mascota elegida (para ponerle un aro). */
export function mascotaElegida(): string | null { return objetivo?.tipo === "mascota" ? MASCOTAS[objetivo.n]?.id ?? null : null; }

/** Tocar una mascota (en cualquier lugar): queda elegida y aparece "Acariciar". */
export function elegirMascota(id: string): void {
  const n = MASCOTAS.findIndex((m) => m.id === id);
  if (n < 0 || acomodando || hoja) return;
  limpiando = true; objetivo = { tipo: "mascota", n };
  actualizarHud(); redibujar();
}
/** Al cambiar de lugar se suelta lo elegido. */
export function soltarSeleccion(): void {
  if (!limpiando) return;
  limpiando = false; objetivo = null;
}

/** Pide lo de Mi espacio al servidor (una vez) y vuelve a pintar; antes carga el caché para pintar al instante. */
export function cargarTienda(volverAPintar: () => void): void {
  redibujar = volverAPintar;
  if (!estado) {
    const cache = leerCacheEspacio();
    if (cache) {
      estado = cache.estado;
      desfase = cache.desfase;
      deco = acomodoDe(cache.estado);
    }
  }
  if (sincronizado || cargando) return;
  cargando = true;
  void miEspacio({}).then((r) => {
    sincronizado = true;
    fijarEstado(r.data, true);
    deco = acomodoDe(r.data);
    error = "";
  }).catch(() => { error = "No se pudo cargar tu espacio. Revisa tu conexión."; })
    .finally(() => { cargando = false; actualizarHud(); redibujar(); });
}

/** La barra de la pradera: monedas, tienda, inventario y acomodar; y la hoja de abajo. */
export function htmlTienda(): string {
  return `
    <button type="button" class="espacio-monedas" data-tienda="monedas" aria-label="Mis monedas">🪙 <b id="espacio-saldo">…</b></button>
    <div class="espacio-menu" id="espacio-barra">
      <button type="button" class="espacio-cuadro" data-tienda="menu" aria-label="Opciones" aria-expanded="false">${ICONOS.menu}${ICONOS.cerrar}</button>
      <div class="espacio-menu-opciones">
        ${OPCIONES.map(([id, nombre]) => `<button type="button" class="espacio-opcion" data-tienda="${id}"><span class="espacio-cuadro chico">${ICONOS[id]}</span><span class="espacio-etq">${nombre}</span></button>`).join("")}
      </div>
    </div>
    <div class="espacio-acomodo" id="espacio-limpiar" hidden>
      <p id="espacio-limpiar-texto">Toca un árbol, maleza o algo tuyo.</p>
      <div>
        <button type="button" class="principal" data-tienda="confirmar-limpiar" id="espacio-confirmar-limpiar" hidden></button>
        <button type="button" class="principal" data-tienda="mover-objeto" id="espacio-mover-objeto" hidden>Mover</button>
        <button type="button" data-tienda="inventario-objeto" id="espacio-inventario-objeto" hidden>Al inventario</button>
        <button type="button" class="principal" data-tienda="acariciar" id="espacio-acariciar" hidden>Acariciar 💕</button>
        <button type="button" data-tienda="listo-limpiar">Cerrar</button>
      </div>
    </div>
    <div class="espacio-acomodo" id="espacio-acomodo" hidden>
      <p id="espacio-acomodo-texto">Toca algo de tu pradera y arrástralo.</p>
      <div>
        <button type="button" data-tienda="quitar" id="espacio-quitar" hidden>Quitar</button>
        <button type="button" data-tienda="cancelar">Cancelar</button>
        <button type="button" class="principal" data-tienda="guardar">Guardar</button>
      </div>
    </div>
    <section class="espacio-hoja" id="espacio-hoja" hidden></section>
    <div class="espacio-dialogo" id="espacio-dialogo" hidden></div>
    <p class="espacio-toast" id="espacio-toast" hidden></p>`;
}

/** Muestra u oculta la barra según dónde se está (solo en la pradera) y pone el saldo. */
export function actualizarHud(enPradera?: boolean): void {
  if (enPradera !== undefined) enPraderaAhora = enPradera;
  enPradera = enPraderaAhora;
  const saldo = document.querySelector<HTMLElement>("#espacio-saldo");
  if (saldo) saldo.textContent = estado ? (estado.infinitas ? "∞" : String(estado.saldo)) : "…";
  const barra = document.querySelector<HTMLElement>("#espacio-barra");
  if (barra) {
    barra.hidden = !enPradera || !!hoja;
    barra.classList.toggle("abierto", menuAbierto);
    barra.querySelector("[data-tienda=menu]")?.setAttribute("aria-expanded", String(menuAbierto));
  }
  const limpiar = document.querySelector<HTMLElement>("#espacio-limpiar");
  if (limpiar) limpiar.hidden = !limpiando;
  const esObjeto = objetivo?.tipo === "objeto";
  const confirmar = document.querySelector<HTMLElement>("#espacio-confirmar-limpiar");
  if (confirmar) {
    confirmar.hidden = !objetivo || esObjeto || objetivo.tipo === "mascota";
    if (objetivo && (objetivo.tipo === "arbol" || objetivo.tipo === "maleza") && estado) confirmar.textContent = objetivo.tipo === "arbol" ? `Quitar este árbol · 🪙 ${estado.precioArbol}` : `Limpiar esta maleza · 🪙 ${estado.precioMaleza}`;
  }
  for (const id of ["#espacio-mover-objeto", "#espacio-inventario-objeto"]) { const b = document.querySelector<HTMLElement>(id); if (b) b.hidden = !esObjeto; }
  const acariciarB = document.querySelector<HTMLElement>("#espacio-acariciar");
  if (acariciarB) acariciarB.hidden = objetivo?.tipo !== "mascota";
  const textoLimpiar = document.querySelector<HTMLElement>("#espacio-limpiar-texto");
  if (textoLimpiar) {
    const idM = MASCOTAS[objetivo?.n ?? -1]?.id ?? "";
    textoLimpiar.textContent = !objetivo ? "Toca un árbol, maleza o algo tuyo."
      : objetivo.tipo === "mascota" ? `${nombreDeMascota(idM) || fichaDe(idM)?.nombre || ""} 🐾`
      : objetivo.tipo === "objeto" ? `${fichaDe(deco.colocados[objetivo.n]?.item ?? "")?.nombre ?? ""}: ¿lo mueves o lo guardas?`
      : objetivo.tipo === "arbol" ? "¿Quitas este árbol?" : "¿Limpias esta maleza?";
  }
  const dialogo = document.querySelector<HTMLElement>("#espacio-dialogo");
  if (dialogo) {
    const antes = dialogo.dataset.de ?? "";
    const clave = adoptando ? `adoptar:${adoptando.id}:${adoptando.modo}`
      : recienComprado ? `comprado:${recienComprado}`
      : abriendoLugar ? `lugar:${abriendoLugar}`
      : mejorando ? `mejoras:${mejorando}:${(estado?.mejoras?.[mejorando] ?? []).join(",")}:${comprandoMejora ?? ""}` : "";
    dialogo.hidden = !clave;
    if (antes !== clave) {
      dialogo.dataset.de = clave;
      const infoL = abriendoLugar ? INFO_LUGAR[abriendoLugar] : null;
      const precioL = abriendoLugar ? (estado?.preciosLugares?.[abriendoLugar] ?? infoL?.precioDefault ?? 200) : 0;
      dialogo.innerHTML = adoptando ? `<div class="espacio-dialogo-caja">
          <canvas data-vista="${adoptando.id}" width="192" height="150"></canvas>
          <p class="espacio-dialogo-titulo">${adoptando.modo === "comprar" ? `Adoptar ${escapar(fichaDe(adoptando.id)?.nombre ?? "")}` : "Ponle nombre"}</p>
          <p class="espacio-dialogo-texto">¿Cómo se va a llamar? Después no se puede cambiar.</p>
          <input class="espacio-nombre-mascota" id="espacio-nombre-mascota" maxlength="14" autocomplete="off" placeholder="Su nombre">
          <div><button type="button" class="espacio-boton secundario" data-tienda="adoptar-no">Cancelar</button><button type="button" class="espacio-boton" data-tienda="adoptar-ok">${adoptando.modo === "comprar" ? `Adoptar · 🪙 ${estado?.precios[adoptando.id] ?? ""}` : "Listo"}</button></div>
        </div>`
        : recienComprado ? `<div class="espacio-dialogo-caja">
          <canvas data-vista="${recienComprado}" width="192" height="150"></canvas>
          <p class="espacio-dialogo-titulo">${esMascota(recienComprado) ? `¡Bienvenido, ${escapar(nombreDeMascota(recienComprado))}!` : `¡Comprado! ${escapar(fichaDe(recienComprado)?.nombre ?? "")}`}</p>
          <p class="espacio-dialogo-texto">${esMascota(recienComprado) ? "¿Quieres que te acompañe ya?" : "¿Lo quieres aplicar ahora?"}</p>
          <div><button type="button" class="espacio-boton secundario" data-tienda="no-aplicar">Ahora no</button><button type="button" class="espacio-boton" data-tienda="aplicar">${esMascota(recienComprado) ? "Que me acompañe" : "Aplicar"}</button></div>
        </div>`
        : abriendoLugar && infoL ? `<div class="espacio-dialogo-caja">
          <p class="espacio-dialogo-titulo">${infoL.obra ? `${infoL.icono} ${infoL.nombre}` : "🔒 Zona misteriosa"}</p>
          <p class="espacio-dialogo-texto">${infoL.obra ? infoL.desc : "¿Quieres descubrir qué hay aquí y abrirlo para siempre?"}</p>
          <div><button type="button" class="espacio-boton secundario" data-tienda="lugar-no">Cancelar</button><button type="button" class="espacio-boton" data-tienda="lugar-ok">${infoL.obra ? "Restaurar" : "Descubrir"} · 🪙 ${precioL}</button></div>
        </div>`
        : mejorando ? htmlMejoras(mejorando) : "";
      for (const cv of dialogo.querySelectorAll<HTMLCanvasElement>("canvas[data-vista]")) vistaPrevia(cv, cv.dataset.vista!);
      dialogo.querySelector<HTMLInputElement>("input")?.focus();
    }
  }
  const monedas = document.querySelector<HTMLElement>(".espacio-monedas");
  if (monedas) monedas.hidden = !enPradera;
  const acomodo = document.querySelector<HTMLElement>("#espacio-acomodo");
  if (acomodo) acomodo.hidden = !acomodando;
  const quitar = document.querySelector<HTMLElement>("#espacio-quitar");
  if (quitar) quitar.hidden = elegido === null || sendero;
  const texto = document.querySelector<HTMLElement>("#espacio-acomodo-texto");
  if (texto) {
    texto.textContent = sendero ? `Toca el pasto para poner baldosas (te quedan ${cuantos("baldosa") - colocadosDe("baldosa")}). Toca una para quitarla.`
      : edificioElegido ? `${INFO_LUGAR[edificioElegido === "casa" ? "casaArreglada" : edificioElegido]?.nombre.replace("Restaurar ", "") ?? ""}: arrástralo a donde quieras.`
      : elegido === null ? "Toca algo de tu pradera o un edificio y arrástralo."
      : `${fichaDe(deco.colocados[elegido]?.item ?? "")?.nombre ?? ""}: arrástralo a donde quieras.`;
  }
  const t = document.querySelector<HTMLElement>("#espacio-toast");
  if (t) { t.hidden = !aviso || performance.now() > avisoHasta; t.textContent = aviso; }
  pintarHoja();
}

// ── Las hojas: tienda, inventario y monedas ─────────────────────────────────

function cuantos(id: string): number { return estado?.inventario[id] ?? 0; }
function colocadosDe(id: string): number { return deco.colocados.filter((c) => c.item === id).length; }

function pintarHoja(): void {
  const el = document.querySelector<HTMLElement>("#espacio-hoja");
  if (!el) return;
  el.hidden = !hoja;
  if (!hoja) { el.innerHTML = ""; return; }
  // A pantalla completa, con "← Volver" siempre arriba a la izquierda (el ☰ de la app queda a la derecha).
  const cabeza = (titulo: string) => `<div class="espacio-hoja-cabeza"><button type="button" class="espacio-hoja-volver" data-tienda="cerrar">← Volver</button><p>${titulo}</p></div>`;
  if (!estado) { el.innerHTML = cabeza("Mi espacio") + `<p class="espacio-hoja-nota">${escapar(error || "Cargando…")}</p>`; return; }
  if (hoja === "monedas") {
    el.innerHTML = cabeza("Mis monedas") + `
      <p class="espacio-saldo-grande">🪙 ${estado.infinitas ? "∞" : estado.saldo}</p>
      <p class="espacio-hoja-nota">${estado.infinitas ? "Cuenta de pruebas: tus monedas son infinitas, compra lo que quieras." : "Con tus monedas compras cosas para tu espacio en la tienda."}</p>
      <button type="button" class="espacio-boton" data-tienda="tienda">Ir a la tienda</button>`;
    return;
  }
  if (categoria === "construcciones") {
    const pest = `<div class="espacio-pestanas">${CATEGORIAS.map((k) => `<button type="button" class="${k.id === categoria ? "activa" : ""}" data-categoria="${k.id}">${k.icono} ${escapar(k.nombre)}</button>`).join("")}</div>`;
    const ids = CONSTRUCCIONES.filter((id) => hoja === "tienda" || tieneConstruccion(id));
    const tarjetas = ids.map(tarjetaConstruccion).join("") || `<p class="espacio-hoja-nota">Todavía no has construido nada. Búscalo en la tienda.</p>`;
    el.innerHTML = cabeza(hoja === "tienda" ? "🛒 Tienda" : "🎒 Inventario") + pest + `<div class="espacio-tarjetas">${tarjetas}</div>`;
    return;
  }
  const pestanas = `<div class="espacio-pestanas">${CATEGORIAS.map((k) => `<button type="button" class="${k.id === categoria ? "activa" : ""}" data-categoria="${k.id}">${k.icono} ${escapar(k.nombre)}</button>`).join("")}</div>`;
  const ids = idsDe(categoria).filter((id) => estado!.precios[id] !== undefined && (hoja === "tienda" || cuantos(id) > 0));
  const tarjetas = ids.map((id) => tarjeta(id)).join("") || `<p class="espacio-hoja-nota">${hoja === "tienda" ? "Pronto habrá más." : "Todavía no tienes nada de aquí. Búscalo en la tienda."}</p>`;
  el.innerHTML = cabeza(hoja === "tienda" ? "🛒 Tienda" : "🎒 Inventario") + pestanas + `<div class="espacio-tarjetas">${tarjetas}</div>`;
  for (const cv of el.querySelectorAll<HTMLCanvasElement>("canvas[data-vista]")) vistaPrevia(cv, cv.dataset.vista!);
}

/**
 * Lo que se construye (entrenador, 2026-12-01: "al inicio solo se tenga la casa y que todo lo
 * demás se tenga que comprar"): los edificios, que se ponen donde quieras, y las obras de siempre.
 */
const CONSTRUCCIONES = ["gimnasio", "plaza", "mansion", "zoologico", "muelle", "spa", "casaArreglada", "puentes", "alumbrado"] as const;
type Construccion = (typeof CONSTRUCCIONES)[number];
function tieneConstruccion(id: Construccion): boolean { return estado?.lugares?.includes(id) ?? false; }

function tarjetaConstruccion(id: Construccion): string {
  const info = INFO_LUGAR[id];
  const precio = estado?.preciosLugares?.[id] ?? info.precioDefault;
  const tengo = tieneConstruccion(id);
  const pie = tengo
    ? (ES_EDIFICIO(id) ? `<button type="button" class="espacio-boton secundario" data-mover-edificio="${id}">Mover</button>` : `<span class="espacio-ya">Listo</span>`)
    : hoja === "tienda" ? `<button type="button" class="espacio-boton" data-construir="${id}">Comprar · 🪙 ${precio}</button>` : "";
  return `<div class="espacio-tarjeta espacio-construccion"><span class="espacio-construccion-icono" aria-hidden="true">${info.icono}</span><p>${escapar(info.nombre)}</p><small>${escapar(info.desc ?? "")}</small>${pie}</div>`;
}

/** Un lugar libre para un edificio recién comprado, cerca de donde va al principio. */
function lugarParaEdificio(id: Edificio): { i: number; j: number } | null {
  const otros = edificiosActuales().filter((e) => e.id !== id);
  const [i0, j0] = EDIFICIOS[id].inicio;
  for (let r = 0; r <= 30; r += 0.5) for (let a = 0; a < Math.max(1, Math.round(r * 6)); a++) {
    const ang = (a / Math.max(1, Math.round(r * 6))) * Math.PI * 2;
    const i = Math.round((i0 + Math.cos(ang) * r) * 2) / 2, j = Math.round((j0 + Math.sin(ang) * r) * 2) / 2;
    if (motivoPosicion(id, i, j, otros, deco.colocados) === null) return { i, j };
  }
  return null;
}

/** Compra una construcción: un edificio llega ya puesto en un lugar libre y se puede mover luego. */
async function construir(id: Construccion): Promise<void> {
  const edificio = ES_EDIFICIO(id) ? id : null;
  const lugar = edificio ? lugarParaEdificio(edificio) : null;
  if (edificio && !lugar) { avisar("No queda espacio libre: mueve algo primero."); return; }
  try {
    const r = await desbloquearLugar(lugar ? { lugar: id, ...lugar } : { lugar: id });
    fijarEstado(r.data, true);
    deco = { ...deco, posiciones: { ...(r.data.posiciones ?? {}) } as Posiciones };
    if (edificio) {
      empezarAcomodo();
      edificioElegido = edificio;
      avisar(`¡${INFO_LUGAR[id].nombre} es tuyo! Arrástralo a donde lo quieras y toca Guardar.`);
    } else {
      hoja = null;
      avisar(`¡${INFO_LUGAR[id].nombre} lista! ${INFO_LUGAR[id].icono}`);
    }
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? "");
    avisar(msg.includes("saldo") ? "No te alcanzan las monedas." : MOTIVOS[Object.keys(MOTIVOS).find((k) => msg.includes(k)) ?? ""] ?? "No se pudo comprar. Intenta de nuevo.");
  }
  actualizarHud(); redibujar();
}

function idsDe(cat: Categoria): string[] {
  if (cat === "pasto") return PASTOS.map((o) => o.id);
  if (cat === "luz") return LUCES.map((o) => o.id);
  if (cat === "mascotas") return MASCOTAS.map((o) => o.id);
  return OBJETOS.filter((o) => o.categoria === cat).map((o) => o.id);
}

function tarjeta(id: string): string {
  const f = fichaDe(id)!;
  const unico = f.categoria === "pasto" || f.categoria === "luz" || f.categoria === "mascotas";
  const tengo = cuantos(id);
  let pie: string;
  if (hoja === "tienda" && f.categoria === "mascotas") {
    pie = tengo > 0 ? `<span class="espacio-ya">${escapar(nombreDeMascota(id) || "Ya es tuyo")}</span>`
      : `<button type="button" class="espacio-boton" data-adoptar="${id}">Adoptar · 🪙 ${estado!.precios[id]}</button>`;
  } else if (hoja === "tienda") {
    pie = unico && tengo > 0 ? `<span class="espacio-ya">Ya es tuyo</span>`
      : id === "baldosa" ? `<button type="button" class="espacio-boton" data-comprar="${id}">Comprar ${PAQUETE_BALDOSAS} · 🪙 ${estado!.precios[id]! * PAQUETE_BALDOSAS}</button>`
      : `<button type="button" class="espacio-boton" data-comprar="${id}">Comprar · 🪙 ${estado!.precios[id]}</button>`;
  } else if (f.categoria === "mascotas") {
    const contigo = deco.mascotas.includes(id);
    pie = (nombreDeMascota(id) ? `<span class="espacio-cuantos">${escapar(nombreDeMascota(id))}</span>` : `<button type="button" class="espacio-boton secundario" data-nombrar="${id}">Ponle nombre</button>`) +
      `<button type="button" class="espacio-boton${contigo ? " secundario" : ""}" data-usar="${id}">${contigo ? "Guardar en inventario" : "Que me acompañe"}</button>`;
  } else if (unico) {
    const enUso = (f.categoria === "pasto" ? deco.suelo : deco.ambiente) === id;
    pie = `<button type="button" class="espacio-boton${enUso ? " secundario" : ""}" data-usar="${id}">${enUso ? "Quitar" : "Usar"}</button>`;
  } else {
    const libres = tengo - colocadosDe(id);
    pie = `<span class="espacio-cuantos">${libres} de ${tengo} sin colocar</span>` +
      `<button type="button" class="espacio-boton" data-colocar="${id}" ${libres > 0 ? "" : "disabled"}>Colocar</button>`;
  }
  return `<div class="espacio-tarjeta"><canvas data-vista="${id}" width="192" height="150"></canvas><p>${escapar(f.nombre)}</p>${pie}</div>`;
}

/** La vista previa de cada cosa: el objeto sobre un cuadrito de pasto, o el pasto o la luz. */
function vistaPrevia(cv: HTMLCanvasElement, id: string): void {
  const c = cv.getContext("2d");
  if (!c) return;
  const W = cv.width, H = cv.height;
  const pasto = PASTOS.find((x) => x.id === id), luz = LUCES.find((x) => x.id === id);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pasto ? pasto.base[0] : "#7cc256"); g.addColorStop(1, pasto ? pasto.base[1] : "#4f9a3c");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (pasto) for (let k = 0; k < 18; k++) { if (!pasto.flores.length) break; c.fillStyle = pasto.flores[k % pasto.flores.length]!; c.beginPath(); c.arc((k * 37) % W, ((k * 53) % H), 3, 0, Math.PI * 2); c.fill(); }
  if (luz) {
    c.fillStyle = luz.velo; c.fillRect(0, 0, W, H);
    if (luz.estrellas) { c.fillStyle = "#fff"; for (let k = 0; k < 14; k++) c.fillRect((k * 41) % W, (k * 23) % (H * 0.6), 2, 2); }
  }
  if (esMascota(id)) {
    // Sentada, al centro de la tarjeta (el perico, más grande para que se vea).
    pintarMascota(c, W / 2, H - 22, (id === "perico" ? 105 : 58) / TAMANO[id] * (id === "tigre" ? 1.15 : 1), { id, accion: "sentada", mira: 1, desde: 0 }, 0);
    return;
  }
  const o = objetoDe(id);
  if (o) {
    // Que el dibujo llene la tarjeta: lo alto que llega es ~alto·tw/2 más su base.
    const tw = Math.min(84, 112 / (o.alto / 2 + 0.7));
    const v: Vista = { c, tw, th: tw / 2, alto: 0, ox: W / 2, oy: H - tw * 0.6 };
    o.dibuja(v, 0, 0);
  }
}

/** Un cronómetro flotante: "🧹 0:42". */
function cronometro(c: CanvasRenderingContext2D, x: number, y: number, ms: number, icono: string): void {
  const texto = `${icono} ${reloj(ms)}`;
  c.save();
  c.font = "800 12px system-ui, sans-serif";
  const w = c.measureText(texto).width + 14, h = 20;
  c.fillStyle = "rgba(20, 16, 30, 0.88)"; c.strokeStyle = "#ffd45c"; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill(); c.stroke();
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(texto, x, y + 0.5);
  c.restore();
}

// ── Acomodar ────────────────────────────────────────────────────────────────

/**
 * ¿Se puede dejar ahí? Dentro de la pradera, fuera de los edificios, del río y del camino (las
 * baldosas sí pueden ir junto al camino: con ellas se hacen senderos que salen de él).
 */
export function lugarValido(item: string, i: number, j: number, bloqueos: { quitados: readonly number[]; limpios: readonly number[] } = hechos()): boolean {
  const r = objetoDe(item)?.radio ?? 0.5;
  const baldosa = item === "baldosa";
  if (i < LIMITE.min || i > LIMITE.max || j < LIMITE.min || j > LIMITE.max) return false;
  // Ni sobre la maleza que no se ha limpiado ni encima de los árboles de siempre.
  if (MALEZA.some(([mi, mj], n) => !bloqueos.limpios.includes(n) && Math.hypot(i - mi, j - mj) < RADIO_MALEZA + r * 0.6)) return false;
  if (ARBOLES.some(([ai, aj], n) => !bloqueos.quitados.includes(n) && Math.hypot(i - ai, j - aj) < 0.6 + r * 0.6)) return false;
  // Ni encima de los arbustos y helechos de adorno.
  if (VEGETACION.some((pl) => pl.tipo !== "flores" && Math.hypot(i - pl.i, j - pl.j) < 0.5 + r * 0.6)) return false;
  if (bajoEdificio(edificiosActuales(), i, j, r + 0.2)) return false;
  if (distAlRio(i, j) < 1.0 + r * 0.5) return false;
  if (!baldosa) for (const [ai, aj, bi, bj] of TRAMOS) {
    const dx = bi - ai, dy = bj - aj, l2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((i - ai) * dx + (j - aj) * dy) / l2));
    if (Math.hypot(i - (ai + t * dx), j - (aj + t * dy)) < r + 0.55) return false;
  }
  return true;
}

/** Un lugar libre cerca del centro de la pradera, para lo que se acaba de colocar. */
function lugarLibre(item: string): { i: number; j: number } {
  for (let r = 0; r < 12; r += 0.5) for (let a = 0; a < 16; a++) {
    const i = Math.round((9.5 + Math.cos(a / 16 * Math.PI * 2) * r) * 4) / 4, j = Math.round((2.5 + Math.sin(a / 16 * Math.PI * 2) * r) * 4) / 4;
    if (lugarValido(item, i, j) && !deco.colocados.some((c) => Math.hypot(c.i - i, c.j - j) < 1)) return { i, j };
  }
  return { i: 10, j: 2 };
}

/** De un punto de la pantalla al piso de la pradera (lo contrario de `p`). */
function alPiso(v: Vista, x: number, y: number): { i: number; j: number } {
  const a = (x - v.ox) / (v.tw / 2), b = (y - v.oy) / (v.th / 2);
  return { i: (a + b) / 2, j: (b - a) / 2 };
}

function vistaDelCanvas(): { v: Vista; r: DOMRect } | null {
  const canvas = document.querySelector<HTMLCanvasElement>("#espacio-canvas");
  const c = canvas?.getContext("2d");
  if (!canvas || !c) return null;
  return { v: vistaPradera(c, canvas.clientWidth, canvas.clientHeight), r: canvas.getBoundingClientRect() };
}

/** En cada cuadro, en "Acomodar": un aro bajo lo elegido (rojo si no se puede dejar ahí) y lo que se arrastra. */
let pendientesAntes = -1;
export function pintarAcomodo(c: CanvasRenderingContext2D, v: Vista): void {
  // Los cronómetros: sobre lo que se limpia y lo que se construye. Al terminar uno, se repinta.
  const ahora = ahoraServidor();
  const esperas = esperasPendientes(), obras = obrasPorObjeto();
  if (esperas.length + obras.size !== pendientesAntes) {
    if (pendientesAntes >= 0) setTimeout(() => redibujar(), 0);
    pendientesAntes = esperas.length + obras.size;
  }
  for (const e of esperas) {
    const [i, j] = e.tipo === "arbol" ? ARBOLES[e.n]! : MALEZA[e.n]!;
    const [x, y] = p(v, i, j);
    cronometro(c, x, y - (e.tipo === "arbol" ? v.th * 3.6 : v.tw * 0.85), e.termina - ahora, e.tipo === "arbol" ? "🪓" : "🧹");
  }
  for (const [k, termina] of obras) {
    const o = deco.colocados[k];
    if (!o) continue;
    const [x, y] = p(v, o.i, o.j);
    cronometro(c, x, y - Math.max(1.2, Math.min(2.4, (objetoDe(o.item)?.alto ?? 1) * 0.7)) * v.tw * 0.5 - v.tw * 0.35, termina - ahora, "🔨");
  }
  pintarSueltas(c, v);
  if (limpiando && objetivo) {
    const o = objetivo.tipo === "objeto" ? deco.colocados[objetivo.n] : null;
    const [i, j] = o ? [o.i, o.j] : objetivo.tipo === "arbol" ? ARBOLES[objetivo.n]! : MALEZA[objetivo.n]!;
    const [x, y] = p(v, i, j);
    const r = o ? (objetoDe(o.item)?.radio ?? 0.5) + 0.25 : objetivo.tipo === "arbol" ? 0.9 : RADIO_MALEZA + 0.2;
    c.strokeStyle = o ? "#7ef3ff" : "#ffd45c"; c.lineWidth = 3;
    c.beginPath(); c.ellipse(x, y, v.tw * r * 0.6, v.th * r * 0.6, 0, 0, Math.PI * 2); c.stroke();
  }
  if (!acomodando) return;
  // La huella de cada edificio (se pueden mover); el que se arrastra, verde si cabe y rojo si no.
  const rombo = (caja: readonly [number, number, number, number]) => {
    const [i0, i1, j0, j1] = caja, pts = [p(v, i0, j0), p(v, i1, j0), p(v, i1, j1), p(v, i0, j1)];
    c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  };
  if (!sendero) for (const e of edificiosActuales()) {
    const aqui = e.id === edificioElegido;
    const pos = aqui && arrastreEdificio ? arrastreEdificio : e;
    rombo(cajaEdificio(e.id, pos.i, pos.j));
    if (aqui && arrastreEdificio) {
      const ok = motivoPosicion(e.id, pos.i, pos.j, edificiosActuales().filter((x) => x.id !== e.id), deco.colocados) === null;
      c.fillStyle = ok ? "rgba(126, 243, 160, 0.3)" : "rgba(255, 70, 70, 0.32)"; c.fill();
      c.strokeStyle = ok ? "#7ef3a0" : "#ff4646"; c.lineWidth = 3; c.setLineDash([]); c.stroke();
    } else {
      c.strokeStyle = aqui ? "#7ef3ff" : "rgba(255, 255, 255, 0.6)"; c.lineWidth = aqui ? 3 : 1.5; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
    }
  }
  // Un aro tenue bajo cada cosa colocada, para que se vea qué se puede mover.
  for (const [k, o] of deco.colocados.entries()) {
    if (sendero && o.item === "baldosa") continue;
    const [x, y] = p(v, o.i, o.j);
    const r = (objetoDe(o.item)?.radio ?? 0.5) + 0.2;
    const elegidoAqui = k === elegido;
    c.strokeStyle = elegidoAqui ? (lugarValido(o.item, o.i, o.j) ? "#7ef3ff" : "#ff3b3b") : "rgba(255, 255, 255, 0.55)";
    c.lineWidth = elegidoAqui ? 3 : 1.5;
    c.beginPath(); c.ellipse(x, y, v.tw * r * 0.6, v.th * r * 0.6, 0, 0, Math.PI * 2); c.stroke();
    if (elegidoAqui && arrastrando) { v.c = c; objetoDe(o.item)?.dibuja(v, o.i, o.j); }
  }
}

function empezarAcomodo(): void { acomodando = true; limpiando = false; objetivo = null; elegido = null; edificioElegido = null; arrastreEdificio = null; sendero = false; hoja = null; actualizarHud(); redibujar(); }

/** Cuánto se levanta cada edificio (en cuadros de alto): tocar su pared o su techo también lo elige. */
const ALTO_EDIFICIO: Readonly<Record<Edificio, number>> = { casa: 3.4, gimnasio: 3.4, plaza: 0.8, mansion: 5.2, zoologico: 2.5, muelle: 2.0, spa: 2.0 };

/** El edificio bajo el dedo: su piso, o lo que se levanta de él (el más cercano al frente gana). */
function edificioEn(v: Vista, x: number, y: number): { id: Edificio; i: number; j: number } | null {
  let mejor: { id: Edificio; i: number; j: number } | null = null, orden = -Infinity;
  for (const e of edificiosActuales()) {
    const [i0, i1, j0, j1] = cajaEdificio(e.id, e.i, e.j);
    const alto = ALTO_EDIFICIO[e.id] * (v.zEsc ?? v.th);
    for (let dy = 0; dy <= alto; dy += Math.max(4, alto / 12)) {
      const { i, j } = alPiso(v, x, y + dy);
      if (i >= i0 && i <= i1 && j >= j0 && j <= j1) { if (e.i + e.j > orden) { orden = e.i + e.j; mejor = e; } break; }
    }
  }
  return mejor;
}

/** Poner o quitar una baldosa donde se tocó (en la rejilla de un cuadro). */
function tocarSendero(clientX: number, clientY: number): void {
  const d = vistaDelCanvas();
  if (!d) return;
  const { i: fi, j: fj } = alPiso(d.v, clientX - d.r.left, clientY - d.r.top);
  const i = Math.round(fi), j = Math.round(fj);
  const k = deco.colocados.findIndex((c) => c.item === "baldosa" && Math.hypot(c.i - i, c.j - j) < 0.5);
  if (k >= 0) { deco = { ...deco, colocados: deco.colocados.filter((_, n) => n !== k) }; actualizarHud(); redibujar(); return; }
  if (cuantos("baldosa") - colocadosDe("baldosa") <= 0) { avisar("Ya no te quedan baldosas: compra más en la tienda."); return; }
  if (!lugarValido("baldosa", i, j) || deco.colocados.some((c) => c.item !== "baldosa" && Math.hypot(c.i - i, c.j - j) < 0.8)) { avisar("Ahí no se puede poner."); return; }
  deco = { ...deco, colocados: [...deco.colocados, { item: "baldosa", i, j }] };
  actualizarHud(); redibujar();
}

async function guardar(): Promise<void> {
  try {
    const obrasAntes = estado?.obras.length ?? 0;
    const r = await guardarEspacio({ colocados: deco.colocados, suelo: deco.suelo, ambiente: deco.ambiente, mascotas: deco.mascotas, posiciones: deco.posiciones });
    deco = acomodoDe(r.data);
    if (estado) fijarEstado({ ...estado, ...r.data }, true);
    const nuevas = (r.data.obras ?? []).filter((o) => o.termina > ahoraServidor()).length > obrasAntes;
    avisar(nuevas ? "¡Empezó la construcción! 🔨" : "¡Listo! Tu espacio quedó guardado.");
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? "");
    avisar(MOTIVOS[Object.keys(MOTIVOS).find((k) => msg.includes(k)) ?? ""] ?? "No se pudo guardar. Intenta de nuevo.");
    return;
  }
  acomodando = false; elegido = null; arrastrando = false; edificioElegido = null; arrastreEdificio = null; sendero = false;
  actualizarHud(); redibujar();
}

/** Por qué no se puede poner un edificio ahí, en palabras. */
const MOTIVOS: Readonly<Record<string, string>> = {
  encima_de_otro: "Ahí ya hay otro edificio.",
  hay_cosas: "Ahí hay cosas tuyas: muévelas primero.",
  sobre_el_camino: "Encima del camino no se puede.",
  sobre_el_rio: "Encima del río no se puede.",
  lejos_del_rio: "El muelle tiene que ir sobre el río.",
  fuera_del_mapa: "Ahí ya se sale del mapa.",
};

function avisar(texto: string): void {
  aviso = texto; avisoHasta = performance.now() + 2600;
  actualizarHud();
  setTimeout(() => actualizarHud(), 2700);
}

// ── Los toques ──────────────────────────────────────────────────────────────

let conectado = false;
export function conectarTienda(): void {
  if (conectado) return;
  conectado = true;
  document.addEventListener("click", (ev) => {
    const el = ev.target as HTMLElement;
    const b = el.closest<HTMLElement>("[data-tienda], [data-categoria], [data-comprar], [data-colocar], [data-usar], [data-adoptar], [data-nombrar], [data-construir], [data-mover-edificio]");
    if (!b || !b.closest("#espacio-pantalla")) return;
    if (b.dataset.categoria) { categoria = b.dataset.categoria as Categoria; pintarHoja(); return; }
    if (b.dataset.construir) { b.setAttribute("disabled", ""); b.textContent = "Un momento…"; void construir(b.dataset.construir as Construccion); return; }
    if (b.dataset.moverEdificio) { empezarAcomodo(); edificioElegido = b.dataset.moverEdificio as Edificio; avisar("Arrástralo a donde lo quieras y toca Guardar."); return; }
    if (b.dataset.comprar) { b.textContent = "Comprando…"; b.setAttribute("disabled", ""); void comprar(b.dataset.comprar); return; }
    if (b.dataset.adoptar) { adoptando = { id: b.dataset.adoptar, modo: "comprar" }; actualizarHud(); return; }
    if (b.dataset.nombrar) { adoptando = { id: b.dataset.nombrar, modo: "nombrar" }; actualizarHud(); return; }
    if (b.dataset.colocar) { colocar(b.dataset.colocar); return; }
    if (b.dataset.usar) { usar(b.dataset.usar, false); return; }
    const que = b.dataset.tienda;
    if (que === "menu") { menuAbierto = !menuAbierto; actualizarHud(); return; }
    // El menú de opciones queda abierto aunque se elija algo; solo se cierra con su propio botón.
    if (que === "tienda" || que === "inventario" || que === "monedas") { hoja = que; actualizarHud(); return; }
    if (que === "cerrar") { hoja = null; actualizarHud(); return; }
    if (que === "acomodar") { empezarAcomodo(); return; }
    if (que === "limpiar") {
      if (acomodando) { if (estado) deco = acomodoDe(estado); acomodando = false; elegido = null; arrastrando = false; redibujar(); }
      limpiando = true; objetivo = null; hoja = null; actualizarHud(); return;
    }
    if (que === "listo-limpiar") { limpiando = false; objetivo = null; actualizarHud(); return; }
    if (que === "confirmar-limpiar" && objetivo) { void limpiar(objetivo); return; }
    if (que === "aplicar" && recienComprado) {
      const id = recienComprado; recienComprado = null;
      if (objetoDe(id)) colocar(id); else { hoja = null; usar(id, true); }
      return;
    }
    if (que === "no-aplicar") { recienComprado = null; actualizarHud(); return; }
    if (que === "mejoras-cerrar") { mejorando = null; comprandoMejora = null; actualizarHud(); return; }
    if (que?.startsWith("mejora:") && mejorando && !comprandoMejora) { void comprarMejora(mejorando, que.slice(7)); return; }
    if (que === "lugar-no") { abriendoLugar = null; alEntrarCasa = null; actualizarHud(); return; }
    if (que === "lugar-entrar-casa") {
      const entrar = alEntrarCasa;
      abriendoLugar = null; alEntrarCasa = null; actualizarHud();
      entrar?.();
      return;
    }
    if (que === "lugar-ok" && abriendoLugar) {
      const l = abriendoLugar;
      b.textContent = INFO_LUGAR[l].obra ? "Restaurando…" : "Abriendo…"; b.setAttribute("disabled", "");
      void desbloquearLugar({ lugar: l }).then((r) => {
        fijarEstado(r.data, true);
        abriendoLugar = null; alEntrarCasa = null;
        // Un lugar secundario recién abierto enseña de una vez lo que se le puede poner.
        if (l === "mansion" || l === "zoologico" || l === "muelle" || l === "spa") mejorando = l;
        avisar(INFO_LUGAR[l].obra ? `¡${INFO_LUGAR[l].nombre} lista! ${INFO_LUGAR[l].icono}` : `¡${INFO_LUGAR[l].nombre} abierta! ${INFO_LUGAR[l].icono}`);
        actualizarHud(); redibujar();
      }).catch((e) => {
        const msg = String((e as { message?: string })?.message ?? "");
        abriendoLugar = null; alEntrarCasa = null;
        avisar(msg.includes("saldo") ? "No te alcanzan las monedas." : "No se pudo abrir. Intenta de nuevo.");
        actualizarHud();
      });
      return;
    }
    if (que === "adoptar-no") { adoptando = null; actualizarHud(); return; }
    if (que === "adoptar-ok" && adoptando) {
      const input = document.querySelector<HTMLInputElement>("#espacio-nombre-mascota");
      const nombre = (input?.value ?? "").replace(/\s+/g, " ").trim();
      if (!nombre) { input?.focus(); avisar("Escríbele un nombre."); return; }
      const { id, modo } = adoptando;
      b.textContent = "Un momento…"; b.setAttribute("disabled", "");
      void (modo === "comprar" ? comprar(id, nombre) : nombrar(id, nombre));
      return;
    }
    if (que === "acariciar" && objetivo?.tipo === "mascota") { acariciar(MASCOTAS[objetivo.n]!.id, performance.now() / 1000); return; }
    if (que === "mover-objeto" && objetivo?.tipo === "objeto") {
      const n = objetivo.n;
      limpiando = false; objetivo = null;
      empezarAcomodo(); elegido = n; actualizarHud();
      return;
    }
    if (que === "inventario-objeto" && objetivo?.tipo === "objeto") {
      const n = objetivo.n;
      deco = { ...deco, colocados: deco.colocados.filter((_, k) => k !== n) };
      limpiando = false; objetivo = null;
      actualizarHud(); redibujar();
      void guardar();
      return;
    }
    if (que === "guardar") { void guardar(); return; }
    if (que === "cancelar") {
      if (estado) deco = acomodoDe(estado);
      acomodando = false; elegido = null; arrastrando = false; edificioElegido = null; arrastreEdificio = null; sendero = false;
      actualizarHud(); redibujar();
      return;
    }
    if (que === "quitar" && elegido !== null) {
      deco = { ...deco, colocados: deco.colocados.filter((_, k) => k !== elegido) };
      elegido = null; arrastrando = false;
      actualizarHud(); redibujar();
    }
  });
  const enCanvas = (ev: PointerEvent) => !!(ev.target as HTMLElement).closest?.("#espacio-canvas");
  document.addEventListener("pointerdown", (ev) => {
    // (Con algo elegido, se elige otra cosa con el toque: `tocarPradera`; arrastrar mueve la cámara.)
    if (!acomodando || sendero || !enCanvas(ev) || !ev.isPrimary) return;
    const d = vistaDelCanvas();
    if (!d) return;
    const x = ev.clientX - d.r.left, y = ev.clientY - d.r.top;
    // Lo más cercano al dedo (por su base en la pantalla).
    let mejor: number | null = null, dist = Infinity;
    deco.colocados.forEach((o, k) => {
      const [bx, by] = p(d.v, o.i, o.j);
      const alto = (objetoDe(o.item)?.alto ?? 1) * d.v.th;
      const dd = Math.hypot(x - bx, Math.min(0, y - by + alto / 2) + Math.max(0, y - by) + (y < by && y > by - alto ? 0 : 0));
      if (dd < dist && dd < d.v.tw * 1.4) { dist = dd; mejor = k; }
    });
    elegido = mejor;
    edificioElegido = null; arrastreEdificio = null;
    // Si no hay nada tuyo cerca del dedo, un edificio bajo el dedo.
    if (elegido === null) {
      const { i, j } = alPiso(d.v, x, y);
      const e = edificioEn(d.v, x, y);
      if (e) {
        edificioElegido = e.id;
        arrastreEdificio = { i: e.i, j: e.j, di: e.i - i, dj: e.j - j };
        arrastrando = true;
        (ev.target as HTMLElement).setPointerCapture?.(ev.pointerId);
        redibujar();
      }
    }
    if (elegido !== null) {
      const o = deco.colocados[elegido]!;
      arrastrando = true; antesDeArrastrar = { i: o.i, j: o.j };
      (ev.target as HTMLElement).setPointerCapture?.(ev.pointerId);
      redibujar();
    }
    actualizarHud();
  });
  document.addEventListener("pointermove", (ev) => {
    if (!acomodando || !arrastrando) return;
    const d = vistaDelCanvas();
    if (!d) return;
    if (edificioElegido && arrastreEdificio) {
      const { i, j } = alPiso(d.v, ev.clientX - d.r.left, ev.clientY - d.r.top);
      arrastreEdificio = { ...arrastreEdificio, i: Math.round((i + arrastreEdificio.di) * 2) / 2, j: Math.round((j + arrastreEdificio.dj) * 2) / 2 };
      return;
    }
    if (elegido === null) return;
    const { i, j } = alPiso(d.v, ev.clientX - d.r.left, ev.clientY - d.r.top);
    const o = deco.colocados[elegido]!;
    deco.colocados[elegido] = { ...o, i: Math.round(i * 4) / 4, j: Math.round(j * 4) / 4 };
  });
  const soltar = () => {
    if (arrastrando && edificioElegido && arrastreEdificio) {
      const id = edificioElegido, { i, j } = arrastreEdificio;
      const otros = edificiosActuales().filter((e) => e.id !== id);
      const motivo = motivoPosicion(id, i, j, otros, deco.colocados);
      if (motivo) avisar(MOTIVOS[motivo] ?? "Ahí no se puede.");
      else deco = { ...deco, posiciones: { ...deco.posiciones, [id]: { i, j } } };
      arrastrando = false; arrastreEdificio = null;
      actualizarHud(); redibujar();
      return;
    }
    if (!arrastrando || elegido === null) return;
    const o = deco.colocados[elegido]!;
    if (!lugarValido(o.item, o.i, o.j) && antesDeArrastrar) {
      deco.colocados[elegido] = { ...o, ...antesDeArrastrar };
      avisar("Ahí no se puede: sobre la casa, el gimnasio o el camino, no.");
    }
    arrastrando = false; antesDeArrastrar = null;
    actualizarHud(); redibujar();
  };
  document.addEventListener("pointerup", soltar);
  document.addEventListener("pointercancel", soltar);
}

/** Las baldosas se compran de a varias. */
const PAQUETE_BALDOSAS = 10;

async function comprar(item: string, nombre?: string): Promise<void> {
  try {
    const r = await comprarEspacio(nombre ? { item, nombre } : item === "baldosa" ? { item, cantidad: PAQUETE_BALDOSAS } : { item });
    fijarEstado(r.data, true);
    adoptando = null;
    recienComprado = item;
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? "");
    adoptando = null;
    avisar(msg.includes("saldo") ? "No te alcanzan las monedas." : msg.includes("nombre") ? "Ese nombre no se puede. Prueba otro." : "No se pudo comprar. Intenta de nuevo.");
  }
  actualizarHud();
}

async function nombrar(item: string, nombre: string): Promise<void> {
  try {
    const r = await nombrarMascota({ item, nombre });
    fijarEstado(r.data, true);
    avisar(`¡Se llama ${r.data.nombres[item] ?? nombre}!`);
  } catch {
    avisar("No se pudo poner el nombre. Intenta de nuevo.");
  }
  adoptando = null;
  actualizarHud(); redibujar();
}

/** Pone en la pradera algo del inventario y entra a "Acomodar" con eso elegido. */
function colocar(item: string): void {
  if (item === "baldosa") { empezarAcomodo(); sendero = true; avisar("Toca el pasto para poner tus baldosas."); return; }
  deco = { ...deco, colocados: [...deco.colocados, { item, ...lugarLibre(item) }] };
  empezarAcomodo();
  elegido = deco.colocados.length - 1;
  actualizarHud();
}

/** Usa (o deja de usar) un pasto, una luz o una mascota, y lo guarda. `siempre`: no lo quita si ya estaba. */
function usar(id: string, siempre: boolean): void {
  const f = fichaDe(id);
  if (f?.categoria === "mascotas") {
    const ya = deco.mascotas.includes(id);
    deco = { ...deco, mascotas: ya ? (siempre ? deco.mascotas : deco.mascotas.filter((m) => m !== id)) : [...deco.mascotas, id] };
  } else if (f?.categoria === "pasto") deco = { ...deco, suelo: deco.suelo === id && !siempre ? null : id };
  else deco = { ...deco, ambiente: deco.ambiente === id && !siempre ? null : id };
  actualizarHud(); redibujar();
  void guardar();
}

/** Lo más cercano a un punto de la pantalla: un árbol de siempre o un matorral que siga ahí. */
function loQueSeToco(clientX: number, clientY: number): Objetivo | null {
  const d = vistaDelCanvas();
  if (!d) return null;
  const x = clientX - d.r.left, y = clientY - d.r.top;
  let mejor: Objetivo | null = null, dist = Infinity;
  const probar = (tipo: Objetivo["tipo"], n: number, i: number, j: number, alto: number) => {
    const [bx, by] = p(d.v, i, j);
    // Cerca de su base, de su mitad o de su punta (los árboles son altos). Lo tuyo gana un poco.
    const dd = Math.min(Math.hypot(x - bx, y - by), Math.hypot(x - bx, y - (by - alto / 2)), Math.hypot(x - bx, y - (by - alto))) * (tipo === "objeto" ? 0.8 : 1);
    if (dd < dist && dd < d.v.tw * 1.1) { dist = dd; mejor = { tipo, n }; }
  };
  // (Lo que ya se está limpiando no se elige otra vez: ya tiene su cronómetro.)
  const { quitados, limpios } = hechos(), enCurso = esperasPendientes();
  const corriendo = (tipo: "arbol" | "maleza", n: number) => enCurso.some((e) => e.tipo === tipo && e.n === n);
  ARBOLES.forEach(([i, j], n) => { if (!quitados.includes(n) && !corriendo("arbol", n)) probar("arbol", n, i, j, d.v.th * 2.2); });
  MALEZA.forEach(([i, j], n) => { if (!limpios.includes(n) && !corriendo("maleza", n)) probar("maleza", n, i, j, d.v.tw * 0.6); });
  deco.colocados.forEach((o, n) => probar("objeto", n, o.i, o.j, (objetoDe(o.item)?.alto ?? 1) * d.v.th));
  return mejor;
}

/**
 * Tocar la pradera sin estar en ninguna opción (entrenador, 2026-11-29: "que los árboles y
 * pedazos de pradera sean seleccionables para poderlos limpiar o quitar con monedas"): si se
 * tocó un árbol o maleza, queda elegido y aparece "Quitar · 🪙". Devuelve si eligió algo.
 */
export function tocarPradera(clientX: number, clientY: number): boolean {
  if (sendero && acomodando && !hoja) { tocarSendero(clientX, clientY); return true; }
  if (!estado || hoja || acomodando) return false;
  const o = loQueSeToco(clientX, clientY);
  // Con algo ya elegido: se elige lo nuevo (o nada, si se tocó pasto libre).
  if (limpiando) { objetivo = o; actualizarHud(); redibujar(); return true; }
  if (!o) return false;
  limpiando = true; objetivo = o;
  actualizarHud(); redibujar();
  return true;
}

/**
 * Empieza a quitar un árbol o limpiar una maleza: el cronómetro sale de inmediato (sin esperar al
 * servidor) y el panel se cierra; si el servidor dice que no, se quita.
 */
async function limpiar(o: Objetivo): Promise<void> {
  if (o.tipo !== "arbol" && o.tipo !== "maleza" || !estado) return;
  const tipo = o.tipo;
  const previo = estado;
  const segundos = tipo === "arbol" ? 30 : 60;
  estado = { ...estado, esperas: [...estado.esperas, { tipo, n: o.n, termina: ahoraServidor() + segundos * 1000 }] };
  objetivo = null; limpiando = false;
  avisar(tipo === "arbol" ? "Quitando el árbol… 🪓" : "Limpiando la maleza… 🧹");
  actualizarHud(); redibujar();
  try {
    const r = await limpiarEspacio({ tipo, n: o.n });
    fijarEstado(r.data, true);
    if (r.data.regalo) avisar(`¡Encontraste ${fichaDe(r.data.regalo)?.nombre ?? "una decoración"} al limpiar! 🎁`);
  } catch (e) {
    estado = previo;
    const msg = String((e as { message?: string })?.message ?? "");
    avisar(msg.includes("saldo") ? "No te alcanzan las monedas." : "No se pudo. Intenta de nuevo.");
  }
  actualizarHud(); redibujar();
}
