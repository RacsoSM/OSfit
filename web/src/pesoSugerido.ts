import type { Sesion } from "./datos";
import type { SemanaCiclo } from "./ciclo";

/**
 * El peso sugerido para sus series efectivas (entrenador, 2026-12-01): al agregar un ejercicio
 * en Registro le aparece con cuánto peso hacer cada serie según el RPE de la semana del ciclo
 * (`ciclo.ts`) y lo que ya ha levantado en ese ejercicio.
 *
 * La cuenta, con la misma fórmula de Epley que usa la fuerza por músculo (`unoRm` en `fuerza.ts`)
 * pero contando las repeticiones que le quedaban en reserva (RIR = 10 − RPE):
 *
 *   1RM estimado  = peso × (1 + (reps + RIR de ese día) / 30)
 *   peso sugerido = 1RM / (1 + (reps objetivo + RIR de la semana) / 30)
 *
 * El RIR de ese día sale de lo que calificó al terminar ("¿Qué tan pesado estuvo?"); sin
 * calificación se suponen 2 (RPE 8, lo típico del ciclo). Su 1RM es el mejor de sus últimas
 * `SESIONES_HISTORIAL` sesiones con el ejercicio: lo reciente, no un récord de hace meses.
 *
 * Todo puro (sin Firestore ni DOM) para poder probarlo.
 */

/** Cuántas sesiones con el ejercicio se miran, de la más nueva hacia atrás. */
export const SESIONES_HISTORIAL = 3;
/** Sin calificación de esa sesión se supone RPE 8: dos repeticiones en reserva. */
export const RIR_SIN_DATO = 2;
/** Arriba de estas reps la fórmula deja de servir (series de resistencia): no se usan. */
const REPS_MAX_ESTIMACION = 15;
/** Las reps a las que se sugiere si no hay otra pista (ni escritas, ni rutina, ni historial). */
export const REPS_POR_DEFECTO = 10;

function rirDe(rpe: number): number {
  return Math.min(5, Math.max(0, 10 - rpe));
}

/**
 * Su 1RM estimado (kg) con lo que levantó en las últimas sesiones de ese ejercicio; null si
 * nunca lo hizo con peso. Las sesiones llegan de nueva a vieja. Las bajadas de un dropset no
 * cuentan: van cansadas.
 */
export function unoRmReciente(
  sesiones: readonly Sesion[],
  ejercicioId: string,
  esfuerzos: Readonly<Record<string, number>> = {}
): number | null {
  let mejor = 0;
  let vistas = 0;
  for (const s of sesiones) {
    const e = s.ejercicios.find((x) => x.ejercicioId === ejercicioId);
    if (!e) continue;
    const rpe = esfuerzos[s.id];
    const rir = typeof rpe === "number" ? rirDe(rpe) : RIR_SIN_DATO;
    for (const serie of e.series) {
      const peso = serie.peso ?? 0;
      if (!(peso > 0) || !(serie.reps >= 1) || serie.reps > REPS_MAX_ESTIMACION) continue;
      mejor = Math.max(mejor, peso * (1 + (serie.reps + rir) / 30));
    }
    vistas += 1;
    if (vistas >= SESIONES_HISTORIAL) break;
  }
  return mejor > 0 ? mejor : null;
}

/** El peso (kg) para `reps` repeticiones al RPE objetivo de la semana. */
export function pesoParaRpe(unoRm: number, reps: number, semana: Pick<SemanaCiclo, "objetivo">): number {
  const r = Math.min(Math.max(Math.round(reps), 1), REPS_MAX_ESTIMACION);
  return unoRm / (1 + (r + rirDe(semana.objetivo)) / 30);
}

/**
 * Las reps para las que se sugiere el peso, de su historial (entrenador, 2026-12-02: "que lo tome
 * de mi registro de historial pero que no esté cambiando a medida que hago mis series"): las de
 * la primera serie de la última vez que hizo el ejercicio; si no hay, las de su rutina ("4 ×
 * 10-12": la primera cifra); si no, `REPS_POR_DEFECTO`. Lo que va escribiendo no cuenta: el
 * peso sugerido es uno solo para todas las series y no se mueve mientras entrena.
 */
export function repsObjetivo(previas: number | undefined, objetivoRutina: string | undefined): number {
  if (previas !== undefined && previas >= 1) return previas;
  const m = /×\s*(\d+)/.exec(objetivoRutina ?? "");
  if (m) return Number(m[1]);
  return REPS_POR_DEFECTO;
}

/** Kg redondeados a lo que se carga en el gym: de medio en medio kilo. */
export function redondearKg(kg: number): number {
  return Math.round(kg * 2) / 2;
}
