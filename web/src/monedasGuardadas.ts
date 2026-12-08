/**
 * Las últimas monedas del Arcade, guardadas en el teléfono por cuenta (entrenador, 2026-12-08:
 * "siento que las monedas tardan en cargar, haz que guarden su último estado para que salgan de
 * inmediato"). El contador, la hoja de monedas y Robos las muestran mientras llega la cartera del
 * servidor, que siempre manda: en cuanto llega, se pinta y se guarda.
 */

let cuenta: string | null = null;
const llave = (c: string) => `osfit:monedas:${c}`;

/** Quién está conectado (al iniciar sesión): cada cuenta guarda y lee las suyas. */
export function ponerCuentaMonedas(c: string | null): void { cuenta = c; }

export function monedasGuardadas(): number | null {
  if (!cuenta) return null;
  try {
    const raw = globalThis.localStorage?.getItem(llave(cuenta));
    const n = Number(raw);
    return raw !== null && raw !== undefined && Number.isInteger(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

export function guardarMonedas(n: number): void {
  if (!cuenta || !Number.isInteger(n) || n < 0) return;
  try {
    if (globalThis.localStorage?.getItem(llave(cuenta)) !== String(n)) globalThis.localStorage?.setItem(llave(cuenta), String(n));
  } catch { /* sin espacio o modo privado: solo se pierde el atajo */ }
}

/** Las monedas a mostrar: las del servidor si ya llegaron (y se guardan), o las guardadas, o "…". */
export function monedasParaMostrar(delServidor: number | null | undefined): number | string {
  if (typeof delServidor === "number") { guardarMonedas(delServidor); return delServidor; }
  return monedasGuardadas() ?? "…";
}
