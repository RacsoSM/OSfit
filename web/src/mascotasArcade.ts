/**
 * Las mascotas de la tienda del Arcade (entrenador, 2026-12-06): peluches de 3 razas de perro y 3
 * colores de gato (`docs/propuestas/mascotas-razas-3d.html`). La que se elige acompaña en la app,
 * caminando encima de la barra de abajo (`ui/companero.ts`).
 * GEMELO: `MASCOTAS` en `functions/src/tiendaArcade.ts`.
 */
export const MASCOTAS_ARCADE = [
  { id: "pug", nombre: "Pug", especie: "perro" },
  { id: "golden", nombre: "Golden", especie: "perro" },
  { id: "doberman", nombre: "Doberman", especie: "perro" },
  { id: "naranja", nombre: "Gato naranja", especie: "gato" },
  { id: "siames", nombre: "Siamés", especie: "gato" },
  { id: "negro", nombre: "Gato negro", especie: "gato" },
  /** Edición de Navidad (entrenador, 2026-12-12): solo en la tienda mientras dure la temporada. */
  { id: "reno", nombre: "Reno navideño", especie: "perro", temporada: "navidad" },
] as const;
export type IdMascotaArcade = (typeof MASCOTAS_ARCADE)[number]["id"];

/**
 * Las especies que se venden (entrenador, 2026-12-06): no se escoge la raza; se compra un perro o
 * un gato y el servidor sortea cuál toca entre las que todavía no tienes.
 */
export const ESPECIES_ARCADE = [
  { id: "perro", nombre: "Perro sorpresa", emoji: "🐶" },
  { id: "gato", nombre: "Gato sorpresa", emoji: "🐱" },
] as const;

/** Precio de una caja (entrenador, 2026-12-06). GEMELO: `PRECIO_MASCOTA` en functions. */
export const PRECIO_MASCOTA = 50;
/** GEMELO: `PRECIO_RENO` en functions. */
export const PRECIO_RENO = 50;

export const esMascotaArcade = (x: unknown): x is IdMascotaArcade => MASCOTAS_ARCADE.some((m) => m.id === x);
