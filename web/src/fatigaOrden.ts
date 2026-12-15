import type { Sesion } from "./datos";

/**
 * El orden del ejercicio en la rutina baja el peso sugerido (entrenador, 2026-12-15): no es lo
 * mismo el press banca al inicio que al final.
 *
 * - Con poco historial (opción B): fatiga del mismo músculo. Cada serie que ya hizo ese día de un
 *   ejercicio que carga el mismo músculo resta `COSTO_SERIE` (2 %), con tope `TOPE_FATIGA` (12 %).
 *   Un músculo que en uno es principal y en el otro de apoyo cuenta la mitad.
 * - Con historial (opción C): aprende de ella. Compara su 1RM estimado en ese ejercicio según
 *   cuánta fatiga llevaba, contra cuando lo hacía descansada, y aplica esa diferencia.
 *   Necesita `MIN_SESIONES` sesiones de cada caso; si no las tiene, usa la B.
 *
 * El resultado es un factor entre `TOPE_FACTOR` y 1 que se aplica a su mejor serie. Todo puro.
 */

export const COSTO_SERIE = 0.02;
export const TOPE_FATIGA = 0.12;
/** Series de un mismo ejercicio que cuentan como máximo (más no cansa más al siguiente). */
export const MAX_SERIES_CUENTAN = 5;
export const MIN_SESIONES = 3;
/** Lo más que baja el aprendizaje de ella, para no fiarse de un mal día. */
export const TOPE_FACTOR = 0.8;
/** Hasta aquí de fatiga (B) se considera "descansada". */
export const FATIGA_DESCANSADA = 0.04;
/** Cuántas sesiones recientes de cada caso se promedian. */
const RECIENTES = 8;
const REPS_MAX_ESTIMACION = 15;

export type Musculos = Record<string, number>;
/** Un ejercicio ya hecho (o anotado) antes en el día: sus músculos y cuántas series. */
export interface Previo { musculos: Musculos; series: number }

/** Cuánto se parece lo que carga uno a lo que carga el otro: 1 principal con principal, 0.5 con apoyo, 0 si no. */
export function parecido(a: Musculos, b: Musculos): number {
  let m = 0;
  for (const [g, va] of Object.entries(a)) {
    const vb = b[g];
    if (vb && va) m = Math.max(m, Math.min(va, vb));
  }
  return m;
}

/** B: la fatiga (0 a `TOPE_FATIGA`) que le dejan los ejercicios de antes al que sigue. */
export function fatigaMusculo(previos: readonly Previo[], musculos: Musculos): number {
  let f = 0;
  for (const p of previos) f += COSTO_SERIE * Math.min(MAX_SERIES_CUENTAN, p.series) * parecido(p.musculos, musculos);
  return Math.min(TOPE_FATIGA, f);
}

/** Los ejercicios anteriores a la posición `pos` de una sesión guardada, con sus músculos. */
export function previosDeSesion(s: Sesion, pos: number, musculosDe: (id: string) => Musculos | undefined): Previo[] {
  const salida: Previo[] = [];
  for (const e of s.ejercicios.slice(0, pos)) {
    const musculos = musculosDe(e.ejercicioId);
    const series = e.series.filter((x) => !x.calentamiento).length;
    if (musculos && series > 0) salida.push({ musculos, series });
  }
  return salida;
}

/** Su mejor 1RM estimado (Epley) de esa sesión en ese ejercicio; null si no hubo series con peso. */
function unoRmDeSesion(s: Sesion, ejercicioId: string): number | null {
  const e = s.ejercicios.find((x) => x.ejercicioId === ejercicioId);
  if (!e) return null;
  let mejor: number | null = null;
  for (const x of e.series) {
    const peso = x.peso ?? 0;
    if (x.calentamiento || !(peso > 0) || !(x.reps >= 1) || x.reps > REPS_MAX_ESTIMACION) continue;
    const v = peso * (1 + x.reps / 30);
    if (mejor === null || v > mejor) mejor = v;
  }
  return mejor;
}

const promedio = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

/**
 * C: lo que aprendió de ella, como factor entre `TOPE_FACTOR` y 1; null si todavía no hay
 * historial suficiente (hay que usar la B). `sesiones` llegan de la más nueva a la más vieja.
 * Los dos casos son "descansada" (fatiga hasta `FATIGA_DESCANSADA`) y "cansada como hoy" (la
 * fatiga de hoy, con margen de 3 puntos).
 */
export function factorAprendido(
  sesiones: readonly Sesion[], ejercicioId: string, fatigaHoy: number,
  musculosDe: (id: string) => Musculos | undefined,
): number | null {
  if (fatigaHoy <= FATIGA_DESCANSADA) return 1;
  const descansada: number[] = [];
  const cansada: number[] = [];
  for (const s of sesiones) {
    const pos = s.ejercicios.findIndex((x) => x.ejercicioId === ejercicioId);
    if (pos < 0) continue;
    const v = unoRmDeSesion(s, ejercicioId);
    if (v === null) continue;
    const musculos = musculosDe(ejercicioId);
    if (!musculos) return null;
    const f = fatigaMusculo(previosDeSesion(s, pos, musculosDe), musculos);
    if (f <= FATIGA_DESCANSADA) { if (descansada.length < RECIENTES) descansada.push(v); }
    else if (Math.abs(f - fatigaHoy) <= 0.03) { if (cansada.length < RECIENTES) cansada.push(v); }
  }
  if (descansada.length < MIN_SESIONES || cansada.length < MIN_SESIONES) return null;
  return Math.min(1, Math.max(TOPE_FACTOR, promedio(cansada) / promedio(descansada)));
}

/** El factor final para el peso sugerido: lo aprendido si hay historial, si no la fatiga del músculo. */
export function factorPorOrden(
  sesiones: readonly Sesion[], ejercicioId: string, previos: readonly Previo[], musculos: Musculos | undefined,
  musculosDe: (id: string) => Musculos | undefined,
): number {
  if (!musculos) return 1;
  const f = fatigaMusculo(previos, musculos);
  if (f <= 0) return 1;
  return factorAprendido(sesiones, ejercicioId, f, musculosDe) ?? 1 - f;
}
