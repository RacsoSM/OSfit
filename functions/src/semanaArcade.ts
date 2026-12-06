/**
 * La tabla semanal de los juegos del Arcade (entrenador, 2026-12-06: "que los marcadores de los
 * juegos se dividan en dos, el histórico [...] y uno semanal [...] que cada semana esos 3 primeros
 * lugares les dé una recompensa"). Plan en `docs/backlog-2.md`, sección 29.
 *
 * La semana va de lunes a domingo en Mazatlán y se nombra por su lunes (AAAA-MM-DD). Cada juego
 * guarda en el documento de cada quien `semanal: { [lunes]: mejor }`, su mejor partida de cada
 * semana; así el cierre del lunes lee la semana que acaba aunque ya se esté jugando la nueva.
 *
 * Premios por juego: 1º 10 monedas, 2º 6, 3º 3; 4º y 5º una vida extra. Empates: el premio
 * completo a cada quien, y el lugar que sigue es el siguiente número ("1, 2, 2, 3").
 */

/** La primera semana con premios (entrenador, 2026-12-06: "la primera semana empieza mañana"). */
export const PRIMERA_SEMANA = "2026-12-07";

/** Cuántas semanas se guardan en `semanal` (las más viejas se borran al guardar una partida). */
export const SEMANAS_GUARDADAS = 6;

export interface Premio { monedas: number; vidas: number }

/** GEMELO: `PREMIOS_SEMANA` en `web/src/semanaArcade.ts`. */
export const PREMIOS_SEMANA: Readonly<Record<number, Premio>> = {
  1: { monedas: 10, vidas: 0 },
  2: { monedas: 6, vidas: 0 },
  3: { monedas: 3, vidas: 0 },
  4: { monedas: 0, vidas: 1 },
  5: { monedas: 0, vidas: 1 },
};

function moverDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** El lunes de la semana de `fecha` (AAAA-MM-DD). */
export function lunesDe(fecha: string): string {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return moverDias(fecha, -((dia + 6) % 7));
}

/** El lunes de la semana anterior a la de `fecha`. */
export const semanaAnterior = (fecha: string): string => moverDias(lunesDe(fecha), -7);

/** Mazatlán está en UTC-7 todo el año (sin horario de verano desde 2022). */
const DESFASE_MAZATLAN_H = 7;

/** Cuándo cierra la semana del lunes `semana`: el lunes siguiente a las 00:00 de Mazatlán (ISO). */
export function cierreDe(semana: string): string {
  return `${moverDias(semana, 7)}T${String(DESFASE_MAZATLAN_H).padStart(2, "0")}:00:00.000Z`;
}

/** Las semanas que ya no se guardan, de las que trae el documento. */
export function semanasViejas(semanal: Readonly<Record<string, unknown>>, semana: string): string[] {
  const limite = moverDias(semana, -7 * (SEMANAS_GUARDADAS - 1));
  return Object.keys(semanal).filter((k) => k < limite);
}

export interface Puntaje { clienteId: string; puntos: number }

/** Lugares de la semana: "1, 2, 2, 3" (empatados comparten lugar y el siguiente es el que sigue). */
export function lugares<T extends Puntaje>(puntajes: readonly T[]): (T & { puesto: number })[] {
  const o = puntajes.filter((p) => p.puntos > 0).sort((a, b) => b.puntos - a.puntos);
  let puesto = 0;
  return o.map((p, i) => {
    if (i === 0 || o[i - 1]!.puntos !== p.puntos) puesto++;
    return { ...p, puesto };
  });
}

/** Quiénes ganan algo en un juego esta semana, con su premio. */
export function premiosDeLaSemana(puntajes: readonly Puntaje[]): { clienteId: string; puesto: number; premio: Premio }[] {
  return lugares(puntajes)
    .filter((p) => PREMIOS_SEMANA[p.puesto])
    .map((p) => ({ clienteId: p.clienteId, puesto: p.puesto, premio: PREMIOS_SEMANA[p.puesto]! }));
}
