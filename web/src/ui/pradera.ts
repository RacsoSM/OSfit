import { camara, type Camara } from "./camaraPradera";
/**
 * La pantalla principal de Mi espacio (entrenador, 2026-11-25): una pradera con un camino que
 * lleva a la casa y al gimnasio de cada quien; tocar uno entra a él. Más adelante, lo que se
 * compre en la tienda para afuera (árboles, bancas, una fuente…) va aquí.
 *
 * Isométrica y a toda la pantalla: el pasto llega a las cuatro orillas, sin isla ni cielo ("que
 * se extienda a lo largo de toda la pantalla"). Los gráficos, realistas (texturas, luz desde
 * arriba a la izquierda y sombras), están en `praderaEstilos.ts`; elegidos por el entrenador el
 * 2026-11-25, igual que esta cámara.
 */
import { p, type Vista } from "./iso";

export type LugarSecundario = "mansion" | "zoologico" | "muelle" | "spa";
export type ObraVilla = "casaArreglada" | "gimnasioArreglado" | "plaza" | "puentes" | "alumbrado";
export type Lugar = "casa" | "gimnasio" | LugarSecundario;

/** Dónde quedó dibujado cada edificio u obra (en px del canvas, sin el dpr): para saber qué se tocó. */
export interface Zona { lugar: Lugar | ObraVilla; x: number; y: number; w: number; h: number; }


/**
 * El acomodo de la escena, igual en todos los estilos isométricos: el cruce del camino a media
 * pantalla y los cuadros de un tamaño que deja ver la casa y el gimnasio completos. La casa
 * llega a ~3 cuadros a la izquierda del centro y el gimnasio a ~3.7 a la derecha.
 */
export function vistaPradera(c: CanvasRenderingContext2D, W: number, H: number, cam: Camara = camara): Vista {
  const v = vistaBase(c, W, H);
  // La cámara (camaraPradera.ts): zoom alrededor del centro de la pantalla y corrimiento.
  return { ...v, tw: v.tw * cam.z, th: v.th * cam.z, ox: W / 2 + (v.ox - W / 2) * cam.z + cam.dx, oy: H / 2 + (v.oy - H / 2) * cam.z + cam.dy };
}

/** La vista de siempre (sin cámara): la casa y el gimnasio al centro. */
function vistaBase(c: CanvasRenderingContext2D, W: number, H: number): Vista {
  const tw = Math.min(W / 8.3, H / 6.2);
  const v: Vista = { c, tw, th: tw / 2, alto: 0, ox: W / 2 - tw * 0.35, oy: 0 };
  const [, ycentro] = p(v, 5.2, 5.2);
  v.oy = H * 0.5 - ycentro;
  return v;
}

/** Hasta dónde se puede ver con la cámara (en px de la vista de siempre): todo el mundo amplio sin orillas vacías. */
export function cajaDeLaPradera(c: CanvasRenderingContext2D, W: number, H: number): { x0: number; x1: number; y0: number; y1: number } {
  const v = vistaBase(c, W, H);
  // A lo ancho llega a los lugares de las orillas: el zoológico al este y el muelle al oeste.
  const [x0] = p(v, -20, 20), [x1] = p(v, 20, -20), [, y0] = p(v, -16, -16), [, y1] = p(v, 22, 22);
  return { x0, x1, y0: y0 - v.tw * 2.2, y1 };
}

/** El camino: de abajo al cruce, y de ahí a Casa, Gimnasio y los 4 lugares secundarios repartidos por todo el mapa. */
export const TRAMOS: readonly [number, number, number, number][] = [
  [38, 38, 6.2, 6.2],
  [6.2, 6.2, 4.1, 6.6],
  [6.2, 6.2, 6.8, 4.1],
  [6.2, 6.2, 0.2, -8.5],
  [2.5, -1.5, -9.0, 0.8],
  [4.1, 6.6, 1.5, 11.2],
  [6.8, 4.1, 13.8, 4.5],
  // Hasta los lugares, que se fueron a las orillas del mapa (entrenador, 2026-12-01): el
  // zoológico al este, la playa del muelle al oeste y las termas al noroeste.
  [13.8, 4.5, 20.9, 2.5],
  [1.5, 11.2, -5.6, 11.6],
  [-9, 0.8, -12.2, 0.9],
];
/**
 * Cauce del río: baja por el oeste, da la vuelta para abrirse en el lago del Muelle (en la
 * orilla oeste) y cruza bajo el camino principal hacia el este, donde alimenta la laguna del
 * Zoológico.
 */
export const RIO_PUNTOS: readonly [number, number][] = [
  [-22, -12], [-14, -6], [-7.0, -1.5], [-5.6, 3.5], [-8.5, 8.5], [-11, 13.5], [-10.5, 18.5],
  [-6.5, 21.8], [-1, 22.6], [4, 20.8], [8.5, 17.2], [13.5, 13.5], [20.5, 11.2], [32, 10],
];
/** Puentes de madera donde los caminos cruzan el río: [centroI, centroJ, dirI, dirJ]. */
export const PUENTES: readonly [number, number, number, number][] = [
  [-6.1, -0.2, 11.5, -2.3],
  [13.5, 13.5, 1, 1],
];
/** Dónde va cada edificio: [i0, i1, j0, j1, alto]. */
export const CASA = [1.6, 4.0, 5.4, 7.6, 1.7] as const;
export const GIMNASIO = [5.2, 8.6, 1.2, 3.8, 2.1] as const;
/**
 * Los 4 lugares secundarios, repartidos hacia las orillas del mapa (entrenador, 2026-12-01: "que
 * se expresen más a lo largo del mapa"). La mansión es el edificio; `JARDIN_MANSION` es todo su
 * terreno. Los otros tres son su terreno completo (lo que tapa la niebla y lo que se toca).
 */
export const MANSION = [-3.0, 3.2, -14.8, -8.8, 3.4] as const;
export const JARDIN_MANSION = [-10.0, 10.4, -17.0, -5.2, 3.4] as const;
export const ZOOLOGICO = [19.8, 32.5, -5.6, 9.0, 2.2] as const;
export const MUELLE = [-15.4, -1.8, 11.4, 22.6, 1.2] as const;
export const SPA = [-22.0, -11.4, -7.4, 3.0, 1.6] as const;
export const LUGARES_CAJAS = [CASA, GIMNASIO, JARDIN_MANSION, ZOOLOGICO, MUELLE, SPA] as const;

/** Si (i, j) cae en el terreno de uno de los 4 lugares secundarios. */
export function enTerrenoDeLugar(i: number, j: number): boolean {
  return [JARDIN_MANSION, ZOOLOGICO, MUELLE, SPA].some(([i0, i1, j0, j1]) => i >= i0 && i <= i1 && j >= j0 && j <= j1);
}
/**
 * Los árboles que ya no están (entrenador, 2026-12-01: "hay demasiados árboles, quita algunos y
 * pon maleza"): se retiraron del mapa para todas, junto con los que caían dentro de los lugares,
 * del río o de los caminos nuevos. No se borran de `ARBOLES` porque el servidor guarda por
 * número los que cada clienta quitó; se cuentan como quitados.
 */
export const ARBOLES_RETIRADOS: ReadonlySet<number> = new Set([
  1, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 18, 19, 21, 22, 23, 25, 26,
  27, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43, 45, 46, 47, 49, 50, 51,
  53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72,
  73, 74, 75, 77, 78, 79, 80, 81, 82, 83, 85, 86, 87, 89, 90, 91, 93, 94, 95, 96,
  97, 98, 99, 101, 102, 103, 105, 106, 107, 109, 110, 111, 113, 114, 115, 117, 118, 119,
]);

/** Los 120 árboles removibles, repartidos en rectángulo para cubrir todas las esquinas sin caer en edificios, caminos ni río. */
export const ARBOLES: readonly [number, number][] = [
  [1.2, 1.4], [8.6, 0.6], [0.9, 4.2], [9.4, 5.6], [9.6, 7.4], [2.2, 9.4], [4.4, 1.0], [-1.5, 3], [3, -1.6], [11.5, 3.5], [4.2, 11.6], [12.6, 9.4], [-0.5, 7.5], [7, -0.8],
  [6.4, 11.2], [13.5, 12.7], [-2.5, 10], [13.5, 1.5], [-1, -1.5], [1, -3], [15.2, 8.8], [7.5, 14.5], [4.4, 13.0], [17.1, 10.9], [-3.2, 5.6], [10.2, -2.5],
  [-2.6, -2.2], [-0.4, -4.6], [-4.8, 0.2], [2.4, -4.4], [4.6, -3.2], [-4.4, 2.6], [-3.7, -3.9], [-2.2, -6.4], [6.8, -4.6], [-4.3, 1.9], [0.6, -7.2], [-4.9, -0.7],
  [-26.5, -5.5], [-23.9, -6.9], [-22.5, -9.5], [-15.9, -14.9], [-14.5, -17.5], [-11.9, -18.9], [-7.9, -22.9], [-6.5, -25.5], [-21.2, -5.7], [-15.8, -12.2],
  [-13.2, -13.7], [-9.2, -17.7], [-7.8, -20.2], [-3.8, -24.2], [-22.5, -1.5], [-19.9, -2.9], [-14.5, -9.5], [-11.9, -10.9], [-7.9, -14.9], [-6.5, -17.5],
  [-3.9, -18.9], [-19.8, -0.2], [-17.2, -1.7], [-15.8, -4.2], [-9.2, -9.7], [-7.8, -12.2], [-3.8, -16.2], [-1.2, -17.7], [0.2, -20.2], [-15.9, 1.0],
  [-14.5, -1.5], [-6.5, -9.5], [1.5, -17.5], [-15.8, 3.8], [-5.2, -5.7], [4.2, -16.2], [-11.9, 5.0], [5.5, -13.5], [-11.8, 7.8], [-7.8, 3.8],
  [4.2, -8.2], [6.8, -9.7], [-10.5, 10.5], [-8.0, 9.1], [9.5, -9.5], [-7.8, 11.8], [10.8, -5.7], [-6.5, 14.5], [13.5, -5.5], [16.2, -4.2],
  [17.5, -1.5], [4.2, 15.8], [1.5, 22.5], [4.1, 21.1], [4.2, 23.8], [6.8, 22.3], [8.2, 19.8], [22.8, 6.3], [24.2, 3.8], [8.1, 25.1],
  [9.5, 22.5], [12.1, 21.1], [17.5, 14.5], [25.5, 6.5], [8.2, 27.8], [12.2, 23.8], [14.8, 22.3], [20.2, 15.8], [22.8, 14.3], [28.2, 7.8],
  [12.1, 29.1], [13.5, 26.5], [17.5, 22.5], [21.5, 18.5], [24.1, 17.1], [28.1, 13.1], [12.2, 31.8], [16.2, 27.8], [18.8, 26.3], [20.2, 23.8],
  [26.8, 18.3], [28.2, 15.8],
];
/** Bosque exterior ligero para enmarcar los bordes lejanos sin saturar la aldea. */
export const BOSQUE_EXTERIOR: readonly [number, number][] = [
  [-34.1, -17.9], [-24.1, -27.9], [-14.1, -37.9], [-27.5, -19.5], [-12.5, -34.5], [-21, -19.8],
  [-29.4, -6.4], [-9.4, -26.4], [-4.1, -27.9], [4.1, -24.8], [9.1, -19.8], [14.1, -14.8],
  [19.1, -9.8], [34, 5.2], [35.9, 12.1], [40.9, 17.1],
];


export function zonaDe(v: Vista, lugar: Lugar, i0: number, i1: number, j0: number, j1: number, h: number): Zona {
  const pts = [p(v, i0, j0, h), p(v, i1, j0, 0), p(v, i1, j1, 0), p(v, i0, j1, 0), p(v, i1, j1, h), p(v, i0, j1, h), p(v, i1, j0, h)];
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { lugar, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function iconoFlotante(v: Vista, i: number, j: number, z: number, icono: string, color: string): void {
  const c = v.c;
  const [x, y] = p(v, i, j, z);
  const r = Math.max(7, (v.tw / 2) * 0.56);
  const cy = y - r * 1.15;
  c.fillStyle = "rgba(20, 16, 30, 0.84)";
  c.beginPath(); c.arc(x, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = color; c.lineWidth = Math.max(1, (v.tw / 2) * 0.1); c.stroke();
  c.font = `${Math.max(8, Math.round(r * 1.05))}px system-ui, sans-serif`;
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(icono, x, cy + 0.5);
  const pico = r * 0.34;
  c.fillStyle = "rgba(20, 16, 30, 0.84)"; c.beginPath(); c.moveTo(x - pico, cy + r * 0.88); c.lineTo(x + pico, cy + r * 0.88); c.lineTo(x, cy + r * 1.32); c.fill();
}

export function letreroFlotante(v: Vista, i: number, j: number, z: number, texto: string, color: string): void {
  const c = v.c;
  const [x, y] = p(v, i, j, z);
  c.font = `800 ${Math.max(4, Math.round((v.tw / 2) * 0.75))}px system-ui, sans-serif`;
  const w = c.measureText(texto).width + (v.tw / 2) * 1.1, h = (v.tw / 2) * 1.25;
  c.fillStyle = "rgba(20, 16, 30, 0.82)";
  c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, h / 2); c.fill();
  c.strokeStyle = color; c.lineWidth = Math.max(1, (v.tw / 2) * 0.12); c.stroke();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(texto, x, y - h / 2 + 0.5);
  const pico = (v.tw / 2) * 0.35;
  c.fillStyle = "rgba(20, 16, 30, 0.82)"; c.beginPath(); c.moveTo(x - pico, y); c.lineTo(x + pico, y); c.lineTo(x, y + pico * 1.2); c.fill();
}
