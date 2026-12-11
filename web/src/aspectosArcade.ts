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
  /** Solo lo suelta ese jefe de Hit It (1 a 10): no se vende. */
  soloJefe?: number;
}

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
  { id: "ch-cocina", ranura: "cuchillo", nombre: "Cuchillo de cocina", desc: "Hoja ancha con lomo curvo y mango de madera con remaches.", precio: 12 },
  { id: "ch-kunai", ranura: "cuchillo", nombre: "Kunai", desc: "Hoja de laurel con guarda corta y anillo al final del mango.", precio: 15 },
  { id: "ch-hielo", ranura: "cuchillo", nombre: "Daga de hielo", desc: "Hoja de cristal celeste con mango blanco y azul.", precio: 18 },
  { id: "ch-ninja", ranura: "cuchillo", nombre: "Cuchillo ninja", desc: "Hoja negra con filo rojo y mango envuelto en tela.", precio: 20 },
  { id: "ch-neon", ranura: "cuchillo", nombre: "Daga neón", desc: "Hoja cian brillante y mango magenta con luz.", precio: 22 },
  { id: "ch-dorado", ranura: "cuchillo", nombre: "Daga de torneo", desc: "Hoja dorada, guarda en cruz y mango rojo con gema. Premio del jefe 2.", precio: 25, soloJefe: 2 },
  { id: "ch-lava", ranura: "cuchillo", nombre: "Daga de magma", desc: "Hoja negra con vetas de lava y mango de brasa. Premio del jefe 4.", precio: 25, soloJefe: 4 },
  { id: "ch-jade", ranura: "cuchillo", nombre: "Daga de jade", desc: "Hoja verde translúcida con empuñadura dorada. Premio del jefe 6.", precio: 25, soloJefe: 6 },
  { id: "ch-pirata", ranura: "cuchillo", nombre: "Machete pirata", desc: "Hoja curva ancha, guarda de oro y mango de cuero. Premio del jefe 8.", precio: 28, soloJefe: 8 },
  { id: "ch-cristal", ranura: "cuchillo", nombre: "Daga de cristal", desc: "Hoja facetada violeta y cian con gema en el pomo. Premio del jefe 10.", precio: 30, soloJefe: 10 },
  // Temporada Navidad
  { id: "cp-grinch", ranura: "correle", nombre: "Grinch Runner", desc: "El Grinch con traje navideño corriendo por la pista.", precio: 25, temporada: "navidad" },
  { id: "ts-trineo", ranura: "turboshake", nombre: "Trineo de Santa", desc: "Trineo rojo y dorado con bolsa de regalos.", precio: 28, temporada: "navidad" },
  { id: "es-copos", ranura: "estela", nombre: "Copos de Nieve", desc: "Lluvia de copos cristalinos y escarcha invernal.", precio: 20, temporada: "navidad" },
];

export const aspectoDe = (id: unknown): FichaAspecto | undefined =>
  typeof id === "string" ? ASPECTOS.find((a) => a.id === id) : undefined;
