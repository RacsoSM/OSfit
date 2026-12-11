/**
 * Catálogo de aspectos estéticos por juego (entrenador, 2026-12-07).
 * GEMELO de `web/src/aspectosArcade.ts`.
 */

export const RANURAS_ASPECTO = ["discos", "fitbird", "jumper", "correle", "turboshake", "estela", "cuchillo"] as const;
export type RanuraAspecto = (typeof RANURAS_ASPECTO)[number];

export interface FichaAspecto {
  id: string;
  ranura: RanuraAspecto;
  nombre: string;
  precio: number;
  temporada?: "navidad";
  /** Solo lo suelta ese jefe de Hit It (su id): no se vende. */
  soloJefe?: string;
  /** Ya no se vende (entrenador, 2026-12-11: los cuchillos son solo de jefes): lo conserva quien ya lo compró. */
  retirado?: boolean;
}

import { JEFES, cuchilloDelJefe } from "./jefesHitIt";

/** Los 5 cuchillos de jefe hechos a mano tienen nombre propio; los demás se llaman "Cuchillo <jefe>". */
const NOMBRE_ESPECIAL: Readonly<Record<string, string>> = { "ch-dorado": "Daga de torneo", "ch-lava": "Daga de magma", "ch-jade": "Daga de jade", "ch-pirata": "Machete pirata", "ch-cristal": "Daga de cristal" };

/** Un cuchillo por jefe de Hit It: solo se gana al vencerlo la primera vez. */
const CUCHILLOS_DE_JEFE: readonly FichaAspecto[] = JEFES.map((j) => {
  const id = cuchilloDelJefe(j.id);
  return { id, ranura: "cuchillo", nombre: NOMBRE_ESPECIAL[id] ?? `Cuchillo ${j.nombre}`, precio: 25, soloJefe: j.id };
});

export const ASPECTOS: readonly FichaAspecto[] = [
  // Torre de discos
  { id: "d-neon", ranura: "discos", nombre: "Discos Neón", precio: 15 },
  { id: "d-oro", ranura: "discos", nombre: "Discos VIP Oro", precio: 25 },
  { id: "d-marmol", ranura: "discos", nombre: "Discos Mármol", precio: 18 },
  { id: "d-pixel", ranura: "discos", nombre: "Discos Pixel 8-bit", precio: 20 },
  // Fit Bird
  { id: "fb-angel", ranura: "fitbird", nombre: "Alas de Ángel", precio: 20 },
  { id: "fb-fuego", ranura: "fitbird", nombre: "Alas de Fénix", precio: 25 },
  { id: "fb-cyber", ranura: "fitbird", nombre: "Alas Cyber Neón", precio: 22 },
  { id: "fb-bat", ranura: "fitbird", nombre: "Alas de Murciélago", precio: 18 },
  { id: "fb-oro", ranura: "fitbird", nombre: "Alas Doradas", precio: 25 },
  // Jumper
  { id: "jp-robot", ranura: "jumper", nombre: "Robot Neón", precio: 20 },
  { id: "jp-ninja", ranura: "jumper", nombre: "Ninja", precio: 22 },
  { id: "jp-astro", ranura: "jumper", nombre: "Astronauta", precio: 25 },
  { id: "jp-rana", ranura: "jumper", nombre: "Rana Fit", precio: 18 },
  { id: "jp-calavera", ranura: "jumper", nombre: "Calavera Neón", precio: 20 },
  // Correle pa
  { id: "cp-oro", ranura: "correle", nombre: "Mancuerna Dorada", precio: 25 },
  { id: "cp-cyborg", ranura: "correle", nombre: "Cyborg Runner", precio: 22 },
  { id: "cp-lucha", ranura: "correle", nombre: "Luchador Neón", precio: 20 },
  { id: "cp-gato", ranura: "correle", nombre: "Gato Atlético", precio: 18 },
  { id: "cp-llama", ranura: "correle", nombre: "Llama Runner", precio: 25 },
  // Turbo Shake (personajes)
  { id: "ts-oro", ranura: "turboshake", nombre: "Termo Dorado", precio: 20 },
  { id: "ts-cohete", ranura: "turboshake", nombre: "Cohete Espacial", precio: 25 },
  { id: "ts-alien", ranura: "turboshake", nombre: "Alien con Jetpack", precio: 22 },
  { id: "ts-robot", ranura: "turboshake", nombre: "Robot Turbo", precio: 20 },
  { id: "ts-metalslug", ranura: "turboshake", nombre: "Tanque Metal Slug", precio: 28 },
  // Turbo Shake (estelas)
  { id: "es-arcoiris", ranura: "estela", nombre: "Estela Arcoíris", precio: 20 },
  { id: "es-monedas", ranura: "estela", nombre: "Estela de Monedas de Oro", precio: 25 },
  { id: "es-fuego", ranura: "estela", nombre: "Estela de Fuego", precio: 18 },
  { id: "es-rayo", ranura: "estela", nombre: "Estela Eléctrica", precio: 22 },
  { id: "es-galaxia", ranura: "estela", nombre: "Estela Galaxia", precio: 22 },
  // Hit It (cuchillos)
  { id: "ch-cocina", ranura: "cuchillo", nombre: "Cuchillo de cocina", precio: 12, retirado: true },
  { id: "ch-kunai", ranura: "cuchillo", nombre: "Kunai", precio: 15, retirado: true },
  { id: "ch-hielo", ranura: "cuchillo", nombre: "Daga de hielo", precio: 18, retirado: true },
  { id: "ch-ninja", ranura: "cuchillo", nombre: "Cuchillo ninja", precio: 20, retirado: true },
  { id: "ch-neon", ranura: "cuchillo", nombre: "Daga neón", precio: 22, retirado: true },
  ...CUCHILLOS_DE_JEFE,
  // Temporada Navidad
  { id: "cp-grinch", ranura: "correle", nombre: "Grinch Runner", precio: 25, temporada: "navidad" },
  { id: "ts-trineo", ranura: "turboshake", nombre: "Trineo de Santa", precio: 28, temporada: "navidad" },
  { id: "es-copos", ranura: "estela", nombre: "Copos de Nieve", precio: 20, temporada: "navidad" },
];

export const aspectoDe = (id: unknown): FichaAspecto | undefined =>
  typeof id === "string" ? ASPECTOS.find((a) => a.id === id) : undefined;

export const esAspecto = (id: unknown): id is string => !!aspectoDe(id);
export const esRanuraAspecto = (r: unknown): r is RanuraAspecto =>
  typeof r === "string" && (RANURAS_ASPECTO as readonly string[]).includes(r);
