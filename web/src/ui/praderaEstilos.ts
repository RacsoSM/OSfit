import { MALEZA, cajaDeMaleza, pintarMaleza } from "./espacioMaleza";
import { luzDe, objetoDe, pastoDe, pintarObra, type ObjetoPradera } from "./espacioCatalogo";
/**
 * Los gráficos de la pradera de Mi espacio (entrenador, 2026-11-25: "un poco más realista"; eligió
 * esta propuesta): isométrica con texturas, luz desde arriba a la izquierda y sombras. El acomodo
 * (camino, casa, gimnasio y árboles) está en `pradera.ts`.
 */
import { ruido } from "./gimnasioFondo";
import { p, poligono, type Vista } from "./iso";
import { ARBOLES, BOSQUE_EXTERIOR, CASA, GIMNASIO, MANSION, MUELLE, PUENTES, RIO_PUNTOS, SPA, TRAMOS, ZOOLOGICO, letreroFlotante, vistaPradera, zonaDe, type Lugar, type Zona } from "./pradera";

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

function casaReal(v: Vista, arreglada: boolean, precio: number): Zona {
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
  letreroFlotante(v, (i0 + i1) / 2, (j0 + j1) / 2, h + 2.5, arreglada ? "🏠 Casa" : `🏚️ Casa · 🔧 ${precio}`, "#ffd45c");
  return zonaDe(v, "casa", i0, i1, j0, j1, h + 2.6);
}

function gimnasioReal(v: Vista): Zona {
  const c = v.c;
  const [i0, i1, j0, j1, h] = GIMNASIO;
  sombra(v, i0, j0, i1 - i0, j1 - j0, h, 0.28);
  // Concreto con juntas verticales.
  cara(v, i0, j1, i1, j1, 0, h, degradado(c, p(v, i0, j1, h), p(v, i0, j1, 0), ["#7d8594", "#5f6675"]));
  cara(v, i1, j0, i1, j1, 0, h, degradado(c, p(v, i1, j0, h), p(v, i1, j0, 0), ["#5f6675", "#4a505d"]));
  c.strokeStyle = "rgba(30, 34, 42, 0.35)"; c.lineWidth = 1;
  for (let k = j0 + 0.65; k < j1; k += 0.65) { c.beginPath(); c.moveTo(...p(v, i1, k, 0)); c.lineTo(...p(v, i1, k, h)); c.stroke(); }
  // Fachada de vidrio con su perfilería y reflejos.
  const a = p(v, i0 + 0.2, j1, 1.5), b = p(v, i0 + 0.2, j1, 0.12);
  cara(v, i0 + 0.2, j1, i1 - 0.2, j1, 0.12, 1.5, degradado(c, a, b, ["#bfe4ff", "#6fa6d6", "#2f5f8f"]));
  c.save(); c.globalAlpha = 0.3;
  for (const [f0, f1] of [[0.1, 0.18], [0.24, 0.27], [0.55, 0.66], [0.72, 0.75]]) cara(v, i0 + 0.2 + (i1 - i0 - 0.4) * f0!, j1, i0 + 0.2 + (i1 - i0 - 0.4) * f1!, j1, 0.12, 1.5, "#ffffff");
  c.restore();
  c.strokeStyle = "#2b2f38"; c.lineWidth = Math.max(1, (v.tw / 2) * 0.06);
  for (let k = 0; k <= 6; k++) { const ii = i0 + 0.2 + ((i1 - i0 - 0.4) * k) / 6; c.beginPath(); c.moveTo(...p(v, ii, j1, 0.12)); c.lineTo(...p(v, ii, j1, 1.5)); c.stroke(); }
  c.beginPath(); c.moveTo(...p(v, i0 + 0.2, j1, 0.8)); c.lineTo(...p(v, i1 - 0.2, j1, 0.8)); c.stroke();
  cara(v, 6.4, j1, 7.1, j1, 0, 1.2, "#1f232b");
  // Pretil y techo con dos unidades de aire.
  poligono(v, [p(v, i0 - 0.1, j0 - 0.1, h + 0.2), p(v, i1 + 0.1, j0 - 0.1, h + 0.2), p(v, i1 + 0.1, j1 + 0.1, h + 0.2), p(v, i0 - 0.1, j1 + 0.1, h + 0.2)], "#8e96a4");
  cara(v, i0 - 0.1, j1 + 0.1, i1 + 0.1, j1 + 0.1, h, h + 0.2, "#4a505d"); cara(v, i1 + 0.1, j0 - 0.1, i1 + 0.1, j1 + 0.1, h, h + 0.2, "#3c414c");
  for (const [ai, aj] of [[5.8, 1.8], [7.3, 2.0]] as const) {
    cara(v, ai, aj + 0.6, ai + 0.7, aj + 0.6, h + 0.2, h + 0.6, "#c9ced6"); cara(v, ai + 0.7, aj, ai + 0.7, aj + 0.6, h + 0.2, h + 0.6, "#a7adb7");
    poligono(v, [p(v, ai, aj, h + 0.6), p(v, ai + 0.7, aj, h + 0.6), p(v, ai + 0.7, aj + 0.6, h + 0.6), p(v, ai, aj + 0.6, h + 0.6)], "#e3e6eb");
  }
  // Letrero iluminado sobre la entrada.
  const [x0, y0] = p(v, i0 + 0.5, j1, h - 0.15), [x1, y1] = p(v, i1 - 0.5, j1, h - 0.15);
  c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
  const largo = Math.hypot(x1 - x0, y1 - y0);
  c.fillStyle = "#14151a"; c.fillRect(0, -(v.tw / 2) * 0.42, largo, (v.tw / 2) * 0.8);
  c.font = `900 ${Math.round((v.tw / 2) * 0.55)}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#ffffff"; c.shadowColor = "#ff3bd4"; c.shadowBlur = 6; c.fillText("OSFIT GYM", largo / 2, 0);
  c.restore();
  letreroFlotante(v, (i0 + i1) / 2, (j0 + j1) / 2, h + 2.4, "🏋️ Gimnasio", "#ff3bd4");
  return zonaDe(v, "gimnasio", i0, i1, j0, j1, h + 2.5);
}

function etiquetaLugar(v: Vista, lugar: Lugar, i0: number, i1: number, j0: number, j1: number, z: number, icono: string, nombre: string, color: string, abierto: boolean, precio: number): Zona {
  const texto = abierto ? `${icono} ${nombre}` : `🔒 ??? · 🪙 ${precio}`;
  letreroFlotante(v, (i0 + i1) / 2, (j0 + j1) / 2, z, texto, abierto ? color : "#ffd45c");
  return zonaDe(v, lugar, i0, i1, j0, j1, z + 0.1);
}

/** Banco espeso de niebla/nubes sobre una zona sin descubrir: tapa por completo lo que hay debajo. */
function nieblaMisteriosa(v: Vista, i0: number, i1: number, j0: number, j1: number, h: number): void {
  const c = v.c, mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
  const [cx, cy] = p(v, mi, mj, h * 0.25);
  const w = v.tw * Math.max(2.2, (i1 - i0 + j1 - j0) * 0.34);
  const ry = v.th * Math.max(2.2, (i1 - i0 + j1 - j0) * 0.36);
  // Sombra suave debajo de la niebla.
  const som = c.createRadialGradient(cx, cy + ry * 0.25, w * 0.2, cx, cy + ry * 0.25, w * 1.15);
  som.addColorStop(0, "rgba(25, 35, 50, 0.32)");
  som.addColorStop(1, "rgba(25, 35, 50, 0)");
  c.fillStyle = som;
  c.beginPath(); c.ellipse(cx, cy + ry * 0.25, w * 1.15, ry * 1.15, 0, 0, Math.PI * 2); c.fill();
  // Capas de nubes opacas que ocultan todo el terreno sin revelar siluetas.
  const nubes: [number, number, number, string][] = [
    [0, 0, 0.72, "#dde6f2"],
    [-0.45, -0.15, 0.52, "#e8eff8"],
    [0.45, -0.1, 0.54, "#e8eff8"],
    [-0.25, 0.28, 0.5, "#eef4fc"],
    [0.28, 0.25, 0.5, "#eef4fc"],
    [0, -0.32, 0.48, "#f5f9ff"],
    [-0.65, 0.12, 0.38, "#e3ecf7"],
    [0.65, 0.14, 0.38, "#e3ecf7"],
    [0.05, 0.05, 0.58, "#ffffff"],
  ];
  for (const [dx, dy, r, col] of nubes) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(cx + dx * w, cy + dy * ry, w * r, ry * r * 0.95, 0, 0, Math.PI * 2);
    c.fill();
  }
}

/** Mansión de millonarios: terraza de mármol, alas laterales, 6 columnas, fuente y techo azul real con remate dorado. */
function mansionReal(v: Vista, abierto: boolean, precio: number): Zona {
  const c = v.c, [i0, i1, j0, j1, h] = MANSION, mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
  const cum = h + 1.55;
  if (!abierto) {
    nieblaMisteriosa(v, i0, i1, j0, j1, h + 1.2);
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

/** Zoológico amplio: recinto de sabana, laguna, árbol de acacia, cerca y animales. */
function zoologicoReal(v: Vista, abierto: boolean, precio: number): Zona {
  const c = v.c, [i0, i1, j0, j1, h] = ZOOLOGICO, mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
  if (!abierto) {
    nieblaMisteriosa(v, i0, i1, j0, j1, h + 0.8);
    return etiquetaLugar(v, "zoologico", i0, i1, j0, j1, h + 1.2, "🦁", "Zoológico", "#9dff8a", false, precio);
  }
  poligono(v, [p(v, i0, j0), p(v, i1, j0), p(v, i1, j1), p(v, i0, j1)], abierto ? "#dec07e" : "#8f8368");
  const [wx, wy] = p(v, mi + 1.1, mj - 0.4);
  c.fillStyle = abierto ? "#4bb8de" : "#447385"; c.beginPath(); c.ellipse(wx, wy, v.tw * 1.15, v.th * 1.15, 0, 0, Math.PI * 2); c.fill();
  // Rocas y sombra de acacia adentro.
  if (abierto) {
    const [ax, ay] = p(v, i0 + 1.5, j0 + 1.5);
    c.fillStyle = "#7a522d"; c.fillRect(ax - (v.tw / 2) * 0.1, ay - (v.tw / 2) * 1.1, (v.tw / 2) * 0.2, (v.tw / 2) * 1.1);
    c.fillStyle = "#529e3a"; c.beginPath(); c.ellipse(ax, ay - (v.tw / 2) * 1.2, v.tw * 0.75, v.th * 0.55, 0, 0, Math.PI * 2); c.fill();
    // Jirafa estilizada junto al árbol.
    const [gx, gy] = p(v, mi - 0.6, mj + 0.5);
    c.fillStyle = "#e8a838"; c.fillRect(gx - 2, gy - (v.tw / 2) * 0.95, (v.tw / 2) * 0.16, (v.tw / 2) * 0.95);
    c.beginPath(); c.ellipse(gx - (v.tw / 2) * 0.12, gy - (v.tw / 2) * 0.35, (v.tw / 2) * 0.25, (v.tw / 2) * 0.16, 0, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = "#8a5a2b"; c.lineWidth = Math.max(1.5, (v.tw / 2) * 0.08);
  for (const [a, b] of [[p(v, i0, j1), p(v, i1, j1)], [p(v, i1, j0), p(v, i1, j1)], [p(v, i0, j0), p(v, i1, j0)], [p(v, i0, j0), p(v, i0, j1)]] as const) {
    c.beginPath(); c.moveTo(a[0], a[1] - (v.tw / 2) * 0.42); c.lineTo(b[0], b[1] - (v.tw / 2) * 0.42); c.stroke();
  }
  // Gran arco de entrada al zoológico mirando hacia el camino (j = j1).
  cara(v, i0 + 0.5, j1, i0 + 0.85, j1, 0, h, "#9b8566");
  cara(v, i0 + 2.25, j1, i0 + 2.6, j1, 0, h, "#9b8566");
  cara(v, i0 + 0.35, j1, i0 + 2.75, j1, h - 0.4, h + 0.18, "#b86b35");
  return etiquetaLugar(v, "zoologico", i0, i1, j0, j1, h + 1.5, "🦁", "Zoológico", "#9dff8a", abierto, precio);
}

/** Gran muelle abarcando la zona izquierda: lago extenso, malecón, muelle en T, faroles y velero. */
function muelleReal(v: Vista, abierto: boolean, precio: number): Zona {
  const c = v.c, [i0, i1, j0, j1, h] = MUELLE, mi = (i0 + i1) / 2, mj = (j0 + j1) / 2;
  if (!abierto) {
    nieblaMisteriosa(v, i0, i1, j0, j1, h + 0.8);
    return etiquetaLugar(v, "muelle", i0, i1, j0, j1, h + 1.2, "⚓", "Muelle", "#7ef3ff", false, precio);
  }
  // Orilla de arena y piedra rodeando el gran lago.
  poligono(v, [p(v, i0, j0), p(v, i1, j0), p(v, i1, j1), p(v, i0, j1)], "#8c7a58");
  poligono(v, [p(v, i0 + 0.35, j0 + 0.35), p(v, i1 - 0.35, j0 + 0.35), p(v, i1 - 0.35, j1 - 0.35), p(v, i0 + 0.35, j1 - 0.35)], abierto ? "#267ba8" : "#34596e");
  poligono(v, [p(v, i0 + 1.0, j0 + 1.0), p(v, i1 - 1.0, j0 + 1.0), p(v, i1 - 1.0, j1 - 1.0), p(v, i0 + 1.0, j1 - 1.0)], abierto ? "#1c638c" : "#2b4a5c");
  // Malecón de madera junto al camino + largo muelle en T hacia el centro del lago.
  poligono(v, [p(v, i1 - 1.3, j0 + 1.2, 0.25), p(v, i1, j0 + 1.2, 0.25), p(v, i1, j1 - 1.2, 0.25), p(v, i1 - 1.3, j1 - 1.2, 0.25)], "#c4884d");
  poligono(v, [p(v, mi - 1.2, mj - 0.9, 0.25), p(v, i1 - 1.3, mj - 0.9, 0.25), p(v, i1 - 1.3, mj + 0.9, 0.25), p(v, mi - 1.2, mj + 0.9, 0.25)], "#b87c42");
  poligono(v, [p(v, mi - 2.0, mj - 2.3, 0.26), p(v, mi - 0.9, mj - 2.3, 0.26), p(v, mi - 0.9, mj + 2.3, 0.26), p(v, mi - 2.0, mj + 2.3, 0.26)], "#cf9559");
  // Postes con farolitos cálidos.
  for (const [pi, pj] of [[mi - 2.0, mj - 2.2], [mi - 2.0, mj + 2.2], [i1 - 0.2, j0 + 1.4], [i1 - 0.2, j1 - 1.4]] as const) {
    cara(v, pi - 0.08, pj, pi + 0.08, pj, 0, 0.75, "#5c391b");
    if (abierto) {
      const [lx, ly] = p(v, pi, pj, 0.82);
      c.fillStyle = "#ffe58a"; c.beginPath(); c.arc(lx, ly, Math.max(2, (v.tw / 2) * 0.16), 0, Math.PI * 2); c.fill();
    }
  }
  // Velero elegante y botecito amarrados.
  if (abierto) {
    const [vx, vy] = p(v, mi - 2.8, mj - 0.2, 0.12);
    c.fillStyle = "#f7f3eb"; c.beginPath(); c.ellipse(vx, vy, v.tw * 0.75, v.th * 0.42, -0.35, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#a6452e"; c.beginPath(); c.ellipse(vx, vy + 2, v.tw * 0.55, v.th * 0.28, -0.35, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(vx, vy - v.tw * 1.3); c.lineTo(vx + v.tw * 0.5, vy - v.tw * 0.2); c.lineTo(vx, vy - v.tw * 0.2); c.closePath(); c.fill();
    const [bx, by] = p(v, mi + 0.6, mj + 2.6, 0.06);
    c.fillStyle = "#e8d6b8"; c.beginPath(); c.ellipse(bx, by, v.tw * 0.48, v.th * 0.28, -0.35, 0, Math.PI * 2); c.fill();
  }
  return etiquetaLugar(v, "muelle", i0, i1, j0, j1, h + 1.5, "⚓", "Muelle", "#7ef3ff", abierto, precio);
}

/** Spa / Alberca termal: deck de madera, agua turquesa tibia y camastros. */
function spaReal(v: Vista, abierto: boolean, precio: number): Zona {
  const c = v.c, [i0, i1, j0, j1, h] = SPA, mi = (i0 + i1) / 2;
  if (!abierto) {
    nieblaMisteriosa(v, i0, i1, j0, j1, h + 0.6);
    return etiquetaLugar(v, "spa", i0, i1, j0, j1, h + 1.0, "♨️", "Spa", "#ff9be2", false, precio);
  }
  sombra(v, i0, j0, i1 - i0, j1 - j0, 0.3, 0.16);
  poligono(v, [p(v, i0, j0, 0.15), p(v, i1, j0, 0.15), p(v, i1, j1, 0.15), p(v, i0, j1, 0.15)], abierto ? "#c79b65" : "#8a7a64");
  cara(v, i0, j1, i1, j1, 0, 0.15, "#87623a"); cara(v, i1, j0, i1, j1, 0, 0.15, "#6e4e2d");
  poligono(v, [p(v, i0 + 0.5, j0 + 0.5, 0.16), p(v, i1 - 0.5, j0 + 0.5, 0.16), p(v, i1 - 0.5, j1 - 0.9, 0.16), p(v, i0 + 0.5, j1 - 0.9, 0.16)], "#e8e3d5");
  poligono(v, [p(v, i0 + 0.7, j0 + 0.7, 0.17), p(v, i1 - 0.7, j0 + 0.7, 0.17), p(v, i1 - 0.7, j1 - 1.1, 0.17), p(v, i0 + 0.7, j1 - 1.1, 0.17)], abierto ? "#39d0c8" : "#447875");
  if (abierto) {
    for (const ci of [mi - 0.9, mi + 0.3]) {
      poligono(v, [p(v, ci, j1 - 0.65, 0.25), p(v, ci + 0.65, j1 - 0.65, 0.25), p(v, ci + 0.65, j1 - 0.25, 0.25), p(v, ci, j1 - 0.25, 0.25)], "#ffffff");
    }
  }
  void c;
  return etiquetaLugar(v, "spa", i0, i1, j0, j1, h + 1.2, "♨️", "Spa", "#ff9be2", abierto, precio);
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
function fuenteDePlaza(v: Vista, i: number, j: number, arreglada: boolean, precio: number): Zona | void {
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
  // Musgo y grieta en la fuente seca, más su letrero para restaurar.
  c.fillStyle = "#4d7832"; c.beginPath(); c.ellipse(x + u * 0.25, y + u * 0.02, u * 0.24, u * 0.12, 0, 0, Math.PI * 2); c.fill();
  letreroFlotante(v, i, j, 1.45, `🔧 Plaza · 🪙 ${precio}`, "#ffd45c");
  return { lugar: "plaza", x: x - u * 1.5, y: y - u * 2.1, w: u * 3.0, h: u * 2.7 };
}

/** Puente de madera con barandales sobre el río (roto con tablones faltantes hasta repararlo). */
function puenteDeMadera(v: Vista, ci: number, cj: number, di: number, dj: number, arreglado: boolean, precio: number, conLetrero: boolean): Zona | void {
  const c = v.c, len = Math.hypot(di, dj) || 1;
  const ui = di / len, uj = dj / len;
  const ni = -uj, nj = ui;
  const L = 1.45, A = 0.72;
  if (!arreglado) {
    // Puente deteriorado: solo quedan algunos tablones en cada orilla y un hueco en medio.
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
    if (conLetrero) {
      const [bx, by] = p(v, ci, cj), u = v.tw / 2;
      letreroFlotante(v, ci, cj, 1.15, `🔧 Puentes · 🪙 ${precio}`, "#ffd45c");
      return { lugar: "puentes", x: bx - u * 1.8, y: by - u * 2.0, w: u * 3.6, h: u * 2.8 };
    }
    return;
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

/** Poste de madera para activar el alumbrado, bancas y jardines de la villa. */
function posteAlumbrado(v: Vista, i: number, j: number, precio: number): Zona {
  const c = v.c, [x, y] = p(v, i, j), u = v.tw / 2;
  c.fillStyle = "#5c3d22"; c.fillRect(x - u * 0.08, y - u * 0.7, u * 0.16, u * 0.7);
  c.fillStyle = "#9c7448"; c.fillRect(x - u * 0.45, y - u * 0.95, u * 0.9, u * 0.34);
  letreroFlotante(v, i, j, 1.35, `🪔 Faroles y flores · 🪙 ${precio}`, "#ffd45c");
  return { lugar: "alumbrado", x: x - u * 1.4, y: y - u * 2.0, w: u * 2.8, h: u * 2.4 };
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
}

export function escenaRealista(c: CanvasRenderingContext2D, W: number, H: number, deco?: DecoPradera): { v: Vista; suelo: () => void; cosas: Cosa[]; encima: () => void } {
  const v = vistaPradera(c, W, H);
  const pasto = pastoDe(deco?.suelo ?? null);
  const luz = luzDe(deco?.ambiente ?? null);
  const lugares = deco?.lugares ?? [];
  const pLug = deco?.preciosLugares ?? {};
  const casaOk = lugares.includes("casaArreglada");
  const plazaOk = lugares.includes("plaza");
  const puentesOk = lugares.includes("puentes");
  const alumbradoOk = lugares.includes("alumbrado");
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
    caminoDePiedra(v);
    plazaCentral(v, plazaOk);
  };
  const u = v.tw / 2;
  const edificio = (b: readonly [number, number, number, number, number], extraAlto: number): Cosa["caja"] => {
    const [i0, i1, j0, j1, h] = b;
    const pts: [number, number, number][] = [];
    for (const i of [i0 - 0.3, i1 + h + 1.9]) for (const j of [j0 - 0.3, j1 + 0.5]) for (const z of [0, h + extraAlto]) pts.push([i, j, z]);
    return cajaDe(v, pts, u * 2.4, u * 0.6);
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
    { orden: 2.5 + 6.3, caja: edificio(GIMNASIO, 3.2), pinta: () => gimnasioReal(v) },
    { orden: 1.6 + 7.4, caja: edificio(CASA, 3.4), pinta: () => casaReal(v, casaOk, pLug.casaArreglada ?? 70) },
    { orden: MANSION[1] + MANSION[3], caja: edificio(MANSION, 3.2), pinta: () => mansionReal(v, lugares.includes("mansion"), pLug.mansion ?? 250) },
    { orden: ZOOLOGICO[1] + ZOOLOGICO[3], caja: edificio(ZOOLOGICO, 2.4), pinta: () => zoologicoReal(v, lugares.includes("zoologico"), pLug.zoologico ?? 200) },
    { orden: MUELLE[1] + MUELLE[3], caja: edificio(MUELLE, 2.2), pinta: () => muelleReal(v, lugares.includes("muelle"), pLug.muelle ?? 150) },
    { orden: SPA[1] + SPA[3], caja: edificio(SPA, 2.2), pinta: () => spaReal(v, lugares.includes("spa"), pLug.spa ?? 180) },
    // Fuente de la plaza central (seca y con musgo hasta restaurarla).
    { orden: 6.2 + 6.2, caja: { x: p(v, 6.2, 6.2)[0] - u * 1.8, y: p(v, 6.2, 6.2)[1] - u * 2.2, w: u * 3.6, h: u * 3.0 }, pinta: () => fuenteDePlaza(v, 6.2, 6.2, plazaOk, pLug.plaza ?? 80) },
    // Puentes sobre el río (deteriorados hasta repararlos).
    ...PUENTES.map(([ci, cj, di, dj], idx): Cosa => {
      const [bx, by] = p(v, ci, cj);
      return { orden: ci + cj - 0.1, caja: { x: bx - u * 3.2, y: by - u * 2.6, w: u * 6.4, h: u * 4.6 }, pinta: () => puenteDeMadera(v, ci, cj, di, dj, puentesOk, pLug.puentes ?? 60, idx === 0) };
    }),
    // Faroles, bancas y flores de la villa (aparecen al desbloquear el alumbrado y jardines).
    ...(alumbradoOk ? [
      ...faroles.map(([fi, fj]): Cosa => {
        const [fx, fy] = p(v, fi, fj);
        return { orden: fi + fj, caja: { x: fx - u, y: fy - u * 1.5, w: u * 2, h: u * 1.9 }, pinta: () => farolDeVilla(v, fi, fj) };
      }),
      ...bancas.map(([bi, bj]): Cosa => {
        const [bx, by] = p(v, bi, bj);
        return { orden: bi + bj, caja: { x: bx - u * 1.1, y: by - u * 1.1, w: u * 2.2, h: u * 1.6 }, pinta: () => bancaDeVilla(v, bi, bj) };
      }),
      ...flores.map(([fi, fj, tipo]): Cosa => {
        const [fx, fy] = p(v, fi, fj);
        return { orden: fi + fj, caja: { x: fx - u, y: fy - u * 1.4, w: u * 2, h: u * 1.8 }, pinta: () => floresDeVilla(v, fi, fj, tipo) };
      }),
    ] : [
      { orden: 8.6 + 8.6, caja: { x: p(v, 8.6, 8.6)[0] - u * 1.6, y: p(v, 8.6, 8.6)[1] - u * 2.2, w: u * 3.2, h: u * 2.6 }, pinta: () => posteAlumbrado(v, 8.6, 8.6, pLug.alumbrado ?? 50) },
    ]),
    ...rocas.map(([ri, rj]): Cosa => {
      const [rx, ry] = p(v, ri, rj);
      return { orden: ri + rj, caja: { x: rx - u * 0.9, y: ry - u * 0.7, w: u * 1.8, h: u * 1.1 }, pinta: () => rocaDeVilla(v, ri, rj) };
    }),
    ...BOSQUE_EXTERIOR.map(([i, j], n): Cosa => arbolEn(i, j, n + 200)),
    ...ARBOLES.flatMap(([i, j], n): Cosa[] => (deco?.quitados?.includes(n) ? [] : [arbolEn(i, j, n)])),
    // La maleza del principio: hasta que se limpia (entrenador, 2026-11-29).
    ...MALEZA.flatMap((_, n): Cosa[] => (deco?.limpios?.includes(n) ? [] : [{ orden: MALEZA[n]![0] + MALEZA[n]![1], caja: cajaDeMaleza(v, n), pinta: () => pintarMaleza(v, n) }])),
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
