/**
 * Por dónde anda la mascota que acompaña (`acompanante.ts`), sin nada de three.js para poder
 * probarlo: las orillas de la pantalla y el camino de un punto a otro sin cruzar por en medio.
 */
export interface Punto { x: number; y: number }

/** Qué tan pegada a la orilla va (px del borde al centro de la mascota). */
export const ORILLA = 34;

/**
 * Las orillas por donde anda, según el tamaño de la pantalla (entrenador, 2026-12-06: "que cuando
 * camine siempre sea pegado a los bordes"): sube y baja pegada a la orilla izquierda o a la
 * derecha, y cruza pegada a la barra de abajo. Desde `arriba` (para no tapar el título).
 */
export function zonas(w: number, h: number, abajo: number): { arriba: number; abajo: number; izq: number; der: number } {
  return { arriba: Math.min(h * 0.28, 170), abajo, izq: ORILLA, der: w - ORILLA };
}

/** De qué lado de la pantalla está un punto: -1 izquierda, 1 derecha, 0 en medio. */
const ladoDe = (p: Punto, w: number): -1 | 0 | 1 => (p.x < w * 0.3 ? -1 : p.x > w * 0.7 ? 1 : 0);

/**
 * El camino de `a` a `b` sin pasar por en medio: si no están en la misma orilla de un lado, baja
 * a la franja de abajo, cruza y sube.
 */
export function camino(a: Punto, b: Punto, w: number, abajo: number): Punto[] {
  const la = ladoDe(a, w), lb = ladoDe(b, w);
  if (la !== 0 && la === lb) return [b];
  const r: Punto[] = [];
  if (a.y < abajo - 4) r.push({ x: a.x, y: abajo });
  if (Math.abs(a.x - b.x) > 2) r.push({ x: b.x, y: abajo });
  if (b.y < abajo - 4) r.push(b);
  return r.length ? r : [b];
}

