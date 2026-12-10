import { DURACION_IMAN, DURACION_JETPACK, DURACION_X2, SUBIDA_JETPACK, type Carrera, type Poder, type TipoPoder } from "../pesaRun";
import { CARRIL, proyectar, type Vista } from "./pesaRun3d";

/**
 * Cómo se ven los poderes de Correle pa (entrenador, 2026-12-09; spec
 * `docs/superpowers/specs/2026-12-09-poderes-correle-pa-design.md`): en la pista, puestos en la
 * mancuerna y en el marcador. Del gimnasio OSFIT: una ficha dorada "x2", un imán de herradura
 * rojo con puntas plateadas, dos termos de pre-entreno echando fuego y unas tenis con resorte.
 * Figuras planas, sin `shadowBlur` (cuesta cuadros en iPhone).
 */

const ORO = "#ffd24a", ORO_OSCURO = "#c8921a", ROJO = "#e0283e", PLATA = "#e9edf2", CIAN = "#7ef3ff", ROSA = "#ff3d9a";
/** El color del brillo de cada uno en la pista. */
const COLOR: Readonly<Record<TipoPoder, string>> = { x2: ORO, iman: ROJO, jetpack: CIAN, resorte: ROSA };

// ── El marcador ─────────────────────────────────────────────────────────────

export type PoderEnMarcador = { tipo: Exclude<TipoPoder, "resorte">; queda: number };

/** Los poderes encendidos con lo que les queda, de 1 a 0 (el resorte es un brinco: no va). */
export function poderesActivos(c: Carrera): PoderEnMarcador[] {
  const r: PoderEnMarcador[] = [];
  if (c.x2 > 0) r.push({ tipo: "x2", queda: c.x2 / DURACION_X2 });
  if (c.iman > 0) r.push({ tipo: "iman", queda: c.iman / DURACION_IMAN });
  if (c.jetpack > 0) r.push({ tipo: "jetpack", queda: c.jetpack / DURACION_JETPACK });
  return r;
}

const ICONO: Readonly<Record<PoderEnMarcador["tipo"], string>> = {
  x2: "x2",
  iman: `<svg viewBox="0 0 20 20" width="30" height="30" aria-hidden="true"><path d="M4 12V8a6 6 0 0 1 12 0v4" fill="none" stroke="${ROJO}" stroke-width="4"/><rect x="2" y="12" width="4" height="4" fill="${PLATA}"/><rect x="14" y="12" width="4" height="4" fill="${PLATA}"/></svg>`,
  jetpack: `<svg viewBox="0 0 20 20" width="30" height="30" aria-hidden="true"><rect x="3" y="2" width="6" height="11" rx="2" fill="${CIAN}"/><rect x="11" y="2" width="6" height="11" rx="2" fill="${CIAN}"/><path d="M4 14h4l-2 5zM12 14h4l-2 5z" fill="#ff9a2e"/></svg>`,
};
const NOMBRE: Readonly<Record<PoderEnMarcador["tipo"], string>> = { x2: "Puntos dobles", iman: "Imán", jetpack: "Jetpack" };

export const porcentaje = (queda: number): string => `${Math.round(Math.max(0, Math.min(1, queda)) * 100)}%`;

/** Una ficha por poder encendido, con su barrita que se vacía (`--queda`). */
export function htmlPoderes(lista: readonly PoderEnMarcador[]): string {
  return lista.map((p) => `<span class="pr-poder pr-poder-${p.tipo}" data-poder="${p.tipo}" style="--queda:${porcentaje(p.queda)}" aria-label="${NOMBRE[p.tipo]}">${ICONO[p.tipo]}<i class="pr-poder-barra"></i></span>`).join("");
}

// ── La moneda de la partida ─────────────────────────────────────────────────

/** Volando (jetpack o arco del resorte) no se coloca: quedaría a una altura que no alcanza. */
export function puedeColocarMoneda(c: Carrera): boolean {
  return c.jetpack <= 0 && c.resorte <= 0;
}

/**
 * La pasó volando o en el segundo de gracia, sin poder tomarla: se vuelve a colocar más
 * adelante. Corriendo normal, si la deja pasar se pierde como siempre.
 */
export function monedaPerdidaVolando(c: Carrera, moneda: { z: number }): boolean {
  return c.z > moneda.z + 2.2 && (c.jetpack > 0 || c.resorte > 0 || c.gracia > 0);
}

// ── En la pista ─────────────────────────────────────────────────────────────

/**
 * Un poder flotando en la pista (entrenador, 2026-12-09: "mucho más grandes y notables"): una
 * columna de luz de su color que se ve desde lejos, un brillo que late con rayos que giran, una
 * moneda oscura con aro blanco y de color, y su figura. Se agarra igual (a la altura de los
 * batidos); solo el dibujo es grande.
 */
export function pintarPoder(c: CanvasRenderingContext2D, v: Vista, p: Poder, reloj: number): void {
  const flota = Math.sin(reloj * 4 + p.z) * 0.1;
  const x = p.carril * CARRIL;
  const pt = proyectar(v, x, p.alto + 0.55 + flota, p.z);
  const r = pt.s * 0.62;
  const color = COLOR[p.tipo];
  const alfa = c.globalAlpha;
  // La columna de luz, del piso hacia arriba: lo primero que se ve al fondo del pasillo.
  const piso = proyectar(v, x, p.alto - 0.5, p.z), cielo = proyectar(v, x, p.alto + 4.5, p.z);
  const ancho = Math.max(3, r * 0.55);
  const haz = c.createLinearGradient(0, piso.y, 0, cielo.y);
  haz.addColorStop(0, color); haz.addColorStop(1, "rgba(255, 255, 255, 0)");
  c.globalAlpha = alfa * 0.35; c.fillStyle = haz;
  c.fillRect(piso.x - ancho / 2, cielo.y, ancho, piso.y - cielo.y);
  c.globalAlpha = alfa;
  // Solo el objeto, sin moneda ni aro detrás (entrenador, 2026-12-09: "el puro objeto"). Se
  // mece un poco y lleva un brillo pegado a su silueta para que se lea sobre el fondo oscuro.
  const late = 1 + Math.sin(reloj * 6) * 0.06;
  const tam = Math.max(6, r * 1.3 * late);
  c.save();
  c.translate(pt.x, pt.y);
  c.rotate(Math.sin(reloj * 3 + p.z) * 0.18);
  c.shadowColor = color;
  c.shadowBlur = Math.max(4, tam * 0.6);
  figura(c, p.tipo, 0, 0, tam, reloj);
  c.restore();
  c.globalAlpha = alfa;
}

/** La figura de cada poder, centrada en (x, y) y de radio `r`, en píxeles. */
function figura(c: CanvasRenderingContext2D, tipo: TipoPoder, x: number, y: number, r: number, reloj: number): void {
  if (tipo === "x2") {
    // Solo las letras, doradas y con borde oscuro.
    c.font = `900 ${Math.round(r * 1.5)}px system-ui, sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.strokeStyle = ORO_OSCURO; c.lineWidth = Math.max(2, r * 0.22); c.strokeText("x2", x, y + r * 0.05);
    c.fillStyle = ORO; c.fillText("x2", x, y + r * 0.05);
  } else if (tipo === "iman") {
    iman(c, x, y, r);
  } else if (tipo === "jetpack") {
    termos(c, x, y - r * 0.15, r, reloj);
  } else {
    tenis(c, x, y, r);
  }
}

/** El imán de herradura: rojo, abierto hacia abajo, con las puntas plateadas. */
function iman(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const a = r * 0.55, top = y - r * 0.1;
  c.strokeStyle = ROJO; c.lineWidth = r * 0.36; c.lineCap = "butt";
  c.beginPath(); c.arc(x, top, a, Math.PI, 0); c.lineTo(x + a, y + r * 0.45); c.moveTo(x - a, top); c.lineTo(x - a, y + r * 0.45); c.stroke();
  c.fillStyle = PLATA;
  c.fillRect(x - a - r * 0.18, y + r * 0.45, r * 0.36, r * 0.32);
  c.fillRect(x + a - r * 0.18, y + r * 0.45, r * 0.36, r * 0.32);
}

/** Dos termos de pre-entreno con su fuego. */
function termos(c: CanvasRenderingContext2D, x: number, y: number, r: number, reloj: number, fuerza = 1): void {
  for (const lado of [-1, 1]) {
    const tx = x + lado * r * 0.42, w = r * 0.62, h = r * 1.15;
    const fuego = r * fuerza * (0.45 + 0.2 * Math.sin(reloj * 30 + lado));
    c.fillStyle = "#ff9a2e"; c.beginPath(); c.moveTo(tx - w * 0.35, y + h * 0.5); c.lineTo(tx + w * 0.35, y + h * 0.5); c.lineTo(tx, y + h * 0.5 + fuego); c.closePath(); c.fill();
    c.fillStyle = "#fff3a8"; c.beginPath(); c.moveTo(tx - w * 0.18, y + h * 0.5); c.lineTo(tx + w * 0.18, y + h * 0.5); c.lineTo(tx, y + h * 0.5 + fuego * 0.55); c.closePath(); c.fill();
    c.fillStyle = CIAN; c.beginPath(); c.roundRect(tx - w / 2, y - h / 2, w, h, w * 0.3); c.fill();
    c.fillStyle = "#16151c"; c.beginPath(); c.roundRect(tx - w * 0.55, y - h / 2 - h * 0.08, w * 1.1, h * 0.22, w * 0.15); c.fill();
    c.fillStyle = "rgba(255, 255, 255, 0.55)"; c.fillRect(tx - w * 0.28, y - h * 0.3, Math.max(1, w * 0.12), h * 0.55);
  }
}

/** Una tenis rosa con un resorte dorado debajo. */
function tenis(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const base = y + r * 0.15;
  c.strokeStyle = ORO; c.lineWidth = Math.max(1, r * 0.13);
  c.beginPath();
  for (let k = 0; k <= 4; k++) { const px = x + (k % 2 ? r * 0.3 : -r * 0.3), py = base + (k * r * 0.7) / 4; if (k === 0) c.moveTo(px, py); else c.lineTo(px, py); }
  c.stroke();
  c.fillStyle = ROSA; c.beginPath(); c.roundRect(x - r * 0.8, base - r * 0.65, r * 1.45, r * 0.6, r * 0.28); c.fill();
  c.fillStyle = "#ffffff"; c.fillRect(x - r * 0.85, base - r * 0.1, r * 1.6, r * 0.18);
  c.fillStyle = "#16151c"; c.fillRect(x - r * 0.3, base - r * 0.55, r * 0.5, r * 0.08);
}

/**
 * Qué tan grande sale el fuego de los termos: a todo al despegar, fuerte al bajar frenando y
 * normal en el vuelo.
 */
export function fuerzaPropulsores(car: Carrera): number {
  if (car.bajada > 0) return 1.9;
  if (car.jetpack <= 0) return 0;
  const t = (DURACION_JETPACK - car.jetpack) / SUBIDA_JETPACK;
  return t < 1 ? 2.6 - 1.3 * t : 1.3;
}

// ── En la mancuerna ─────────────────────────────────────────────────────────

/**
 * Lo que lleva puesto mientras dura cada poder, encima de cualquier aspecto de la tienda (la
 * cámara la ve por detrás, así que va al frente del dibujo): los termos a la espalda, las tenis
 * con resorte en el arco y el imán sobre la cabeza.
 */
export function pintarAccesorios(c: CanvasRenderingContext2D, v: Vista, car: Carrera, reloj: number): void {
  if (car.jetpack <= 0 && car.bajada <= 0 && car.resorte <= 0 && car.iman <= 0) return;
  const pies = proyectar(v, car.x * CARRIL, car.y, car.z);
  const s = pies.s * 0.9;
  if (car.jetpack > 0 || car.bajada > 0) termos(c, pies.x, pies.y - s * 0.55, s * 0.4, reloj, fuerzaPropulsores(car));
  if (car.resorte > 0) for (const lado of [-1, 1]) tenis(c, pies.x + lado * s * 0.2, pies.y - s * 0.05, s * 0.16);
  if (car.iman > 0) iman(c, pies.x, pies.y - s * (1.75 + Math.sin(reloj * 5) * 0.04), s * 0.2);
}
