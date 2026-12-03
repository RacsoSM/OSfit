/**
 * Los banners de la tienda del Arcade (entrenador, 2026-12-03): el fondo del renglón de quien lo
 * trae puesto en el marcador de Records. Cada uno es una clase `b-<id>` de `estilos.css`.
 * GEMELO: `BANNERS` en `functions/src/tiendaArcade.ts` (el servidor es el que manda).
 */
export const BANNERS = [
  { id: "dorado", nombre: "Campeón dorado" },
  { id: "llamarada", nombre: "Llamarada" },
  { id: "galaxia", nombre: "Galaxia" },
  { id: "tormenta", nombre: "Tormenta" },
  { id: "holograma", nombre: "Holograma" },
  { id: "atardecer", nombre: "Atardecer retro" },
  { id: "glaciar", nombre: "Glaciar" },
  { id: "hierro", nombre: "Hierro" },
  { id: "codigo", nombre: "Código" },
  { id: "carbono", nombre: "Carbono" },
  { id: "pixel", nombre: "8 bits" },
  { id: "sakura", nombre: "Sakura" },
] as const;

export const PRECIO_BANNER = 1;

const IDS: ReadonlySet<string> = new Set(BANNERS.map((b) => b.id));
export const esBanner = (x: unknown): x is string => typeof x === "string" && IDS.has(x);

/**
 * El banner exclusivo del administrador (entrenador, 2026-12-03): la calavera roja de ojos
 * encendidos. No se vende; solo se lo puede poner él. GEMELO: `BANNER_ADMIN` en el servidor.
 */
export const BANNER_ADMIN = "admin";
export const NOMBRE_BANNER_ADMIN = "Calavera del administrador";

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
