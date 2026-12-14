/**
 * El pug es chaparro y cabezón: con las bajadas de cabeza de un perro normal entierra la cara en
 * el piso. Aquí solo se le acortan, y echado se pone de lado para que no tape el cuerpo; lo demás es
 * igual que `perroAnim.ts`.
 */
import { posarPerro } from "./perroAnim";
import type { Postura } from "./gatoAnim";

export function posarPug(pose: string, t: number): Postura {
  const p = posarPerro(pose, t);
  if (p.cuePy < 0) p.cuePy = Math.max(p.cuePy * 0.3, -0.07);
  if (pose === "olfatea") p.cadX *= 0.6;
  if (p.cueX > 0.25) p.cueX = 0.25 + (p.cueX - 0.25) * 0.1;
  // Echado de frente la cabeza tapa todo: el cuerpo se pone de lado y la cara sigue mirándote.
  if (pose === "panza" || pose === "rueda") {
    const echa = (1 - Math.cos(p.rodar)) / 2;
    p.giroY += 1.45 * echa; p.cueY -= 1.3 * echa; p.cuePz += 0.18 * echa;
    if (pose === "rueda") p.cueZ = -p.rodar;
  }
  return p;
}
