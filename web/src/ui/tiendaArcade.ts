import type { CarteraArcade } from "../acciones";
import { BANNERS, BANNER_ADMIN, PRECIO_BANNER, claseBanner, selloBanner, zonaBanner } from "./bannersArcade";
import { escapar } from "./tarjetaDia";
import { MASCOTAS_ARCADE, PRECIO_MASCOTA } from "../mascotasArcade";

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
  comprarMascota: (mascota: string) => Promise<CarteraArcade>;
  /** Elegir la que acompaña en la app, o ninguna (null). */
  ponerMascota: (mascota: string | null) => Promise<CarteraArcade>;
  /** Para que la mascota salga (o se vaya) en ese momento. */
  alPonerMascota: (mascota: string | null) => void;
  /** Para que el marcador guardado en el teléfono ya lo traiga. */
  alPonerBanner: (banner: string | null) => void;
  repintar: () => void;
}

let cartera: CarteraArcade | null = null;
let cargando = false;
let fallo = false;
let abierta = false;
let enviando: string | null = null;
let aviso: string | null = null;

/** Para las pruebas. */
export function _ponerTienda(c: CarteraArcade | null, abrir = false, sec: "banners" | "mascotas" = "banners"): void {
  cartera = c; abierta = abrir; enviando = null; aviso = null; fallo = false; cargando = false; seccion = sec;
}

const ICONO_TIENDA = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 22 L14 8 H50 L56 22 Z"/><path d="M8 24 h48 v4 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 Z"/><path d="M12 32 h40 v24 H40 V40 H24 v16 H12 Z"/></svg>`;

/**
 * Las secciones de la tienda (entrenador, 2026-12-03, propuesta D de
 * `docs/propuestas/tienda-arcade.html`): cuadritos dorados con ícono, como los de Mi espacio.
 * Banners y, desde el 2026-12-06, Mascotas (peluches de 3 perros y 3 gatos que acompañan en la app).
 */
const SECCIONES = [
  { id: "banners", titulo: "Banners", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M6.5 12h6M16 12h1.5"/></svg>` },
  { id: "mascotas", titulo: "Mascotas", icono: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="12" cy="16.5" rx="5" ry="4"/><ellipse cx="5.5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="18.5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="9" cy="5.8" rx="2.1" ry="2.7"/><ellipse cx="15" cy="5.8" rx="2.1" ry="2.7"/></svg>` },
] as const;
type IdSeccion = (typeof SECCIONES)[number]["id"];
let seccion: IdSeccion = "banners";

function renglon(id: string | null, nombre: string): string {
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
  const items = BANNERS.map((id) => {
    const tiene = c.banners.includes(id);
    const puesto = c.banner === id;
    const boton = tiene
      ? botonPoner(id, puesto)
      : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar" data-banner="${id}" ${enviando !== null || c.monedas < PRECIO_BANNER ? "disabled" : ""}>${enviando === id ? "…" : `🪙 ${PRECIO_BANNER}`}</button>`;
    return item(id, quien, boton, puesto ? " puesto" : "");
  }).join("");
  return `
    ${item(null, quien, c.banner === null ? botonPoner("", true) : botonPoner("", false, "Quitar"), c.banner === null ? " puesto" : "")}
    ${exclusivo}
    ${items}`;
}

/**
 * Las mascotas: una tarjeta por raza con su foto, para comprarla y elegir cuál te acompaña. Elegirla
 * es el permiso para que salga en la app (camina encima de la barra de abajo); "Que no me acompañe"
 * la quita.
 */
function seccionMascotas(c: CarteraArcade): string {
  const tienes = c.mascotas ?? [], puesta = c.mascota ?? null;
  const ocupado = enviando !== null ? "disabled" : "";
  const tarjetas = MASCOTAS_ARCADE.map((m) => {
    const tiene = tienes.includes(m.id), suya = puesta === m.id;
    const boton = !tiene
      ? `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar-mascota" data-mascota="${m.id}" ${enviando !== null || c.monedas < PRECIO_MASCOTA ? "disabled" : ""}>${enviando === m.id ? "…" : `🪙 ${PRECIO_MASCOTA}`}</button>`
      : suya
        ? `<button type="button" class="ar-tienda-accion puesto" disabled>Te acompaña</button>`
        : `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner-mascota" data-mascota="${m.id}" ${ocupado}>${enviando === m.id ? "…" : "Que me acompañe"}</button>`;
    return `<div class="ar-mascota${suya ? " puesta" : ""}">
      <img src="/mascotas/${m.id}.webp" alt="" loading="lazy" width="160" height="160">
      <b>${escapar(m.nombre)}</b>${boton}</div>`;
  }).join("");
  return `
    <p class="ar-tienda-nota ar-mascotas-nota">La que elijas te acompaña en la app: camina encima de la barra de abajo, se echa a dormir y, si la tocas, se pone feliz.</p>
    <div class="ar-mascotas">${tarjetas}</div>
    ${puesta ? `<button type="button" class="ar-tienda-accion ar-mascota-quitar" data-tienda-ar="poner-mascota" data-mascota="" ${ocupado}>${enviando === "ninguno" ? "…" : "Que no me acompañe"}</button>` : ""}`;
}

function contenido(nombre: string): string {
  const c = cartera;
  if (!c) {
    return `<p class="ar-tienda-nota">${fallo ? "No se pudo cargar la tienda." : "Cargando…"}</p>
      ${fallo ? `<button type="button" class="jd-boton" data-tienda-ar="reintentar">Reintentar</button>` : ""}`;
  }
  return `${aviso ? `<p class="ar-tienda-aviso">${escapar(aviso)}</p>` : ""}${seccion === "mascotas" ? seccionMascotas(c) : seccionBanners(c, nombre)}`;
}

const FLECHA = `<svg class="trazo" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;

/** Las monedas, el cuadrito de la tienda y, si está abierta, la tienda a pantalla completa. */
export function htmlTiendaArcade(nombre: string): string {
  const monedas = cartera ? cartera.monedas : "…";
  return `
    <button type="button" class="ar-monedas${monedasArriba ? " arriba" : ""}" data-tienda-ar="abrir" aria-label="Mis monedas">🪙 <b>${monedas}</b></button>
    <button type="button" class="espacio-cuadro ar-tienda-boton" data-tienda-ar="abrir" aria-label="Tienda">${ICONO_TIENDA}</button>
    ${abierta ? `
      <section class="ar-tienda" role="dialog" aria-modal="true" aria-label="Tienda">
        <div class="ar-tienda-marco">
          <header class="ar-tienda-cabeza">
            <button type="button" class="jd-esquina ar-tienda-cerrar" data-tienda-ar="cerrar" aria-label="Regresar al Arcade">${FLECHA}</button>
            <h2 class="ar-tienda-titulo">Tienda</h2>
            <span class="ar-tienda-saldo" aria-label="Mis monedas">🪙 <b>${monedas}</b></span>
          </header>
          <nav class="ar-tienda-secciones" aria-label="Secciones de la tienda">${SECCIONES.map((x) =>
            `<button type="button" class="ar-tienda-seccion${x.id === seccion ? " activa" : ""}" data-tienda-ar="seccion" data-seccion="${x.id}" aria-pressed="${x.id === seccion}"><span class="espacio-cuadro">${x.icono}</span><small>${x.titulo}</small></button>`).join("")}</nav>
          <div class="ar-tienda-lista">${contenido(nombre)}</div>
        </div>
      </section>` : ""}`;
}

let listaScroll = 0;

function cargar(api: ApiTienda): void {
  if (cargando) return;
  cargando = true;
  fallo = false;
  api.cargar().then(
    (c) => { cartera = c; },
    () => { fallo = true; },
  ).finally(() => { cargando = false; api.repintar(); });
}

const MENSAJES: Record<string, string> = {
  sin_monedas: "No te alcanzan las monedas.",
  ya_lo_tienes: "Ese ya lo tienes.",
  no_lo_tienes: "Primero tienes que comprarlo.",
  solo_administrador: "Ese banner es solo del administrador.",
};

async function hacer(api: ApiTienda, banner: string, accion: () => Promise<CarteraArcade>, poner: boolean | "mascota"): Promise<void> {
  enviando = banner || "ninguno";
  aviso = null;
  api.repintar();
  try {
    cartera = await accion();
    if (poner === "mascota") api.alPonerMascota(cartera.mascota ?? null);
    else if (poner) api.alPonerBanner(cartera.banner);
  } catch (e) {
    const m = (e as { message?: string }).message ?? "";
    aviso = MENSAJES[m] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
  }
  enviando = null;
  api.repintar();
}

/**
 * Las monedas van a la altura del cuadrito de la tienda mientras se ve el letrero ARCADE; al
 * bajar la pantalla y perderlo de vista, suben a donde iba el ☰, y al volver a verlo bajan otra
 * vez, con transición (entrenador, 2026-12-03). Se guarda aquí para que un repintado no las
 * haga brincar.
 */
let monedasArriba = false;
let vigia: IntersectionObserver | null = null;

function vigilarLetrero(): void {
  vigia?.disconnect();
  vigia = null;
  const letrero = document.querySelector<HTMLElement>("#contenido .ar-marquesina b");
  if (!letrero || typeof IntersectionObserver === "undefined") { monedasArriba = false; return; }
  vigia = new IntersectionObserver(([e]) => {
    if (!e) return;
    monedasArriba = !e.isIntersecting;
    document.querySelector<HTMLElement>("#contenido .ar-monedas")?.classList.toggle("arriba", monedasArriba);
  });
  vigia.observe(letrero);
}

export function conectarTiendaArcade(api: ApiTienda): void {
  vigilarLetrero();
  if (!cartera && !fallo) cargar(api);
  const lista = document.querySelector<HTMLElement>(".ar-tienda-lista");
  if (lista) {
    lista.scrollTop = listaScroll;
    lista.addEventListener("scroll", () => { listaScroll = lista.scrollTop; }, { passive: true });
  }
  document.querySelectorAll<HTMLElement>("#contenido [data-tienda-ar]").forEach((el) => el.addEventListener("click", (ev) => {
    const que = el.dataset.tiendaAr;
    ev.stopPropagation();
    if (que === "abrir") { abierta = true; listaScroll = 0; aviso = null; if (!cartera) cargar(api); api.repintar(); return; }
    if (que === "cerrar") { abierta = false; api.repintar(); return; }
    if (que === "seccion") { const id = SECCIONES.find((x) => x.id === el.dataset.seccion)?.id; if (id && id !== seccion) { seccion = id; listaScroll = 0; api.repintar(); } return; }
    if (que === "reintentar") { cargar(api); api.repintar(); return; }
    const mascota = el.dataset.mascota ?? "";
    if (que === "comprar-mascota" && mascota) { void hacer(api, mascota, () => api.comprarMascota(mascota), false); return; }
    if (que === "poner-mascota") { void hacer(api, mascota, () => api.ponerMascota(mascota || null), "mascota"); return; }
    const banner = el.dataset.banner ?? "";
    if (que === "comprar" && banner) void hacer(api, banner, () => api.comprar(banner), false);
    if (que === "poner") void hacer(api, banner, () => api.poner(banner || null), true);
  }));
}
