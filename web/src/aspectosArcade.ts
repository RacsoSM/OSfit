/**
 * Catálogo de aspectos estéticos por juego (entrenador, 2026-12-07).
 * GEMELO de `functions/src/aspectosArcade.ts`.
 */

export const RANURAS_ASPECTO = ["discos", "fitbird", "jumper", "correle", "turboshake", "estela", "cuchillo"] as const;
export type RanuraAspecto = (typeof RANURAS_ASPECTO)[number];

export interface FichaAspecto {
  id: string;
  ranura: RanuraAspecto;
  nombre: string;
  desc: string;
  precio: number;
  temporada?: "navidad";
  /** Solo lo suelta ese jefe de Hit It (su id): no se vende. */
  soloJefe?: string;
  /** Ya no se vende (entrenador, 2026-12-11: los cuchillos son solo de jefes): lo conserva quien ya lo compró. */
  retirado?: boolean;
}

import { JEFES } from "./hitItJefes";

/** El id del cuchillo de cada jefe: 5 diseños a mano tienen id propio. GEMELO: `cuchilloDelJefe` en `functions/src/jefesHitIt.ts`. */
export const CUCHILLO_ESPECIAL: Readonly<Record<string, string>> = { diana: "ch-dorado", calabaza: "ch-lava", kiwi: "ch-jade", zombie: "ch-pirata", planeta: "ch-cristal" };
export const cuchilloDelJefe = (id: string): string => CUCHILLO_ESPECIAL[id] ?? `ch-${id}`;
const NOMBRE_ESPECIAL: Readonly<Record<string, string>> = { "ch-dorado": "Daga de torneo", "ch-lava": "Daga de magma", "ch-jade": "Daga de jade", "ch-pirata": "Machete pirata", "ch-cristal": "Daga de cristal" };

/** Un cuchillo por jefe de Hit It: solo se gana al vencerlo la primera vez. */
const CUCHILLOS_DE_JEFE: readonly FichaAspecto[] = JEFES.map((j) => {
  const id = cuchilloDelJefe(j.id);
  return { id, ranura: "cuchillo", nombre: NOMBRE_ESPECIAL[id] ?? `Cuchillo ${j.nombre}`, desc: `Lo suelta el jefe ${j.nombre} la primera vez que lo vences.`, precio: 25, soloJefe: j.id };
});

export const ASPECTOS: readonly FichaAspecto[] = [
  // Torre de discos
  { id: "d-neon", ranura: "discos", nombre: "Discos Neón", desc: "Aros cian y magenta con brillo eléctrico.", precio: 15 },
  { id: "d-oro", ranura: "discos", nombre: "Discos VIP Oro", desc: "Acabado metálico dorado con chispas al apilar.", precio: 25 },
  { id: "d-marmol", ranura: "discos", nombre: "Discos Mármol", desc: "Piedra oscura con vetas blancas y aro bronce.", precio: 18 },
  { id: "d-pixel", ranura: "discos", nombre: "Discos Pixel 8-bit", desc: "Bloques retro cuadrados con borde neón.", precio: 20 },
  // Fit Bird
  { id: "fb-angel", ranura: "fitbird", nombre: "Alas de Ángel", desc: "Alas blancas emplumadas con halo dorado.", precio: 20 },
  { id: "fb-fuego", ranura: "fitbird", nombre: "Alas de Fénix", desc: "Kettlebell de magma con alas en llamas.", precio: 25 },
  { id: "fb-cyber", ranura: "fitbird", nombre: "Alas Cyber Neón", desc: "Alas mecánicas cian con líneas de circuito.", precio: 22 },
  { id: "fb-bat", ranura: "fitbird", nombre: "Alas de Murciélago", desc: "Alas membranosas moradas con ojos neón.", precio: 18 },
  { id: "fb-oro", ranura: "fitbird", nombre: "Alas Doradas", desc: "Kettlebell oro puro con destellos.", precio: 25 },
  // Jumper
  { id: "jp-robot", ranura: "jumper", nombre: "Robot Neón", desc: "Visor cian, antena y propulsores en los pies.", precio: 20 },
  { id: "jp-ninja", ranura: "jumper", nombre: "Ninja", desc: "Traje oscuro, ojos afilados y cinta roja al viento.", precio: 22 },
  { id: "jp-astro", ranura: "jumper", nombre: "Astronauta", desc: "Casco dorado espacial y mochila propulsora.", precio: 25 },
  { id: "jp-rana", ranura: "jumper", nombre: "Rana Fit", desc: "Ranita verde con cinta deportiva en la frente.", precio: 18 },
  { id: "jp-calavera", ranura: "jumper", nombre: "Calavera Neón", desc: "Cráneo luminoso con sudadera morada.", precio: 20 },
  // Correle pa
  { id: "cp-oro", ranura: "correle", nombre: "Mancuerna Dorada", desc: "Versión oro sólido con destellos al correr.", precio: 25 },
  { id: "cp-cyborg", ranura: "correle", nombre: "Cyborg Runner", desc: "Espalda metálica con núcleo cian y suelas neón.", precio: 22 },
  { id: "cp-lucha", ranura: "correle", nombre: "Luchador Neón", desc: "Máscara tricolor con capa corta ondeando.", precio: 20 },
  { id: "cp-gato", ranura: "correle", nombre: "Gato Atlético", desc: "Orejas, banda deportiva y cola animada.", precio: 18 },
  { id: "cp-llama", ranura: "correle", nombre: "Llama Runner", desc: "Corredor de fuego que deja brasas al barrer.", precio: 25 },
  // Turbo Shake (personajes)
  { id: "ts-oro", ranura: "turboshake", nombre: "Termo Dorado", desc: "Shaker edición oro con tapa cromada.", precio: 20 },
  { id: "ts-cohete", ranura: "turboshake", nombre: "Cohete Espacial", desc: "Cohete retro con ventanilla y aletas rojas.", precio: 25 },
  { id: "ts-alien", ranura: "turboshake", nombre: "Alien con Jetpack", desc: "Extraterrestre verde con casco de burbuja.", precio: 22 },
  { id: "ts-robot", ranura: "turboshake", nombre: "Robot Turbo", desc: "Robot compacto con visor láser y escape doble.", precio: 20 },
  { id: "ts-metalslug", ranura: "turboshake", nombre: "Tanque Metal Slug", desc: "El icónico mini-tanque SV-001 con cañón, orugas y escotilla.", precio: 28 },
  // Turbo Shake (estelas)
  { id: "es-arcoiris", ranura: "estela", nombre: "Estela Arcoíris", desc: "Chorro multicolor vibrante hasta el piso.", precio: 20 },
  { id: "es-monedas", ranura: "estela", nombre: "Estela de Monedas de Oro", desc: "Lluvia visual de moneditas doradas al propulsar.", precio: 25 },
  { id: "es-fuego", ranura: "estela", nombre: "Estela de Fuego", desc: "Flama intensa naranja-amarilla con brasas.", precio: 18 },
  { id: "es-rayo", ranura: "estela", nombre: "Estela Eléctrica", desc: "Descargas en zigzag cian y blanco.", precio: 22 },
  { id: "es-galaxia", ranura: "estela", nombre: "Estela Galaxia", desc: "Polvo espacial morado con estrellitas blancas.", precio: 22 },
  // Hit It (cuchillos)
  { id: "ch-cocina", ranura: "cuchillo", nombre: "Cuchillo de cocina", desc: "Hoja ancha con lomo curvo y mango de madera con remaches.", precio: 12, retirado: true },
  { id: "ch-kunai", ranura: "cuchillo", nombre: "Kunai", desc: "Hoja de laurel con guarda corta y anillo al final del mango.", precio: 15, retirado: true },
  { id: "ch-hielo", ranura: "cuchillo", nombre: "Daga de hielo", desc: "Hoja de cristal celeste con mango blanco y azul.", precio: 18, retirado: true },
  { id: "ch-ninja", ranura: "cuchillo", nombre: "Cuchillo ninja", desc: "Hoja negra con filo rojo y mango envuelto en tela.", precio: 20, retirado: true },
  { id: "ch-neon", ranura: "cuchillo", nombre: "Daga neón", desc: "Hoja cian brillante y mango magenta con luz.", precio: 22, retirado: true },
  ...CUCHILLOS_DE_JEFE,
  // Temporada Navidad
  { id: "cp-grinch", ranura: "correle", nombre: "Grinch Runner", desc: "El Grinch con traje navideño corriendo por la pista.", precio: 25, temporada: "navidad" },
  { id: "ts-trineo", ranura: "turboshake", nombre: "Trineo de Santa", desc: "Trineo rojo y dorado con bolsa de regalos.", precio: 28, temporada: "navidad" },
  { id: "es-copos", ranura: "estela", nombre: "Copos de Nieve", desc: "Lluvia de copos cristalinos y escarcha invernal.", precio: 20, temporada: "navidad" },
];

export const aspectoDe = (id: unknown): FichaAspecto | undefined =>
  typeof id === "string" ? ASPECTOS.find((a) => a.id === id) : undefined;
