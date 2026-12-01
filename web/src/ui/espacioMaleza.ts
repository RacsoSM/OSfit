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
  // Maleza repartida en rectángulo por los 4 cuadrantes y esquinas (índices 24..89):
  [-22.2, -4.4], [-19.2, -7.4], [-16.2, -10.4], [-11.7, -14.9], [-5.7, -20.9], [-4.2, -22.4], [-18.7, -4.9], [-9.7, -13.9],
  [-5.2, -18.4], [-2.2, -21.4], [-17.7, -2.9], [-11.7, -8.9], [-7.2, -13.4], [-2.7, -17.9], [-1.2, -19.4], [-14.2, -3.4],
  [-6.7, -10.9], [-5.2, -12.4], [-14.7, 0.1], [-7.2, -7.4], [-4.2, -10.4], [-6.7, -4.9], [-5.7, -2.9], [-1.2, -7.4],
  [-9.7, 4.1], [5.3, -10.9], [-10.2, 7.6], [-8.7, 6.1], [3.3, -5.9], [5.3, -4.9], [6.8, -6.4], [8.3, -7.9],
  [6.3, -2.9], [9.3, -5.9], [10.8, -7.4], [8.3, -1.9], [12.3, -2.9], [11.3, 1.1], [14.3, -1.9], [15.3, 0.1],
  [11.3, 7.1], [6.3, 15.1], [9.3, 12.1], [14.3, 10.1], [4.8, 22.6], [18.3, 9.1], [21.3, 6.1], [22.8, 4.6],
  [9.8, 20.6], [11.3, 19.1], [12.8, 17.6], [9.3, 24.1], [10.8, 22.6], [13.8, 19.6], [19.8, 13.6], [9.8, 26.6],
  [11.3, 25.1], [10.8, 28.6], [12.3, 27.1], [15.3, 24.1], [22.8, 16.6], [24.3, 15.1], [25.8, 13.6], [17.3, 25.1],
  [18.8, 23.6], [23.3, 19.1],
  // La que quedó donde se retiraron árboles (entrenador, 2026-12-01: "más maleza, menos árboles"), índices 90 en adelante:
  [8.9, 0.4], [9.7, 5.4], [2.5, 9.2], [-1.2, 2.8], [4.5, 11.4], [12.9, 9.2], [7.3, -1], [6.7, 11],
  [13.8, 1.3], [-0.7, -1.7], [7.8, 14.3], [17.4, 10.7], [10.5, -2.7], [-2.3, -2.4], [4.9, -3.4], [-4.1, 2.4],
  [7.1, -4.8], [-4.6, -0.9], [-26.2, -5.7], [-23.6, -7.1], [-15.6, -15.1], [-11.6, -19.1], [-6.2, -25.7], [-15.5, -12.4],
  [-7.5, -20.4], [-3.5, -24.4], [-14.2, -9.7], [-6.2, -17.7], [-3.6, -19.1], [-0.9, -17.9], [0.5, -20.4], [1.8, -17.7],
  [-15.5, 3.6], [-11.6, 4.8], [-7.5, 3.6], [13.8, -5.7], [16.5, -4.4], [7.1, 22.1], [8.5, 19.6], [8.4, 24.9],
  [9.8, 22.3], [12.4, 20.9], [12.5, 23.6], [20.5, 15.6], [23.1, 14.1], [17.8, 22.3], [21.8, 18.3], [28.4, 12.9],
  [12.5, 31.6], [20.5, 23.6], [27.1, 18.1], [28.5, 15.6],
];

/**
 * La maleza que quedó debajo de los lugares, del río o de los caminos nuevos: ya no se ve ni se
 * limpia (se cuenta como limpia). No se borra de `MALEZA` porque el servidor la guarda por número.
 */
export const MALEZA_RETIRADA: ReadonlySet<number> = new Set([3, 11, 21, 25, 30, 31, 34, 36, 39, 40, 41, 42, 43, 44, 47, 49, 51, 52, 54, 55, 57, 70, 71]);

/** Cuánto ocupa cada matorral (radio, en cuadros). */
export const RADIO_MALEZA = 0.9;

const ruido = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** Un obstáculo natural del principio (maleza, tronco caído, piedras o zarzas): varía según `n`. */
export function pintarMaleza(v: Vista, n: number): void {
  const [i, j] = MALEZA[n]!;
  const c = v.c, w = v.tw / 2;
  const [x, y] = p(v, i, j);
  const tipo = n % 4;
  c.fillStyle = "rgba(80, 65, 30, 0.42)";
  c.beginPath(); c.ellipse(x, y, v.tw * RADIO_MALEZA * 0.58, v.th * RADIO_MALEZA * 0.58, 0, 0, Math.PI * 2); c.fill();

  if (tipo === 1) {
    // Tronco caído con musgo y ramitas secas.
    c.save();
    c.translate(x, y);
    c.rotate(-0.28 + (ruido(n * 7) - 0.5) * 0.35);
    c.fillStyle = "#5c3b20";
    c.beginPath(); c.roundRect(-w * 0.85, -w * 0.22, w * 1.7, w * 0.42, w * 0.18); c.fill();
    c.fillStyle = "#7a5230";
    c.beginPath(); c.roundRect(-w * 0.8, -w * 0.2, w * 1.6, w * 0.2, w * 0.1); c.fill();
    c.fillStyle = "#4d8a32";
    for (const mx of [-0.4, 0.15, 0.48]) { c.beginPath(); c.ellipse(w * mx, -w * 0.16, w * 0.22, w * 0.11, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
    return;
  }

  if (tipo === 2) {
    // Montón de piedras y escombros.
    const piedras: [number, number, number, string][] = [
      [-0.32, 0.08, 0.32, "#767b82"], [0.28, 0.1, 0.28, "#6c7178"], [0, 0.14, 0.36, "#8c9299"],
      [-0.14, -0.1, 0.27, "#9ea4ab"], [0.18, -0.08, 0.24, "#82888f"],
    ];
    for (const [dx, dy, r, col] of piedras) {
      c.fillStyle = col;
      c.beginPath(); c.ellipse(x + dx * w, y + dy * w * 0.6, w * r, w * r * 0.68, 0, 0, Math.PI * 2); c.fill();
    }
    return;
  }

  c.lineCap = "round";
  if (tipo === 3) {
    // Zarzas secas y matorral espinoso.
    c.fillStyle = "#5e4a2b";
    for (let k = 0; k < 5; k++) {
      const dx = (ruido(n * 11 + k) - 0.5) * w * 0.9, dy = (ruido(n * 13 + k) - 0.5) * w * 0.4;
      c.beginPath(); c.arc(x + dx, y - w * 0.18 + dy, w * (0.24 + ruido(n + k) * 0.12), 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = "#4a3319"; c.lineWidth = Math.max(1, w * 0.07);
    for (let k = 0; k < 10; k++) {
      const a = ruido(n * 19 + k) * Math.PI * 2, len = w * (0.45 + ruido(n + k * 2) * 0.45);
      c.beginPath(); c.moveTo(x, y - w * 0.1); c.lineTo(x + Math.cos(a) * len, y - w * 0.25 + Math.sin(a) * len * 0.55); c.stroke();
    }
    return;
  }

  // Tipo 0: hierbas altas, unas verdes y otras secas.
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
