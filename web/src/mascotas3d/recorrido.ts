/**
 * Por dónde anda la mascota que acompaña (`acompanante.ts`), sin nada de three.js para poder
 * probarlo: las orillas de la pantalla y el camino de un punto a otro sin cruzar por en medio.
 */
export interface Punto { x: number; y: number }

/**
 * Las orillas por donde anda, según el tamaño de la pantalla: franjas a los lados (fuera del 60%
 * de en medio) y la de abajo, encima de la barra.
 */
export function zonas(w: number, h: number, abajo: number): { arriba: number; abajo: number; izq: [number, number]; der: [number, number] } {
  const lado = Math.max(44, Math.min(w * 0.2, 120));
  return { arriba: Math.min(h * 0.28, 170), abajo, izq: [38, lado], der: [w - lado, w - 38] };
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

