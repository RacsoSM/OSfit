import type { Sesion } from "./datos";
import type { SemanaCiclo } from "./ciclo";

/**
 * El peso sugerido para sus series efectivas (entrenador, 2026-12-01 y 2026-12-02).
 *
 * 1. Su mejor serie del ejercicio en todo su historial: la de 1RM estimado más alto (Epley, la
 *    misma fórmula de `unoRm` en `fuerza.ts`, tomándola como hecha al máximo). Solo sirve para
 *    elegir cuál fue la mejor.
 *
 *      1RM estimado = peso × (1 + reps / 30)
 *
 * 2. Lo que le toca esta semana: el RPE como porcentaje del peso de esa mejor serie, con las
 *    mismas repeticiones (entrenador, 2026-12-02: "el RPE 8 lo estamos tomando como el 80 % de mi
 *    esfuerzo, hagamos el cálculo en base a eso"). RPE 8 = 80 %, RPE 8–9 = 85 %, RPE 5–6 = 55 %.
 *
 *      peso sugerido = peso de la mejor serie × RPE / 10
 *
 * 3. Con mancuernas (que van de 2.5 en 2.5 kg), la mancuerna más cercana a ese peso; en las
 *    máquinas de barras, las barras más cercanas. Si el peso que hay no es el calculado, cambian
 *    las repeticiones para que la serie equivalga a la calculada (`repsEquivalentes`).
 *
 * Es uno solo para todas las series y no cambia mientras anota. Todo puro, para probarlo.
 */

/** Arriba de estas reps la fórmula deja de servir (series de resistencia): no se usan. */
const REPS_MAX_ESTIMACION = 15;
/** De cuánto en cuánto van las mancuernas del gimnasio (entrenador, 2026-12-02). */
export const PASO_MANCUERNA = 2.5;

/** Su mejor serie: lo que levantó, cuándo y su 1RM estimado. */
export interface MejorSerie { peso: number; reps: number; fecha: string; unoRm: number }

/**
 * La mejor serie de ese ejercicio en todo el historial que se tiene (las bajadas de un dropset no
 * cuentan: van cansadas); null si nunca lo hizo con peso. Con empate, la más reciente (llegan de
 * nueva a vieja).
 */
export function mejorSerie(sesiones: readonly Sesion[], ejercicioId: string): MejorSerie | null {
  let mejor: MejorSerie | null = null;
  for (const s of sesiones) {
    const e = s.ejercicios.find((x) => x.ejercicioId === ejercicioId);
    if (!e) continue;
    for (const serie of e.series) {
      const peso = serie.peso ?? 0;
      if (!(peso > 0) || !(serie.reps >= 1) || serie.reps > REPS_MAX_ESTIMACION) continue;
      const unoRm = peso * (1 + serie.reps / 30);
      if (!mejor || unoRm > mejor.unoRm + 1e-9) mejor = { peso, reps: serie.reps, fecha: s.fecha, unoRm };
    }
  }
  return mejor;
}

/** El peso (kg) que le toca esta semana: el RPE como porcentaje del peso de su mejor serie. */
export function pesoSegunRpe(mejor: Pick<MejorSerie, "peso">, semana: Pick<SemanaCiclo, "objetivo">): number {
  return mejor.peso * (semana.objetivo / 10);
}

/**
 * Las repeticiones con el peso que de verdad hay (`kgReal`) para que la serie equivalga a la
 * calculada (`kgIdeal` × `reps`), con la misma fórmula de Epley (entrenador, 2026-12-02: "es
 * necesario que cambien las repeticiones para llegar a lo que se necesita"). Más peso, menos
 * repeticiones; menos peso, más. Entre 1 y 20.
 */
export function repsEquivalentes(kgIdeal: number, reps: number, kgReal: number): number {
  if (!(kgReal > 0)) return reps;
  const r = Math.round(30 * ((kgIdeal * (1 + reps / 30)) / kgReal - 1));
  return Math.min(20, Math.max(1, r));
}

/** La mancuerna más cercana (de 2.5 en 2.5 kg; la más ligera que hay, como mínimo). */
export function aMancuerna(kg: number, paso = PASO_MANCUERNA): number {
  return Math.max(paso, Math.round(kg / paso) * paso);
}

/** Kg redondeados a lo que se carga en el gym: de medio en medio kilo. */
export function redondearKg(kg: number): number {
  return Math.round(kg * 2) / 2;
}
