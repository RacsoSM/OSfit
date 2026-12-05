/**
 * Los banners de la tienda del Arcade (entrenador, 2026-12-03): el fondo del renglón de quien lo
 * trae puesto en el marcador de Records. Cada uno es una clase `b-<id>` de `estilos.css`.
 * GEMELO: `BANNERS` en `functions/src/tiendaArcade.ts` (el servidor es el que manda).
 */
export const BANNERS = [
  "dorado", "llamarada", "galaxia", "tormenta", "holograma", "atardecer",
  "glaciar", "hierro", "codigo", "carbono", "pixel", "sakura", "ranita",
] as const;

export const PRECIO_BANNER = 1;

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

/** Lo que el banner pinta dentro del renglón además del fondo (solo el del administrador). */
export function adornosBanner(banner: string | null | undefined): string {
  return banner === BANNER_ADMIN
    ? `<span class="adm-sello">ADMIN</span><span class="adm-simbolo" aria-hidden="true"></span>`
    : "";
}
