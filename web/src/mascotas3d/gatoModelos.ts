import type { Postura } from "./gatoAnim";
import { posarGolden } from "./goldenAnim";

/**
 * Las razas que ya tienen modelo de Blender: un archivo con la mascota sentada (con sus
 * animaciones) y otro de pie en cuatro patas. Para sumar una raza basta con poner sus dos archivos
 * aquí. De pie se mueve como gato (`gatoAnim.ts`); una raza que se mueva distinto (los perros)
 * trae su propio `posar`. Si su cuerpo es más alto o más chico que el del gato, dice además dónde
 * queda el centro del lomo de pie (`centro`, por donde rueda) y a qué altura queda echada
 * (`echado`), en las medidas del modelo.
 */
export interface Modelo { sentado: string; pie: string; posar?: (pose: string, t: number) => Postura; centro?: number; echado?: number }

export const MODELOS: Record<string, Modelo> = {
  naranja: { sentado: "/mascotas/gato-naranja-sentado-v1.glb.gz", pie: "/mascotas/gato-naranja-pie-v1.glb.gz" },
  golden: { sentado: "/mascotas/gato-golden-sentado-v1.glb.gz", pie: "/mascotas/gato-golden-pie-v1.glb.gz", posar: posarGolden },
};
