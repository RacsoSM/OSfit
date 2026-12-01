import { MALEZA, MALEZA_RETIRADA, cajaDeMaleza, pintarMaleza } from "./espacioMaleza";
import { luzDe, objetoDe, pastoDe, pintarObra, type ObjetoPradera } from "./espacioCatalogo";
/**
 * Los gráficos de la pradera de Mi espacio (entrenador, 2026-11-25: "un poco más realista"; eligió
 * esta propuesta): isométrica con texturas, luz desde arriba a la izquierda y sombras. El acomodo
 * (camino, casa, gimnasio y árboles) está en `pradera.ts`.
 */
import { ruido } from "./gimnasioFondo";
import { p, poligono, type Vista } from "./iso";
import { ARBOLES, ARBOLES_RETIRADOS, BOSQUE_EXTERIOR, CASA, GIMNASIO, JARDIN_MANSION, MANSION, MUELLE, PUENTES, RIO_PUNTOS, SPA, TRAMOS, ZOOLOGICO, enTerrenoDeLugar, iconoFlotante, vistaPradera, zonaDe, type Lugar, type Zona } from "./pradera";
import { VEGETACION, pintarArbusto, pintarHelecho, pintarMataDeFlores } from "./vegetacion";
import { dibujoJardinMansion, dibujoMuelle, dibujoTermas, dibujoZoologico, lagoDelMuelle, type DibujoLugar } from "./lugaresDibujo";

type Punto = [number, number];

function sombra(v: Vista, i0: number, j0: number, w: number, d: number, h: number, alfa = 0.22): void {
  // La luz viene de arriba a la izquierda: la sombra se estira hacia +i (abajo a la derecha).
  const s = h * 0.9;
  poligono(v, [p(v, i0, j0), p(v, i0 + w + s, j0), p(v, i0 + w + s, j0 + d), p(v, i0, j0 + d)], `rgba(20, 40, 15, ${alfa})`);
}

function degradado(c: CanvasRenderingContext2D, a: Punto, b: Punto, colores: string[]): CanvasGradient {
  const g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
  colores.forEach((col, k) => g.addColorStop(k / (colores.length - 1), col));
  return g;
}

/** Una cara de pared: de (i0, j0) a (i1, j1) en el piso, de z0 a z1. */
function cara(v: Vista, i0: number, j0: number, i1: number, j1: number, z0: number, z1: number, relleno: string | CanvasGradient): void {
  poligono(v, [p(v, i0, j0, z0), p(v, i1, j1, z0), p(v, i1, j1, z1), p(v, i0, j0, z1)], relleno);
}

/** Líneas a lo largo de una cara (siding, tablones, tejas): de z0 a z1 cada `paso`. */
function lineasCara(v: Vista, i0: number, j0: number, i1: number, j1: number, z0: number, z1: number, paso: number, color: string): void {
  const c = v.c;
  c.strokeStyle = color; c.lineWidth = 1;
  for (let z = z0 + paso; z < z1 - 0.01; z += paso) { c.beginPath(); c.moveTo(...p(v, i0, j0, z)); c.lineTo(...p(v, i1, j1, z)); c.stroke(); }
}

/** Una ventana sobre una cara: marco blanco, vidrio con el cielo reflejado y su cruceta. */
function ventanaReal(v: Vista, i0: number, j0: number, i1: number, j1: number, z0: number, z1: number): void {
  const c = v.c;
  const m = 0.06;
  cara(v, i0, j0, i1, j1, z0, z1, "#f4f1ea");
  const fi = (i1 - i0) * m / Math.max(0.01, Math.hypot(i1 - i0, j1 - j0)), fj = (j1 - j0) * m / Math.max(0.01, Math.hypot(i1 - i0, j1 - j0));
  const a = p(v, i0 + fi, j0 + fj, z1 - m), b = p(v, i0 + fi, j0 + fj, z0 + m);
  cara(v, i0 + fi, j0 + fj, i1 - fi, j1 - fj, z0 + m, z1 - m, degradado(c, a, b, ["#cfe9ff", "#7fb6e0", "#4a7fae"]));
  // Reflejo en diagonal.
  c.save();
  c.globalAlpha = 0.35;
  cara(v, i0 + (i1 - i0) * 0.2, j0 + (j1 - j0) * 0.2, i0 + (i1 - i0) * 0.4, j0 + (j1 - j0) * 0.4, z0 + m, z1 - m, "#ffffff");
  c.restore();
  c.strokeStyle = "#f4f1ea"; c.lineWidth = Math.max(1, (v.tw / 2) * 0.06);
  const mi = (i0 + i1) / 2, mj = (j0 + j1) / 2, mz = (z0 + z1) / 2;
  c.beginPath(); c.moveTo(...p(v, mi, mj, z0)); c.lineTo(...p(v, mi, mj, z1)); c.moveTo(...p(v, i0, j0, mz)); c.lineTo(...p(v, i1, j1, mz)); c.stroke();
}

// ── Árboles ──────────────────────────────────────────────────────────────

/** Una copa hecha de racimos de hojas, cada uno con luz arriba a la izquierda. En px. */
function copaReal(c: CanvasRenderingContext2D, x: number, y: number, r: number, semilla: number, tono = 0): void {
  const racimos: [number, number, number][] = [[0, 0.25, 1], [-0.55, 0.3, 0.7], [0.55, 0.28, 0.72], [-0.3, -0.25, 0.75], [0.32, -0.22, 0.72], [0, -0.55, 0.62]];
  const base = [[46 + tono, 112, 46], [62 + tono, 140, 58], [118 + tono, 186, 92]];
  for (const [dx, dy, rr] of racimos) {
    const cx = x + dx * r + (ruido(semilla + dx * 7) - 0.5) * r * 0.15, cy = y + dy * r, rad = rr * r;
    const g = c.createRadialGradient(cx - rad * 0.4, cy - rad * 0.45, rad * 0.1, cx, cy, rad);
    g.addColorStop(0, `rgb(${base[2]!.join(",")})`); g.addColorStop(0.55, `rgb(${base[1]!.join(",")})`); g.addColorStop(1, `rgb(${base[0]!.join(",")})`);
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fill();
  }
  // Hojitas sueltas con luz.
  c.fillStyle = "rgba(190, 230, 140, 0.55)";
  for (let k = 0; k < 14; k++) {
    const a = ruido(semilla + k * 1.7) * Math.PI * 2, d = ruido(semilla + k * 3.1) * r * 0.85;
    c.beginPath(); c.arc(x + Math.cos(a) * d - r * 0.15, y + Math.sin(a) * d * 0.8 - r * 0.2, r * 0.07, 0, Math.PI * 2); c.fill();
  }
}

function arbolReal(v: Vista, i: number, j: number, n = 0): void {
  const c = v.c;
  const [bx, by] = p(v, i, j);
  const esc = 0.88 + ruido(i * 11 + j * 5 + n) * 0.24;
  const r = (v.tw / 2) * 1.15 * esc, alto = (v.zEsc ?? v.th) * 1.6 * esc;
  const tipo = Math.abs(Math.round(i * 7 + j * 13 + n)) % 4;
  // Sombra en el pasto, hacia abajo a la derecha.
  c.fillStyle = "rgba(20, 40, 15, 0.22)"; c.beginPath(); c.ellipse(bx + r * 0.7, by + r * 0.15, r * 1.1, r * 0.45, 0, 0, Math.PI * 2); c.fill();
  // Tronco que se afina.
  c.fillStyle = degradado(c, [bx - r * 0.15, 0], [bx + r * 0.15, 0], ["#8b5e3c", "#6b4428", "#4a2e1a"]);
  c.beginPath(); c.moveTo(bx - r * 0.16, by); c.lineTo(bx + r * 0.16, by); c.lineTo(bx + r * 0.08, by - alto); c.lineTo(bx - r * 0.08, by - alto); c.fill();
  if (tipo === 1) {
    // Pino alto en capas.
    const pisos: [number, number, string][] = [[0.25, 1.05, "#1d5c32"], [0.85, 0.84, "#26733f"], [1.45, 0.62, "#328c4d"]];
    for (const [dz, w, col] of pisos) {
      const y0 = by - alto * (0.55 + dz * 0.45);
      c.fillStyle = col;
      c.beginPath(); c.moveTo(bx - r * w, y0); c.lineTo(bx + r * w, y0); c.lineTo(bx, y0 - r * 1.15 * w); c.closePath(); c.fill();
    }
    return;
  }
  if (tipo === 2) {
    // Cerezo en flor rosado.
    const racimos: [number, number, number][] = [[0, 0.22, 0.98], [-0.52, 0.28, 0.7], [0.52, 0.26, 0.72], [-0.28, -0.22, 0.74], [0.3, -0.2, 0.7], [0, -0.5, 0.6]];
    const cy0 = by - alto - r * 0.48;
    for (const [dx, dy, rr] of racimos) {
      const cx = bx + dx * r, cy = cy0 + dy * r, rad = rr * r;
      const g = c.createRadialGradient(cx - rad * 0.35, cy - rad * 0.4, rad * 0.1, cx, cy, rad);
      g.addColorStop(0, "#ffd6ea"); g.addColorStop(0.55, "#f09bc2"); g.addColorStop(1, "#c96894");
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = "rgba(255, 245, 250, 0.65)";
    for (let k = 0; k < 10; k++) {
      const a = ruido(n + k * 2.1) * Math.PI * 2, d = ruido(n + k * 3.7) * r * 0.75;
      c.beginPath(); c.arc(bx + Math.cos(a) * d, cy0 + Math.sin(a) * d * 0.75, r * 0.06, 0, Math.PI * 2); c.fill();
    }
    return;
  }
  copaReal(c, bx, by - alto - r * 0.5, r, i * 13 + j * 7 + n, tipo === 3 ? 28 : 0);
}

// ── Edificios realistas ──────────────────────────────────────────────────

function casaReal(v: Vista, arreglada: boolean): Zona {
  const c = v.c;
  const [i0, i1, j0, j1, h] = CASA;
  sombra(v, i0, j0, i1 - i0, j1 - j0, h + 1, 0.25);
  // Paredes: desgastadas si aún no se restaura, cálidas y limpias cuando ya se arregló.
  cara(v, i0, j1, i1, j1, 0, h, degradado(c, p(v, i0, j1, h), p(v, i0, j1, 0), arreglada ? ["#fbf3e4", "#eadcc2"] : ["#cfc6b4", "#a99e8b"]));
  cara(v, i1, j0, i1, j1, 0, h, degradado(c, p(v, i1, j0, h), p(v, i1, j0, 0), arreglada ? ["#e9dcc4", "#d3c1a2"] : ["#bdb39f", "#978c78"]));
  lineasCara(v, i0, j1, i1, j1, 0, h, 0.17, arreglada ? "rgba(150, 120, 80, 0.18)" : "rgba(70, 58, 42, 0.28)");
  lineasCara(v, i1, j0, i1, j1, 0, h, 0.17, arreglada ? "rgba(120, 95, 60, 0.2)" : "rgba(60, 48, 34, 0.3)");
  // Zócalo de piedra.
  cara(v, i0, j1, i1, j1, 0, 0.18, arreglada ? "#b9ad9a" : "#7e7668"); cara(v, i1, j0, i1, j1, 0, 0.18, arreglada ? "#a39784" : "#6c6457");
  // Puerta de madera con su escalón y ventanas.
  cara(v, i1, 6.2, i1, 6.8, 0, 1.05, degradado(c, p(v, i1, 6.2, 1.05), p(v, i1, 6.2, 0), arreglada ? ["#9a6a40", "#6e4527"] : ["#6b4d34", "#483220"]));
  const [px, py] = p(v, i1, 6.7, 0.5); c.fillStyle = arreglada ? "#e6c25a" : "#8c7a52"; c.beginPath(); c.arc(px, py, Math.max(1, (v.tw / 2) * 0.06), 0, Math.PI * 2); c.fill();
  poligono(v, [p(v, i1, 6.1), p(v, i1 + 0.3, 6.1), p(v, i1 + 0.3, 6.9), p(v, i1, 6.9)], arreglada ? "#c9bfae" : "#8a8070");
  if (arreglada) {
    ventanaReal(v, i1, 5.6, i1, 6.0, 0.6, 1.25);
    ventanaReal(v, i1, 7.0, i1, 7.4, 0.6, 1.25);
    ventanaReal(v, 2.1, j1, 3.4, j1, 0.6, 1.25);
    // Arbustos cuidados al pie del frente.
    for (let k = 0; k < 5; k++) {
      const [x, y] = p(v, i0 + 0.3 + k * 0.48, j1 + 0.18, 0.1);
      copaReal(c, x, y, (v.tw / 2) * 0.32, 40 + k, -10);
    }
  } else {
    // Ventanas polvosas con tablas cruzadas y grietas en la pared.
    for (const [a, b, d, e] of [[i1, 5.6, i1, 6.0], [i1, 7.0, i1, 7.4], [2.1, j1, 3.4, j1]] as const) {
      cara(v, a, b, d, e, 0.6, 1.25, "#4b453e");
      cara(v, a, b, d, e, 0.85, 0.96, "#85623d");
    }
    c.strokeStyle = "rgba(65, 55, 42, 0.55)"; c.lineWidth = 1.2;
    const g1 = p(v, 2.0, j1, 1.5), g2 = p(v, 2.35, j1, 0.9), g3 = p(v, 2.25, j1, 0.45);
    c.beginPath(); c.moveTo(g1[0], g1[1]); c.lineTo(g2[0], g2[1]); c.lineTo(g3[0], g3[1]); c.stroke();
  }
  // Chimenea y techo de tejas.
  const jm = (j0 + j1) / 2;
  const ladrillo: [string, string, string] = ["#a8553f", "#8f4434", "#7a392c"];
  poligono(v, [p(v, i0 - 0.15, j0 - 0.15, h), p(v, i1 + 0.15, j0 - 0.15, h), p(v, i1 + 0.15, jm, h + 1.2), p(v, i0 - 0.15, jm, h + 1.2)], arreglada ? "#7a3b30" : "#4f322c");
  cara(v, 2.3, 6.0, 2.7, 6.0, h + 0.6, h + 1.7, ladrillo[1]); cara(v, 2.7, 5.6, 2.7, 6.0, h + 0.6, h + 1.7, ladrillo[2]);
  poligono(v, [p(v, 2.3, 5.6, h + 1.7), p(v, 2.7, 5.6, h + 1.7), p(v, 2.7, 6.0, h + 1.7), p(v, 2.3, 6.0, h + 1.7)], "#5a2a22");
  poligono(v, [p(v, i1, j0, h), p(v, i1, j1, h), p(v, i1, jm, h + 1.2)], degradado(c, p(v, i1, jm, h + 1.2), p(v, i1, j0, h), arreglada ? ["#f1e6d0", "#d9c8aa"] : ["#c7bca6", "#9f9480"]));
  const frente: Punto[] = [p(v, i0 - 0.15, j1 + 0.15, h), p(v, i1 + 0.15, j1 + 0.15, h), p(v, i1 + 0.15, jm, h + 1.2), p(v, i0 - 0.15, jm, h + 1.2)];
  poligono(v, frente, degradado(c, frente[3]!, frente[0]!, arreglada ? ["#b65a45", "#8e3f30"] : ["#6e493d", "#4f332a"]));
  if (!arreglada) {
    // Parche de madera en el techo dañado.
    poligono(v, [p(v, 2.6, j1 - 0.2, h + 0.35), p(v, 3.4, j1 - 0.2, h + 0.35), p(v, 3.4, j1 - 0.65, h + 0.8), p(v, 2.6, j1 - 0.65, h + 0.8)], "#7d5b3a");
  }
  // Hileras de tejas: líneas paralelas a la cumbrera.
  c.strokeStyle = "rgba(60, 20, 15, 0.35)"; c.lineWidth = 1;
  for (let f = 0.12; f < 1; f += 0.12) {
    const jj = jm + (j1 + 0.15 - jm) * f, zz = h + 1.2 - 1.2 * f;
    c.beginPath(); c.moveTo(...p(v, i0 - 0.15, jj, zz)); c.lineTo(...p(v, i1 + 0.15, jj, zz)); c.stroke();
  }
  c.strokeStyle = "#5e2a20"; c.lineWidth = Math.max(1.5, (v.tw / 2) * 0.08);
  c.beginPath(); c.moveTo(...p(v, i0 - 0.15, jm, h + 1.2)); c.lineTo(...p(v, i1 + 0.15, jm, h + 1.2)); c.stroke();
  iconoFlotante(v, (i0 + i1) / 2, (j0 + j1) / 2, h + 2.3, "🏠", "#ffd45c");
  return zonaDe(v, "casa", i0, i1, j0, j1, h + 2.5);
}

function gimnasioReal(v: Vista, arreglado: boolean): Zona {
  const c = v.c;
  const [i0, i1, j0, j1, h] = GIMNASIO;
  sombra(v, i0, j0, i1 - i0, j1 - j0, h, 0.28);
  // Concreto con juntas verticales (opaco si aún no se restaura).
  cara(v, i0, j1, i1, j1, 0, h, degradado(c, p(v, i0, j1, h), p(v, i0, j1, 0), arreglado ? ["#7d8594", "#5f6675"] : ["#636770", "#494d54"]));
  cara(v, i1, j0, i1, j1, 0, h, degradado(c, p(v, i1, j0, h), p(v, i1, j0, 0), arreglado ? ["#5f6675", "#4a505d"] : ["#4e5259", "#3b3e45"]));
  c.strokeStyle = "rgba(30, 34, 42, 0.35)"; c.lineWidth = 1;
  for (let k = j0 + 0.65; k < j1; k += 0.65) { c.beginPath(); c.moveTo(...p(v, i1, k, 0)); c.lineTo(...p(v, i1, k, h)); c.stroke(); }
  // Fachada de vidrio con su perfilería y reflejos (polvosa si no se arregla).
  const a = p(v, i0 + 0.2, j1, 1.5), b = p(v, i0 + 0.2, j1, 0.12);
  cara(v, i0 + 0.2, j1, i1 - 0.2, j1, 0.12, 1.5, degradado(c, a, b, arreglado ? ["#bfe4ff", "#6fa6d6", "#2f5f8f"] : ["#4e5863", "#38404a", "#262c33"]));
  if (arreglado) {
    c.save(); c.globalAlpha = 0.3;
    for (const [f0, f1] of [[0.1, 0.18], [0.24, 0.27], [0.55, 0.66], [0.72, 0.75]]) cara(v, i0 + 0.2 + (i1 - i0 - 0.4) * f0!, j1, i0 + 0.2 + (i1 - i0 - 0.4) * f1!, j1, 0.12, 1.5, "#ffffff");
    c.restore();
  }
  c.strokeStyle = "#2b2f38"; c.lineWidth = Math.max(1, (v.tw / 2) * 0.06);
  for (let k = 0; k <= 6; k++) { const ii = i0 + 0.2 + ((i1 - i0 - 0.4) * k) / 6; c.beginPath(); c.moveTo(...p(v, ii, j1, 0.12)); c.lineTo(...p(v, ii, j1, 1.5)); c.stroke(); }
  c.beginPath(); c.moveTo(...p(v, i0 + 0.2, j1, 0.8)); c.lineTo(...p(v, i1 - 0.2, j1, 0.8)); c.stroke();
  cara(v, 6.4, j1, 7.1, j1, 0, 1.2, "#1f232b");
  // Pretil y techo con dos unidades de aire.
  poligono(v, [p(v, i0 - 0.1, j0 - 0.1, h + 0.2), p(v, i1 + 0.1, j0 - 0.1, h + 0.2), p(v, i1 + 0.1, j1 + 0.1, h + 0.2), p(v, i0 - 0.1, j1 + 0.1, h + 0.2)], arreglado ? "#8e96a4" : "#6c727d");
  cara(v, i0 - 0.1, j1 + 0.1, i1 + 0.1, j1 + 0.1, h, h + 0.2, "#4a505d"); cara(v, i1 + 0.1, j0 - 0.1, i1 + 0.1, j1 + 0.1, h, h + 0.2, "#3c414c");
  for (const [ai, aj] of [[5.8, 1.8], [7.3, 2.0]] as const) {
    cara(v, ai, aj + 0.6, ai + 0.7, aj + 0.6, h + 0.2, h + 0.6, "#c9ced6"); cara(v, ai + 0.7, aj, ai + 0.7, aj + 0.6, h + 0.2, h + 0.6, "#a7adb7");
    poligono(v, [p(v, ai, aj, h + 0.6), p(v, ai + 0.7, aj, h + 0.6), p(v, ai + 0.7, aj + 0.6, h + 0.6), p(v, ai, aj + 0.6, h + 0.6)], "#e3e6eb");
  }
  // Letrero sobre la entrada (apagado si no se restaura).
  const [x0, y0] = p(v, i0 + 0.5, j1, h - 0.15), [x1, y1] = p(v, i1 - 0.5, j1, h - 0.15);
  c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
  const largo = Math.hypot(x1 - x0, y1 - y0);
  c.fillStyle = "#14151a"; c.fillRect(0, -(v.tw / 2) * 0.42, largo, (v.tw / 2) * 0.8);
  c.font = `900 ${Math.round((v.tw / 2) * 0.55)}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = arreglado ? "#ffffff" : "#6f7582";
  if (arreglado) { c.shadowColor = "#ff3bd4"; c.shadowBlur = 6; }
  c.fillText("OSFIT GYM", largo / 2, 0);
  c.restore();
  iconoFlotante(v, (i0 + i1) / 2, (j0 + j1) / 2, h + 2.2, "🏋️", "#ff3bd4");
  return zonaDe(v, "gimnasio", i0, i1, j0, j1, h + 2.4);
}

function etiquetaLugar(v: Vista, lugar: Lugar, i0: number, i1: number, j0: number, j1: number, z: number, icono: string, _nombre: string, color: string, abierto: boolean, _precio: number): Zona {
  iconoFlotante(v, (i0 + i1) / 2, (j0 + j1) / 2, z, abierto ? icono : "🔒", abierto ? color : "#ffd45c");
  return zonaDe(v, lugar, i0, i1, j0, j1, z + 0.1);
}

/**
 * Un banco de neblina sobre una zona sin descubrir (entrenador, 2026-12-01: la de óvalos planos
 * "se ve horrible"): sigue la forma del terreno y está hecho de muchas nubecitas de orillas
 * difuminadas, más altas al centro. Abajo, un velo opaco con la forma del terreno tapa todo.
 * Se pinta encima de todo lo demás (ver `ORDEN_NIEBLA`), así nada se asoma entre las nubes.
 */
function nieblaMisteriosa(v: Vista, i0: number, i1: number, j0: number, j1: number, h: number): void {
  const c = v.c, u = v.tw / 2;
  const mi = (i0 + i1) / 2, mj = (j0 + j1) / 2, ri = (i1 - i0) / 2, rj = (j1 - j0) / 2;
  // La forma: un rombo de esquinas redondas (un "superóvalo") sobre el terreno.
  const borde = (escala: number, z: number): [number, number][] => Array.from({ length: 48 }, (_, k) => {
    const a = (k / 48) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
    const f = escala / Math.pow(Math.pow(Math.abs(cx), 4) + Math.pow(Math.abs(cy), 4), 0.25);
    return p(v, mi + cx * ri * f, mj + cy * rj * f, z);
  });
  // Sombra suave en el pasto alrededor.
  const [sx, sy] = p(v, mi, mj);
  const som = c.createRadialGradient(sx, sy, 0, sx, sy, (ri + rj) * u * 1.25);
  som.addColorStop(0, "rgba(30, 45, 60, 0.28)"); som.addColorStop(1, "rgba(30, 45, 60, 0)");
  c.fillStyle = som; c.fillRect(sx - (ri + rj) * u * 1.3, sy - (ri + rj) * u * 1.3, (ri + rj) * u * 2.6, (ri + rj) * u * 2.6);
  // El velo opaco: tapa por completo el terreno de adentro.
  for (const [esc, col] of [[1.02, "rgba(226, 234, 244, 0.6)"], [0.96, "#e4ebf4"]] as const) {
    poligono(v, borde(esc, 0.15), col);
  }
  // Las nubecitas, de atrás hacia adelante; más altas al centro, más bajas en la orilla.
  const puffs: { i: number; j: number; z: number; r: number }[] = [];
  let k = 0;
  for (let a = -1; a <= 1.001; a += 0.22) for (let b = -1; b <= 1.001; b += 0.22) {
    k++;
    const d = Math.pow(Math.pow(Math.abs(a), 4) + Math.pow(Math.abs(b), 4), 0.25);
    if (d > 1.02) continue;
    const centro = 1 - d;
    const jit = (n: number) => (ruido(k * n + i0 * 3.1 + j0 * 7.3) - 0.5) * 0.12;
    puffs.push({
      i: mi + (a + jit(1.7)) * ri, j: mj + (b + jit(2.9)) * rj,
      z: 0.25 + centro * h * 0.9 + ruido(k * 5.1 + i0) * 0.5,
      r: (0.85 + centro * 0.7 + ruido(k * 3.3 + j0) * 0.35) * Math.min(1.7, 0.4 + (ri + rj) * 0.1),
    });
  }
  puffs.sort((x, y) => x.i + x.j - (y.i + y.j) || x.z - y.z);
  for (const q of puffs) {
    const [x, y] = p(v, q.i, q.j, q.z), r = q.r * v.tw;
    // Sombra azulada abajo de cada nube y la nube con su luz arriba a la izquierda.
    const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.6, "rgba(244, 247, 252, 0.96)");
    g.addColorStop(0.88, "rgba(226, 234, 245, 0.45)");
    g.addColorStop(1, "rgba(226, 234, 245, 0)");
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); c.fill();
  }
  // Jirones sueltos que se escapan por la orilla, para que no tenga un borde duro.
  for (let n = 0; n < 10; n++) {
    const a = ruido(n * 4.7 + i0) * Math.PI * 2;
    const [x, y] = p(v, mi + Math.cos(a) * ri * 1.05, mj + Math.sin(a) * rj * 1.05, 0.3 + ruido(n * 2.3) * 0.6);
    const w = u * (1.6 + ruido(n * 6.1 + j0) * 1.6);
    const g = c.createRadialGradient(x, y, 0, x, y, w);
    g.addColorStop(0, "rgba(240, 245, 252, 0.7)"); g.addColorStop(1, "rgba(240, 245, 252, 0)");
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w, w * 0.35, 0, 0, Math.PI * 2); c.fill();
  }
}

/** Lo que tapa la niebla de la mansión cerrada: [i0, i1, j0, j1]. */
const NIEBLA_MANSION = [JARDIN_MANSION[0], 8.4, JARDIN_MANSION[2], -7.2] as const;

/** La neblina va encima de todo: ni árboles ni plantas de alrededor se asoman por ella. */
const ORDEN_NIEBLA = 1e6;

/** Mansión de millonarios: terraza de mármol, alas laterales, 6 columnas, fuente y techo azul real con remate dorado. */
function mansionReal(v: Vista, abierto: boolean, precio: number): Zona {
  const c = v.c, [i0, i1, j0, j1, h] = MANSION, mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
  const cum = h + 1.55;
  if (!abierto) {
    // La niebla tapa también los jardines; lo de enfrente (la avenida, la fuente) solo existe ya
    // abierta, así que no llega hasta el gimnasio.
    nieblaMisteriosa(v, ...NIEBLA_MANSION, h + 1.2);
    return etiquetaLugar(v, "mansion", i0, i1, j0, j1, cum + 0.6, "🏛️", "Mansión", "#ffd45c", false, precio);
  }
  // Gran terraza de mármol y escalinata al frente.
  poligono(v, [p(v, i0 - 0.5, j0 - 0.4), p(v, i1 + 0.5, j0 - 0.4), p(v, i1 + 0.5, j1 + 0.9), p(v, i0 - 0.5, j1 + 0.9)], "#dcd4c4");
  poligono(v, [p(v, mi - 1.1, j1 + 0.9), p(v, mi + 1.1, j1 + 0.9), p(v, mi + 1.1, j1 + 1.35), p(v, mi - 1.1, j1 + 1.35)], "#ebe4d5");
  sombra(v, i0, j0, i1 - i0, j1 - j0, h, abierto ? 0.26 : 0.14);
  // Cuerpo principal en mármol marfil con molduras doradas.
  cara(v, i0, j1, i1, j1, 0, h, abierto ? "#faf5ea" : "#b8b3a8");
  cara(v, i1, j0, i1, j1, 0, h, abierto ? "#e3dac7" : "#9c978d");
  // Franja dorada entre pisos.
  cara(v, i0, j1, i1, j1, h * 0.48, h * 0.54, "#e6b84c");
  cara(v, i1, j0, i1, j1, h * 0.48, h * 0.54, "#c99a32");
  // Pórtico majestuoso con 6 columnas blancas y doble puerta de caoba.
  for (let k = 0; k < 6; k++) {
    const ci = i0 + 0.7 + k * ((i1 - i0 - 1.4) / 5);
    cara(v, ci - 0.09, j1 + 0.12, ci + 0.09, j1 + 0.12, 0, h * 0.92, "#ffffff");
  }
  cara(v, mi - 0.75, j1 + 0.03, mi + 0.75, j1 + 0.03, 0, 1.35, "#5c3314");
  cara(v, mi - 0.85, j1 + 0.02, mi + 0.85, j1 + 0.02, 1.35, 1.5, "#ffd45c");
  // Ventanales iluminados en ambos pisos y costado.
  for (const wi of [i0 + 0.5, i0 + 1.7, i1 - 2.4, i1 - 1.2]) {
    ventanaReal(v, wi, j1, wi + 0.7, j1, 0.35, 1.35);
    ventanaReal(v, wi, j1, wi + 0.7, j1, 1.9, 2.95);
  }
  for (const wj of [j0 + 0.7, j0 + 2.2, j1 - 1.6]) {
    ventanaReal(v, i1, wj, i1, wj + 0.9, 1.9, 2.95);
  }
  // Techo real a cuatro aguas con segundo nivel y aguja dorada.
  poligono(v, [p(v, i0 - 0.3, j0 - 0.3, h), p(v, i1 + 0.3, j0 - 0.3, h), p(v, mi, mj, cum)], "#233c63");
  poligono(v, [p(v, i0 - 0.3, j1 + 0.3, h), p(v, i1 + 0.3, j1 + 0.3, h), p(v, mi, mj, cum)], "#34578c");
  poligono(v, [p(v, i1 + 0.3, j0 - 0.3, h), p(v, i1 + 0.3, j1 + 0.3, h), p(v, mi, mj, cum)], "#1c304f");
  poligono(v, [p(v, i0 - 0.3, j0 - 0.3, h), p(v, i0 - 0.3, j1 + 0.3, h), p(v, mi, mj, cum)], "#416aa8");
  const [sx, sy] = p(v, mi, mj, cum);
  c.fillStyle = "#ffd45c"; c.beginPath(); c.arc(sx, sy, Math.max(2, (v.tw / 2) * 0.22), 0, Math.PI * 2); c.fill();
  // Fuente circular de mármol frente a la entrada.
  const [fx, fy] = p(v, mi, j1 + 0.55, 0.15);
  c.fillStyle = "#efe9dc"; c.beginPath(); c.ellipse(fx, fy, v.tw * 0.55, v.th * 0.55, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#52c4eb"; c.beginPath(); c.ellipse(fx, fy, v.tw * 0.4, v.th * 0.4, 0, 0, Math.PI * 2); c.fill();
  return etiquetaLugar(v, "mansion", i0, i1, j0, j1, cum + 1.1, "🏛️", "Mansión", "#ffd45c", abierto, precio);
}

/**
 * El zoológico, el muelle y las termas en el mapa (entrenador, 2026-12-01: no se entra; se
 * mejoran desde fuera): cerrados, niebla y candado; abiertos, el ícono para tocarlos. Lo que se
 * ve adentro lo pintan las capas de `capasDeLugar` (con `lugaresDibujo.ts`).
 */
function lugarEnMapa(v: Vista, lugar: "zoologico" | "muelle" | "spa", abierto: boolean, precio: number): Zona {
  const [i0, i1, j0, j1, h] = lugar === "zoologico" ? ZOOLOGICO : lugar === "muelle" ? MUELLE : SPA;
  const [icono, color] = lugar === "zoologico" ? ["🦁", "#9dff8a"] : lugar === "muelle" ? ["⚓", "#7ef3ff"] : ["♨️", "#ff9be2"];
  if (!abierto) nieblaMisteriosa(v, i0, i1, j0, j1, h + 0.8);
  return etiquetaLugar(v, lugar, i0, i1, j0, j1, h + (abierto ? 2.6 : 1.2), icono, "", color, abierto, precio);
}

/** Pequeño farol de piedra junto a los caminos de la villa. */
function farolDeVilla(v: Vista, i: number, j: number): void {
  const c = v.c, [x, y] = p(v, i, j), u = v.tw / 2;
  c.fillStyle = "rgba(20, 40, 15, 0.22)"; c.beginPath(); c.ellipse(x + u * 0.2, y, u * 0.25, (v.th / 2) * 0.25, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(255, 229, 138, 0.2)"; c.beginPath(); c.arc(x, y - u * 0.85, u * 0.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#7a7872"; c.fillRect(x - u * 0.07, y - u * 0.75, u * 0.14, u * 0.75);
  c.fillStyle = "#ffe58a"; c.beginPath(); c.arc(x, y - u * 0.85, u * 0.15, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#52504c"; c.beginPath(); c.moveTo(x - u * 0.22, y - u * 0.92); c.lineTo(x + u * 0.22, y - u * 0.92); c.lineTo(x, y - u * 1.12); c.closePath(); c.fill();
}

/** Banca de madera con patas de hierro junto a caminos, plaza o miradores del río. */
function bancaDeVilla(v: Vista, i: number, j: number): void {
  const c = v.c, u = v.tw / 2;
  sombra(v, i - 0.45, j - 0.15, 0.9, 0.4, 0.35, 0.2);
  const a = p(v, i - 0.48, j - 0.12, 0.3), b = p(v, i + 0.48, j - 0.12, 0.3);
  const a2 = p(v, i - 0.48, j + 0.16, 0.3), b2 = p(v, i + 0.48, j + 0.16, 0.3);
  c.fillStyle = "#966134"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b2[0], b2[1]); c.lineTo(a2[0], a2[1]); c.closePath(); c.fill();
  const r1 = p(v, i - 0.48, j - 0.12, 0.72), r2 = p(v, i + 0.48, j - 0.12, 0.72);
  c.fillStyle = "#ad723e"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(r2[0], r2[1]); c.lineTo(r1[0], r1[1]); c.closePath(); c.fill();
  c.strokeStyle = "#2f2f35"; c.lineWidth = Math.max(1.2, u * 0.08);
  for (const k of [-0.4, 0.4]) {
    const t = p(v, i + k, j + 0.14, 0.3), s = p(v, i + k, j + 0.14, 0);
    c.beginPath(); c.moveTo(t[0], t[1]); c.lineTo(s[0], s[1]); c.stroke();
  }
}

/** Macizo de flores silvestres o girasoles para dar color a los claros. */
function floresDeVilla(v: Vista, i: number, j: number, tipo: "macizo" | "girasoles"): void {
  const c = v.c, [x, y] = p(v, i, j), u = v.tw / 2;
  if (tipo === "girasoles") {
    for (const dx of [-0.26, 0.04, 0.28]) {
      c.strokeStyle = "#3a8538"; c.lineWidth = Math.max(1.2, u * 0.08);
      c.beginPath(); c.moveTo(x + dx * u, y); c.lineTo(x + dx * u, y - u * (1.05 + dx * 0.4)); c.stroke();
      c.fillStyle = "#ffd12e"; c.beginPath(); c.arc(x + dx * u, y - u * (1.05 + dx * 0.4), u * 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#6b3a1a"; c.beginPath(); c.arc(x + dx * u, y - u * (1.05 + dx * 0.4), u * 0.09, 0, Math.PI * 2); c.fill();
    }
    return;
  }
  c.fillStyle = "#5c3f2b"; c.beginPath(); c.ellipse(x, y, u * 0.72, u * 0.36, 0, 0, Math.PI * 2); c.fill();
  for (let k = 0; k < 8; k++) {
    c.fillStyle = ["#ff6699", "#ffe066", "#b88cff", "#ffffff"][k % 4]!;
    c.beginPath(); c.arc(x + Math.cos(k * 2.1) * u * 0.48, y - u * 0.1 + Math.sin(k * 1.7) * u * 0.2, u * 0.13, 0, Math.PI * 2); c.fill();
  }
}

/** Roca natural con musgo para orillas de río y claros. */
function rocaDeVilla(v: Vista, i: number, j: number): void {
  const c = v.c, [x, y] = p(v, i, j), u = v.tw / 2;
  c.fillStyle = "rgba(20, 40, 15, 0.2)"; c.beginPath(); c.ellipse(x + u * 0.2, y + u * 0.05, u * 0.55, u * 0.24, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#8a9096"; c.beginPath(); c.ellipse(x, y - u * 0.15, u * 0.5, u * 0.32, 0, Math.PI, Math.PI * 2); c.lineTo(x + u * 0.5, y); c.lineTo(x - u * 0.5, y); c.closePath(); c.fill();
  c.fillStyle = "#a7adb5"; c.beginPath(); c.ellipse(x - u * 0.14, y - u * 0.26, u * 0.22, u * 0.11, -0.2, 0, Math.PI * 2); c.fill();
}

/** Fuente de piedra de la plaza central (sucia y seca hasta que se restaura con monedas). */
function fuenteDePlaza(v: Vista, i: number, j: number, arreglada: boolean): Zona | void {
  const c = v.c, [x, y] = p(v, i, j), u = v.tw / 2;
  c.fillStyle = "rgba(20, 40, 15, 0.22)"; c.beginPath(); c.ellipse(x + u * 0.25, y + u * 0.1, u * 1.15, u * 0.58, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = arreglada ? "#dcd4c4" : "#8e877a"; c.beginPath(); c.ellipse(x, y, u * 1.05, u * 0.52, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = arreglada ? "#3eb8de" : "#5e5645"; c.beginPath(); c.ellipse(x, y - u * 0.04, u * 0.82, u * 0.4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = arreglada ? "#e8e1d3" : "#7c7568"; c.fillRect(x - u * 0.14, y - u * 0.65, u * 0.28, u * 0.62);
  c.fillStyle = arreglada ? "#dcd4c4" : "#8e877a"; c.beginPath(); c.ellipse(x, y - u * 0.65, u * 0.42, u * 0.21, 0, 0, Math.PI * 2); c.fill();
  if (arreglada) {
    c.fillStyle = "#79def7"; c.beginPath(); c.ellipse(x, y - u * 0.72, u * 0.26, u * 0.13, 0, 0, Math.PI * 2); c.fill();
    return;
  }
  c.fillStyle = "#4d7832"; c.beginPath(); c.ellipse(x + u * 0.25, y + u * 0.02, u * 0.24, u * 0.12, 0, 0, Math.PI * 2); c.fill();
  return { lugar: "plaza", x: x - u * 1.8, y: y - u * 1.3, w: u * 3.6, h: u * 2.1 };
}

/** Puente de madera con barandales sobre el río (roto con tablones faltantes hasta repararlo). */
function puenteDeMadera(v: Vista, ci: number, cj: number, di: number, dj: number, arreglado: boolean): Zona | void {
  const c = v.c, len = Math.hypot(di, dj) || 1;
  const ui = di / len, uj = dj / len;
  const ni = -uj, nj = ui;
  const L = 1.45, A = 0.72;
  if (!arreglado) {
    for (const [s0, s1] of [[-L, -0.45], [0.45, L]] as const) {
      poligono(v, [
        p(v, ci + ui * s0 + ni * A, cj + uj * s0 + nj * A, 0.2),
        p(v, ci + ui * s1 + ni * A, cj + uj * s1 + nj * A, 0.2),
        p(v, ci + ui * s1 - ni * A, cj + uj * s1 - nj * A, 0.2),
        p(v, ci + ui * s0 - ni * A, cj + uj * s0 - nj * A, 0.2),
      ], "#785332");
    }
    c.strokeStyle = "#4a3019"; c.lineWidth = Math.max(1.2, (v.tw / 2) * 0.08);
    for (const s of [-L, -0.5, 0.5, L]) {
      for (const lado of [-1, 1]) {
        const base = p(v, ci + ui * s + ni * A * lado, cj + uj * s + nj * A * lado, 0.2);
        const tope = p(v, ci + ui * s + ni * A * lado, cj + uj * s + nj * A * lado, 0.45);
        c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(tope[0], tope[1]); c.stroke();
      }
    }
    const [bx, by] = p(v, ci, cj), u = v.tw / 2;
    return { lugar: "puentes", x: bx - u * 1.8, y: by - u * 1.2, w: u * 3.6, h: u * 2.2 };
  }
  // Sombra sobre el agua.
  poligono(v, [
    p(v, ci - ui * L + ni * A, cj - uj * L + nj * A, 0),
    p(v, ci + ui * L + ni * A, cj + uj * L + nj * A, 0),
    p(v, ci + ui * L - ni * A, cj + uj * L - nj * A, 0),
    p(v, ci - ui * L - ni * A, cj - uj * L - nj * A, 0),
  ], "rgba(10, 35, 50, 0.28)");
  // Tablones elevados del puente.
  poligono(v, [
    p(v, ci - ui * L + ni * A, cj - uj * L + nj * A, 0.22),
    p(v, ci + ui * L + ni * A, cj + uj * L + nj * A, 0.22),
    p(v, ci + ui * L - ni * A, cj + uj * L - nj * A, 0.22),
    p(v, ci - ui * L - ni * A, cj - uj * L - nj * A, 0.22),
  ], "#b87c42");
  c.strokeStyle = "#7a4d24"; c.lineWidth = Math.max(1, (v.tw / 2) * 0.06);
  for (let s = -1.2; s <= 1.21; s += 0.3) {
    const a = p(v, ci + ui * s + ni * A, cj + uj * s + nj * A, 0.22);
    const b = p(v, ci + ui * s - ni * A, cj + uj * s - nj * A, 0.22);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  // Barandales a los lados.
  c.strokeStyle = "#6b421f"; c.lineWidth = Math.max(1.5, (v.tw / 2) * 0.09);
  for (const lado of [-1, 1]) {
    const p1 = p(v, ci - ui * L + ni * A * lado, cj - uj * L + nj * A * lado, 0.62);
    const p2 = p(v, ci + ui * L + ni * A * lado, cj + uj * L + nj * A * lado, 0.62);
    c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.stroke();
    for (const s of [-L, 0, L]) {
      const base = p(v, ci + ui * s + ni * A * lado, cj + uj * s + nj * A * lado, 0.22);
      const tope = p(v, ci + ui * s + ni * A * lado, cj + uj * s + nj * A * lado, 0.68);
      c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(tope[0], tope[1]); c.stroke();
    }
  }
}

/** Poste de madera para activar el alumbrado, bancas y jardines de la villa al tocarlo. */
function posteAlumbrado(v: Vista, i: number, j: number): Zona {
  const c = v.c, [x, y] = p(v, i, j), u = v.tw / 2;
  c.fillStyle = "#5c3d22"; c.fillRect(x - u * 0.08, y - u * 0.7, u * 0.16, u * 0.7);
  c.fillStyle = "#9c7448"; c.fillRect(x - u * 0.45, y - u * 0.95, u * 0.9, u * 0.34);
  return { lugar: "alumbrado", x: x - u * 1.1, y: y - u * 1.3, w: u * 2.2, h: u * 1.7 };
}

/** Río serpenteante con orilla arenosa, agua turquesa, centro profundo y reflejos. */
function rioDePradera(v: Vista): void {
  const c = v.c;
  const pts = RIO_PUNTOS.map(([i, j]) => p(v, i, j));
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  const trazo = (ancho: number, col: string) => {
    c.strokeStyle = col; c.lineWidth = ancho;
    c.beginPath();
    c.moveTo(pts[0]![0], pts[0]![1]);
    for (let k = 1; k < pts.length; k++) c.lineTo(pts[k]![0], pts[k]![1]);
    c.stroke();
  };
  trazo(v.tw * 1.9, "#c4b07e");
  trazo(v.tw * 1.48, "#3ba3c7");
  trazo(v.tw * 1.0, "#1f7299");
  // Brillos suaves de corriente.
  c.strokeStyle = "rgba(215, 248, 255, 0.32)";
  c.lineWidth = Math.max(1, v.tw * 0.08);
  c.setLineDash([v.tw * 0.45, v.tw * 0.75]);
  c.beginPath();
  c.moveTo(pts[0]![0], pts[0]![1]);
  for (let k = 1; k < pts.length; k++) c.lineTo(pts[k]![0], pts[k]![1]);
  c.stroke();
  c.restore();
}

/** Plaza circular donde se cruzan los caminos principales (lodo y grietas antes de restaurarla). */
function plazaCentral(v: Vista, arreglada: boolean): void {
  const c = v.c, [cx, cy] = p(v, 6.2, 6.2);
  c.fillStyle = arreglada ? "#8c7a5a" : "#6e5d40"; c.beginPath(); c.ellipse(cx, cy, v.tw * 2.25, v.th * 2.25, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = arreglada ? "#c9b892" : "#8f7d5b"; c.beginPath(); c.ellipse(cx, cy, v.tw * 2.02, v.th * 2.02, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = arreglada ? "rgba(110, 95, 68, 0.35)" : "rgba(50, 40, 24, 0.45)"; c.lineWidth = Math.max(1, v.tw * 0.04);
  c.beginPath(); c.ellipse(cx, cy, v.tw * 1.45, v.th * 1.45, 0, 0, Math.PI * 2); c.stroke();
}

// ── Realista ─────────────────────────────────────────────────────────────

let lienzoPasto: HTMLCanvasElement | null = null;
/** Una tela de pasto con briznas y variación de verde, dibujada una vez y repetida en coordenadas del mapa. */
function patronPasto(c: CanvasRenderingContext2D): CanvasPattern | null {
  if (!lienzoPasto) {
    const t = document.createElement("canvas");
    t.width = 120; t.height = 120;
    const d = t.getContext("2d");
    if (!d) return null;
    for (let k = 0; k < 900; k++) {
      const x = ruido(k * 1.3) * 120, y = ruido(k * 2.7) * 120, largo = 2 + ruido(k * 3.9) * 5;
      const verde = 90 + Math.round(ruido(k * 5.1) * 80);
      d.strokeStyle = `rgba(${verde - 50}, ${verde + 40}, ${verde - 60}, 0.55)`; d.lineWidth = 1;
      d.beginPath(); d.moveTo(x, y); d.lineTo(x + (ruido(k) - 0.5) * 2, y - largo); d.stroke();
    }
    lienzoPasto = t;
  }
  return c.createPattern(lienzoPasto, "repeat");
}

function caminoDePiedra(v: Vista): void {
  const c = v.c;
  for (const [ancho, color] of [[1.25, "#8c7a5a"], [1.05, "#b8a57f"]] as const) {
    for (const [i0, j0, i1, j1] of TRAMOS) {
      const largo = Math.hypot(i1 - i0, j1 - j0), ni = -(j1 - j0) / largo * ancho / 2, nj = (i1 - i0) / largo * ancho / 2;
      poligono(v, [p(v, i0 + ni, j0 + nj), p(v, i1 + ni, j1 + nj), p(v, i1 - ni, j1 - nj), p(v, i0 - ni, j0 - nj)], color);
      const [cx, cy] = p(v, i1, j1); c.fillStyle = color; c.beginPath(); c.ellipse(cx, cy, (ancho * v.tw) / 2 * 0.72, (ancho * v.th) / 2 * 0.72, 0, 0, Math.PI * 2); c.fill();
    }
  }
  // Lajas de piedra irregulares, con su sombra y su brillo.
  for (const [i0, j0, i1, j1] of TRAMOS) {
    const largo = Math.hypot(i1 - i0, j1 - j0);
    const ui = (i1 - i0) / largo, uj = (j1 - j0) / largo;
    for (let k = 0; k < largo / 0.42; k++) {
      for (const lado of [-0.24, 0.24]) {
        const f = k * 0.42 + (lado > 0 ? 0.21 : 0), sem = k * 3.1 + lado * 10 + i1;
        const ci = i0 + ui * f - uj * lado, cj = j0 + uj * f + ui * lado;
        const pts: Punto[] = [];
        for (let q = 0; q < 6; q++) {
          const a = (q / 6) * Math.PI * 2, r = 0.17 + ruido(sem + q) * 0.05;
          pts.push(p(v, ci + Math.cos(a) * r, cj + Math.sin(a) * r));
        }
        const gris = 170 + Math.round(ruido(sem) * 40);
        poligono(v, pts.map(([x, y]) => [x, y + 1.2] as Punto), "rgba(60, 50, 35, 0.35)");
        poligono(v, pts, `rgb(${gris}, ${gris - 8}, ${gris - 22})`);
      }
    }
  }
}

/** Algo parado en la pradera (un árbol, un edificio), con su profundidad y lo que ocupa en pantalla. */
export interface Cosa {
  /** i + j de su base: lo que está más abajo en pantalla tapa a lo de atrás. */
  orden: number;
  /** El rectángulo (px) donde cabe todo su dibujo, sombra y letrero incluidos. */
  caja: { x: number; y: number; w: number; h: number };
  /** La dibuja con `v.c` (quien llama puede cambiar `v.c` para dibujarla en otro lienzo). */
  pinta: () => Zona | void;
}

/** El rectángulo de pantalla donde cabe el dibujo de un objeto de la tienda (con su sombra). */
export function cajaDeObjeto(v: Vista, o: ObjetoPradera, i: number, j: number): Cosa["caja"] {
  const [x, y] = p(v, i, j);
  const w = v.tw * (o.radio + 0.9), alto = (v.zEsc ?? v.th) * o.alto + v.tw * 0.6;
  return { x: x - w, y: y - alto, w: w * 2, h: alto + v.th * (o.radio + 0.7) };
}

/** El rectángulo de pantalla que cubren unos puntos del piso, con un margen. */
function cajaDe(v: Vista, puntos: [number, number, number][], margenX: number, margenY: number): Cosa["caja"] {
  const pts = puntos.map(([i, j, z]) => p(v, i, j, z));
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x = Math.min(...xs) - margenX, y = Math.min(...ys) - margenY;
  return { x, y, w: Math.max(...xs) + margenX - x, h: Math.max(...ys) + margenY - y };
}

/**
 * La pradera separada en capas: el suelo (pasto, flores y camino), las cosas paradas en ella
 * (cada una por su lado, con su profundidad) y la viñeta de encima. Así el personaje puede ir
 * entre ellas: lo que está delante de él lo tapa (entrenador, 2026-11-25: "que si pasa debajo
 * de un árbol, que el árbol la tape").
 */
/** Lo que cada quien puso en su pradera (de la tienda): objetos colocados, pasto y luz del día. */
export interface DecoPradera {
  /** `obra`: se está construyendo (se pinta la obra en lugar del objeto). */
  colocados: readonly { item: string; i: number; j: number; obra?: boolean }[]; suelo: string | null; ambiente: string | null;
  /** Los árboles de siempre que ya quitó y la maleza que ya limpió (por número). */
  quitados?: readonly number[]; limpios?: readonly number[];
  /** Lugares secundarios desbloqueados y sus precios. */
  lugares?: readonly string[]; preciosLugares?: Readonly<Record<string, number>>;
  /** Las mejoras compradas de cada lugar secundario (`lugaresMejoras.ts`). */
  mejoras?: Readonly<Record<string, readonly string[]>>;
}

/**
 * Lo que se ve de un lugar abierto, en capas: una por mejora comprada (y una con lo que viene con
 * el lugar). Agrupar por mejora y no pieza por pieza deja pocos recortes que pintar en el iPhone;
 * cada capa va a la profundidad promedio de sus piezas.
 */
function capasDeLugar(v: Vista, dibujo: DibujoLugar, tiene: (m: string) => boolean): Cosa[] {
  const grupos = new Map<string, DibujoLugar["piezas"]>();
  for (const pz of dibujo.piezas) {
    if (pz.mejora !== null && !tiene(pz.mejora)) continue;
    const k = `${pz.mejora ?? ""}:${pz.capa ?? ""}`;
    grupos.set(k, [...(grupos.get(k) ?? []), pz]);
  }
  return [...grupos.values()].map((piezas): Cosa => {
    const pts = piezas.flatMap(({ i, j }) => [p(v, i - 1.8, j - 1.8), p(v, i + 1.8, j - 1.8), p(v, i - 1.8, j + 1.8), p(v, i + 1.8, j + 1.8), p(v, i, j, 5)]);
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const orden = piezas.reduce((a, pz) => a + pz.i + pz.j, 0) / piezas.length;
    const ordenadas = [...piezas].sort((a, b) => a.i + a.j - (b.i + b.j));
    return { orden, caja: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }, pinta: () => { for (const pz of ordenadas) pz.pinta(); } };
  });
}

export function escenaRealista(c: CanvasRenderingContext2D, W: number, H: number, deco?: DecoPradera): { v: Vista; suelo: () => void; cosas: Cosa[]; encima: () => void } {
  const v = vistaPradera(c, W, H);
  const pasto = pastoDe(deco?.suelo ?? null);
  const luz = luzDe(deco?.ambiente ?? null);
  const lugares = deco?.lugares ?? [];
  const pLug = deco?.preciosLugares ?? {};
  const casaOk = lugares.includes("casaArreglada");
  const gimnasioOk = lugares.includes("gimnasioArreglado");
  const plazaOk = lugares.includes("plaza");
  const puentesOk = lugares.includes("puentes");
  const alumbradoOk = lugares.includes("alumbrado");
  // Los lugares secundarios abiertos y sus mejoras.
  const tieneDe = (l: string) => (m: string) => deco?.mejoras?.[l]?.includes(m) ?? false;
  const abiertos: DibujoLugar[] = [];
  const capas: Cosa[] = [];
  for (const [l, dibuja] of [["mansion", dibujoJardinMansion], ["zoologico", dibujoZoologico], ["muelle", dibujoMuelle], ["spa", dibujoTermas]] as const) {
    if (!lugares.includes(l)) continue;
    const d = dibuja(v, tieneDe(l));
    abiertos.push(d);
    capas.push(...capasDeLugar(v, d, tieneDe(l)));
  }
  const suelo = () => {
    const c = v.c;
    // Degradado y pasto anclados al mundo (p(v, ...)) para que al mover o acercar la cámara
    // el suelo no brinque ni se repinte en coordenadas de pantalla.
    c.fillStyle = degradado(c, p(v, -14, -14), p(v, 22, 22), pasto ? [...pasto.base] : ["#76b84f", "#4f9a3c"]); c.fillRect(-W, -H, W * 3, H * 3);
    // El pasto de estadio: franjas de podadora.
    if (pasto?.id === "pastoEstadio") {
      c.fillStyle = "rgba(255, 255, 255, 0.07)";
      for (let k = -24; k < 44; k += 2) { const a = p(v, k, -24), b = p(v, k + 1, -24), d = p(v, k + 1, 44), e = p(v, k, 44); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); c.fill(); }
    }
    // Manchas grandes de luz y sombra, como nubes pasando.
    for (let k = 0; k < 110; k++) {
      const [x, y] = p(v, -32 + ruido(k * 4.3) * 76, -32 + ruido(k * 6.1) * 76), r = v.tw * (1.3 + ruido(k * 2.2) * 1.7);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, k % 2 ? (pasto?.claro ?? "rgba(180, 230, 120, 0.22)") : (pasto?.oscuro ?? "rgba(30, 80, 25, 0.18)")); g.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const pat = pasto?.id === "pastoNieve" ? null : patronPasto(c);
    if (pat) {
      if (typeof DOMMatrix !== "undefined" && pat.setTransform) pat.setTransform(new DOMMatrix().translate(v.ox, v.oy).scale(v.tw / 50));
      c.fillStyle = pat; c.fillRect(-W, -H, W * 3, H * 3);
    }
    // Florecitas silvestres en grupitos por toda la pradera.
    const fz = v.tw / 47;
    for (let k = 0; k < 240; k++) {
      const [x, y] = p(v, -32 + ruido(k * 7.7) * 76, -32 + ruido(k * 3.3) * 76);
      for (let q = 0; q < 5; q++) {
        const flores = pasto ? pasto.flores : ["#ffffff", "#ffe27a", "#f6a8d8"];
        if (flores.length === 0) continue;
        c.fillStyle = flores[k % flores.length]!;
        c.beginPath(); c.arc(x + (ruido(k + q * 2) - 0.5) * 14 * fz, y + (ruido(k * 2 + q) - 0.5) * 8 * fz, 1.3 * Math.max(0.7, fz), 0, Math.PI * 2); c.fill();
      }
    }
    rioDePradera(v);
    // El río se abre en el lago del muelle (abierto o no: es parte del río).
    lagoDelMuelle(v);
    caminoDePiedra(v);
    plazaCentral(v, plazaOk);
    for (const d of abiertos) d.suelo();
    VEGETACION.forEach((pl, n) => { if (pl.tipo === "flores") pintarMataDeFlores(v, pl.i, pl.j, pl.s, pl.flor, n); });
  };
  const u = v.tw / 2;
  const edificio = (b: readonly [number, number, number, number, number], extraAlto: number): Cosa["caja"] => {
    const [i0, i1, j0, j1, h] = b;
    const pts: [number, number, number][] = [];
    for (const i of [i0 - 0.3, i1 + h + 1.9]) for (const j of [j0 - 0.3, j1 + 0.5]) for (const z of [0, h + extraAlto]) pts.push([i, j, z]);
    return cajaDe(v, pts, u * 2.4, u * 0.6);
  };
  /** Todo lo que puede cubrir la neblina de un terreno (con sus jirones y el candado). */
  const cajaNiebla = (b: readonly [number, number, number, number, number]): Cosa["caja"] => {
    const [i0, i1, j0, j1, h] = b;
    const pts: [number, number, number][] = [];
    for (const i of [i0 - 1.5, i1 + 1.5]) for (const j of [j0 - 1.5, j1 + 1.5]) for (const z of [0, h + 4]) pts.push([i, j, z]);
    return cajaDe(v, pts, u * 2, u * 2);
  };
  const arbolEn = (i: number, j: number, n: number): Cosa => {
    const [bx, by] = p(v, i, j);
    const r = u * 1.3, alto = (v.zEsc ?? v.th) * 1.9;
    return { orden: i + j, caja: { x: bx - r * 1.6, y: by - alto - r * 2.3, w: r * 3.6, h: alto + r * 3.1 }, pinta: () => arbolReal(v, i, j, n) };
  };
  const faroles: readonly [number, number][] = [
    [5.0, 7.6], [7.6, 5.0], [4.9, 4.9], [7.5, 7.5],
    [10.2, 11.8], [16.8, 15.2], [22.0, 23.6],
    [2.6, -2.5], [1.0, -7.8], [-4.2, -0.5], [-8.5, 1.8],
    [1.8, 10.2], [12.8, 4.0],
  ];
  const bancas: readonly [number, number][] = [
    [5.2, 5.4], [7.2, 7.0], [-4.2, 5.2], [-3.8, 10.8],
    [-8.6, 2.8], [2.4, -8.2], [12.4, 6.2],
  ];
  const flores: readonly [number, number, "macizo" | "girasoles"][] = [
    [1.4, 8.2, "macizo"], [4.6, 8.0, "girasoles"], [9.0, 3.2, "macizo"], [5.2, 0.4, "girasoles"],
    [-3.5, -8.2, "macizo"], [3.6, -8.2, "macizo"], [-9.5, 3.2, "macizo"], [-12.5, 3.2, "girasoles"],
    [13.4, 8.0, "girasoles"], [4.2, 15.5, "macizo"], [11.5, 12.2, "girasoles"], [-6.2, 6.8, "macizo"],
  ];
  const rocas: readonly [number, number][] = [
    [-8.2, -2.8], [-6.8, 2.8], [-6.4, 7.8], [-4.5, 12.4], [4.5, 19.6],
    [10.2, 16.0], [16.2, 12.4], [21.5, 12.8], [-11.5, -5.2], [8.8, -11.2],
  ];
  const cosas: Cosa[] = [
    { orden: 2.5 + 6.3, caja: edificio(GIMNASIO, 3.2), pinta: () => gimnasioReal(v, gimnasioOk) },
    { orden: 1.6 + 7.4, caja: edificio(CASA, 3.4), pinta: () => casaReal(v, casaOk) },
    { orden: lugares.includes("mansion") ? MANSION[1] + MANSION[3] : ORDEN_NIEBLA, caja: lugares.includes("mansion") ? edificio(MANSION, 3.2) : cajaNiebla([...NIEBLA_MANSION, MANSION[4]]), pinta: () => mansionReal(v, lugares.includes("mansion"), pLug.mansion ?? 250) },
    // El candado o el ícono de cada lugar, encima de sus capas.
    { orden: lugares.includes("zoologico") ? ZOOLOGICO[1] + ZOOLOGICO[3] : ORDEN_NIEBLA, caja: lugares.includes("zoologico") ? edificio(ZOOLOGICO, 2.4) : cajaNiebla(ZOOLOGICO), pinta: () => lugarEnMapa(v, "zoologico", lugares.includes("zoologico"), pLug.zoologico ?? 200) },
    { orden: lugares.includes("muelle") ? MUELLE[1] + MUELLE[3] : ORDEN_NIEBLA, caja: lugares.includes("muelle") ? edificio(MUELLE, 2.2) : cajaNiebla(MUELLE), pinta: () => lugarEnMapa(v, "muelle", lugares.includes("muelle"), pLug.muelle ?? 150) },
    { orden: lugares.includes("spa") ? SPA[1] + SPA[3] : ORDEN_NIEBLA, caja: lugares.includes("spa") ? edificio(SPA, 2.2) : cajaNiebla(SPA), pinta: () => lugarEnMapa(v, "spa", lugares.includes("spa"), pLug.spa ?? 180) },
    ...capas,
    // Fuente de la plaza central (seca y con musgo hasta restaurarla).
    { orden: 6.2 + 6.2, caja: { x: p(v, 6.2, 6.2)[0] - u * 1.8, y: p(v, 6.2, 6.2)[1] - u * 1.4, w: u * 3.6, h: u * 2.2 }, pinta: () => fuenteDePlaza(v, 6.2, 6.2, plazaOk) },
    // Puentes sobre el río (deteriorados hasta repararlos).
    ...PUENTES.map(([ci, cj, di, dj]): Cosa => {
      const [bx, by] = p(v, ci, cj);
      return { orden: ci + cj - 0.1, caja: { x: bx - u * 3.2, y: by - u * 2.2, w: u * 6.4, h: u * 4.2 }, pinta: () => puenteDeMadera(v, ci, cj, di, dj, puentesOk) };
    }),
    // Faroles, bancas y flores de la villa (aparecen al desbloquear el alumbrado y jardines).
    ...(alumbradoOk ? [
      ...faroles.filter(([a, b]) => !enTerrenoDeLugar(a, b)).map(([fi, fj]): Cosa => {
        const [fx, fy] = p(v, fi, fj);
        return { orden: fi + fj, caja: { x: fx - u, y: fy - u * 1.5, w: u * 2, h: u * 1.9 }, pinta: () => farolDeVilla(v, fi, fj) };
      }),
      ...bancas.filter(([a, b]) => !enTerrenoDeLugar(a, b)).map(([bi, bj]): Cosa => {
        const [bx, by] = p(v, bi, bj);
        return { orden: bi + bj, caja: { x: bx - u * 1.1, y: by - u * 1.1, w: u * 2.2, h: u * 1.6 }, pinta: () => bancaDeVilla(v, bi, bj) };
      }),
      ...flores.filter(([a, b]) => !enTerrenoDeLugar(a, b)).map(([fi, fj, tipo]): Cosa => {
        const [fx, fy] = p(v, fi, fj);
        return { orden: fi + fj, caja: { x: fx - u, y: fy - u * 1.4, w: u * 2, h: u * 1.8 }, pinta: () => floresDeVilla(v, fi, fj, tipo) };
      }),
    ] : [
      { orden: 8.6 + 8.6, caja: { x: p(v, 8.6, 8.6)[0] - u * 1.2, y: p(v, 8.6, 8.6)[1] - u * 1.4, w: u * 2.4, h: u * 1.8 }, pinta: () => posteAlumbrado(v, 8.6, 8.6) },
    ]),
    // (Lo que caía en el terreno de un lugar secundario ya no está.)
    // Arbustos y helechos de adorno donde quedaron claros (`vegetacion.ts`).
    ...VEGETACION.flatMap((pl): Cosa[] => {
      if (pl.tipo === "flores") return [];
      const [x, y] = p(v, pl.i, pl.j);
      return [{ orden: pl.i + pl.j, caja: { x: x - u * 1.2, y: y - u * 1.4, w: u * 2.4, h: u * 1.8 }, pinta: () => (pl.tipo === "arbusto" ? pintarArbusto(v, pl.i, pl.j, pl.s, ruido(pl.i * 7 + pl.j) < 0.55 ? pl.flor : null) : pintarHelecho(v, pl.i, pl.j, pl.s)) }];
    }),
    ...rocas.filter(([a, b]) => !enTerrenoDeLugar(a, b)).map(([ri, rj]): Cosa => {
      const [rx, ry] = p(v, ri, rj);
      return { orden: ri + rj, caja: { x: rx - u * 0.9, y: ry - u * 0.7, w: u * 1.8, h: u * 1.1 }, pinta: () => rocaDeVilla(v, ri, rj) };
    }),
    ...BOSQUE_EXTERIOR.map(([i, j], n): Cosa => arbolEn(i, j, n + 200)),
    ...ARBOLES.flatMap(([i, j], n): Cosa[] => (deco?.quitados?.includes(n) || ARBOLES_RETIRADOS.has(n) ? [] : [arbolEn(i, j, n)])),
    // La maleza del principio: hasta que se limpia (entrenador, 2026-11-29).
    ...MALEZA.flatMap((_, n): Cosa[] => (deco?.limpios?.includes(n) || MALEZA_RETIRADA.has(n) ? [] : [{ orden: MALEZA[n]![0] + MALEZA[n]![1], caja: cajaDeMaleza(v, n), pinta: () => pintarMaleza(v, n) }])),
    // Lo comprado en la tienda y colocado en la pradera.
    ...(deco?.colocados ?? []).flatMap(({ item, i, j, obra }): Cosa[] => {
      const o = objetoDe(item);
      if (!o) return [];
      return [{ orden: i + j, caja: cajaDeObjeto(v, o, i, j), pinta: () => (obra ? pintarObra(v, o, i, j) : o.dibuja(v, i, j)) }];
    }),
  ].sort((a, b) => a.orden - b.orden);
  const encima = () => {
    // Viñeta suave en las orillas.
    const c = v.c;
    const vin = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    vin.addColorStop(0, "rgba(0, 0, 0, 0)"); vin.addColorStop(1, "rgba(0, 30, 0, 0.28)");
    c.fillStyle = vin; c.fillRect(0, 0, W, H);
    // La luz del día elegida: un velo de color; de noche, estrellas (y la aurora, sus listones).
    if (luz) {
      c.fillStyle = luz.velo; c.fillRect(0, 0, W, H);
      if (luz.aurora) for (let k = 0; k < 3; k++) {
        const g = c.createLinearGradient(0, H * (0.05 + k * 0.08), W, H * (0.2 + k * 0.05));
        g.addColorStop(0, "rgba(80, 255, 170, 0)"); g.addColorStop(0.5, ["rgba(80, 255, 170, 0.22)", "rgba(126, 243, 255, 0.18)", "rgba(180, 138, 255, 0.18)"][k]!); g.addColorStop(1, "rgba(80, 255, 170, 0)");
        c.fillStyle = g; c.fillRect(0, H * (0.02 + k * 0.08), W, H * 0.1);
      }
      if (luz.estrellas) { c.fillStyle = "rgba(255, 255, 255, 0.8)"; for (let k = 0; k < 40; k++) c.fillRect(ruido(k * 3.7) * W, ruido(k * 5.3) * H * 0.35, 1.5, 1.5); }
    }
  };
  return { v, suelo, cosas, encima };
}
