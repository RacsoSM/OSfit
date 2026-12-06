/**
 * La racha de poderes de las mascotas (entrenador, 2026-12-06): aparte de la racha normal, que
 * no cambia. Solo cuentan los días en que de verdad vino.
 *
 * - Asistencia: suma 1.
 * - Falta entre semana sin justificar: rompe.
 * - Falta revivida con un comodín (el del mes o el de la tienda): ni suma ni rompe (entrenador,
 *   2026-12-06: "que los comodines de racha sí protejan la racha [...] de las mascotas"). Antes
 *   rompía.
 * - Falta revivida con el premio de la ruleta: rompe, aunque en la racha normal no cuente.
 * - Falta que justificó el entrenador: ni suma ni rompe, como el fin de semana.
 * - Fin de semana sin registro: ni suma ni rompe.
 * - Hoy entre semana sin registro todavía: día de gracia, no rompe.
 *
 * GEMELO: `rachaDePoderes` en `web/src/rachaPoderes.ts`.
 */

export interface AsistenciaParaPoderes {
  fecha: string;
  asistio: boolean;
  justificada: boolean;
  justificadaPorCliente?: boolean;
  comodinTienda?: boolean;
  ganadaEnRuleta?: boolean;
}

/** Con cuánta racha de poderes se activa el poder de la mascota. */
export const RACHA_MINIMA_PODER = 3;

type Dia = "suma" | "rompe" | "neutro";

function esDiaHabil(fecha: string): boolean {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return dia !== 0 && dia !== 6;
}

function moverDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Qué hace cada registro. Con varios el mismo día, gana el mejor: venir, luego neutro. */
function clasificar(a: AsistenciaParaPoderes): Dia {
  if (a.asistio) return "suma";
  if (a.ganadaEnRuleta === true) return "rompe";
  if (a.justificada || a.comodinTienda === true) return "neutro";
  return "rompe";
}

export function rachaDePoderes(asistencias: readonly AsistenciaParaPoderes[], hoy: string): number {
  const dias = new Map<string, Dia>();
  const orden: Record<Dia, number> = { suma: 2, neutro: 1, rompe: 0 };
  for (const a of asistencias) {
    const d = clasificar(a);
    const antes = dias.get(a.fecha);
    if (antes === undefined || orden[d] > orden[antes]) dias.set(a.fecha, d);
  }
  let fecha = hoy;
  // Día de gracia: hoy sin registro no rompe.
  if (!dias.has(fecha)) fecha = moverDias(fecha, -1);
  let racha = 0;
  for (let i = 0; i < 3650; i++) {
    const d = dias.get(fecha);
    if (d === "suma") racha++;
    else if (d === "rompe") break;
    else if (d === undefined && esDiaHabil(fecha)) break;
    fecha = moverDias(fecha, -1);
  }
  return racha;
}
