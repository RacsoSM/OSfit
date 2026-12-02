import type { Sesion } from "./datos";
import type { SemanaCiclo } from "./ciclo";

/**
 * El peso sugerido para sus series efectivas (entrenador, 2026-12-01 y 2026-12-02: "que tome mi
 * mejor serie y a partir de ahí haga el desglose de cuánto me toca con el RPE").
 *
 * 1. Su mejor serie del ejercicio, de todo su historial: la de 1RM estimado más alto, con la
 *    fórmula de Epley (la misma de `unoRm` en `fuerza.ts`). La mejor serie de toda la historia se
 *    toma como hecha al máximo (RPE 10, sin repeticiones de sobra): la calificación del
 *    entrenamiento es el promedio de la sesión, no el esfuerzo de esa serie, y suponer que le
 *    sobraban repeticiones hacía que a RPE 8 le sugiriera su propio récord (entrenador, 2026-12-02).
 *
 *      1RM estimado = peso × (1 + reps / 30)
 *
 * 2. Lo que le toca esta semana: el peso para esas mismas repeticiones al RPE de la semana del
 *    ciclo (`ciclo.ts`), dejando en reserva RIR = 10 − RPE.
 *
 *      peso sugerido = 1RM / (1 + (reps + RIR de la semana) / 30)
 *
 * 3. Con mancuernas (que van de 2.5 en 2.5 kg) se usa una que exista y se ajustan las
 *    repeticiones a ese peso (`conMancuerna`).
 *
 * Es uno solo para todas las series y no cambia mientras anota. Todo puro, para probarlo.
 */

/** Arriba de estas reps la fórmula deja de servir (series de resistencia): no se usan. */
const REPS_MAX_ESTIMACION = 15;
/** De cuánto en cuánto van las mancuernas del gimnasio (entrenador, 2026-12-02). */
export const PASO_MANCUERNA = 2.5;

function rirDe(rpe: number): number {
  return Math.min(5, Math.max(0, 10 - rpe));
}

/** Su mejor serie: lo que levantó, cuándo y su 1RM estimado (tomándola como hecha al máximo). */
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

/** Cuántas repeticiones salen con `kg` al RPE de la semana (lo contrario de `pesoParaRpe`). */
export function repsParaRpe(unoRm: number, kg: number, semana: Pick<SemanaCiclo, "objetivo">): number {
  return Math.floor(30 * (unoRm / kg - 1) - rirDe(semana.objetivo) + 1e-9);
}

/**
 * Con mancuernas: de las dos que quedan alrededor del peso ideal (de 2.5 en 2.5), la que deja las
 * repeticiones más cerca de las de su mejor serie, ajustadas a ese peso; con empate, la más
 * ligera. Ej.: mejor 15 kg × 7 a RPE 8 → 15 kg × 5 (y no 14 kg, que no existe).
 */
export function conMancuerna(mejor: MejorSerie, semana: Pick<SemanaCiclo, "objetivo">, paso = PASO_MANCUERNA): { kg: number; reps: number } | null {
  const ideal = pesoParaRpe(mejor.unoRm, mejor.reps, semana);
  const opciones = [Math.floor(ideal / paso) * paso, Math.ceil(ideal / paso) * paso]
    .filter((kg, k, l) => kg > 0 && l.indexOf(kg) === k)
    .map((kg) => ({ kg, reps: Math.min(REPS_MAX_ESTIMACION, repsParaRpe(mejor.unoRm, kg, semana)) }))
    .filter((o) => o.reps >= 1);
  if (opciones.length === 0) return null;
  opciones.sort((a, b) => Math.abs(a.reps - mejor.reps) - Math.abs(b.reps - mejor.reps) || a.kg - b.kg);
  return opciones[0]!;
}

/** El peso (kg) para `reps` repeticiones al RPE objetivo de la semana. */
export function pesoParaRpe(unoRm: number, reps: number, semana: Pick<SemanaCiclo, "objetivo">): number {
  const r = Math.min(Math.max(Math.round(reps), 1), REPS_MAX_ESTIMACION);
  return unoRm / (1 + (r + rirDe(semana.objetivo)) / 30);
}

/** Kg redondeados a lo que se carga en el gym: de medio en medio kilo. */
export function redondearKg(kg: number): number {
  return Math.round(kg * 2) / 2;
}
