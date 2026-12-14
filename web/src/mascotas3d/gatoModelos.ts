import type { Postura } from "./gatoAnim";
import { posarGolden } from "./goldenAnim";
import { posarPerro } from "./perroAnim";
import { posarPug } from "./pugAnim";
import { posar as posarReno } from "./renoAnim";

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
  siames: { sentado: "/mascotas/gato-siames-sentado-v1.glb.gz", pie: "/mascotas/gato-siames-pie-v1.glb.gz" },
  negro: { sentado: "/mascotas/gato-negro-sentado-v1.glb.gz", pie: "/mascotas/gato-negro-pie-v1.glb.gz" },
  golden: { sentado: "/mascotas/gato-golden-sentado-v1.glb.gz", pie: "/mascotas/gato-golden-pie-v1.glb.gz", posar: posarGolden },
  reno: {
    sentado: "/mascotas/gato-reno-sentado-v1.glb.gz", pie: "/mascotas/gato-reno-pie-v1.glb.gz",
    posar: posarReno, centro: 0.8, echado: 0.45,
  },
  doberman: {
    sentado: "/mascotas/gato-doberman-sentado-v1.glb.gz", pie: "/mascotas/gato-doberman-pie-v1.glb.gz",
    posar: posarPerro, centro: 0.92, echado: 0.56,
  },
  pug: {
    sentado: "/mascotas/gato-pug-sentado-v1.glb.gz", pie: "/mascotas/gato-pug-pie-v1.glb.gz",
    posar: posarPug, centro: 0.66, echado: 0.44,
  },
};
