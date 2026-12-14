import type { CarteraArcade, JugadorArcade, MascotaAdoptada, MisPedidos, MovimientoMonedas, PremioCofre } from "../acciones";
import { MAX_MANADA, PODERES, RACHA_MINIMA_PODER, estadoPoder, manadaDe, poderActivo, siguienteGratis } from "../poderesMascota";
import { companeroTriste, type Companera } from "./companero";
import { BANNERS, BANNER_ADMIN, BANNERS_NAVIDAD, PRECIO_BANNER, claseBanner, esBannerNavidad, selloBanner, zonaBanner } from "./bannersArcade";
import { escapar } from "./tarjetaDia";
import { monedasParaMostrar } from "../monedasGuardadas";
import { ESPECIES_ARCADE, MASCOTAS_ARCADE, PRECIO_MASCOTA, PRECIO_RENO } from "../mascotasArcade";
import { MAX_CONTINUAR, PRECIO_VIDA } from "./vidasJuego";
import { jefeDe } from "../hitItJefes";
import { mostrarPremiosCofre } from "./hitItPremios";
import { ASPECTOS, aspectoDe, type FichaAspecto, type RanuraAspecto } from "../aspectosArcade";
import { MONEDA } from "../semanaArcade";
import { arrancarCanvasVistaPrevia, guardarAspectosLocal, svgAspecto } from "./aspectosJuego";

/**
 * La tienda del Arcade (entrenador, 2026-12-03): el cuadrito dorado debajo de la flecha de
 * regresar (como los de Mi espacio) abre la tienda a pantalla completa, por secciones (por ahora
 * solo Banners, sin nombre cada uno: se ve cómo queda tu renglón). Las monedas van arriba a la
 * derecha, donde iba el ☰ (en el Arcade ya no sale).
 * Por ahora solo el administrador la ve; las monedas todavía no se ganan.
 */

export interface ApiTienda {
  cargar: () => Promise<CarteraArcade>;
  comprar: (banner: string) => Promise<CarteraArcade>;
  poner: (banner: string | null) => Promise<CarteraArcade>;
  /** Comprar un perro o un gato: el servidor sortea la raza (viene en `nueva`). */
  comprarMascota: (especie: string) => Promise<CarteraArcade>;
  /** Hacer líder a una (su id; si no acompañaba, entra a la manada), o guardar todas (null). */
  ponerMascota: (mascota: string | null) => Promise<CarteraArcade>;
  /** Abrir el cofre de premios: cobra todo lo que trae. */
  abrirCofre: () => Promise<CarteraArcade>;
  /** Que una acompañe en la app (`si`) o se quede guardada. */
  acompanarMascota: (mascota: string, si: boolean) => Promise<CarteraArcade>;
  /** Ponerle nombre a la recién adoptada (una sola vez). */
  nombrarMascota: (mascota: string, nombre: string) => Promise<CarteraArcade>;
  /** Comprar una vida extra para guardarla (se usa al morir en un juego). */
  comprarVida: () => Promise<CarteraArcade>;
  /** Comprar un comodín extra para revivir la racha (avisa a la tarjeta de revivir). */
  comprarComodin: () => Promise<CarteraArcade>;
  /** Comprar y equipar aspectos estéticos por juego (`aspectosArcade.ts`). */
  comprarAspecto?: (aspecto: string) => Promise<CarteraArcade>;
  ponerAspecto?: (ranura: RanuraAspecto, aspecto: string | null) => Promise<CarteraArcade>;
  /** Para que las mascotas salgan (o se vayan) en ese momento: la manada que acompaña. */
  alPonerMascota: (manada: Companera[]) => void;
  /** Para que el marcador guardado en el teléfono ya lo traiga. */
  alPonerBanner: (banner: string | null) => void;
  /** El historial de monedas (`historialMonedas`). */
  historialMonedas?: () => Promise<MovimientoMonedas[]>;
  /** El id de quien está conectado: la copia guardada del historial es de cada quien. */
  cuenta?: string;
  /** Pedir monedas (`functions/src/pedidosMonedas.ts`). */
  jugadoresArcade?: () => Promise<JugadorArcade[]>;
  misPedidos?: () => Promise<MisPedidos>;
  pedirMonedas?: (para: string, cuantas: number, mensaje: string) => Promise<void>;
  graciasPedido?: (para: string) => Promise<void>;
  repintar: () => void;
}

let cartera: CarteraArcade | null = null;
let cargando = false;
/** Cuándo se pidió la cartera: al volver al Arcade después de un rato se vuelve a pedir (por el cofre). */
let cargadaEn = 0;
const RECARGAR_TRAS_MS = 5 * 60_000;
/**
 * El cofre (entrenador, 2026-12-06): "se entregue la siguiente vez que abran el arcade, sin fecha
 * límite". `cerrado`: se ve con lo que trae; `abriendo`: esperando al servidor; `abierto`: las
 * monedas vuelan al contador, con lo que traía en `cofreAbierto`.
 */
let faseCofre: "cerrado" | "abriendo" | "abierto" = "cerrado";
/**
 * La bienvenida (entrenador, 2026-12-06, propuesta B): 5 pantallas la primera vez que entra al
 * Arcade, mientras el regalo de bienvenida siga en su cofre. La última abre el cofre.
 */
let pasoBienvenida = 1;
export const ID_BIENVENIDA = "bienvenida";
/** La hoja que se abre al tocar las monedas: `null` cerrada. */
type HojaMonedas = null | "inicio" | "conseguir" | "pedir";
let hojaMonedas: HojaMonedas = null;
let chisteMonedas = false;
/** El historial de monedas: se pide cada vez que se abre la hoja; `null` mientras llega. */
let historial: MovimientoMonedas[] | null = null;
/** Pedir monedas (entrenador, 2026-12-08). GEMELO: `TOPE_PEDIDO` en `functions/src/pedidosMonedas.ts`. */
const TOPE_PEDIDO = 50;
/** Los pedidos: los que me hicieron y los míos (`misPedidos`); null mientras no llegan. */
let pedidos: MisPedidos | null = null;
/** La vista Pedir: a quién (de la lista), cuántas y, si vino de una compra, cuánto le falta. */
let pedir: { jugadores: JugadorArcade[] | null; para: string | null; cuantas: number; falta?: number; mensaje?: string } = { jugadores: null, para: null, cuantas: 5 };
/** El aviso dentro de la hoja ("Listo, le pediste 5 a Said"). */
let avisoHoja: string | null = null;
let ocupadoHoja = false;
/**
 * La hoja sube animada solo al abrirse: cada repintado la reconstruye, y sin esto la animación
 * se repetía al cambiar cuántas o al llegar el historial (entrenador, 2026-12-08).
 */
let animarHoja = false;
/** Dónde iba el scroll de la hoja y de la lista de a quién pedir, para no regresar arriba al repintar. */
let hojaScroll = 0, jugadoresScroll = 0;

/** Abre la hoja de monedas en esa vista, animada y desde arriba. */
function abrirHoja(h: Exclude<HojaMonedas, null>): void {
  if (!hojaMonedas) { animarHoja = true; hojaScroll = 0; jugadoresScroll = 0; }
  hojaMonedas = h;
}
let cofreAbierto: PremioCofre[] = [];
let errorCofre = false;
let fallo = false;
let abierta = false;
let enviando: string | null = null;
let aviso: string | null = null;
/**
 * Lo que acaba de comprar (entrenador, 2026-12-07): sale un pop up con una animación que dice qué
 * fue. Las mascotas no, porque ya tienen su propia revelación (nombre, poder y racha).
 */
type Compra = { tipo: "banner"; id: string } | { tipo: "vida" } | { tipo: "comodin" };
let compra: Compra | null = null;
let compraTimer: ReturnType<typeof setTimeout> | null = null;
/** Cuánto se queda el pop up si no lo cierran. */
export const MS_POPUP_COMPRA = 2600;
/** El id de la mascota que acaba de adoptar, para las leyendas y resaltarla en "Tus mascotas". */
let revelada: string | null = null;
/**
 * Las leyendas al adoptar una mascota (entrenador, 2026-12-06): primero ponerle nombre (obligatorio,
 * no se puede cambiar), luego su poder y luego cómo se activa con la racha de 3 días. 0 = ninguna.
 */
/** 3 = la pregunta de si quiere que la recién adoptada la acompañe (2026-12-14); 1 y 2, las leyendas del poder y de la racha. */
let leyenda: 0 | 1 | 2 | 3 = 0;
/** Lo que lleva escrito en el nombre, para que un repintado no lo borre. */
let nombreEscrito = "";
let errorNombre: string | null = null;
let vistaPrevia: FichaAspecto | null = null;
let detenerVistaPrevia: (() => void) | null = null;

/** Para las pruebas. */
/** Para las pruebas: la leyenda que se está mostrando. */
export function _ponerLeyenda(n: 0 | 1 | 2 | 3): void { leyenda = n; }

export function _ponerTienda(c: CarteraArcade | null, abrir = false, sec: IdSeccion = "banners"): void {
  cartera = c; abierta = abrir; enviando = null; aviso = null; fallo = false; cargando = false; seccion = sec; revelada = c?.nueva ?? null; leyenda = revelada ? 1 : 0;
  pasoBienvenida = 1; hojaMonedas = null; chisteMonedas = false; faseCofre = "cerrado"; compra = null; vistaPrevia = null;
}

/** Para las pruebas. */
export function _ponerCompra(c: Compra | null): void { compra = c; }

/** "llamarada" → "Llamarada"; los que llevan acento, con su acento. */
const NOMBRE_BANNER: Readonly<Record<string, string>> = { codigo: "Código", santa: "Santa Claus", nieve: "Mono de nieve", grinch: "Grinch" };
export const FIN_NAVIDAD_MS = Date.parse("2027-01-01T07:00:00Z");
export const temporadaNavidadActiva = (ahora = Date.now()): boolean => ahora < FIN_NAVIDAD_MS;
export function faltaNavidad(ahora = Date.now()): string {
  const ms = Math.max(0, FIN_NAVIDAD_MS - ahora);
  if (ms === 0) return "Finalizada";
  const min = Math.floor(ms / 60_000), h = Math.floor(min / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h ${min % 60}m`;
  return `${Math.max(1, min)}m`;
}
export function nombreDeBanner(id: string): string {
  return NOMBRE_BANNER[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/** El pop up de la compra: el artículo entra rebotando con destellos y dice qué compraste. */
export function htmlCompra(nombre: string): string {
  if (!compra) return "";
  const c = compra;
  const dibujo = c.tipo === "banner"
    ? `<div class="ar-compra-banner">${renglon(c.id, nombre.trim() || "Tu nombre")}</div>`
    : `<span class="ar-compra-icono" aria-hidden="true">${c.tipo === "vida" ? "❤️" : CARTA}</span>`;
  const que = c.tipo === "banner" ? `Banner ${nombreDeBanner(c.id)}` : c.tipo === "vida" ? "Vida extra" : "Comodín extra";
  const nota = c.tipo === "banner" ? "Ya es tuyo. Póntelo con Usar." : c.tipo === "vida" ? "Se usa al perder en un juego del Arcade." : "Revive tu racha cuando se acaben los del mes.";
  const chispas = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join("");
  return `
    <div class="ar-compra-fondo" data-tienda-ar="compra-cerrar">
      <div class="ar-compra" role="status" aria-live="polite">
        <span class="ar-compra-chispas" aria-hidden="true">${chispas}</span>
        <p class="ar-compra-titulo">¡Compraste!</p>
        ${dibujo}
        <b class="ar-compra-que">${escapar(que)}</b>
        <small>${nota}</small>
      </div>
    </div>`;
}

/** Para las pruebas. */
export function _ponerHojaMonedas(h: HojaMonedas, chiste = false, paso = 1): void {
  hojaMonedas = h; chisteMonedas = chiste; pasoBienvenida = paso; avisoHoja = null;
  animarHoja = h !== null;
}

/** Para las pruebas. */
export function _ponerPedidos(p: MisPedidos | null): void {
  pedidos = p;
}

/** Para las pruebas: abre la vista Pedir con eso. */
export function _ponerPedir(p: typeof pedir): void {
  pedir = p; hojaMonedas = "pedir"; avisoHoja = null;
}

/** Para las pruebas. */
export function _ponerHistorial(m: MovimientoMonedas[] | null): void {
  historial = m;
}

/** Los renglones del historial: lo que entra en verde, lo que sale en rojo, con la fecha corta. */
function htmlHistorial(): string {
  if (historial === null) return `<p class="ar-mn-pronto">Cargando…</p>`;
  if (historial.length === 0) return `<p class="ar-mn-pronto">Todavía no hay movimientos</p>`;
  const fecha = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
  };
  return `<ul class="ar-mn-movs">${historial.map((m) => `
    <li class="ar-mn-mov ${m.monedas > 0 ? "entra" : "sale"}"><b>${m.monedas > 0 ? "+" : "−"}${Math.abs(m.monedas)}</b>
      <span>${escapar(m.texto)}</span><small>${fecha(m.creado)}</small></li>`).join("")}</ul>`;
}

const ICONO_TIENDA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9l2-5h14l2 5"/><path d="M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/></svg>`;

/**
 * Las secciones de la tienda (entrenador, 2026-12-03, propuesta D de
 * `docs/propuestas/tienda-arcade.html`): cuadritos dorados con ícono, como los de Mi espacio.
 * Banners y, desde el 2026-12-06, Mascotas (peluches de 3 perros y 3 gatos que acompañan en la app).
 */
const SECCIONES = [
  { id: "navidad", titulo: "Temporada", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l-5 6h3l-4 6h4l-3 5h10l-3-5h4l-4-6h3z"/></svg>` },
  { id: "banners", titulo: "Banners", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M6.5 12h6M16 12h1.5"/></svg>` },
  { id: "mascotas", titulo: "Mascotas", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="12" cy="16.5" rx="5" ry="4"/><ellipse cx="5.5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="18.5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="9" cy="5.8" rx="2.1" ry="2.7"/><ellipse cx="15" cy="5.8" rx="2.1" ry="2.7"/></svg>` },
  { id: "discos", titulo: "Discos", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v4c0 1.7 3.6 3 8 3s8-1.3 8-3V8"/><path d="M4 12v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4"/></svg>` },
  { id: "fitbird", titulo: "Fit Bird", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12c4-5 7-5 9-1 2-4 5-4 9 1-3 3-6 4-9 2-3 2-6 1-9-2z"/></svg>` },
  { id: "jumper", titulo: "Jumper", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="3.5"/><path d="M7 20l2-7h6l2 7"/></svg>` },
  { id: "correle", titulo: "Correle", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 19l4-8 4 3 4-9"/><circle cx="17" cy="4" r="2"/></svg>` },
  { id: "turboshake", titulo: "Turbo", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c3 4 4 8 3 13H9C8 10 9 6 12 2z"/><path d="M9 15l-3 3M15 15l3 3"/></svg>` },
  { id: "cuchillos", titulo: "Cuchillos", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 20L14 10l5-5 1 4-6 7z"/><path d="M13 17l-3-3"/></svg>` },
  { id: "otros", titulo: "Otros", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2"/></svg>` },
] as const;
type IdSeccion = (typeof SECCIONES)[number]["id"];
let seccion: IdSeccion = "banners";

export function renglon(id: string | null, nombre: string): string {
  return `<ol class="jd-lista ar-muestra"><li class="i0${claseBanner(id)}">${selloBanner(id)}<span class="jd-puesto">1</span><span class="jd-nombre">${escapar(nombre)}</span>${zonaBanner(id)}<b>99</b></li></ol>`;
}

/** Un banner de la tienda: cómo se ve tu renglón con él y su botón (sin nombre, a petición). */
function item(id: string | null, quien: string, boton: string, clase = ""): string {
  return `<div class="ar-tienda-item${clase}">${renglon(id, quien)}${boton}</div>`;
}

function botonPoner(id: string, puesto: boolean, etiqueta = "Usar"): string {
  if (puesto) return `<button type="button" class="ar-tienda-accion puesto" disabled>En uso</button>`;
  return `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner" data-banner="${id}" ${enviando !== null ? "disabled" : ""}>${enviando === (id || "ninguno") ? "…" : etiqueta}</button>`;
}

function seccionBanners(c: CarteraArcade, nombre: string): string {
  const quien = nombre.trim() || "Tu nombre";
  const exclusivo = c.exclusivos?.includes(BANNER_ADMIN)
    ? item(BANNER_ADMIN, quien, botonPoner(BANNER_ADMIN, c.banner === BANNER_ADMIN), ` exclusivo${c.banner === BANNER_ADMIN ? " puesto" : ""}`)
    : "";
  const items = BANNERS.filter((id) => !esBannerNavidad(id)).map((id) => {
    const tiene = c.banners.includes(id);
    const puesto = c.banner === id;
    const boton = tiene
      ? botonPoner(id, puesto)
      : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar" data-banner="${id}" ${enviando !== null ? "disabled" : ""}${faltaPara(c.monedas, PRECIO_BANNER)}>${enviando === id ? "…" : etiquetaPrecio(PRECIO_BANNER)}</button>`;
    return item(id, quien, boton, puesto ? " puesto" : "");
  }).join("");
  return `
    ${item(null, quien, c.banner === null ? botonPoner("", true) : botonPoner("", false, "Quitar"), c.banner === null ? " puesto" : "")}
    ${exclusivo}
    ${items}`;
}

const CAJA = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="26" width="48" height="32" rx="4" fill="#c2410c"/><rect x="5" y="18" width="54" height="12" rx="3" fill="#ea580c"/><rect x="28" y="18" width="8" height="40" fill="#fde047"/><path d="M32 18c-6-10-18-10-16-3 1 4 10 4 16 3zm0 0c6-10 18-10 16-3-1 4-10 4-16 3z" fill="#fde047"/></svg>`;

/** El candadito de "Sin desbloquear" en las razas que todavía no tienes. */
const CANDADO = `<svg class="ar-candado" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;

/** El precio en el botón; "Gratis" cuando el Golden regala la siguiente compra. */
function etiquetaPrecio(precio: number): string {
  return siguienteGratis(cartera) ? "Gratis" : `${MONEDA} ${precio}`;
}

/**
 * Si no te alcanza (entrenador, 2026-12-08): el botón de comprar no se apaga; lleva `data-falta` y
 * al tocarlo abre "Pedir monedas" con lo que falta. Con el Golden regalando la siguiente, se
 * compra aunque no alcancen las monedas.
 */
function faltaPara(monedas: number, precio: number): string {
  return !siguienteGratis(cartera) && monedas < precio ? ` data-falta="${precio - monedas}"` : "";
}

/** El reno de Navidad (entrenador, 2026-12-12): se compra aquí y mientras dure la temporada. */
function renoNavidad(c: CarteraArcade): string {
  const tiene = (c.mascotas ?? []).some((m) => m.raza === "reno");
  const boton = tiene
    ? `<button type="button" class="ar-tienda-accion puesto" disabled>Ya lo tienes</button>`
    : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar-mascota" data-especie="reno" ${enviando !== null ? "disabled" : ""}${faltaPara(c.monedas, PRECIO_RENO)}>${enviando === "reno" ? "…" : etiquetaPrecio(PRECIO_RENO)}</button>`;
  return `<div class="ar-mascota ar-raza${tiene ? " descubierta" : " bloqueada"}">
    <img src="/mascotas/${tiene ? "" : "silueta/"}reno.webp" alt="" loading="lazy" width="160" height="160">
    <b>${tiene ? "Reno navideño" : "Mascota navideña por descubrir"}</b><small class="ar-mascota-raza">Edición limitada. Te acompaña como las demás mascotas.</small>
    <small class="ar-poder"><b>${escapar(PODERES.reno!.nombre)}</b> ${escapar(PODERES.reno!.texto)}</small>${boton}</div>`;
}

/**
 * Las mascotas (entrenador, 2026-12-06): no se ve ni se escoge la raza. Se compra una caja de perro
 * o de gato y toca una raza al azar de las que todavía no tienes; esa se desbloquea y ya se ve.
 * Abajo, las tuyas, para elegir cuál te acompaña (elegirla es el permiso para que salga en la app).
 */
function seccionMascotas(c: CarteraArcade): string {
  const tienes = c.mascotas ?? [], puesta = c.mascota ?? null;
  const razas = new Set(tienes.map((m) => m.raza));
  const ocupado = enviando !== null ? "disabled" : "";
  const cajas = ESPECIES_ARCADE.map((e) => {
    const total = MASCOTAS_ARCADE.filter((m) => m.especie === e.id && !("temporada" in m)).length;
    const mias = MASCOTAS_ARCADE.filter((m) => m.especie === e.id && !("temporada" in m) && razas.has(m.id)).length;
    const boton = mias >= total
      ? `<button type="button" class="ar-tienda-accion puesto" disabled>¡Completo!</button>`
      : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar-mascota" data-especie="${e.id}" ${enviando !== null ? "disabled" : ""}${faltaPara(c.monedas, PRECIO_MASCOTA)}>${enviando === e.id ? "…" : etiquetaPrecio(PRECIO_MASCOTA)}</button>`;
    return `<div class="ar-mascota ar-caja"><span class="ar-caja-dibujo">${CAJA}<i>${e.emoji}</i></span>
      <b>${e.nombre}</b><small>Tienes ${mias} de ${total}</small>${boton}</div>`;
  }).join("");
  // Todas las razas (entrenador, 2026-12-08): las que no tienes salen en silueta, sin nombre y con
  // su poder, para que sepa qué le puede tocar; las que ya descubriste, a color. La silueta es otra
  // imagen (`/mascotas/silueta/`): la de color no se descarga hasta que te toca.
  const catalogo = MASCOTAS_ARCADE.filter((m) => !("temporada" in m));
  const descubiertas = catalogo.filter((m) => razas.has(m.id)).length;
  const coleccion = catalogo.map((m) => {
    const tiene = razas.has(m.id), poder = PODERES[m.id];
    const especie = m.especie === "perro" ? "Perro" : "Gato";
    return `<div class="ar-mascota ar-raza${tiene ? " descubierta" : " bloqueada"}">
      <img src="/mascotas/${tiene ? "" : "silueta/"}${m.id}.webp" alt="" loading="lazy" width="160" height="160">
      <b>${tiene ? escapar(m.nombre) : `${especie} por descubrir`}</b>
      <small class="ar-mascota-raza">${tiene ? "Descubierta" : `${CANDADO} Sin desbloquear`}</small>
      ${poder ? `<small class="ar-poder"><b>${escapar(poder.nombre)}</b> ${escapar(poder.texto)}</small>` : ""}</div>`;
  }).join("");
  // Cada una con su nombre; puede haber varias de la misma raza (robadas). Hasta 3 acompañan (la
  // manada); solo cuenta el poder de la líder.
  const manada = manadaDe(c).map((m) => m.id), llena = manada.length >= MAX_MANADA;
  const espera = (id: string, txt: string): string => (enviando === id ? "…" : txt);
  const mias = tienes.map((m) => {
    const raza = MASCOTAS_ARCADE.find((r) => r.id === m.raza);
    const lider = puesta === m.id, va = manada.includes(m.id);
    const guardar = `<button type="button" class="ar-tienda-accion ar-mascota-guardar" data-tienda-ar="guardar-mascota" data-mascota="${m.id}" ${ocupado}>${espera(m.id + ":g", "Guardarla")}</button>`;
    const botones = !m.nombre
      ? `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="nombrar" data-mascota="${m.id}" ${ocupado}>Ponerle nombre</button>`
      : lider
        ? `<button type="button" class="ar-tienda-accion puesto" disabled>Líder</button>${guardar}`
        : va
          ? `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner-mascota" data-mascota="${m.id}" ${ocupado}>${espera(m.id, "Hacer líder")}</button>${guardar}`
          : llena
            ? `<button type="button" class="ar-tienda-accion" disabled>Ya te acompañan ${MAX_MANADA}</button>`
            : `<button type="button" class="ar-tienda-accion" data-tienda-ar="acompanar-mascota" data-mascota="${m.id}" ${ocupado}>${espera(m.id, "Que me acompañe")}</button>`;
    const poder = PODERES[m.raza];
    const estado = lider
      ? `<small class="ar-poder-estado${poderActivo(c) ? " activo" : ""}">${escapar(estadoPoder(c))}</small>`
      : va ? `<small class="ar-poder-estado apagado">Te acompaña. Su poder solo funciona si es la líder.</small>` : "";
    return `<div class="ar-mascota${lider ? " puesta" : va ? " acompana" : ""}${lider && !poderActivo(c) ? " triste" : ""}${m.id === revelada ? " nueva" : ""}">
      <img src="/mascotas/${m.raza}.webp" alt="" loading="lazy" width="160" height="160">
      <b>${escapar(m.nombre ?? "Sin nombre")}</b><small class="ar-mascota-raza">${escapar(raza?.nombre ?? "")}</small>
      ${poder ? `<small class="ar-poder"><b>${escapar(poder.nombre)}</b> ${escapar(poder.texto)}</small>` : ""}
      ${estado}${botones}</div>`;
  }).join("");
  return `
    <p class="ar-tienda-nota ar-mascotas-nota">¡Adopta una raza al azar y descubre sus ventajas!</p>
    <div class="ar-mascotas">${cajas}</div>
    <h3 class="ar-mascotas-titulo">Razas <small>Descubriste ${descubiertas} de ${catalogo.length}</small></h3>
    <div class="ar-mascotas">${coleccion}</div>
    ${mias ? `<h3 class="ar-mascotas-titulo">Tus mascotas <small>${manada.length} de ${MAX_MANADA} te acompañan</small></h3><div class="ar-mascotas">${mias}</div>` : ""}`;
}

/** GEMELO: `PRECIO_COMODIN` en `functions/src/tiendaArcade.ts`. */
export const PRECIO_COMODIN = 8;

/** El comodín extra: una carta con una estrella (sin emoji, a petición del entrenador). */
export const CARTA = `<svg class="ar-carta" viewBox="0 0 32 40"><rect x="2" y="2" width="28" height="36" rx="4" fill="#fff" stroke="#ffd45c" stroke-width="2.5"/><path d="M16 11l2.6 5.3 5.8.8-4.2 4.1 1 5.8L16 24.3 10.8 27l1-5.8-4.2-4.1 5.8-.8z" fill="#ffb703"/></svg>`;

/** Un artículo de "Otros": su dibujo, qué es, cuántos tiene y su botón de compra. */
function articulo(icono: string, titulo: string, tienes: string, nota: string, que: string, clave: string, precio: number, monedas: number): string {
  const boton = `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="${que}" ${enviando !== null ? "disabled" : ""}${faltaPara(monedas, precio)}>${enviando === clave ? "…" : etiquetaPrecio(precio)}</button>`;
  return `
    <div class="ar-vidas">
      <span class="ar-vidas-corazon${clave === "comodin" ? " quieto" : ""}" aria-hidden="true">${icono}</span>
      <div class="ar-vidas-texto"><b>${titulo}</b><small>${tienes}</small><small class="ar-vidas-nota">${nota}</small></div>
      ${boton}
    </div>`;
}

/**
 * "Otros" (entrenador, 2026-12-06): lo que no es para lucir. Vidas extra para los juegos del
 * Arcade y comodines extra para revivir la racha cuando se acaban los del mes.
 */
function seccionOtros(c: CarteraArcade): string {
  const vidas = c.vidas ?? 0, comodines = c.comodines ?? 0;
  return `
    <div class="ar-otros">
      ${articulo("❤️", "Vida extra", `Tienes ${vidas === 1 ? "1 guardada" : `${vidas} guardadas`}`,
        `Al perder en un juego del Arcade, revive y sigue la misma partida (hasta ${MAX_CONTINUAR} por partida).`,
        "comprar-vida", "vida", PRECIO_VIDA, c.monedas)}
      ${articulo(CARTA, "Comodín extra", `Tienes ${comodines === 1 ? "1 guardado" : `${comodines} guardados`}`,
        "Revive tu racha cuando ya usaste los comodines del mes.",
        "comprar-comodin", "comodin", PRECIO_COMODIN, c.monedas)}
    </div>`;
}

/** De la pregunta de acompañarte a la leyenda del poder, de esa a la de la racha, y de esa a ninguna. */
export function siguienteLeyenda(): void {
  leyenda = leyenda === 3 ? 1 : leyenda === 1 ? 2 : 0;
}

/** La mascota que está por nombrarse: la recién adoptada o, si quedó alguna sin nombre, esa. */
function porNombrar(): MascotaAdoptada | undefined {
  const tienes = cartera?.mascotas ?? [];
  return tienes.find((m) => m.id === revelada && !m.nombre) ?? tienes.find((m) => !m.nombre);
}

const MENSAJES_NOMBRE: Record<string, string> = {
  nombre_invalido: "Escribe un nombre de 1 a 14 letras.",
  ya_tiene_nombre: "Ya tiene nombre: no se puede cambiar.",
};

/**
 * Las leyendas al adoptar, en una ventanita encima de la tienda. Mientras haya una mascota sin
 * nombre, lo primero es nombrarla (no se puede saltar).
 */
export function htmlLeyenda(): string {
  const sinNombre = abierta || leyenda ? porNombrar() : undefined;
  if (sinNombre) {
    const raza = MASCOTAS_ARCADE.find((x) => x.id === sinNombre.raza);
    const espera = enviando === "nombre" ? " disabled" : "";
    return `<div class="ar-leyenda-fondo"><div class="ar-leyenda primera" role="dialog" aria-modal="true">
      <img src="/mascotas/${sinNombre.raza}.webp" alt="" width="160" height="160">
      <p class="ar-leyenda-titulo">¡Adoptaste un <b>${escapar(raza?.nombre ?? "")}</b>!</p>
      <p>Ponle nombre. Ya no se podrá cambiar.</p>
      <input class="ar-leyenda-nombre" id="ar-nombre-mascota" maxlength="14" autocomplete="off" placeholder="Su nombre" value="${escapar(nombreEscrito)}"${espera}>
      ${errorNombre ? `<p class="ar-leyenda-error">${escapar(errorNombre)}</p>` : ""}
      <button type="button" class="jd-boton" data-tienda-ar="adoptar" data-mascota="${sinNombre.id}"${espera}>${enviando === "nombre" ? "…" : "Adoptar"}</button>
    </div></div>`;
  }
  const m = revelada ? cartera?.mascotas?.find((x) => x.id === revelada) : undefined;
  if (!leyenda || !m) return "";
  if (leyenda === 3) {
    const ocupado = enviando === "acompanar" ? " disabled" : "";
    return `<div class="ar-leyenda-fondo"><div class="ar-leyenda primera" role="dialog" aria-modal="true" aria-label="Acompañarte en tus entrenamientos">
      <img src="/mascotas/${m.raza}.webp" alt="" width="160" height="160">
      <p class="ar-leyenda-titulo">¿Quieres que <b>${escapar(m.nombre ?? "")}</b> te acompañe en tus entrenamientos?</p>
      <p>Pasea por las orillas de la pantalla mientras usas la app. Puedes cambiarlo cuando quieras en la sección Mascotas de la tienda.</p>
      <button type="button" class="jd-boton" data-tienda-ar="acompanar-si" data-mascota="${m.id}"${ocupado}>${enviando === "acompanar" ? "…" : "Sí, que me acompañe"}</button>
      <button type="button" class="ar-leyenda-no" data-tienda-ar="acompanar-no"${ocupado}>Ahora no</button>
    </div></div>`;
  }
  const poder = PODERES[m.raza];
  const r = cartera?.rachaPoderes ?? 0;
  const cuerpo = leyenda === 1
    ? `<img src="/mascotas/${m.raza}.webp" alt="" width="160" height="160">
       <p class="ar-leyenda-titulo"><b>${escapar(m.nombre ?? "")}</b> ya es tuyo</p>
       ${poder ? `<p class="ar-leyenda-poder">Su poder: <b>${escapar(poder.nombre)}</b></p><p>${escapar(poder.texto)}</p>` : ""}
       <button type="button" class="jd-boton" data-tienda-ar="leyenda-siguiente">Siguiente</button>`
    : `<p class="ar-leyenda-titulo">Cómo se activa su poder</p>
       <ul class="ar-leyenda-lista">
         <li>Funciona si es tu líder: te pueden acompañar hasta 3, pero solo cuenta el poder de una.</li>
         <li>Necesitas <b>3 asistencias seguidas</b> al gym, sin faltar.</li>
         <li>Si faltas, la cuenta vuelve a empezar. Si revives la falta con un comodín o con la ruleta, no se rompe.</li>
         <li>Las faltas que justifica tu entrenador y los fines de semana no la rompen.</li>
         <li>Mientras no tengas la racha, tu mascota se pone triste y su poder se apaga.</li>
       </ul>
       <p class="ar-leyenda-llevas">${r >= RACHA_MINIMA_PODER ? `Llevas ${r}: su poder ya puede funcionar.` : `Llevas ${r} de ${RACHA_MINIMA_PODER}.`}</p>
       <button type="button" class="jd-boton" data-tienda-ar="leyenda-cerrar">Entendido</button>`;
  return `<div class="ar-leyenda-fondo"><div class="ar-leyenda${leyenda === 1 ? " primera" : ""}" role="dialog" aria-modal="true">${cuerpo}</div></div>`;
}

/** Nombrar a la recién adoptada; al quedar, siguen las leyendas de su poder y de la racha. */
async function adoptar(api: ApiTienda, id: string): Promise<void> {
  const nombre = (document.querySelector<HTMLInputElement>("#ar-nombre-mascota")?.value ?? nombreEscrito).trim();
  nombreEscrito = nombre;
  if (!nombre) { errorNombre = MENSAJES_NOMBRE.nombre_invalido!; api.repintar(); return; }
  enviando = "nombre"; errorNombre = null;
  api.repintar();
  try {
    cartera = await api.nombrarMascota(id, nombre);
    // Recién nombrada: primero se le pregunta si quiere que la acompañe en sus entrenamientos (si ya
    // le acompañan 3, no hay lugar y se salta a las leyendas).
    revelada = id; leyenda = manadaDe(cartera).length >= MAX_MANADA ? 1 : 3; nombreEscrito = "";
  } catch (e) {
    const m = (e as { message?: string }).message ?? "";
    errorNombre = MENSAJES_NOMBRE[m] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
  } finally {
    enviando = null;
    api.repintar();
  }
}

/** "Sí, que me acompañe": entra a la manada y sale caminando en la app; después siguen las leyendas. */
async function acompanarAlAdoptar(api: ApiTienda, id: string): Promise<void> {
  enviando = "acompanar"; aviso = null;
  api.repintar();
  try {
    cartera = await api.acompanarMascota(id, true);
    api.alPonerMascota(manadaDe(cartera));
    companeroTriste(!poderActivo(cartera));
  } catch (e) {
    const m = (e as { message?: string }).message ?? "";
    aviso = MENSAJES[m] ?? "No se pudo. Puedes activarlo después en la sección Mascotas.";
  }
  enviando = null;
  revelada = id; leyenda = 1;
  api.repintar();
}

export function tarjetaAspecto(c: CarteraArcade, a: FichaAspecto): string {
  const tiene = (c.aspectos ?? []).includes(a.id);
  // Un cuchillo de jefe bloqueado solo se ve como silueta: no se puede ver, probar ni comprar.
  if (a.soloJefe && !tiene) {
    const jefe = escapar(jefeDe(a.soloJefe)?.nombre ?? "Hit It");
    return `<div class="ar-asp-card bloqueado">
    <span class="ar-asp-preview silueta">${svgAspecto(a.id)}</span>
    <span class="ar-asp-info"><b>Cuchillo bloqueado</b><small>Se desbloquea derrotando al jefe ${jefe}.</small></span>
  </div>`;
  }
  const puesto = c.aspectoPuesto?.[a.ranura] === a.id;
  const accion = puesto
    ? `<button type="button" class="ar-tienda-accion puesto" data-tienda-ar="poner-aspecto" data-ranura="${a.ranura}" data-aspecto="" ${enviando !== null ? "disabled" : ""}>${enviando === `p:${a.ranura}` ? "…" : "En uso · Quitar"}</button>`
    : tiene
      ? `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner-aspecto" data-ranura="${a.ranura}" data-aspecto="${a.id}" ${enviando !== null ? "disabled" : ""}>${enviando === `p:${a.id}` ? "…" : "Usar"}</button>`
      : a.soloJefe
        ? `<span class="ar-tienda-accion" aria-disabled="true">Jefe: ${escapar(jefeDe(a.soloJefe)?.nombre ?? "Hit It")}</span>`
        : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar-aspecto" data-aspecto="${a.id}" ${enviando !== null ? "disabled" : ""}${faltaPara(c.monedas, a.precio)}>${enviando === a.id ? "…" : etiquetaPrecio(a.precio)}</button>`;
  return `<div class="ar-asp-card">
    <span class="ar-asp-preview">${svgAspecto(a.id)}</span>
    <span class="ar-asp-info"><b>${escapar(a.nombre)}</b><small>${escapar(a.desc)}</small></span>
    <div class="ar-asp-acciones">${accion}${a.ranura === "cuchillo" ? "" : `<button type="button" class="ar-asp-ver" data-tienda-ar="ver-aspecto" data-aspecto="${a.id}">👁️ Ver</button>`}</div>
  </div>`;
}

function seccionAspectos(c: CarteraArcade, sec: "discos" | "fitbird" | "jumper" | "correle" | "turboshake" | "cuchillos"): string {
  if (sec === "cuchillos") {
    return `<p class="ar-tienda-nota">Cuchillos para Hit It. El azul viene de serie. Los demás son de los jefes: se desbloquean al derrotarlos por primera vez.</p>${ASPECTOS.filter((a) => a.ranura === "cuchillo" && !(a.retirado && !(c.aspectos ?? []).includes(a.id))).map((a) => tarjetaAspecto(c, a)).join("")}`;
  }
  if (sec === "turboshake") {
    const pers = ASPECTOS.filter((a) => a.ranura === "turboshake" && !a.temporada).map((a) => tarjetaAspecto(c, a)).join("");
    const estelas = ASPECTOS.filter((a) => a.ranura === "estela" && !a.temporada).map((a) => tarjetaAspecto(c, a)).join("");
    return `<p class="ar-tienda-nota">Personaliza tu termo y la estela que deja en Turbo Shake. Toca 👁️ Ver para probar cómo luce.</p>
      <p class="ar-asp-subtitulo">Personajes</p>${pers}
      <p class="ar-asp-subtitulo">Estelas del propulsor</p>${estelas}`;
  }
  const notas: Record<"discos" | "fitbird" | "jumper" | "correle", string> = {
    discos: "Estilos para los discos que apilas en Torre de discos.",
    fitbird: "Alas y estilos para la kettlebell en Fit Bird.",
    jumper: "Personajes completos para saltar en Jumper.",
    correle: "Corredores completos para el pasillo 3D de Correle pa.",
  };
  return `<p class="ar-tienda-nota">${notas[sec]}</p>${ASPECTOS.filter((a) => a.ranura === sec && !a.temporada).map((a) => tarjetaAspecto(c, a)).join("")}`;
}

function seccionNavidad(c: CarteraArcade, nombre: string): string {
  const quien = nombre.trim() || "Tu nombre";
  const banners = BANNERS_NAVIDAD.map((id) => {
    const tiene = c.banners.includes(id);
    const puesto = c.banner === id;
    const boton = tiene
      ? botonPoner(id, puesto)
      : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar" data-banner="${id}" ${enviando !== null ? "disabled" : ""}${faltaPara(c.monedas, PRECIO_BANNER)}>${enviando === id ? "…" : etiquetaPrecio(PRECIO_BANNER)}</button>`;
    return item(id, quien, boton, puesto ? " puesto" : "");
  }).join("");
  const aspectos = ASPECTOS.filter((a) => a.temporada === "navidad").map((a) => tarjetaAspecto(c, a)).join("");
  return `
    <div class="ar-navidad-banner">
      <div><b>🎄 Temporada de Navidad</b><small>Edición limitada de fin de año</small></div>
      <span class="ar-navidad-timer">⏳ ${faltaNavidad()}</span>
    </div>
    <p class="ar-asp-subtitulo">Mascota navideña</p>
    ${renoNavidad(c)}
    <p class="ar-asp-subtitulo">Banners navideños</p>
    ${banners}
    <p class="ar-asp-subtitulo">Aspectos navideños</p>
    ${aspectos}`;
}

function htmlVistaPrevia(): string {
  const v = vistaPrevia;
  if (!v) return "";
  return `<div class="ar-asp-modal" data-tienda-ar="cerrar-ver" role="dialog" aria-modal="true" aria-label="Vista previa">
    <div class="ar-asp-modal-caja">
      <h3>${escapar(v.nombre)}</h3>
      <p>${escapar(v.desc)}</p>
      <div class="ar-asp-escena"><canvas id="ar-asp-canvas"></canvas></div>
      <button type="button" class="jd-boton" data-tienda-ar="cerrar-ver">Cerrar</button>
    </div>
  </div>`;
}

function contenido(nombre: string): string {
  const c = cartera;
  if (!c) {
    return `<p class="ar-tienda-nota">${fallo ? "No se pudo cargar la tienda." : "Cargando…"}</p>
      ${fallo ? `<button type="button" class="jd-boton" data-tienda-ar="reintentar">Reintentar</button>` : ""}`;
  }
  const cuerpo = seccion === "navidad" ? seccionNavidad(c, nombre)
    : seccion === "mascotas" ? seccionMascotas(c)
      : seccion === "otros" ? seccionOtros(c)
        : seccion === "banners" ? seccionBanners(c, nombre)
          : seccionAspectos(c, seccion);
  return `${aviso ? `<p class="ar-tienda-aviso">${escapar(aviso)}</p>` : ""}${cuerpo}`;
}

const FLECHA = `<svg class="trazo" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;

/**
 * Si [selector] ya está en la pantalla. La tienda entra deslizándose solo al abrirse: al cambiar
 * de pestaña se repinta la página entera y, sin esto, volvía a entrar como si se hubiera salido
 * al Arcade (entrenador, 2026-12-06).
 */
export function yaSeVe(selector: string): boolean {
  return typeof document !== "undefined" && document.querySelector(selector) !== null;
}

/**
 * Las monedas, la barra de la izquierda con la tienda (y [otros] botones, como el de Robos) y,
 * si está abierta, la tienda a pantalla completa.
 */
/** El nombre con que se pintó la tienda por última vez (para el banner nuevo al abrir el cofre). */
let nombreVisto = "";

export function htmlTiendaArcade(nombre: string, otros = "", antes = ""): string {
  nombreVisto = nombre;
  const monedas = monedasParaMostrar(cartera?.monedas);
  return `
    <button type="button" class="ar-monedas" data-tienda-ar="monedas" aria-label="Mis monedas">${MONEDA} <b>${monedas}</b></button>
    <nav class="ar-barra" aria-label="Misiones, Tienda y Robos">
      ${antes}
      <button type="button" class="ar-barra-boton ar-tienda-boton" data-tienda-ar="abrir" aria-label="Tienda">${ICONO_TIENDA}<small>TIENDA</small></button>
      ${otros}
    </nav>
    ${htmlBienvenida() || htmlCofre()}
    ${htmlHojaMonedas()}
    ${abierta ? `
      <section class="ar-tienda${yaSeVe("#contenido .ar-tienda") ? " quieta" : ""}" role="dialog" aria-modal="true" aria-label="Tienda">
        <div class="ar-tienda-marco">
          <header class="ar-tienda-cabeza">
            <button type="button" class="jd-esquina ar-tienda-cerrar" data-tienda-ar="cerrar" aria-label="Regresar al Arcade">${FLECHA}</button>
            <h2 class="ar-tienda-titulo">Tienda</h2>
            <span class="ar-tienda-saldo" aria-label="Mis monedas">${MONEDA} <b>${monedas}</b></span>
          </header>
          <nav class="ar-tienda-secciones" aria-label="Secciones de la tienda">${SECCIONES.filter((x) => x.id !== "navidad" || temporadaNavidadActiva()).map((x) =>
            `<button type="button" class="ar-tienda-seccion${x.id === seccion ? " activa" : ""}" data-tienda-ar="seccion" data-seccion="${x.id}" aria-pressed="${x.id === seccion}"><span class="espacio-cuadro">${x.icono}</span><small>${x.titulo}</small></button>`).join("")}</nav>
          <div class="ar-tienda-lista">${contenido(nombre)}</div>
        </div>
        ${htmlLeyenda()}
        ${htmlCompra(nombre)}
        ${htmlVistaPrevia()}
      </section>` : ""}`;
}

/** Si toca mostrar la bienvenida: el regalo sigue en el cofre sin abrir. */
export function hayBienvenida(): boolean {
  return faseCofre === "cerrado" && !!cartera?.cofre?.some((p) => p.id === ID_BIENVENIDA);
}

const PANTALLAS_BIENVENIDA = [
  `<h3>Bienvenido al Arcade</h3>
   <p>Entrena, juega y gana monedas. Aquí se gastan, se apuestan y se roban.</p>`,
  `<h3>Cómo ganar monedas</h3>
   <div class="ar-bv-tabla">
     <span>Entrenamiento<b>+1</b></span><span>Semana sin faltas<b>+3</b></span>
     <span>Mes sin faltas<b>+20</b></span><span>Campeón semanal<b>+10</b></span>
   </div>
   <p class="chico">También puedes encontrar <b>monedas</b> y <b>vidas extra</b> tiradas aleatoriamente mientras juegas en el Arcade.</p>`,
  `<h3>Campeones semanales</h3>
   <p>Cada juego tiene su tabla de la semana. Quienes queden arriba ganan premio:</p>
   <div class="ar-bv-tabla">
     <span>1º lugar<b>+10</b></span><span>2º lugar<b>+6</b></span>
     <span>3º lugar<b>+3</b></span><span>4º y 5º<b>1 vida extra</b></span>
   </div>
   <p class="chico">Cada lunes la tabla se reinicia y todos empiezan de cero. Tus récords de siempre se quedan en Récords.</p>`,
  `<h3>En qué gastarlas</h3>
   <p><b>Banners</b> para presumir en los marcadores, <b>mascotas</b> con poderes que te acompañan, <b>vidas extra</b> para seguir jugando y <b>comodines</b> para salvar tu racha.</p>`,
  `<h3>Robos</h3>
   <p>Paga para intentar robarle algo a otra persona: 50% de que te salga. Nadie sabrá que fuiste tú.</p>
   <p>Si te roban, puedes mandarle un mensaje u ofrecer un rescate.</p>`,
];

/** La bienvenida en 5 pantallas (propuesta B, más la de campeones semanales); la última abre el cofre. */
export function htmlBienvenida(): string {
  if (!hayBienvenida()) return "";
  const n = PANTALLAS_BIENVENIDA.length;
  const paso = Math.min(Math.max(1, pasoBienvenida), n);
  const regalo = cartera?.cofre?.find((p) => p.id === ID_BIENVENIDA)?.monedas ?? 10;
  const puntos = Array.from({ length: n }, (_, i) => `<i class="${i + 1 === paso ? "activo" : ""}"></i>`).join("");
  return `
    <div class="ar-cofre-fondo" role="dialog" aria-modal="true" aria-label="Bienvenida al Arcade">
      <div class="ar-bienvenida${yaSeVe("#contenido .ar-bienvenida") ? " quieta" : ""}">
        <p class="ar-bv-paso">${paso} DE ${n}</p>
        <div class="ar-bv-cuerpo">${PANTALLAS_BIENVENIDA[paso - 1]}</div>
        <div class="ar-bv-puntos" aria-hidden="true">${puntos}</div>
        <div class="ar-bv-botones">
          ${paso > 1 ? `<button type="button" class="jd-boton secundario" data-tienda-ar="bv-atras">Atrás</button>` : ""}
          ${paso < n
            ? `<button type="button" class="jd-boton" data-tienda-ar="bv-siguiente">Siguiente</button>`
            : `<button type="button" class="jd-boton" data-tienda-ar="abrir-cofre">Abrir mi regalo de ${regalo} monedas</button>`}
        </div>
      </div>
    </div>`;
}

/** GEMELO de lo que paga el servidor (`functions/src/cofre.ts` y `semanaArcade.ts`). */
const CONSEGUIR: readonly [string, string][] = [
  ["Cada entrenamiento", "+1"],
  ["Semana sin faltas", "+3"],
  ["Mes sin faltas", "+20"],
  ["1º de la semana en un juego", "+10"],
  ["2º de la semana", "+6"],
  ["3º de la semana", "+3"],
  ["4º y 5º de la semana", "1 vida"],
];

/**
 * Arriba de "Tus monedas": quienes ya te dieron, con su mensaje y su "¡Gracias!" (una vez). Lo que
 * te piden ya no sale aquí: se responde en el pop-up (`pedidoPopup.ts`, entrenador, 2026-12-08).
 */
function htmlTarjetasPedidos(): string {
  const ocupado = ocupadoHoja ? " disabled" : "";
  return (pedidos?.mios ?? []).filter((p) => p.estado === "dado" && !p.gracias).map((p) => `
    <div class="ar-mn-pedido dio"><p><b>${escapar(p.nombre)}</b> te dio ${p.dadas}${p.mensaje ? `<small class="ar-mn-mensaje">«${escapar(p.mensaje)}»</small>` : ""}</p>
      <button type="button" class="ar-mn-boton si" data-tienda-ar="gracias" data-para="${escapar(p.para)}"${ocupado}>¡Gracias!</button></div>`).join("");
}

/** La vista Pedir: a quién, cuántas (de 1 a 50) y Pedir. */
function htmlPedir(): string {
  const falta = pedir.falta ? `<p class="ar-mn-falta">Te faltan ${pedir.falta} ${pedir.falta === 1 ? "moneda" : "monedas"}</p>` : "";
  const lista = pedir.jugadores === null ? `<p class="ar-mn-pronto">Cargando…</p>`
    : pedir.jugadores.length === 0 ? `<p class="ar-mn-pronto">Todavía no hay nadie más en el Arcade</p>`
      : `<div class="ar-mn-jugadores">${pedir.jugadores.map((j) => `<button type="button" class="ar-mn-jugador${pedir.para === j.id ? " elegido" : ""}" data-tienda-ar="pedir-para" data-para="${escapar(j.id)}">
          <span>${escapar(j.nombre)}</span><span class="ar-mn-jugador-monedas">${MONEDA} <b>${j.monedas}</b></span></button>`).join("")}</div>`;
  const esperando = !!pedir.para && (pedidos?.mios ?? []).some((p) => p.para === pedir.para && p.estado === "pendiente");
  const puede = !!pedir.para && !esperando && !ocupadoHoja;
  return `${falta}
    <p class="ar-mn-titulo">¿A QUIÉN?</p>${lista}
    <p class="ar-mn-titulo">¿CUÁNTAS?</p>
    <div class="ar-mn-cuantas grande">
      <button type="button" data-tienda-ar="pedir-menos"${pedir.cuantas <= 1 ? " disabled" : ""} aria-label="Menos">−</button>
      <b>${pedir.cuantas}</b>
      <button type="button" data-tienda-ar="pedir-mas"${pedir.cuantas >= TOPE_PEDIDO ? " disabled" : ""} aria-label="Más">+</button>
    </div>
    <input class="pp-mensaje" type="text" data-pedir-mensaje maxlength="80" placeholder="Mensaje (opcional)" value="${escapar(pedir.mensaje ?? "")}" aria-label="Mensaje para quien le pides">
    ${esperando ? `<p class="ar-mn-nota">Ya le pediste, espera su respuesta.</p>` : `<p class="ar-mn-nota">Puedes pedir hasta ${TOPE_PEDIDO}. Si no te responde en 48 horas, se cancela.</p>`}
    <button type="button" class="ar-mn-boton si ar-mn-enviar" data-tienda-ar="pedir-enviar"${puede ? "" : " disabled"}>Pedir</button>`;
}

/** La hoja de las monedas: lo que te piden, saldo, Conseguir más, Pedir monedas, $$$ e historial. */
export function htmlHojaMonedas(): string {
  if (!hojaMonedas) return "";
  // Solo el primer pintado tras abrirla lleva la animación de subir.
  const entra = animarHoja;
  animarHoja = false;
  const monedas = monedasParaMostrar(cartera?.monedas);
  const inicio = hojaMonedas === "inicio";
  const aviso = avisoHoja ? `<p class="ar-mn-aviso" role="status">${escapar(avisoHoja)}</p>` : "";
  const cuerpo = inicio
    ? `${aviso}${htmlTarjetasPedidos()}<div class="ar-mn-saldo"><i class="ar-mn-moneda" aria-hidden="true"></i><div>
         <p class="ar-mn-cifra">${monedas} <small>monedas</small></p>
         <p class="ar-mn-que">Se ganan entrenando y jugando. Se gastan en la Tienda y en Robos.</p></div></div>
       <div class="ar-mn-botones">
         <button type="button" class="ar-mn-boton si" data-tienda-ar="mn-conseguir">Conseguir más</button>
         <button type="button" class="ar-mn-boton" data-tienda-ar="mn-pedir">Pedir monedas</button>
         <button type="button" class="ar-mn-boton dinero" data-tienda-ar="mn-chiste">$$$</button>
       </div>
       ${chisteMonedas ? `<p class="ar-mn-chiste" role="status">En esta aplicación no somos vendidos. Si deseas más monedas, consíguelas por tus propios medios...</p>` : ""}
       <p class="ar-mn-titulo">HISTORIAL</p>
       ${htmlHistorial()}`
    : hojaMonedas === "pedir" ? `${aviso}${htmlPedir()}`
    : `<div class="ar-mn-tabla">${CONSEGUIR.map(([q, c]) => `<div><span>${q}</span><b>${c}</b></div>`).join("")}</div>
       <p class="ar-mn-nota">Las faltas que revives con un comodín o con la ruleta no rompen tus bonos. Los premios llegan a tu cofre.</p>`;
  const titulo = inicio ? "Tus monedas" : hojaMonedas === "pedir" ? "Pedir monedas" : "Conseguir más";
  return `
    <div class="ar-mn-fondo" data-tienda-ar="mn-cerrar">
      <section class="ar-mn-hoja${entra ? " entra" : ""}" role="dialog" aria-modal="true" aria-label="Mis monedas">
        <header><h3>${titulo}</h3>
          <button type="button" class="ar-mn-cerrar" data-tienda-ar="${inicio ? "mn-cerrar" : "mn-inicio"}" aria-label="${inicio ? "Cerrar" : "Regresar"}">${inicio ? "✕" : "‹"}</button></header>
        ${cuerpo}
      </section>
    </div>`;
}

/** El cofre dibujado (sin emoji): cerrado o abierto. */
export function dibujoCofre(abierto: boolean): string {
  const tapa = abierto
    ? `<path d="M22 54 Q30 4 82 10 Q128 18 132 50 Z" fill="#a85a22" stroke="#3a1c06" stroke-width="4" transform="rotate(-24 22 54)"/><ellipse cx="75" cy="60" rx="50" ry="10" fill="#ffe58a"/>`
    : `<path d="M18 58 Q18 20 75 20 Q132 20 132 58 Z" fill="#a85a22" stroke="#3a1c06" stroke-width="4"/>`;
  return `<svg class="ar-cofre-dibujo" viewBox="0 0 150 130" aria-hidden="true">
    <rect x="18" y="58" width="114" height="62" rx="8" fill="#8a4a1c" stroke="#3a1c06" stroke-width="4"/>${tapa}
    <rect x="14" y="54" width="122" height="12" rx="4" fill="#ffd45c" stroke="#3a1c06" stroke-width="3"/>
    ${abierto ? "" : `<rect x="62" y="50" width="26" height="34" rx="5" fill="#ffd45c" stroke="#3a1c06" stroke-width="3"/><circle cx="75" cy="66" r="4" fill="#3a1c06"/><rect x="30" y="26" width="10" height="94" fill="#ffd45c" opacity=".85"/><rect x="110" y="26" width="10" height="94" fill="#ffd45c" opacity=".85"/>`}
  </svg>`;
}

/** Los renglones del cofre: los entrenamientos van juntos en uno. */
export function renglonesCofre(premios: readonly PremioCofre[]): { texto: string; monedas: number; vidas: number; extra: string }[] {
  const entrenos = premios.filter((p) => p.tipo === "entreno");
  const otros = premios.filter((p) => p.tipo !== "entreno").map((p) => ({ texto: p.texto, monedas: p.monedas, vidas: p.vidas, extra: extrasDe(p) }));
  if (entrenos.length) otros.push({ texto: entrenos.length === 1 ? "1 entrenamiento" : `${entrenos.length} entrenamientos`, monedas: entrenos.reduce((s, p) => s + p.monedas, 0), vidas: 0, extra: "" });
  return otros;
}

/** Los comodines y banners de un premio de jefe, en una frase corta. */
function extrasDe(p: PremioCofre): string {
  const partes: string[] = [];
  if (p.comodines) partes.push(p.comodines === 1 ? "+1 comodín" : `+${p.comodines} comodines`);
  if (p.banners) partes.push(p.bannersDados ? (p.bannersDados.length ? (p.bannersDados.length === 1 ? "+1 banner nuevo" : `+${p.bannersDados.length} banners nuevos`) : "") : (p.banners === 1 ? "+1 banner" : `+${p.banners} banners`));
  return partes.join(" ");
}

export function totalCofre(premios: readonly PremioCofre[]): string {
  const m = premios.reduce((s, p) => s + p.monedas, 0), v = premios.reduce((s, p) => s + p.vidas, 0);
  const c = premios.reduce((s, p) => s + (p.comodines ?? 0), 0), b = premios.reduce((s, p) => s + (p.bannersDados ? p.bannersDados.length : p.banners ?? 0), 0);
  const partes = [m ? `<b>+${m} ${m === 1 ? "moneda" : "monedas"}</b>` : "", v ? `<b class="vida">+${v} ${v === 1 ? "vida" : "vidas"}</b>` : "", c ? `<b>+${c} ${c === 1 ? "comodín" : "comodines"}</b>` : "", b ? `<b>+${b} ${b === 1 ? "banner" : "banners"}</b>` : ""].filter(Boolean);
  return partes.join(" y ");
}

/** La ventana del cofre, si hay premios por abrir (o se acaba de abrir). */
export function htmlCofre(): string {
  // Los cofres de jefe de Hit It se abren dentro del juego, no aquí.
  const premios = faseCofre === "abierto" ? cofreAbierto : (cartera?.cofre ?? []).filter((p) => p.tipo !== "jefe");
  if (!premios.length) return "";
  const abierto = faseCofre === "abierto";
  const lista = renglonesCofre(premios).map((r) =>
    `<li><span>${escapar(r.texto)}</span><b class="${r.vidas && !r.monedas ? "vida" : ""}">${r.monedas ? `+${r.monedas}` : ""}${r.vidas ? `${r.monedas ? " " : ""}+${r.vidas} ${r.vidas === 1 ? "vida" : "vidas"}` : ""}${r.extra ? `${r.monedas || r.vidas ? " " : ""}${escapar(r.extra)}` : ""}</b></li>`).join("");
  const monedas = abierto ? Array.from({ length: 12 }, (_, i) => `<i class="ar-cofre-moneda" style="--i:${i}"></i>`).join("") : "";
  return `
    <div class="ar-cofre-fondo${abierto ? " abierto" : ""}" role="dialog" aria-modal="true" aria-label="Premios">
      <div class="ar-cofre${yaSeVe("#contenido .ar-cofre") ? " quieto" : ""}">
        <div class="ar-cofre-rayos" aria-hidden="true"></div>
        ${dibujoCofre(abierto)}${monedas}
        <h3>${abierto ? "¡Cobrado!" : "¡Tienes premios!"}</h3>
        <ul class="ar-cofre-lista">${lista}</ul>
        <p class="ar-cofre-total">Total ${totalCofre(premios)}</p>
        ${errorCofre ? `<p class="ar-leyenda-error">No se pudo abrir. Revisa tu conexión e intenta otra vez.</p>` : ""}
        ${abierto
          ? `<button type="button" class="jd-boton" data-tienda-ar="cofre-listo">¡Listo!</button>`
          : `<button type="button" class="jd-boton" data-tienda-ar="abrir-cofre"${faseCofre === "abriendo" ? " disabled" : ""}>${faseCofre === "abriendo" ? "…" : "Abrir cofre"}</button>`}
      </div>
    </div>`;
}

async function abrirElCofre(api: ApiTienda): Promise<void> {
  if (faseCofre !== "cerrado") return;
  faseCofre = "abriendo"; errorCofre = false;
  api.repintar();
  try {
    const c = await api.abrirCofre();
    cofreAbierto = c.abiertos ?? cartera?.cofre ?? [];
    cartera = { ...c, cofre: [] };
    faseCofre = "abierto";
    // Igual que el cofre de jefe de Hit It: al abrirse, cada premio con su celebración a pantalla completa.
    const abiertos = cofreAbierto;
    setTimeout(() => mostrarPremiosCofre(abiertos, nombreVisto), 600);
  } catch {
    faseCofre = "cerrado"; errorCofre = true;
  }
  api.repintar();
}

let listaScroll = 0;

function cargar(api: ApiTienda): void {
  if (cargando) return;
  cargando = true;
  fallo = false;
  cargadaEn = Date.now();
  api.cargar().then(
    (c) => { cartera = c; guardarAspectosLocal(c.aspectoPuesto); cargarPedidos(api); },
    () => { fallo = true; },
  ).finally(() => { cargando = false; api.repintar(); });
}

const MENSAJES: Record<string, string> = {
  sin_monedas: "No te alcanzan las monedas.",
  ya_lo_tienes: "Ese ya lo tienes.",
  no_lo_tienes: "Primero tienes que comprarlo.",
  solo_administrador: "Ese banner es solo del administrador.",
  ya_las_tienes: "Ya tienes todas las razas de esa caja.",
  temporada_terminada: "La temporada de Navidad ya terminó.",
  sin_nombre: "Primero ponle nombre.",
  manada_llena: "Ya te acompañan 3. Guarda una primero."
};

async function hacer(api: ApiTienda, banner: string, accion: () => Promise<CarteraArcade>, poner: boolean | "mascota", comprado: Compra | null = null): Promise<void> {
  enviando = banner || "ninguno";
  aviso = null;
  api.repintar();
  try {
    cartera = await accion();
    guardarAspectosLocal(cartera.aspectoPuesto);
    revelada = cartera.nueva ?? null;
    // Recién adoptada: primero el nombre (lo pide `htmlLeyenda` mientras no tenga), luego su poder.
    if (revelada) { leyenda = 1; nombreEscrito = ""; errorNombre = null; }
    if (cartera.gratis) aviso = "Tu Golden te regaló esta compra.";
    if (comprado) {
      compra = comprado;
      if (compraTimer) clearTimeout(compraTimer);
      compraTimer = setTimeout(() => { compraTimer = null; if (compra === comprado) { compra = null; api.repintar(); } }, MS_POPUP_COMPRA);
    }
    if (poner === "mascota") { api.alPonerMascota(manadaDe(cartera)); companeroTriste(!poderActivo(cartera)); }
    else if (poner) api.alPonerBanner(cartera.banner);
  } catch (e) {
    const m = (e as { message?: string }).message ?? "";
    aviso = MENSAJES[m] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
  }
  enviando = null;
  api.repintar();
}

let apiActual: ApiTienda | null = null;

/**
 * La última copia del historial, guardada en el teléfono por cuenta (entrenador, 2026-12-08: "que
 * no se quede cargando, que guarde en caché la última copia y la muestre hasta que se recargue").
 */
const llaveHistorial = (cuenta: string) => `osfit:historial-monedas:${cuenta}`;

function historialGuardado(cuenta: string | undefined): MovimientoMonedas[] | null {
  if (!cuenta) return null;
  try {
    const m = JSON.parse(globalThis.localStorage?.getItem(llaveHistorial(cuenta)) ?? "null") as unknown;
    return Array.isArray(m) ? (m as MovimientoMonedas[]) : null;
  } catch { return null; }
}

function guardarHistorial(cuenta: string | undefined, m: MovimientoMonedas[]): void {
  if (!cuenta) return;
  try { globalThis.localStorage?.setItem(llaveHistorial(cuenta), JSON.stringify(m)); } catch { /* sin espacio o modo privado */ }
}

/**
 * Muestra de inmediato la última copia guardada (o "Cargando…" si nunca hubo) y la cambia por la
 * del servidor cuando llega. Si falla, se queda la copia.
 */
function cargarHistorialCon(api: ApiTienda): void {
  historial = historialGuardado(api.cuenta);
  if (!api.historialMonedas) { historial ??= []; return; }
  api.historialMonedas().then(
    (m) => { historial = m; guardarHistorial(api.cuenta, m); if (hojaMonedas) api.repintar(); },
    () => { historial ??= []; if (hojaMonedas) api.repintar(); },
  );
}

function cargarHistorial(): void {
  if (apiActual) cargarHistorialCon(apiActual);
  else historial ??= [];
}

/** Para las pruebas. */
export const _cargarHistorial = cargarHistorialCon;

const MENSAJES_PEDIR: Record<string, string> = {
  ya_pendiente: "Ya le pediste, espera su respuesta.",
  cantidad_invalida: `Puedes pedir de 1 a ${TOPE_PEDIDO} monedas.`,
  no_pendiente: "Ese pedido ya se respondió o venció.",
  sin_arcade: "Esa persona todavía no entra al Arcade.",
  sin_gracias: "Ya le mandaste tu ¡Gracias!",
};
const mensajePedir = (e: unknown): string => MENSAJES_PEDIR[(e as { message?: string })?.message ?? ""] ?? "No se pudo. Revisa tu conexión e inténtalo otra vez.";

/** Marca el "¡Gracias!" como mandado, en cuanto sale bien. */
export function conGraciasA(p: MisPedidos, para: string): MisPedidos {
  return { ...p, mios: p.mios.map((x) => (x.para === para ? { ...x, gracias: true } : x)) };
}


/** Pide los pedidos: los míos (para "te dio" y saber a quién ya le pedí). */
function cargarPedidos(api: ApiTienda): void {
  if (!api.misPedidos) return;
  api.misPedidos().then((p) => {
    pedidos = p;
    api.repintar();
  }, () => { /* sin conexión: sin pedidos */ });
}

function abrirPedir(api: ApiTienda, falta?: number): void {
  abrirHoja("pedir"); avisoHoja = null;
  pedir = { jugadores: pedir.jugadores, para: pedir.para, cuantas: falta ? Math.min(falta, TOPE_PEDIDO) : pedir.cuantas, ...(falta ? { falta } : {}) };
  api.repintar();
  if (pedir.jugadores === null && api.jugadoresArcade) {
    api.jugadoresArcade().then((j) => { pedir = { ...pedir, jugadores: j }; api.repintar(); }, () => { pedir = { ...pedir, jugadores: [] }; api.repintar(); });
  }
}

async function enviarPedido(api: ApiTienda): Promise<void> {
  if (!pedir.para || !api.pedirMonedas || ocupadoHoja) return;
  const nombre = pedir.jugadores?.find((j) => j.id === pedir.para)?.nombre ?? "";
  ocupadoHoja = true; api.repintar();
  try {
    await api.pedirMonedas(pedir.para, pedir.cuantas, (pedir.mensaje ?? "").trim());
    avisoHoja = `Listo, le pediste ${pedir.cuantas} a ${nombre}. Te avisamos cuando responda.`;
    hojaMonedas = "inicio"; pedir = { ...pedir, falta: undefined, mensaje: "" };
    cargarPedidos(api); cargarHistorial();
  } catch (e) {
    avisoHoja = mensajePedir(e);
  } finally {
    ocupadoHoja = false; api.repintar();
  }
}

async function darGracias(api: ApiTienda, para: string): Promise<void> {
  if (!api.graciasPedido || ocupadoHoja) return;
  ocupadoHoja = true; api.repintar();
  try {
    await api.graciasPedido(para);
    avisoHoja = "Le mandamos tu ¡Gracias!";
    if (pedidos) pedidos = conGraciasA(pedidos, para);
  } catch (e) {
    avisoHoja = mensajePedir(e);
  } finally {
    ocupadoHoja = false; cargarPedidos(api); api.repintar();
  }
}

/**
 * Al dar monedas en el pop-up (`pedidoPopup.ts`): el contador de arriba baja de inmediato, sin
 * esperar a que llegue la cartera del servidor (entrenador, 2026-12-08). Nunca de 0.
 */
export function restarMonedasTienda(n: number): void {
  if (!cartera || !(n > 0)) return;
  cartera = { ...cartera, monedas: Math.max(0, cartera.monedas - n) };
  apiActual?.repintar();
}

/** Para Robos: tras un robo cambian las monedas y lo que tiene; se vuelve a pedir la cartera. */
export function recargarTiendaArcade(): void { if (apiActual) { cargando = false; cargar(apiActual); } }

export function conectarTiendaArcade(api: ApiTienda): void {
  apiActual = api;
  if ((!cartera && !fallo) || (cartera && Date.now() - cargadaEn > RECARGAR_TRAS_MS && faseCofre === "cerrado")) cargar(api);
  const lista = document.querySelector<HTMLElement>(".ar-tienda-lista");
  if (lista) {
    lista.scrollTop = listaScroll;
    lista.addEventListener("scroll", () => { listaScroll = lista.scrollTop; }, { passive: true });
  }
  // El mensaje de Pedir se guarda al escribir: los repintados (cambiar cuántas) no lo borran.
  document.querySelector<HTMLInputElement>("[data-pedir-mensaje]")?.addEventListener("input", (ev) => {
    pedir = { ...pedir, mensaje: (ev.target as HTMLInputElement).value };
  });
  // La hoja de monedas y su lista de a quién pedir se quedan donde iban al repintar.
  const hoja = document.querySelector<HTMLElement>(".ar-mn-hoja");
  if (hoja) {
    hoja.scrollTop = hojaScroll;
    hoja.addEventListener("scroll", () => { hojaScroll = hoja.scrollTop; }, { passive: true });
  }
  const jugadores = document.querySelector<HTMLElement>(".ar-mn-jugadores");
  if (jugadores) {
    jugadores.scrollTop = jugadoresScroll;
    jugadores.addEventListener("scroll", () => { jugadoresScroll = jugadores.scrollTop; }, { passive: true });
  }
  document.querySelectorAll<HTMLElement>("#contenido [data-tienda-ar]").forEach((el) => el.addEventListener("click", (ev) => {
    const que = el.dataset.tiendaAr;
    ev.stopPropagation();
    if (que === "abrir-cofre") { void abrirElCofre(api); return; }
    if (que === "bv-siguiente") { pasoBienvenida += 1; api.repintar(); return; }
    if (que === "bv-atras") { pasoBienvenida = Math.max(1, pasoBienvenida - 1); api.repintar(); return; }
    if (que === "monedas") { abrirHoja("inicio"); chisteMonedas = false; cargarHistorial(); api.repintar(); return; }
    if (que === "mn-cerrar") {
      // El fondo cierra; un toque dentro de la hoja no.
      if (el.classList.contains("ar-mn-fondo") && (ev.target as HTMLElement).closest(".ar-mn-hoja")) return;
      hojaMonedas = null; api.repintar(); return;
    }
    if (que === "mn-inicio") { hojaMonedas = "inicio"; api.repintar(); return; }
    if (que === "mn-conseguir") { hojaMonedas = "conseguir"; chisteMonedas = false; api.repintar(); return; }
    if (que === "mn-chiste") { chisteMonedas = !chisteMonedas; api.repintar(); return; }
    if (que === "mn-pedir") { abrirPedir(api); return; }
    // Un botón de comprar sin saldo: en vez de comprar, a pedir lo que falta.
    if (el.dataset.falta && Number(el.dataset.falta) > 0) { abrirPedir(api, Number(el.dataset.falta)); return; }
    if (que === "pedir-para" && el.dataset.para) { pedir = { ...pedir, para: el.dataset.para }; avisoHoja = null; api.repintar(); return; }
    if (que === "pedir-menos" || que === "pedir-mas") {
      pedir = { ...pedir, cuantas: Math.max(1, Math.min(TOPE_PEDIDO, pedir.cuantas + (que === "pedir-mas" ? 1 : -1))) };
      api.repintar(); return;
    }
    if (que === "pedir-enviar") { void enviarPedido(api); return; }
    if (que === "gracias" && el.dataset.para) { void darGracias(api, el.dataset.para); return; }
    if (que === "cofre-listo") { faseCofre = "cerrado"; cofreAbierto = []; api.repintar(); return; }
    if (que === "abrir") { abierta = true; listaScroll = 0; aviso = null; if (!cartera) cargar(api); api.repintar(); return; }
    if (que === "adoptar" && el.dataset.mascota) { void adoptar(api, el.dataset.mascota); return; }
    if (que === "nombrar" && el.dataset.mascota) { revelada = el.dataset.mascota; leyenda = 1; nombreEscrito = ""; errorNombre = null; api.repintar(); return; }
    if (que === "acompanar-si" && el.dataset.mascota) { void acompanarAlAdoptar(api, el.dataset.mascota); return; }
    if (que === "acompanar-no") { siguienteLeyenda(); api.repintar(); return; }
    if (que === "leyenda-siguiente") { siguienteLeyenda(); api.repintar(); return; }
    if (que === "leyenda-cerrar") { siguienteLeyenda(); api.repintar(); return; }
    if (que === "cerrar") { abierta = false; revelada = null; compra = null; api.repintar(); return; }
    if (que === "seccion") { const id = SECCIONES.find((x) => x.id === el.dataset.seccion)?.id; if (id && id !== seccion) { seccion = id; listaScroll = 0; revelada = null; api.repintar(); } return; }
    if (que === "reintentar") { cargar(api); api.repintar(); return; }
    if (que === "compra-cerrar") { compra = null; if (compraTimer) { clearTimeout(compraTimer); compraTimer = null; } api.repintar(); return; }
    if (que === "comprar-vida") { void hacer(api, "vida", () => api.comprarVida(), false, { tipo: "vida" }); return; }
    if (que === "comprar-comodin") { void hacer(api, "comodin", () => api.comprarComodin(), false, { tipo: "comodin" }); return; }
    const mascota = el.dataset.mascota ?? "", especie = el.dataset.especie ?? "";
    if (que === "comprar-mascota" && especie) { void hacer(api, especie, () => api.comprarMascota(especie), false); return; }
    if (que === "poner-mascota") { void hacer(api, mascota, () => api.ponerMascota(mascota || null), "mascota"); return; }
    if (que === "acompanar-mascota" && mascota) { void hacer(api, mascota, () => api.acompanarMascota(mascota, true), "mascota"); return; }
    if (que === "guardar-mascota" && mascota) { void hacer(api, mascota + ":g", () => api.acompanarMascota(mascota, false), "mascota"); return; }
    const banner = el.dataset.banner ?? "";
    if (que === "comprar" && banner) void hacer(api, banner, () => api.comprar(banner), false, { tipo: "banner", id: banner });
    if (que === "poner") void hacer(api, banner, () => api.poner(banner || null), true);
    if (que === "ver-aspecto") {
      const f = aspectoDe(el.dataset.aspecto);
      if (f) {
        detenerVistaPrevia?.();
        vistaPrevia = f;
        api.repintar();
        const cv = document.querySelector<HTMLCanvasElement>("#ar-asp-canvas");
        if (cv) detenerVistaPrevia = arrancarCanvasVistaPrevia(cv, f.ranura, f.id);
      }
      return;
    }
    if (que === "cerrar-ver") {
      if (el.classList.contains("ar-asp-modal") && (ev.target as HTMLElement).closest(".ar-asp-modal-caja")) return;
      detenerVistaPrevia?.(); detenerVistaPrevia = null;
      vistaPrevia = null; api.repintar(); return;
    }
    if (que === "comprar-aspecto" && api.comprarAspecto) {
      const id = el.dataset.aspecto ?? "";
      if (id) void hacer(api, id, () => api.comprarAspecto!(id), false);
      return;
    }
    if (que === "poner-aspecto" && api.ponerAspecto) {
      const ranura = el.dataset.ranura as RanuraAspecto;
      const asp = el.dataset.aspecto || null;
      if (ranura) void hacer(api, `p:${asp ?? ranura}`, () => api.ponerAspecto!(ranura, asp), false);
      return;
    }
  }));
}
