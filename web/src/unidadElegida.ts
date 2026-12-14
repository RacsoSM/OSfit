import type { Unidad } from "./barras";

/**
 * La unidad que la clienta eligió para un ejercicio (barras, kg o lb), recordada en este teléfono
 * (entrenador, 2026-12-14): si la cambia en la rueda, ese ejercicio abre así de ahí en adelante.
 * Sin elección, abre en la que el entrenador puso por defecto (`unidadPorDefecto` en `barras.ts`).
 */
const LLAVE = "osfit:unidad-por-ejercicio";

const valida = (u: unknown): u is Unidad => u === "kg" || u === "lb" || u === "barras";

function leer(): Record<string, Unidad> {
  try {
    const crudo = JSON.parse(localStorage.getItem(LLAVE) ?? "{}");
    const salida: Record<string, Unidad> = {};
    if (typeof crudo === "object" && crudo !== null) {
      for (const [id, u] of Object.entries(crudo)) if (valida(u)) salida[id] = u;
    }
    return salida;
  } catch {
    return {};
  }
}

export function unidadElegida(ejercicioId: string): Unidad | null {
  return leer()[ejercicioId] ?? null;
}

export function recordarUnidad(ejercicioId: string, unidad: Unidad): void {
  try {
    localStorage.setItem(LLAVE, JSON.stringify({ ...leer(), [ejercicioId]: unidad }));
  } catch {
    // Sin almacenamiento solo se olvida: abre en la unidad por defecto.
  }
}
