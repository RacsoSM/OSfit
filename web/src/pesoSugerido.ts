import type { Sesion } from "./datos";
import type { SemanaCiclo } from "./ciclo";

/**
 * El peso sugerido para sus series efectivas, con un rango de repeticiones (entrenador,
 * 2026-12-01 y 2026-12-02).
 *
 * 1. Su mejor serie del ejercicio en todo su historial: la de 1RM estimado más alto, tomándola
 *    como hecha al máximo (Epley, la misma fórmula de `unoRm` en `fuerza.ts`).
 *
 *      1RM estimado = peso × (1 + reps / 30)
 *
 * 2. El peso de partida: el RPE de la semana como porcentaje del peso de esa mejor serie ("el
 *    RPE 8 lo tomamos como el 80 %"), en lo que de verdad hay (`Escalones`: mancuernas de 2.5 en
 *    2.5, barras de la polea, discos).
 *
 *      peso = peso de la mejor serie × RPE / 10
 *
 * 3. Las repeticiones: las que le salen con ese peso dejando en reserva lo que pide el RPE
 *    (RIR = 10 − RPE) son el tope del rango, y el rango baja `ANCHO_RANGO` desde ahí ("10 barras
 *    × 6 a 9"). Nunca más de `REPS_TOPE`: si salen más, sube el peso un escalón; si salen menos
 *    de `REPS_PISO`, lo baja.
 *
 *      reps = 30 × (1RM / peso − 1) − RIR
 *
 * Es una sola recomendación para todas las series y no cambia mientras anota. Todo puro.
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

/** Repeticiones del rango (entrenador, 2026-12-02: "con tope de 12 repeticiones [...] un rango que abarque unas 3"). */
export const REPS_TOPE = 12;
export const REPS_PISO = 6;
export const ANCHO_RANGO = 3;

function rirDe(rpe: number): number {
  return Math.min(5, Math.max(0, 10 - rpe));
}

/** El peso (kg) de partida: el RPE como porcentaje del peso de su mejor serie. */
export function pesoSegunRpe(mejor: Pick<MejorSerie, "peso">, semana: Pick<SemanaCiclo, "objetivo">): number {
  return mejor.peso * (semana.objetivo / 10);
}

/** Cuántas repeticiones salen con `kg` dejando en reserva lo que pide el RPE de la semana. */
export function repsParaRpe(unoRm: number, kg: number, semana: Pick<SemanaCiclo, "objetivo">): number {
  return Math.floor(30 * (unoRm / kg - 1) - rirDe(semana.objetivo) + 1e-9);
}

/** Los pesos que de verdad hay (en kg): el más cercano, el siguiente y el anterior (null si no hay). */
export interface Escalones { cerca(kg: number): number; arriba(kg: number): number; abajo(kg: number): number | null }

/** De `paso` en `paso` kg (las mancuernas, de 2.5 en 2.5). */
export function escalonesDe(paso: number): Escalones {
  return {
    cerca: (kg) => Math.max(paso, Math.round(kg / paso) * paso),
    arriba: (kg) => kg + paso,
    abajo: (kg) => (kg - paso >= paso ? kg - paso : null),
  };
}

export interface Recomendacion { kg: number; repsMin: number; repsMax: number }

/** El peso (en lo que hay) y el rango de repeticiones para esta semana. */
export function recomendacion(mejor: MejorSerie, semana: Pick<SemanaCiclo, "objetivo">, esc: Escalones): Recomendacion {
  let kg = esc.cerca(pesoSegunRpe(mejor, semana));
  let reps = repsParaRpe(mejor.unoRm, kg, semana);
  for (let k = 0; k < 60 && reps > REPS_TOPE; k++) { kg = esc.arriba(kg); reps = repsParaRpe(mejor.unoRm, kg, semana); }
  for (let k = 0; k < 60 && reps < REPS_PISO; k++) {
    const menos = esc.abajo(kg);
    if (menos === null) break;
    const r = repsParaRpe(mejor.unoRm, menos, semana);
    if (r > REPS_TOPE) break;
    kg = menos; reps = r;
  }
  const repsMax = Math.min(REPS_TOPE, Math.max(1, reps));
  return { kg, repsMin: Math.max(1, repsMax - ANCHO_RANGO), repsMax };
}

/**
 * Una serie que se sale de lo creíble (entrenador, 2026-12-02: "si en una serie superan +20 % de
 * su repetición máxima, que les mande una alerta"): con más de `MIN_ENTRENOS_ALERTA`
 * entrenamientos registrados, su 1RM estimado (Epley) pasa en más de 20 % al mejor que ha hecho
 * en ese ejercicio. Con pocos entrenamientos su máximo todavía no dice nada.
 */
export const MIN_ENTRENOS_ALERTA = 3;
export const MARGEN_ALERTA = 1.2;
export function serieExagerada(sesiones: readonly Sesion[], ejercicioId: string, kg: number, reps: number): boolean {
  if (sesiones.length <= MIN_ENTRENOS_ALERTA || !(kg > 0) || !(reps >= 1)) return false;
  const mejor = mejorSerie(sesiones, ejercicioId);
  if (!mejor) return false;
  return kg * (1 + Math.min(reps, REPS_MAX_ESTIMACION) / 30) > mejor.unoRm * MARGEN_ALERTA;
}

/** Kg redondeados a lo que se carga en el gym: de medio en medio kilo. */
export function redondearKg(kg: number): number {
  return Math.round(kg * 2) / 2;
}
