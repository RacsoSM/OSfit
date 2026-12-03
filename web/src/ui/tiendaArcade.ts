import type { CarteraArcade } from "../acciones";
import { BANNERS, BANNER_ADMIN, NOMBRE_BANNER_ADMIN, PRECIO_BANNER, adornosBanner, claseBanner } from "./bannersArcade";
import { escapar } from "./tarjetaDia";

/**
 * La tienda del Arcade (entrenador, 2026-12-03): el cuadrito dorado debajo de la flecha de
 * regresar (como los de Mi espacio) abre la hoja con los banners para comprar, ponerse o
 * quitarse. Las monedas van arriba a la derecha, donde iba el ☰ (en el Arcade ya no sale).
 * Por ahora solo el administrador la ve; las monedas todavía no se ganan.
 */

export interface ApiTienda {
  cargar: () => Promise<CarteraArcade>;
  comprar: (banner: string) => Promise<CarteraArcade>;
  poner: (banner: string | null) => Promise<CarteraArcade>;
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
export function _ponerTienda(c: CarteraArcade | null, abrir = false): void {
  cartera = c; abierta = abrir; enviando = null; aviso = null; fallo = false; cargando = false;
}

const ICONO_TIENDA = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 22 L14 8 H50 L56 22 Z"/><path d="M8 24 h48 v4 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 a6 6 0 0 1 -12 0 Z"/><path d="M12 32 h40 v24 H40 V40 H24 v16 H12 Z"/></svg>`;

function renglon(id: string | null, nombre: string): string {
  return `<ol class="jd-lista ar-muestra"><li class="i0${claseBanner(id)}">${adornosBanner(id)}<span class="jd-puesto">1</span><span class="jd-nombre">${escapar(nombre)}</span><b>99</b></li></ol>`;
}

function hoja(nombre: string): string {
  const c = cartera;
  if (!c) {
    return `<p class="ar-tienda-nota">${fallo ? "No se pudo cargar la tienda." : "Cargando…"}</p>
      ${fallo ? `<button type="button" class="jd-boton" data-tienda-ar="reintentar">Reintentar</button>` : ""}`;
  }
  const quien = nombre.trim() || "Tu nombre";
  const items = BANNERS.map((b) => {
    const tiene = c.banners.includes(b.id);
    const puesto = c.banner === b.id;
    const ocupado = enviando !== null;
    const boton = puesto
      ? `<button type="button" class="ar-tienda-accion puesto" disabled>En uso</button>`
      : tiene
        ? `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner" data-banner="${b.id}" ${ocupado ? "disabled" : ""}>${enviando === b.id ? "…" : "Usar"}</button>`
        : `<button type="button" class="ar-tienda-accion comprar" data-tienda-ar="comprar" data-banner="${b.id}" ${ocupado || c.monedas < PRECIO_BANNER ? "disabled" : ""}>${enviando === b.id ? "…" : `🪙 ${PRECIO_BANNER}`}</button>`;
    return `
      <div class="ar-tienda-item${puesto ? " puesto" : ""}">
        ${renglon(b.id, quien)}
        <div class="ar-tienda-pie"><span>${escapar(b.nombre)}${tiene && !puesto ? ` <small>Comprado</small>` : ""}</span>${boton}</div>
      </div>`;
  }).join("");
  const exclusivo = c.exclusivos?.includes(BANNER_ADMIN) ? (() => {
    const puesto = c.banner === BANNER_ADMIN;
    return `
      <div class="ar-tienda-item exclusivo${puesto ? " puesto" : ""}">
        ${renglon(BANNER_ADMIN, quien)}
        <div class="ar-tienda-pie"><span>${NOMBRE_BANNER_ADMIN} <small>Exclusivo</small></span>${puesto
          ? `<button type="button" class="ar-tienda-accion puesto" disabled>En uso</button>`
          : `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner" data-banner="${BANNER_ADMIN}" ${enviando !== null ? "disabled" : ""}>${enviando === BANNER_ADMIN ? "…" : "Usar"}</button>`}</div>
      </div>`;
  })() : "";
  return `
    ${aviso ? `<p class="ar-tienda-aviso">${escapar(aviso)}</p>` : ""}
    <div class="ar-tienda-item${c.banner === null ? " puesto" : ""}">
      ${renglon(null, quien)}
      <div class="ar-tienda-pie"><span>Sin banner</span>${c.banner === null
        ? `<button type="button" class="ar-tienda-accion puesto" disabled>En uso</button>`
        : `<button type="button" class="ar-tienda-accion" data-tienda-ar="poner" data-banner="" ${enviando !== null ? "disabled" : ""}>Quitar</button>`}</div>
    </div>
    ${exclusivo}
    ${items}`;
}

/** Las monedas, el cuadrito de la tienda y, si está abierta, su hoja. */
export function htmlTiendaArcade(nombre: string): string {
  return `
    <button type="button" class="ar-monedas" data-tienda-ar="abrir" aria-label="Mis monedas">🪙 <b>${cartera ? cartera.monedas : "…"}</b></button>
    <button type="button" class="espacio-cuadro ar-tienda-boton" data-tienda-ar="abrir" aria-label="Tienda">${ICONO_TIENDA}</button>
    ${abierta ? `
      <div class="ar-tienda-velo" data-tienda-ar="cerrar">
        <section class="jd-hoja ar-tienda" role="dialog" aria-modal="true" aria-label="Tienda">
          <div class="jd-hoja-cabeza">
            <p class="jd-hoja-titulo">Tienda</p>
            <button type="button" class="jd-cerrar" data-tienda-ar="cerrar" aria-label="Cerrar">✕</button>
          </div>
          <p class="jd-hoja-tuyo">Banners para tu renglón en el marcador · tienes 🪙 ${cartera ? cartera.monedas : "…"}</p>
          <div class="ar-tienda-lista">${hoja(nombre)}</div>
        </section>
      </div>` : ""}`;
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

async function hacer(api: ApiTienda, banner: string, accion: () => Promise<CarteraArcade>, poner: boolean): Promise<void> {
  enviando = banner || "ninguno";
  aviso = null;
  api.repintar();
  try {
    cartera = await accion();
    if (poner) api.alPonerBanner(cartera.banner);
  } catch (e) {
    const m = (e as { message?: string }).message ?? "";
    aviso = MENSAJES[m] ?? "No se pudo. Revisa tu conexión e intenta otra vez.";
  }
  enviando = null;
  api.repintar();
}

export function conectarTiendaArcade(api: ApiTienda): void {
  if (!cartera && !fallo) cargar(api);
  const lista = document.querySelector<HTMLElement>(".ar-tienda-lista");
  if (lista) {
    lista.scrollTop = listaScroll;
    lista.addEventListener("scroll", () => { listaScroll = lista.scrollTop; }, { passive: true });
  }
  document.querySelectorAll<HTMLElement>("#contenido [data-tienda-ar]").forEach((el) => el.addEventListener("click", (ev) => {
    const que = el.dataset.tiendaAr;
    // El velo cierra solo si el toque fue en él, no dentro de la hoja.
    if (que === "cerrar" && el.classList.contains("ar-tienda-velo") && ev.target !== el) return;
    ev.stopPropagation();
    if (que === "abrir") { abierta = true; listaScroll = 0; aviso = null; if (!cartera) cargar(api); api.repintar(); return; }
    if (que === "cerrar") { abierta = false; api.repintar(); return; }
    if (que === "reintentar") { cargar(api); api.repintar(); return; }
    const banner = el.dataset.banner ?? "";
    if (que === "comprar" && banner) void hacer(api, banner, () => api.comprar(banner), false);
    if (que === "poner") void hacer(api, banner, () => api.poner(banner || null), true);
  }));
}
