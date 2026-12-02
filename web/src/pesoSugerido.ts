import type { Sesion } from "./datos";
import type { SemanaCiclo } from "./ciclo";

/**
 * El peso sugerido para sus series efectivas (entrenador, 2026-12-01 y 2026-12-02: "que tome mi
 * mejor serie y a partir de ahí haga el desglose de cuánto me toca con el RPE").
 *
 * 1. Su mejor serie del ejercicio, de todo su historial: la de 1RM estimado más alto, con la
 *    fórmula de Epley (la misma de `unoRm` en `fuerza.ts`) contando las repeticiones que le
 *    quedaban en reserva ese día (RIR = 10 − RPE que calificó; sin calificación se supone RPE 8).
 *
 *      1RM estimado = peso × (1 + (reps + RIR de ese día) / 30)
 *
 * 2. Lo que le toca esta semana: el peso para esas mismas repeticiones al RPE de la semana del
 *    ciclo (`ciclo.ts`).
 *
 *      peso sugerido = 1RM / (1 + (reps + RIR de la semana) / 30)
 *
 * Es uno solo para todas las series y no cambia mientras anota. Todo puro, para probarlo.
 */

/** Sin calificación de esa sesión se supone RPE 8: dos repeticiones en reserva. */
export const RIR_SIN_DATO = 2;
/** Arriba de estas reps la fórmula deja de servir (series de resistencia): no se usan. */
const REPS_MAX_ESTIMACION = 15;

function rirDe(rpe: number): number {
  return Math.min(5, Math.max(0, 10 - rpe));
}

/** Su mejor serie: lo que levantó, cuándo, con qué esfuerzo (null sin calificación) y su 1RM estimado. */
export interface MejorSerie { peso: number; reps: number; rpe: number | null; fecha: string; unoRm: number }

/**
 * La mejor serie de ese ejercicio en todo el historial que se tiene (las bajadas de un dropset no
 * cuentan: van cansadas); null si nunca lo hizo con peso. Con empate, la más reciente (llegan de
 * nueva a vieja).
 */
export function mejorSerie(
  sesiones: readonly Sesion[],
  ejercicioId: string,
  esfuerzos: Readonly<Record<string, number>> = {}
): MejorSerie | null {
  let mejor: MejorSerie | null = null;
  for (const s of sesiones) {
    const e = s.ejercicios.find((x) => x.ejercicioId === ejercicioId);
    if (!e) continue;
    const rpe = typeof esfuerzos[s.id] === "number" ? esfuerzos[s.id]! : null;
    const rir = rpe !== null ? rirDe(rpe) : RIR_SIN_DATO;
    for (const serie of e.series) {
      const peso = serie.peso ?? 0;
      if (!(peso > 0) || !(serie.reps >= 1) || serie.reps > REPS_MAX_ESTIMACION) continue;
      const unoRm = peso * (1 + (serie.reps + rir) / 30);
      if (!mejor || unoRm > mejor.unoRm + 1e-9) mejor = { peso, reps: serie.reps, rpe, fecha: s.fecha, unoRm };
    }
  }
  return mejor;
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
