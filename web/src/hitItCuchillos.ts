/**
 * Los diseños de cuchillo de Hit It (entrenador, 2026-12-10). Cada cuchillo es una lista de formas
 * planas, sin contorno, en trazos SVG: la punta en (0, 0) y el mango hacia la derecha, de unos 48
 * de largo. Con los mismos datos se pinta en el lienzo del juego (`Path2D`) y en la tienda (SVG).
 * El de siempre (azul) es `DEFECTO`; los demás son aspectos de la ranura "cuchillo"
 * (`aspectosArcade.ts`): 5 se compran y 5 los suelta un jefe.
 */
import { RECETAS_JEFE, armarCuchillo, escalaDeReceta, type Forma } from "./hitItCuchillosJefe";
export type { Forma };

const caja = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}z`;
const redond = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const circ = (cx: number, cy: number, r: number): string => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
/** Rayitas inclinadas del mango (envoltura de tela o cuerda). */
const rayas = (x0: number, n: number, paso: number, y: number, alto: number): string =>
  Array.from({ length: n }, (_, i) => `M${x0 + i * paso} ${y}h1.3l-1.4 ${alto}h-1.3z`).join("");
const bandas = (xs: number[], y: number, alto: number, ancho = 1.4): string => xs.map((x) => caja(x, y, ancho, alto)).join("");

export const DEFECTO = "azul";

export const CUCHILLOS: Readonly<Record<string, readonly Forma[]>> = {
  azul: [
    { d: "M0 0Q6 -4.6 14 -4.8L27 -4.4V4.4L14 4.8Q6 3.8 0 0Z", f: "#eef2f6" },
    { d: "M2 0H26V4.4L14 4.8Q6 3.8 2 0Z", f: "#a9b7c6" },
    { d: caja(8, -2.2, 17, 1.1), f: "#ffffff" },
    { d: redond(26, -6.6, 4, 13.2, 1.5), f: "#7fb2ff" },
    { d: redond(30, -4, 15, 8, 3), f: "#2f7dff" },
    { d: bandas([32.5, 35.9, 39.3, 42.7], -4, 8, 1.5), f: "#1a4fb3" },
    { d: circ(45.5, 0, 2.4), f: "#7fb2ff" },
  ],
  "ch-cocina": [
    { d: "M0 1.5Q2 -3 10 -6.5H28V5.5H10Q3 4.5 0 1.5Z", f: "#eef2f6" },
    { d: "M1 2Q4 4.8 10 5.5H28V2.5H8Z", f: "#b4c0cd" },
    { d: caja(27, -6.5, 2.6, 12), f: "#8a97a6" },
    { d: redond(29.6, -5.2, 16, 10.4, 4), f: "#b86a2c" },
    { d: "M29.6 1H45.6V1.2Q45.6 5.2 41.6 5.2H33.6Q29.6 5.2 29.6 1.2Z", f: "#8a4515" },
    { d: circ(33, -0.4, 1.1) + circ(37.5, -0.4, 1.1) + circ(42, -0.4, 1.1), f: "#ffd166" },
  ],
  "ch-kunai": [
    { d: "M0 0Q7 -8 18 -4.5L24 -1.4V1.4L18 4.5Q7 8 0 0Z", f: "#dfe6ee" },
    { d: "M0 0Q7 8 18 4.5L24 1.4V0Z", f: "#9aa8b8" },
    { d: redond(24, -3.4, 3.2, 6.8, 1.2), f: "#ffd166" },
    { d: redond(27.2, -2.2, 15, 4.4, 2), f: "#2a2f3a" },
    { d: rayas(29.4, 5, 2.7, -2.2, 4.4), f: "#ff3d5a" },
    { d: circ(45.5, 0, 3.6) + circ(45.5, 0, 1.9), f: "#2a2f3a", eo: true },
  ],
  "ch-hielo": [
    { d: "M0 0L10 -4.4L27 -3.8V3.8L10 4.4Z", f: "#bfe9ff" },
    { d: "M0 0L10 4.4L27 3.8V0Z", f: "#7cc4ee" },
    { d: "M3 -0.6L10 -3L24 -2.6V-1.9L10 -2.2Z", f: "#ffffff" },
    { d: "M26 -6.5L30 -4.5V4.5L26 6.5Z", f: "#e8f6ff" },
    { d: redond(30, -3.8, 14, 7.6, 3.5), f: "#4aa3df" },
    { d: bandas([33, 38], -3.8, 7.6), f: "#2b78b5" },
    { d: circ(45.4, 0, 2.5), f: "#e8f6ff" },
  ],
  "ch-ninja": [
    { d: "M0 0L9 -4L27 -3.4V3.4L9 4Z", f: "#434a5c" },
    { d: "M0 0L9 -4L27 -3.4V-2.4L9 -3Z", f: "#ff3d5a" },
    { d: caja(26, -5.2, 3, 10.4), f: "#555d6e" },
    { d: redond(29, -3.6, 15, 7.2, 2), f: "#1a1d24" },
    { d: rayas(31, 5, 2.7, -3.6, 7.2), f: "#ff3d5a" },
    { d: "M44 -1.2L50 -3L48 0L50 3L44 1.2Z", f: "#ff3d5a" },
  ],
  "ch-neon": [
    { d: "M0 0Q6 -4 14 -4.2L27 -3.8V3.8L14 4.2Q6 3.4 0 0Z", f: "#35f2ff" },
    { d: caja(6, -1, 19, 2), f: "#e8ffff" },
    { d: redond(26, -6, 3.4, 12, 1.7), f: "#ff3bd4" },
    { d: redond(29.4, -4, 15, 8, 3), f: "#3b1a5e" },
    { d: caja(32, -0.8, 10, 1.6), f: "#ff3bd4" },
    { d: circ(45.8, 0, 2.2), f: "#35f2ff" },
  ],
  "ch-dorado": [
    { d: "M0 0L11 -4.3L27 -3.6V3.6L11 4.3Z", f: "#ffd166" },
    { d: "M0 0L11 4.3L27 3.6V0Z", f: "#e0a526" },
    { d: "M3 -0.8L11 -3.2L24 -2.8V-2L11 -2.4Z", f: "#fff3c4" },
    { d: redond(26, -7.6, 3.6, 15.2, 1.8), f: "#7a2a1a" },
    { d: redond(29.6, -3.8, 14, 7.6, 3), f: "#e8374a" },
    { d: bandas([33, 38], -3.8, 7.6), f: "#b3182c" },
    { d: "M47.5 0L45 -2.8L42.5 0L45 2.8Z", f: "#5ee6ff" },
  ],
  "ch-lava": [
    { d: "M0 0L11 -4.4L27 -3.8V3.8L11 4.4Z", f: "#4a3a40" },
    { d: "M6 -0.6L12 -1.6L15 0.2L21 -0.8L25 0.6V1.4L20 0.4L15 1.4L11 -0.4L6 0.4Z", f: "#ff7a1a" },
    { d: "M26 -6L30 -4V4L26 6Z", f: "#5a2a1a" },
    { d: redond(30, -3.8, 14, 7.6, 3), f: "#3a1810" },
    { d: bandas([33, 38], -3.8, 7.6), f: "#ff7a1a" },
    { d: circ(45.4, 0, 2.4), f: "#ffd166" },
  ],
  "ch-jade": [
    { d: "M0 0Q6 -4.4 14 -4.6L27 -4V4L14 4.6Q6 3.6 0 0Z", f: "#5fd3a0" },
    { d: "M2 0H26V4L14 4.6Q6 3.6 2 0Z", f: "#2fa876" },
    { d: caja(8, -2.4, 16, 1), f: "#d4fff0" },
    { d: redond(26, -6.6, 3.6, 13.2, 1.8), f: "#ffd166" },
    { d: redond(29.6, -4, 15, 8, 3), f: "#1d6b4b" },
    { d: bandas([32, 36, 40], -4, 8, 1.3), f: "#ffd166" },
    { d: circ(46, 0, 2.4), f: "#ffd166" },
  ],
  "ch-pirata": [
    { d: "M0 0Q8 -6.5 27 -6.4V4.6Q12 4.8 5 3Q0 1.8 0 0Z", f: "#e6ebf1" },
    { d: "M1 0.6Q6 3.2 12 4.2L27 4.6V2.4L8 2.4Z", f: "#a9b7c6" },
    { d: redond(26, -8, 3.4, 15, 1.6), f: "#ffc233" },
    { d: redond(29.4, -4.4, 14, 8.8, 3), f: "#7a4a22" },
    { d: bandas([32, 35.5, 39], -4.4, 8.8, 1.3), f: "#4d2c10" },
    { d: circ(46, 0, 3), f: "#f4f1e6" },
    { d: circ(45, -0.8, 0.8) + circ(47, -0.8, 0.8), f: "#222222" },
  ],
  "ch-cristal": [
    { d: "M0 0L10 -4.6L27 -3.8V3.8L10 4.6Z", f: "#b58cff" },
    { d: "M0 0L10 -4.6L18 -4.2L8 0Z", f: "#e0ccff" },
    { d: "M8 0L18 -4.2L27 -3.8V0Z", f: "#8d5cf0" },
    { d: "M10 4.6L27 3.8V0H8Z", f: "#35d0ff" },
    { d: "M26 -6.4L30 -3.8V3.8L26 6.4Z", f: "#3a2a7a" },
    { d: redond(30, -3.6, 13, 7.2, 3), f: "#2a1c5e" },
    { d: "M49 0L46 -3L43 0L46 3Z", f: "#35f2ff" },
    { d: "M46 -1.6L44.6 0L46 1.6L47.4 0Z", f: "#ffffff" },
  ],
};

/** Cuánto se achica cada cuchillo al pintarlo en el juego (los que no salen aquí van a tamaño completo). */
const ESCALAS: Record<string, number> = {};

// ── Los cuchillos de los jefes (`hitItCuchillosJefe.ts`) ────────────────────────────────────────
for (const [jefe, receta] of Object.entries(RECETAS_JEFE)) {
  (CUCHILLOS as Record<string, readonly Forma[]>)[`ch-${jefe}`] = armarCuchillo(receta);
  ESCALAS[`ch-${jefe}`] = escalaDeReceta(receta);
}

const trazados = new Map<string, Path2D[]>();
const recortes = new Map<string, Path2D>();
function nuevoRecorte(d: string): Path2D { const p = new Path2D(d); recortes.set(d, p); return p; }

/** Pinta un cuchillo con la punta en el origen del lienzo (el llamador ya movió y giró). */
export function pintarCuchillo(c: CanvasRenderingContext2D, id: string | null): void {
  const clave = id && CUCHILLOS[id] ? id : DEFECTO;
  const formas = CUCHILLOS[clave]!;
  const e = ESCALAS[clave] ?? 1;
  if (e !== 1) c.scale(e, e);
  let ps = trazados.get(clave);
  if (!ps) { ps = formas.map((x) => new Path2D(x.d)); trazados.set(clave, ps); }
  formas.forEach((x, i) => {
    c.fillStyle = x.f;
    if (x.clip) { c.save(); c.clip(recortes.get(x.clip) ?? nuevoRecorte(x.clip)); c.fill(ps![i]!, x.eo ? "evenodd" : "nonzero"); c.restore(); }
    else c.fill(ps![i]!, x.eo ? "evenodd" : "nonzero");
  });
}

/** El cuchillo como SVG, para las tarjetas de la tienda. */
export function svgCuchillo(id: string): string {
  const formas = CUCHILLOS[id];
  if (!formas) return "";
  // Los recortes (sombreado y adornos de la hoja) llevan un id propio por cuchillo.
  const defs: string[] = [];
  const cuerpo = formas.map((x, i) => {
    const forma = `<path d="${x.d}" fill="${x.f}"${x.eo ? ' fill-rule="evenodd"' : ""}/>`;
    if (!x.clip) return forma;
    defs.push(`<clipPath id="cp-${id}-${i}"><path d="${x.clip}"/></clipPath>`);
    return `<g clip-path="url(#cp-${id}-${i})">${forma}</g>`;
  }).join("");
  return `<svg viewBox="-2 -11 59 22" aria-hidden="true">${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${cuerpo}</svg>`;
}
