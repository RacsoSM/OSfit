import { p, type Vista } from "./iso";
import { ARBOLES, ARBOLES_RETIRADOS, CASA, GIMNASIO, RIO_PUNTOS, TRAMOS, enTerrenoDeLugar } from "./pradera";
import { MALEZA, MALEZA_RETIRADA } from "./espacioMaleza";

/**
 * Vegetación de adorno (entrenador, 2026-12-01: "falta un poco más de vegetación"): arbustos,
 * arbustos con flores, helechos y matas de flores por el campo abierto, donde quedaron claros al
 * retirar árboles. Solo adorno: no se tocan ni se quitan. No cae en caminos, río, edificios, los
 * terrenos de los lugares ni encima de árboles o maleza. Siempre la misma (sale de `ruido`).
 */
export interface Planta { i: number; j: number; tipo: "arbusto" | "flores" | "helecho"; s: number; flor: string }

const ruido = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
const FLORES = ["#ffe27a", "#ff9ec7", "#ffffff", "#c9a7ff", "#ff8a5c"] as const;

function distSegmento(i: number, j: number, a0: number, b0: number, a1: number, b1: number): number {
  const di = a1 - a0, dj = b1 - b0, l2 = di * di + dj * dj;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((i - a0) * di + (j - b0) * dj) / l2));
  return Math.hypot(i - a0 - t * di, j - b0 - t * dj);
}

function libre(i: number, j: number): boolean {
  if (enTerrenoDeLugar(i, j)) return false;
  for (const [i0, i1, j0, j1] of [CASA, GIMNASIO]) if (i > i0 - 1.2 && i < i1 + 1.2 && j > j0 - 1.2 && j < j1 + 1.2) return false;
  // La plaza de la fuente, frente a la casa y el gimnasio.
  if (Math.hypot(i - 6.2, j - 6.2) < 2.2) return false;
  if (TRAMOS.some(([a, b, c, d]) => distSegmento(i, j, a, b, c, d) < 1.0)) return false;
  if (RIO_PUNTOS.some((a, k) => RIO_PUNTOS[k + 1] && distSegmento(i, j, a[0], a[1], RIO_PUNTOS[k + 1]![0], RIO_PUNTOS[k + 1]![1]) < 1.5)) return false;
  if (ARBOLES.some(([a, b], n) => !ARBOLES_RETIRADOS.has(n) && Math.hypot(i - a, j - b) < 1.1)) return false;
  if (MALEZA.some(([a, b], n) => !MALEZA_RETIRADA.has(n) && Math.hypot(i - a, j - b) < 1.0)) return false;
  return true;
}

/** Una rejilla con tirón al azar por la pradera visible; se queda lo que cae libre. */
function sembrar(): Planta[] {
  const res: Planta[] = [];
  let k = 0;
  for (let i = -19; i <= 31; i += 2.1) for (let j = -17; j <= 23; j += 2.1) {
    k++;
    // Lejos del centro del mapa, más ralo (allá ya están el bosque y las orillas).
    if (Math.hypot(i - 6, j - 3) > 24) continue;
    const pi = i + (ruido(k * 3.1) - 0.5) * 1.6, pj = j + (ruido(k * 7.7) - 0.5) * 1.6;
    if (ruido(k * 1.9) < 0.3 || !libre(pi, pj)) continue;
    const r = ruido(k * 5.3);
    const tipo = r < 0.45 ? "flores" : r < 0.8 ? "arbusto" : "helecho";
    res.push({ i: +pi.toFixed(2), j: +pj.toFixed(2), tipo, s: 0.85 + ruido(k * 9.1) * 0.4, flor: FLORES[Math.floor(ruido(k * 4.4) * FLORES.length)]! });
  }
  return res;
}
export const VEGETACION: readonly Planta[] = sembrar();

/** Arbusto redondo, con flores si `flor`. */
export function pintarArbusto(v: Vista, i: number, j: number, s: number, flor: string | null): void {
  const [x, y] = p(v, i, j), k = (v.tw / 2) * s, c = v.c;
  c.fillStyle = "rgba(0,0,0,0.16)"; c.beginPath(); c.ellipse(x, y, k * 0.6, k * 0.25, 0, 0, Math.PI * 2); c.fill();
  for (const [dx, dy, r, claro] of [[-0.3, -0.25, 0.36, 0], [0.3, -0.25, 0.36, 0], [0, -0.45, 0.42, 1], [0, -0.2, 0.38, 0]] as const) {
    c.fillStyle = claro ? "#5aa548" : "#3f8a3a"; c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, Math.PI * 2); c.fill();
  }
  if (flor) { c.fillStyle = flor; for (const [dx, dy] of [[-0.25, -0.45], [0.2, -0.6], [0.1, -0.3], [-0.05, -0.7]] as const) { c.beginPath(); c.arc(x + dx * k, y + dy * k, k * 0.07, 0, Math.PI * 2); c.fill(); } }
}

/** Helecho: hojas largas en abanico. */
export function pintarHelecho(v: Vista, i: number, j: number, s: number): void {
  const [x, y] = p(v, i, j), k = (v.tw / 2) * s, c = v.c;
  c.fillStyle = "rgba(0,0,0,0.14)"; c.beginPath(); c.ellipse(x, y, k * 0.55, k * 0.2, 0, 0, Math.PI * 2); c.fill();
  for (let n = -3; n <= 3; n++) {
    const a = -Math.PI / 2 + n * 0.38;
    c.fillStyle = n % 2 ? "#4f9a3c" : "#3f8a3a";
    c.beginPath(); c.ellipse(x + Math.cos(a) * k * 0.35, y + Math.sin(a) * k * 0.35, k * 0.42, k * 0.1, a, 0, Math.PI * 2); c.fill();
  }
}

/** Mata de flores en el pasto (va en el suelo: es plana). */
export function pintarMataDeFlores(v: Vista, i: number, j: number, s: number, flor: string, n: number): void {
  const c = v.c, k = (v.tw / 2) * s;
  const [x, y] = p(v, i, j);
  c.fillStyle = "rgba(60, 130, 50, 0.45)"; c.beginPath(); c.ellipse(x, y, k * 0.7, k * 0.32, 0, 0, Math.PI * 2); c.fill();
  for (let q = 0; q < 9; q++) {
    const dx = (ruido(n * 11 + q) - 0.5) * k * 1.2, dy = (ruido(n * 13 + q * 2) - 0.5) * k * 0.5;
    c.fillStyle = q % 3 === 0 ? "#ffffff" : flor;
    c.beginPath(); c.arc(x + dx, y + dy, Math.max(1.2, k * 0.09), 0, Math.PI * 2); c.fill();
  }
}
