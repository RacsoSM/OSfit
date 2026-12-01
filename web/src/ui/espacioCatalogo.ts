import { p, type Vista } from "./iso";
import { MASCOTAS } from "./mascotas";

/**
 * El catálogo de la tienda de Mi espacio (entrenador, 2026-11-29): nombre, categoría y dibujo de
 * cada cosa. El precio y lo que se puede comprar lo decide el servidor (`functions/src/
 * espacioTienda.ts`, que manda los precios en `miEspacio`): aquí solo se muestra lo que trae
 * precio.
 *
 * Tres tipos: objetos que se colocan en la pradera (se pueden tener varios), el estilo del pasto
 * y la luz del día (uno de cada uno a la vez).
 */

export type Categoria = "construcciones" | "arboles" | "agua" | "flores" | "afuera" | "pasto" | "luz" | "mascotas";
export const CATEGORIAS: readonly { id: Categoria; nombre: string; icono: string }[] = [
  { id: "construcciones", nombre: "Construcciones", icono: "🏗️" },
  { id: "arboles", nombre: "Árboles", icono: "🌳" },
  { id: "agua", nombre: "Fuentes", icono: "⛲" },
  { id: "flores", nombre: "Flores y plantas", icono: "🌷" },
  { id: "afuera", nombre: "Para afuera", icono: "🪑" },
  { id: "pasto", nombre: "Pasto", icono: "🌱" },
  { id: "luz", nombre: "Luz del día", icono: "🌅" },
  { id: "mascotas", nombre: "Mascotas", icono: "🐾" },
];

export interface ObjetoPradera {
  id: string;
  nombre: string;
  categoria: Categoria;
  /** Cuánto ocupa en el piso (radio en cuadros): para que no se encime con la casa o el camino. */
  radio: number;
  /** Lo alto que llega su dibujo (en cuadros de alto): para el recorte por capas. */
  alto: number;
  /** Plano (las baldosas): se pinta con el suelo, debajo de todo lo demás. */
  plano?: boolean;
  dibuja: (v: Vista, i: number, j: number) => void;
}

const TAU = Math.PI * 2;

function sombra(v: Vista, i: number, j: number, r: number): void {
  const [x, y] = p(v, i, j);
  v.c.fillStyle = "rgba(20, 40, 10, 0.25)";
  v.c.beginPath(); v.c.ellipse(x, y, v.tw * r * 0.6, v.th * r * 0.6, 0, 0, TAU); v.c.fill();
}

function copa(v: Vista, x: number, y: number, r: number, colores: readonly string[]): void {
  const c = v.c;
  colores.forEach((col, k) => {
    c.fillStyle = col;
    c.beginPath(); c.arc(x + (k - 1) * r * 0.35, y - k * r * 0.25, r * (1 - k * 0.15), 0, TAU); c.fill();
  });
}

function tronco(v: Vista, x: number, y: number, alto: number, ancho: number, color = "#6b4a2b"): void {
  v.c.fillStyle = color;
  v.c.fillRect(x - ancho / 2, y - alto, ancho, alto);
}

const u = (v: Vista) => v.tw / 2;
const hz = (v: Vista) => v.zEsc ?? v.th;

export const OBJETOS: readonly ObjetoPradera[] = [
  // ── Árboles ──
  { id: "pino", nombre: "Pino", categoria: "arboles", radio: 0.5, alto: 3.2, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.7); const [x, y] = p(v, i, j); const c = v.c, w = u(v), h = hz(v);
    tronco(v, x, y, h * 0.5, w * 0.25);
    ["#1f5a2e", "#2a7038", "#358544"].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h * (1.3 + k * 0.6) - h * 0.6); c.lineTo(x - w * (1 - k * 0.2), y - h * (0.4 + k * 0.6)); c.lineTo(x + w * (1 - k * 0.2), y - h * (0.4 + k * 0.6)); c.closePath(); c.fill(); });
  } },
  { id: "roble", nombre: "Roble", categoria: "arboles", radio: 0.7, alto: 3, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.9); const [x, y] = p(v, i, j); tronco(v, x, y, hz(v) * 0.9, u(v) * 0.3);
    copa(v, x, y - hz(v) * 1.6, u(v) * 1.05, ["#3d7a2e", "#4f9438", "#66ad48"]);
  } },
  { id: "cerezo", nombre: "Cerezo en flor", categoria: "arboles", radio: 0.7, alto: 3, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.9); const [x, y] = p(v, i, j); tronco(v, x, y, hz(v) * 0.9, u(v) * 0.25, "#5a3a2e");
    copa(v, x, y - hz(v) * 1.6, u(v) * 1.05, ["#e98fb4", "#f4aecb", "#ffd1e3"]);
    v.c.fillStyle = "#ffffff"; for (let k = 0; k < 6; k++) { v.c.beginPath(); v.c.arc(x + Math.cos(k * 1.7) * u(v) * 0.7, y - hz(v) * 1.6 + Math.sin(k * 2.3) * u(v) * 0.5, 1.4, 0, TAU); v.c.fill(); }
  } },
  { id: "palmera", nombre: "Palmera", categoria: "arboles", radio: 0.5, alto: 3.4, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.7); const [x, y] = p(v, i, j); const c = v.c, w = u(v), h = hz(v);
    c.strokeStyle = "#8a6a3e"; c.lineWidth = w * 0.22; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w * 0.3, y - h * 1.2, x + w * 0.1, y - h * 2.4); c.stroke();
    c.fillStyle = "#2f8f4a"; const tx = x + w * 0.1, ty = y - h * 2.4;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * w * 0.7, ty + Math.sin(a) * w * 0.3 - w * 0.4, tx + Math.cos(a) * w * 1.2, ty + Math.sin(a) * w * 0.4 + w * 0.2); c.lineTo(tx + Math.cos(a) * w * 0.4, ty + w * 0.05); c.closePath(); c.fill(); }
    c.fillStyle = "#6b4a2b"; c.beginPath(); c.arc(tx, ty + w * 0.1, w * 0.12, 0, TAU); c.fill();
  } },
  { id: "abedul", nombre: "Abedul", categoria: "arboles", radio: 0.5, alto: 3, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.6); const [x, y] = p(v, i, j); tronco(v, x, y, hz(v) * 1.4, u(v) * 0.2, "#eeeae0");
    v.c.fillStyle = "#2a2a2a"; for (let k = 0; k < 4; k++) v.c.fillRect(x - u(v) * 0.1, y - hz(v) * (0.3 + k * 0.28), u(v) * 0.12, 1.5);
    copa(v, x, y - hz(v) * 1.9, u(v) * 0.8, ["#8fbf3a", "#a6d14a", "#c2e36a"]);
  } },
  { id: "naranjo", nombre: "Naranjo", categoria: "arboles", radio: 0.6, alto: 2.6, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.8); const [x, y] = p(v, i, j); tronco(v, x, y, hz(v) * 0.7, u(v) * 0.25);
    copa(v, x, y - hz(v) * 1.3, u(v) * 0.85, ["#2f7a34", "#3d8f3e", "#4fa64a"]);
    v.c.fillStyle = "#ff9a2a"; for (let k = 0; k < 7; k++) { v.c.beginPath(); v.c.arc(x + Math.cos(k * 2.1) * u(v) * 0.6, y - hz(v) * 1.3 + Math.sin(k * 1.4) * u(v) * 0.45, u(v) * 0.09, 0, TAU); v.c.fill(); }
  } },
  // ── Fuentes y agua ──
  { id: "fuentePiedra", nombre: "Fuente de piedra", categoria: "agua", radio: 0.9, alto: 2, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    sombra(v, i, j, 1.1);
    c.fillStyle = "#9a9590"; c.beginPath(); c.ellipse(x, y, w * 1.4, w * 0.7, 0, 0, TAU); c.fill();
    c.fillStyle = "#5fb6e0"; c.beginPath(); c.ellipse(x, y - w * 0.08, w * 1.15, w * 0.55, 0, 0, TAU); c.fill();
    c.fillStyle = "#b5b0aa"; c.fillRect(x - w * 0.15, y - w * 1.4, w * 0.3, w * 1.3);
    c.fillStyle = "#9a9590"; c.beginPath(); c.ellipse(x, y - w * 1.4, w * 0.55, w * 0.25, 0, 0, TAU); c.fill();
    c.strokeStyle = "rgba(200, 240, 255, 0.9)"; c.lineWidth = 1.5;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y - w * 1.75); c.quadraticCurveTo(x + s * w * 0.6, y - w * 2, x + s * w * 0.8, y - w * 0.2); c.stroke(); }
  } },
  { id: "fuenteModerna", nombre: "Fuente moderna", categoria: "agua", radio: 0.9, alto: 2.2, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    sombra(v, i, j, 1.1);
    c.fillStyle = "#2a2d34"; c.beginPath(); c.moveTo(x, y - w * 0.6); c.lineTo(x + w * 1.3, y); c.lineTo(x, y + w * 0.6); c.lineTo(x - w * 1.3, y); c.closePath(); c.fill();
    c.fillStyle = "#38c3f0"; c.beginPath(); c.moveTo(x, y - w * 0.45); c.lineTo(x + w * 1.05, y); c.lineTo(x, y + w * 0.45); c.lineTo(x - w * 1.05, y); c.closePath(); c.fill();
    c.strokeStyle = "rgba(220, 250, 255, 0.95)"; c.lineWidth = 2;
    for (const dx of [-0.4, 0, 0.4]) { c.beginPath(); c.moveTo(x + dx * w, y); c.lineTo(x + dx * w * 1.1, y - w * (1.6 - Math.abs(dx))); c.stroke(); }
  } },
  { id: "estanque", nombre: "Estanque con peces", categoria: "agua", radio: 1, alto: 0.4, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#7a7a6a"; c.beginPath(); c.ellipse(x, y, w * 1.7, w * 0.85, 0, 0, TAU); c.fill();
    c.fillStyle = "#2f7fae"; c.beginPath(); c.ellipse(x, y, w * 1.45, w * 0.7, 0, 0, TAU); c.fill();
    c.fillStyle = "#ff8a3d"; for (const [dx, dy] of [[-0.5, 0.1], [0.4, -0.15]] as const) { c.beginPath(); c.ellipse(x + dx * w, y + dy * w, w * 0.16, w * 0.07, 0.3, 0, TAU); c.fill(); }
    c.fillStyle = "#3d8f3e"; c.beginPath(); c.ellipse(x + w * 0.7, y + w * 0.25, w * 0.22, w * 0.12, 0, 0, TAU); c.fill();
  } },
  // ── Flores y plantas ──
  { id: "macizoFlores", nombre: "Macizo de flores", categoria: "flores", radio: 0.5, alto: 0.5, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#5a3d2a"; c.beginPath(); c.ellipse(x, y, w * 0.8, w * 0.4, 0, 0, TAU); c.fill();
    for (let k = 0; k < 9; k++) { c.fillStyle = ["#ff5f8f", "#ffd45c", "#b48aff"][k % 3]!; c.beginPath(); c.arc(x + Math.cos(k * 2.4) * w * 0.55, y - w * 0.12 + Math.sin(k * 1.9) * w * 0.22, w * 0.14, 0, TAU); c.fill(); }
  } },
  { id: "arbusto", nombre: "Arbusto", categoria: "flores", radio: 0.5, alto: 0.8, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.6); const [x, y] = p(v, i, j); copa(v, x, y - u(v) * 0.4, u(v) * 0.55, ["#2f7a34", "#3d8f3e", "#55a84f"]);
  } },
  { id: "girasoles", nombre: "Girasoles", categoria: "flores", radio: 0.4, alto: 1.3, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    for (const dx of [-0.3, 0.05, 0.35]) {
      c.strokeStyle = "#3d8f3e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + dx * w, y); c.lineTo(x + dx * w, y - w * (1.2 + dx)); c.stroke();
      c.fillStyle = "#ffcf2a"; c.beginPath(); c.arc(x + dx * w, y - w * (1.2 + dx), w * 0.22, 0, TAU); c.fill();
      c.fillStyle = "#6b3a1a"; c.beginPath(); c.arc(x + dx * w, y - w * (1.2 + dx), w * 0.1, 0, TAU); c.fill();
    }
  } },
  { id: "rosal", nombre: "Rosal", categoria: "flores", radio: 0.45, alto: 0.8, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.5); const [x, y] = p(v, i, j); copa(v, x, y - u(v) * 0.35, u(v) * 0.5, ["#2a6a30", "#357a3a", "#40883f"]);
    v.c.fillStyle = "#e0283e"; for (let k = 0; k < 6; k++) { v.c.beginPath(); v.c.arc(x + Math.cos(k * 2.2) * u(v) * 0.4, y - u(v) * 0.45 + Math.sin(k * 1.7) * u(v) * 0.25, u(v) * 0.1, 0, TAU); v.c.fill(); }
  } },
  { id: "maceta", nombre: "Maceta", categoria: "flores", radio: 0.3, alto: 0.7, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#c26a3d"; c.beginPath(); c.moveTo(x - w * 0.3, y - w * 0.45); c.lineTo(x + w * 0.3, y - w * 0.45); c.lineTo(x + w * 0.22, y); c.lineTo(x - w * 0.22, y); c.closePath(); c.fill();
    copa(v, x, y - w * 0.65, w * 0.3, ["#2f8f4a", "#3fae5a", "#55c46b"]);
  } },
  // ── Para afuera ──
  { id: "banca", nombre: "Banca", categoria: "afuera", radio: 0.6, alto: 0.7, dibuja: (v, i, j) => {
    const c = v.c; sombra(v, i, j, 0.7);
    const a = p(v, i - 0.5, j, 0.35), b = p(v, i + 0.5, j, 0.35), a2 = p(v, i - 0.5, j + 0.25, 0.35), b2 = p(v, i + 0.5, j + 0.25, 0.35);
    c.fillStyle = "#8a5a32"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b2[0], b2[1]); c.lineTo(a2[0], a2[1]); c.closePath(); c.fill();
    const r1 = p(v, i - 0.5, j, 0.8), r2 = p(v, i + 0.5, j, 0.8);
    c.fillStyle = "#a06a3c"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(r2[0], r2[1]); c.lineTo(r1[0], r1[1]); c.closePath(); c.fill();
    c.strokeStyle = "#2a2a2a"; c.lineWidth = 2;
    for (const k of [-0.45, 0.45]) { const t = p(v, i + k, j + 0.2, 0.35), s = p(v, i + k, j + 0.2, 0); c.beginPath(); c.moveTo(t[0], t[1]); c.lineTo(s[0], s[1]); c.stroke(); }
  } },
  { id: "farol", nombre: "Farol", categoria: "afuera", radio: 0.3, alto: 2.6, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v), h = hz(v);
    c.fillStyle = "#2a2a30"; c.fillRect(x - w * 0.06, y - h * 2.2, w * 0.12, h * 2.2);
    c.fillStyle = "rgba(255, 230, 150, 0.25)"; c.beginPath(); c.arc(x, y - h * 2.3, w * 0.7, 0, TAU); c.fill();
    c.fillStyle = "#ffe8a8"; c.beginPath(); c.arc(x, y - h * 2.3, w * 0.22, 0, TAU); c.fill();
    c.fillStyle = "#2a2a30"; c.fillRect(x - w * 0.25, y - h * 2.55, w * 0.5, w * 0.1);
  } },
  { id: "roca", nombre: "Roca", categoria: "afuera", radio: 0.4, alto: 0.6, dibuja: (v, i, j) => {
    sombra(v, i, j, 0.5); const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#8a8a8a"; c.beginPath(); c.ellipse(x, y - w * 0.2, w * 0.55, w * 0.35, 0, Math.PI, TAU); c.lineTo(x + w * 0.55, y); c.lineTo(x - w * 0.55, y); c.closePath(); c.fill();
    c.fillStyle = "rgba(255, 255, 255, 0.25)"; c.beginPath(); c.ellipse(x - w * 0.2, y - w * 0.35, w * 0.18, w * 0.08, 0, 0, TAU); c.fill();
  } },
  { id: "cerca", nombre: "Tramo de cerca", categoria: "afuera", radio: 0.5, alto: 0.8, dibuja: (v, i, j) => {
    const c = v.c; c.fillStyle = "#f2efe8"; c.strokeStyle = "#c9c4b8"; c.lineWidth = 1;
    for (let k = 0; k < 4; k++) { const b = p(v, i - 0.45 + k * 0.3, j, 0), t = p(v, i - 0.45 + k * 0.3, j, 0.75); c.fillRect(b[0] - 2, t[1], 4, b[1] - t[1]); }
    for (const z of [0.25, 0.55]) { const a = p(v, i - 0.5, j, z), b = p(v, i + 0.5, j, z); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = 3; c.strokeStyle = "#e6e1d6"; c.stroke(); }
  } },
  { id: "buzon", nombre: "Buzón", categoria: "afuera", radio: 0.3, alto: 1.2, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#5a3d2a"; c.fillRect(x - w * 0.05, y - w * 0.9, w * 0.1, w * 0.9);
    c.fillStyle = "#2f6fd1"; c.beginPath(); c.roundRect(x - w * 0.3, y - w * 1.25, w * 0.6, w * 0.38, w * 0.15); c.fill();
    c.fillStyle = "#e0283e"; c.fillRect(x + w * 0.25, y - w * 1.35, w * 0.05, w * 0.25);
  } },
  { id: "estatuaKettlebell", nombre: "Kettlebell gigante", categoria: "afuera", radio: 0.8, alto: 2.4, dibuja: (v, i, j) => {
    sombra(v, i, j, 1); const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#d8d1c0"; c.beginPath(); c.moveTo(x, y - w * 0.55); c.lineTo(x + w * 1, y - w * 0.05); c.lineTo(x, y + w * 0.45); c.lineTo(x - w * 1, y - w * 0.05); c.closePath(); c.fill();
    const g = c.createRadialGradient(x - w * 0.3, y - w * 1.4, w * 0.1, x, y - w * 1.1, w * 0.9);
    g.addColorStop(0, "#6b6f78"); g.addColorStop(1, "#1a1c20");
    c.fillStyle = g; c.beginPath(); c.arc(x, y - w * 1.05, w * 0.8, 0, TAU); c.fill();
    c.strokeStyle = "#1a1c20"; c.lineWidth = w * 0.25; c.beginPath(); c.arc(x, y - w * 1.85, w * 0.45, Math.PI, TAU); c.stroke();
    c.fillStyle = "#ff3d9a"; c.font = `900 ${Math.round(w * 0.32)}px system-ui`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("OSFIT", x, y - w * 1);
  } },
  { id: "letreroOsfit", nombre: "Letrero de neón OSFIT", categoria: "afuera", radio: 0.6, alto: 1.8, dibuja: (v, i, j) => {
    const [x, y] = p(v, i, j); const c = v.c, w = u(v);
    c.fillStyle = "#2a2a30"; for (const s of [-1, 1]) c.fillRect(x + s * w * 0.6 - 1.5, y - w * 1.4, 3, w * 1.4);
    c.fillStyle = "#16151c"; c.beginPath(); c.roundRect(x - w * 0.85, y - w * 2, w * 1.7, w * 0.75, w * 0.12); c.fill();
    c.strokeStyle = "#ff3d9a"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#7ef3ff"; c.font = `900 ${Math.round(w * 0.42)}px system-ui`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("OSFIT", x, y - w * 1.62);
  } },
  // Baldosa de piedra (entrenador, 2026-12-01): baratas, para hacer senderos propios. Plana.
  { id: "baldosa", nombre: "Baldosas de piedra", categoria: "afuera", radio: 0.45, alto: 0.1, plano: true, dibuja: (v, i, j) => {
    const c = v.c, k = Math.abs(Math.sin(i * 12.9898 + j * 78.233)) * 43758.5453 % 1;
    const esq = (a: number, b: number): [number, number] => p(v, i + a, j + b);
    const borde = [esq(-0.5, -0.5), esq(0.5, -0.5), esq(0.5, 0.5), esq(-0.5, 0.5)];
    c.fillStyle = "#8c7a5a"; c.beginPath(); borde.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    const tono = 180 + Math.round(k * 35);
    const laja = [esq(-0.42, -0.4), esq(0.4, -0.44), esq(0.44, 0.38), esq(-0.38, 0.42)];
    c.fillStyle = `rgb(${tono}, ${tono - 8}, ${tono - 22})`; c.beginPath(); laja.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    c.strokeStyle = "rgba(90, 75, 50, 0.45)"; c.lineWidth = 1;
    const [ax, ay] = esq(-0.38, 0.05), [bx, by] = esq(0.4, -0.02); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  } },
];

/** Los estilos del pasto: degradado de base, manchas y florecitas. */
export interface Pasto { id: string; nombre: string; base: [string, string]; claro: string; oscuro: string; flores: readonly string[] }
export const PASTOS: readonly Pasto[] = [
  { id: "pastoPrimavera", nombre: "Pradera en primavera", base: ["#8ad65a", "#5cb145"], claro: "rgba(200, 245, 140, 0.25)", oscuro: "rgba(40, 100, 30, 0.15)", flores: ["#ffffff", "#ff8fc0", "#ffe27a", "#b48aff"] },
  { id: "pastoOtono", nombre: "Otoño", base: ["#c9a24a", "#9a7a32"], claro: "rgba(255, 210, 120, 0.25)", oscuro: "rgba(110, 60, 20, 0.2)", flores: ["#e0602a", "#c9402a", "#ffb84a"] },
  { id: "pastoTropical", nombre: "Tropical", base: ["#4ac27a", "#2a9a5a"], claro: "rgba(160, 255, 200, 0.22)", oscuro: "rgba(10, 80, 50, 0.2)", flores: ["#ff5f8f", "#ffd45c", "#ff8a3d"] },
  { id: "pastoNieve", nombre: "Nieve", base: ["#f4f8fc", "#d6e2ee"], claro: "rgba(255, 255, 255, 0.4)", oscuro: "rgba(140, 170, 200, 0.18)", flores: ["#b8d8f0", "#ffffff"] },
  { id: "pastoEstadio", nombre: "Pasto de estadio", base: ["#4fae3c", "#3a9030"], claro: "rgba(140, 220, 100, 0.0)", oscuro: "rgba(20, 80, 20, 0.0)", flores: [] },
];

/** La luz del día: un velo de color encima de todo (y estrellas de noche). */
export interface Luz { id: string; nombre: string; velo: string; estrellas?: boolean; aurora?: boolean }
export const LUCES: readonly Luz[] = [
  { id: "amanecer", nombre: "Amanecer", velo: "rgba(255, 170, 120, 0.22)" },
  { id: "atardecer", nombre: "Atardecer", velo: "rgba(255, 110, 60, 0.3)" },
  { id: "noche", nombre: "Noche", velo: "rgba(15, 20, 70, 0.55)", estrellas: true },
  { id: "aurora", nombre: "Aurora", velo: "rgba(20, 40, 80, 0.45)", estrellas: true, aurora: true },
];

/**
 * Una obra en construcción (mientras corre su cronómetro): tierra removida, conos, un andamio
 * con su lona y unos ladrillos. Ocupa lo mismo que el objeto que se está construyendo.
 */
export function pintarObra(v: Vista, o: ObjetoPradera, i: number, j: number): void {
  const c = v.c, w = u(v), r = o.radio + 0.15;
  const [x, y] = p(v, i, j);
  // La tierra removida.
  c.fillStyle = "#9a7a52";
  c.beginPath(); const esq = [p(v, i - r, j - r), p(v, i + r, j - r), p(v, i + r, j + r), p(v, i - r, j + r)]; c.moveTo(esq[0]![0], esq[0]![1]); for (const q of esq.slice(1)) c.lineTo(q[0], q[1]); c.closePath(); c.fill();
  c.fillStyle = "rgba(60, 40, 20, 0.25)"; c.beginPath(); c.ellipse(x, y, w * r * 0.5, w * r * 0.25, 0, 0, TAU); c.fill();
  // El andamio: dos postes con travesaños.
  const alto = Math.max(1, Math.min(2.2, o.alto * 0.7)) * w * 0.9, ancho = w * Math.min(0.9, r * 0.9);
  c.strokeStyle = "#8a8f99"; c.lineWidth = Math.max(1.5, w * 0.06);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * ancho, y); c.lineTo(x + s * ancho, y - alto); c.stroke(); }
  for (let k = 1; k <= 3; k++) { const yy = y - alto * k / 3; c.beginPath(); c.moveTo(x - ancho, yy); c.lineTo(x + ancho, yy); c.stroke(); }
  c.beginPath(); c.moveTo(x - ancho, y); c.lineTo(x + ancho, y - alto / 3); c.stroke();
  // La lona con rayas de precaución.
  c.fillStyle = "#ffcc33"; c.fillRect(x - ancho, y - alto * 0.62, ancho * 2, alto * 0.22);
  c.save(); c.beginPath(); c.rect(x - ancho, y - alto * 0.62, ancho * 2, alto * 0.22); c.clip();
  c.fillStyle = "#1a1a1a"; for (let k = -6; k < 8; k++) { const bx = x - ancho + k * w * 0.2; c.beginPath(); c.moveTo(bx, y - alto * 0.4); c.lineTo(bx + w * 0.1, y - alto * 0.4); c.lineTo(bx + w * 0.22, y - alto * 0.62); c.lineTo(bx + w * 0.12, y - alto * 0.62); c.fill(); }
  c.restore();
  // Ladrillos y un cono.
  c.fillStyle = "#c0533a"; for (let k = 0; k < 3; k++) c.fillRect(x - ancho * 0.6 + k * w * 0.16, y - w * 0.12, w * 0.14, w * 0.08);
  c.fillRect(x - ancho * 0.52 + w * 0.08, y - w * 0.2, w * 0.14, w * 0.08);
  const [cx, cy] = p(v, i + r * 0.8, j + r * 0.2);
  c.fillStyle = "#ff7a1a"; c.beginPath(); c.moveTo(cx, cy - w * 0.4); c.lineTo(cx + w * 0.13, cy); c.lineTo(cx - w * 0.13, cy); c.closePath(); c.fill();
  c.fillStyle = "#ffffff"; c.fillRect(cx - w * 0.07, cy - w * 0.22, w * 0.14, w * 0.06);
}

export function objetoDe(id: string): ObjetoPradera | undefined { return OBJETOS.find((o) => o.id === id); }
export function pastoDe(id: string | null): Pasto | undefined { return id ? PASTOS.find((o) => o.id === id) : undefined; }
export function luzDe(id: string | null): Luz | undefined { return id ? LUCES.find((o) => o.id === id) : undefined; }

/** Nombre y categoría de cualquier cosa del catálogo (objeto, pasto o luz). */
export function fichaDe(id: string): { nombre: string; categoria: Categoria } | undefined {
  const o = objetoDe(id);
  if (o) return { nombre: o.nombre, categoria: o.categoria };
  const s = PASTOS.find((x) => x.id === id);
  if (s) return { nombre: s.nombre, categoria: "pasto" };
  const l = LUCES.find((x) => x.id === id);
  if (l) return { nombre: l.nombre, categoria: "luz" };
  const m = MASCOTAS.find((x) => x.id === id);
  if (m) return { nombre: m.nombre, categoria: "mascotas" };
  return undefined;
}

/** Los ids de todo el catálogo de la web (para revisar que coincidan con el servidor). */
export const IDS_WEB: readonly string[] = [...OBJETOS.map((o) => o.id), ...PASTOS.map((o) => o.id), ...LUCES.map((o) => o.id), ...MASCOTAS.map((o) => o.id)];
