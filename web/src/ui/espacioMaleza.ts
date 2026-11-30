import { p, type Vista } from "./iso";

/**
 * La maleza del principio de Mi espacio (entrenador, 2026-11-29: "que exista al principio
 * vegetación tipo pastos altos e incómodos [...] y que para limpiarlos necesites monedas"):
 * matorrales de pasto alto y hierbas secas repartidos por la pradera. Mientras estén, no se
 * puede colocar nada encima; limpiar cada uno cuesta monedas (lo cobra el servidor:
 * `limpiarEspacio` en functions/src/espacioTienda.ts, que sabe cuántos hay: `NUM_MALEZA`).
 *
 * Las posiciones son fijas (el número de cada matorral es su lugar en la lista): no cambiarlas
 * de orden, o lo ya limpiado aparecería en otro lado.
 */
export const MALEZA: readonly [number, number][] = [
  [-1, 5], [12, 4], [4.5, 12], [5, -1], [4, 4], [1, 9], [8, 5.5], [5.5, 8.5], [8, 0], [1.5, 2.5], [10, 2], [3.5, 1],
  [10.5, 6], [0, 7], [3, 10], [6, 10.5], [10, 4], [0.5, 4], [6.5, -0.5], [0.5, 5.5], [2, 4], [3, 2.5], [4.5, 10], [7, 9.5],
  // Maleza extra repartida por toda la pradera (índices 24..59):
  [-3.5, 1.2], [-2.2, 4.2], [-0.5, 9.5], [1.2, 11.5], [3.5, 13.8], [7.2, 12.5], [10.2, 10.5], [13.2, 11.2],
  [15.8, 10.2], [12.5, 0.2], [9.5, -1.2], [7.5, -3.2], [5.2, -4.8], [1.5, -5.2], [-0.5, -6.0], [-1.8, -8.5],
  [-6.8, -0.5], [-6.5, 2.0], [-5.2, 4.5], [-3.5, 7.0], [-1.5, 12.5], [2.5, 15.0], [7.8, 15.2], [12.0, 14.8],
  [15.2, 12.5], [16.2, 8.2], [16.0, 3.5], [14.8, -0.5], [17.2, -5.8], [8.8, -6.5], [4.2, -6.8], [-10.5, -3.2],
  [-7.2, 6.8], [-4.8, 17.6], [0.2, 14.2], [10.5, 13.5],
  // Maleza extra alrededor de los bordes y lugares (60..89):
  [-11.4, 9.5], [-11.4, 13.2], [-11.2, 16.2], [-8.2, 17.4], [-1.8, 17.6], [2.2, 17.8], [6.2, 17.5], [10.2, 17.4],
  [14.2, 17.0], [17.0, 15.2], [17.4, 11.2], [17.4, 6.5], [17.2, 2.2], [17.0, -1.8], [16.8, -8.2], [12.8, -9.2],
  [7.8, -9.2], [3.2, -9.2], [-1.5, -9.5], [-6.2, -10.0], [-10.2, -8.5], [-10.2, -1.5], [-9.2, 4.2], [-5.8, 4.8],
  [15.4, 9.6], [15.6, 5.8], [13.5, 13.8], [9.2, 14.8], [4.6, 16.8], [-1.2, 15.8],
];

/** Cuánto ocupa cada matorral (radio, en cuadros). */
export const RADIO_MALEZA = 0.9;

const ruido = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** Un matorral: un manchón de tierra seca con hierbas altas, unas verdes y otras secas. */
export function pintarMaleza(v: Vista, n: number): void {
  const [i, j] = MALEZA[n]!;
  const c = v.c, w = v.tw / 2;
  const [x, y] = p(v, i, j);
  c.fillStyle = "rgba(90, 70, 30, 0.45)";
  c.beginPath(); c.ellipse(x, y, v.tw * RADIO_MALEZA * 0.62, v.th * RADIO_MALEZA * 0.62, 0, 0, Math.PI * 2); c.fill();
  c.lineCap = "round";
  // Hierbas de atrás hacia adelante (las de abajo tapan a las de arriba).
  const hierbas = 34;
  const lista = Array.from({ length: hierbas }, (_, k) => {
    const a = ruido(n * 31 + k) * Math.PI * 2, r = Math.sqrt(ruido(n * 17 + k * 3)) * RADIO_MALEZA * 0.85;
    return { di: Math.cos(a) * r, dj: Math.sin(a) * r, k };
  }).sort((a, b) => a.di + a.dj - (b.di + b.dj));
  for (const { di, dj, k } of lista) {
    const [bx, by] = p(v, i + di, j + dj);
    const alto = w * (0.9 + ruido(n * 7 + k) * 1.1), incl = (ruido(n * 5 + k * 2) - 0.5) * w * 0.9;
    const seca = ruido(n * 11 + k) < 0.4;
    c.strokeStyle = seca ? ["#b89a4a", "#a8883a", "#c9ae62"][k % 3]! : ["#4f8a2e", "#5f9a36", "#3f7a26"][k % 3]!;
    c.lineWidth = Math.max(1, w * 0.07);
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + incl * 0.3, by - alto * 0.6, bx + incl, by - alto); c.stroke();
    // Algunas con espiga.
    if (k % 5 === 0) { c.fillStyle = seca ? "#d9c27a" : "#8ab85a"; c.beginPath(); c.ellipse(bx + incl, by - alto, w * 0.06, w * 0.16, incl * 0.02, 0, Math.PI * 2); c.fill(); }
  }
}

/** El rectángulo de pantalla donde cabe un matorral (para pintarlo por capas). */
export function cajaDeMaleza(v: Vista, n: number): { x: number; y: number; w: number; h: number } {
  const [i, j] = MALEZA[n]!;
  const [x, y] = p(v, i, j);
  const w = v.tw * (RADIO_MALEZA + 0.6), alto = v.tw * 1.4;
  return { x: x - w, y: y - alto, w: w * 2, h: alto + v.th * (RADIO_MALEZA + 0.6) };
}
