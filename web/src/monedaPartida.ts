/**
 * Premios raros en partida (entrenador, 2026-12-07):
 * - Moneda dorada: 3% de probabilidad por intento, tope 2 por día por usuario.
 * - Vida extra: 3% de probabilidad por intento, tope 1 por día por usuario.
 * El servidor aplica el límite definitivo por usuario en `hoyEnMazatlan()`.
 */

export type TipoPremioPartida = "moneda" | "vida";

export const PROB_MONEDA_PARTIDA = 0.03;
export const PROB_VIDA_PARTIDA = 0.03;
export const TOPE_MONEDAS_PARTIDA_DIA = 2;
export const TOPE_VIDAS_PARTIDA_DIA = 1;

const LLAVE_MONEDA = "osfit:moneda-partida";
const LLAVE_VIDA = "osfit:vida-partida";

function hoyLocal(ahora: Date = new Date()): string {
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, "0");
  const d = String(ahora.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function leerHoy(llave: string, ahora: Date): number {
  try {
    const raw = globalThis.localStorage?.getItem(llave);
    if (!raw) return 0;
    const d = JSON.parse(raw) as { fecha?: unknown; cuantas?: unknown };
    if (d.fecha === hoyLocal(ahora) && typeof d.cuantas === "number" && d.cuantas >= 0) return d.cuantas;
    return 0;
  } catch {
    return 0;
  }
}

function registrarHoy(llave: string, ahora: Date): void {
  try {
    const fecha = hoyLocal(ahora);
    const prev = leerHoy(llave, ahora);
    globalThis.localStorage?.setItem(llave, JSON.stringify({ fecha, cuantas: prev + 1 }));
  } catch {
    /* modo privado */
  }
}

export const monedasPartidaHoy = (ahora: Date = new Date()): number => leerHoy(LLAVE_MONEDA, ahora);
export const vidasPartidaHoy = (ahora: Date = new Date()): number => leerHoy(LLAVE_VIDA, ahora);

export function sortearMonedaPartida(azar: () => number = Math.random, ahora: Date = new Date()): boolean {
  return monedasPartidaHoy(ahora) < TOPE_MONEDAS_PARTIDA_DIA && azar() < PROB_MONEDA_PARTIDA;
}

export function registrarMonedaPartidaHoy(ahora: Date = new Date()): void {
  registrarHoy(LLAVE_MONEDA, ahora);
}

/** Sortea si en esta partida aparece una moneda (3%, máx 2/día) o una vida extra (3%, máx 1/día). */
export function sortearPremioPartida(azar: () => number = Math.random, ahora: Date = new Date()): TipoPremioPartida | null {
  if (sortearMonedaPartida(azar, ahora)) return "moneda";
  if (vidasPartidaHoy(ahora) < TOPE_VIDAS_PARTIDA_DIA && azar() < PROB_VIDA_PARTIDA) return "vida";
  return null;
}

export function registrarPremioPartidaHoy(tipo: TipoPremioPartida, ahora: Date = new Date()): void {
  registrarHoy(tipo === "moneda" ? LLAVE_MONEDA : LLAVE_VIDA, ahora);
}
