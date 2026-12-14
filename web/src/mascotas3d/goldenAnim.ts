/** Lo propio del golden sobre los gestos de perro: orejas caídas y cola de plumero. */
import type { Postura } from "./gatoAnim";
import { posarPerro } from "./perroAnim";

export function posarGolden(pose: string, t: number): Postura {
  const p = posarPerro(pose, t);
  // En las orejas caídas "hacia atrás" es abrirlas al aire; hacia adentro se meterían en la cabeza.
  p.orejas = -Math.abs(p.orejas) * 1.3;
  p.colaY *= 1.2;
  return p;
}
