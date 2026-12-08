/**
 * Los banners de la tienda del Arcade (entrenador, 2026-12-03): el fondo del renglón de quien lo
 * trae puesto en el marcador de Records. Cada uno es una clase `b-<id>` de `estilos.css`.
 * GEMELO: `BANNERS` en `functions/src/tiendaArcade.ts` (el servidor es el que manda).
 */
export const BANNERS = [
  "dorado", "llamarada", "galaxia", "tormenta", "holograma", "atardecer",
  "glaciar", "hierro", "codigo", "carbono", "pixel", "sakura", "ranita",
  "santa", "nieve", "grinch",
] as const;

export const BANNERS_NAVIDAD: readonly string[] = ["santa", "nieve", "grinch"];
export const esBannerNavidad = (id: string): boolean => BANNERS_NAVIDAD.includes(id);

export const PRECIO_BANNER = 10;

const IDS: ReadonlySet<string> = new Set(BANNERS);
export const esBanner = (x: unknown): x is string => typeof x === "string" && IDS.has(x);

/**
 * El banner exclusivo del administrador (entrenador, 2026-12-03): la calavera roja de ojos
 * encendidos. No se vende; solo se lo puede poner él. GEMELO: `BANNER_ADMIN` en el servidor.
 */
export const BANNER_ADMIN = "admin";

/** Las clases del renglón con ese banner, o "" si no trae (o es uno que la página no conoce). */
export function claseBanner(banner: string | null | undefined): string {
  if (banner === BANNER_ADMIN) return " banner b-adm";
  return esBanner(banner) ? ` banner b-${banner}` : "";
}

/** El sello del banner, arriba a la derecha del renglón (solo el del administrador). Va al principio del renglón. */
export function selloBanner(banner: string | null | undefined): string {
  return banner === BANNER_ADMIN ? `<span class="adm-sello">ADMIN</span>` : "";
}

/** Los banners con adornos que no deben tapar ni el nombre ni la puntuación. */
const CON_ZONA: ReadonlySet<string> = new Set([BANNER_ADMIN, "ranita", "santa", "nieve", "grinch"]);

/**
 * El espacio de los adornos, justo antes de la puntuación (entrenador, 2026-12-05): ocupa su
 * propio lugar en el renglón, así una puntuación de 5 cifras lo empuja y el nombre se abrevia
 * con "…" en vez de quedar debajo de la ranita o la calavera.
 */
export function zonaBanner(banner: string | null | undefined): string {
  if (!banner || !CON_ZONA.has(banner)) return "";
  const dentro = banner === BANNER_ADMIN ? `<span class="adm-simbolo"></span>` : "";
  return `<span class="banner-zona" aria-hidden="true">${dentro}</span>`;
}
