import type { Carrera } from "../pesaRun";
import { CARRIL, proyectar, type Vista } from "./pesaRun3d";
import { estrella } from "./pesaRunEscena";
import { aspectoActual } from "./aspectosJuego";

/**
 * La protagonista de Correle pa (entrenador, 2026-11-27: eligió la "Chibi compacta" de las
 * propuestas ninja neón). Una mancuerna parada con proporciones de chibi: el disco de arriba es
 * una cabeza enorme, negro mate con filo rosa; en vez de cara, una visera oscura con dos ojos de
 * luz cian; una cinta de luz cian con sus puntas largas al viento; el mango cromado, cortito, es
 * el cuerpo; el disco de abajo, chico, las caderas; y dos patitas negras con botines de suela
 * rosa.
 *
 * Los gestos están en la luz de la visera: ojos rasgados al correr, redondos al saltar, una
 * rayita al barrerse, ^ ^ al tomar un batido, redondos con gotita de sudor si viene algo encima
 * y en cruz al chocar. Rebota al correr, se estira al saltar, se aplasta al caer y se agacha al
 * barrerse.
 */

export type Gesto = "corre" | "salta" | "barre" | "feliz" | "susto" | "mareo";

export interface AnimMancuerna {
  reloj: number;
  gesto: Gesto;
  /** De 1 a 0 tras caer de un salto (para aplastarse). */
  aterrizaje: number;
  /** Suda en los niveles altos. */
  suda: boolean;
}

/** Metros que mide de alto la unidad del dibujo (la cabeza llega a ~1.36). */
const TAM = 0.9;
const CIAN = "#7ef3ff", CIAN2 = "#3fc6d8", ROSA = "#ff3d9a", NEGRO = "#16151c", NEGRO2 = "#0b0a10";
const TAU = Math.PI * 2;
let imgGrinch: HTMLImageElement | null = null;
function imagenGrinch(): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!imgGrinch) {
    imgGrinch = new Image();
    imgGrinch.src = "/arcade/grinch-cara.png";
  }
  return imgGrinch.complete && imgGrinch.naturalWidth > 0 ? imgGrinch : null;
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}

export function pintarMancuerna(c: CanvasRenderingContext2D, v: Vista, car: Carrera, a: AnimMancuerna): void {
  const x = car.x * CARRIL;
  const piso = proyectar(v, x, car.suelo, car.z);
  const pies = proyectar(v, x, car.y, car.z);
  const s = piso.s * TAM;
  const barriendo = car.barrida > 0 && !car.terminada;
  const sobre = car.y - car.suelo;
  const enAire = sobre > 0.01;
  const fase = car.z * 2.4;
  const corriendo = !enAire && !barriendo && !car.terminada;
  const bote = corriendo ? Math.abs(Math.cos(fase)) * 0.06 : 0;

  // La sombra en el piso: más chica entre más alto va.
  const sombra = Math.max(0.35, 1 - sobre * 0.35);
  c.fillStyle = "rgba(0, 0, 0, 0.42)";
  c.beginPath(); c.ellipse(piso.x, piso.y, s * 0.55 * sombra, s * 0.11 * sombra, 0, 0, TAU); c.fill();

  let sx = 1, sy = 1;
  if (a.aterrizaje > 0) { sx += 0.16 * a.aterrizaje; sy -= 0.16 * a.aterrizaje; }
  else if (enAire && car.vy > 0) { sx = 0.94; sy = 1.08; }

  c.save();
  c.translate(pies.x, pies.y);
  // Se inclina hacia donde se cambia de carril; al chocar, se bambolea.
  c.rotate((car.carril - car.x) * 0.3 + (car.terminada ? Math.sin(a.reloj * 3) * 0.1 : 0));
  c.scale(s * sx, s * sy);
  c.translate(0, -bote);
  c.lineCap = "round"; c.lineJoin = "round";

  const cadera = barriendo ? -0.12 : -0.27;
  const cuelloArriba = barriendo ? -0.38 : -0.6;
  const cy = barriendo ? -0.72 : -1.0;
  const viento = Math.min(1, car.vel / 20);
  const asp = aspectoActual("correle");

  if (asp === "cp-oro") {
    modeloOro(c, car, a, fase, barriendo, enAire);
  } else if (asp === "cp-cyborg") {
    modeloCyborg(c, car, a, fase, barriendo, enAire);
  } else if (asp === "cp-lucha") {
    modeloLucha(c, car, a, fase, barriendo, enAire);
  } else if (asp === "cp-gato") {
    modeloGato(c, car, a, fase, barriendo, enAire);
  } else if (asp === "cp-llama") {
    modeloLlama(c, car, a, fase, barriendo, enAire);
  } else if (asp === "cp-grinch") {
    modeloGrinch(c, car, a, fase, barriendo, enAire);
  } else {
    patas(c, car, fase, barriendo, enAire, cadera);
    // Caderas: el disco chico.
    c.fillStyle = NEGRO2; rr(c, -0.24, cadera - 0.07, 0.48, 0.16, 0.07); c.fill();
    c.fillStyle = NEGRO; rr(c, -0.24, cadera - 0.09, 0.48, 0.13, 0.065); c.fill();
    c.fillStyle = ROSA; c.fillRect(-0.2, cadera + 0.02, 0.4, 0.014);
    // El mango cromado.
    const g = c.createLinearGradient(-0.075, 0, 0.075, 0);
    g.addColorStop(0, "#5d646f");
    g.addColorStop(0.45, "#e9edf2");
    g.addColorStop(1, "#555c67");
    c.fillStyle = g; rr(c, -0.075, cuelloArriba, 0.15, cadera - 0.06 - cuelloArriba, 0.04); c.fill();
    c.strokeStyle = "rgba(0, 0, 0, 0.2)"; c.lineWidth = 0.008;
    for (let y = cuelloArriba + 0.04; y < cadera - 0.09; y += 0.045) { c.beginPath(); c.moveTo(-0.065, y); c.lineTo(0.065, y + 0.02); c.stroke(); }
    // Las puntas de la cinta de luz, detrás de la cabeza.
    puntas(c, 0.55, cy - 0.15, a.reloj, car.terminada ? 0.3 : 0.45 + viento * 0.35, car.terminada ? 0.2 : 0.4 + viento * 0.6);
    // La cabeza.
    c.fillStyle = NEGRO2; rr(c, -0.58, cy - 0.32, 1.16, 0.72, 0.32); c.fill();
    c.fillStyle = NEGRO; rr(c, -0.58, cy - 0.36, 1.16, 0.66, 0.32); c.fill();
    c.strokeStyle = ROSA; c.lineWidth = 0.025; rr(c, -0.54, cy - 0.32, 1.08, 0.58, 0.28); c.stroke();
    c.fillStyle = "rgba(255, 255, 255, 0.07)"; rr(c, -0.46, cy - 0.31, 0.5, 0.06, 0.03); c.fill();
    c.fillStyle = CIAN; rr(c, -0.58, cy - 0.3, 1.16, 0.06, 0.03); c.fill();
    c.fillStyle = CIAN2; c.beginPath(); c.arc(0.55, cy - 0.27, 0.045, 0, TAU); c.fill();
    visor(c, cy - 0.01, a.gesto, a.reloj);
    if (a.gesto === "susto" || (a.suda && !car.terminada && a.reloj % 1.6 < 0.7)) gota(c, a.gesto === "susto" ? 0 : (a.reloj % 1.6) / 0.7, cy);
  }
  c.restore();

  if (car.terminada) {
    const centro = proyectar(v, x, car.y + 1.25 * TAM, car.z);
    for (let k = 0; k < 4; k++) {
      const ang = a.reloj * 3.2 + (k * Math.PI) / 2;
      estrella(c, centro.x + Math.cos(ang) * s * 0.5, centro.y + Math.sin(ang) * s * 0.1, s * 0.07, k % 2 ? CIAN : "#ffffff");
    }
  }
}

/** La visera: panel oscuro con dos ojos de luz que cambian con el gesto. */
function visor(c: CanvasRenderingContext2D, y: number, gesto: Gesto, t: number): void {
  const w = 0.86, h = 0.3;
  c.fillStyle = "rgba(126, 243, 255, 0.16)"; rr(c, -w / 2 - 0.04, y - h / 2 - 0.04, w + 0.08, h + 0.08, (h + 0.08) / 2); c.fill();
  c.fillStyle = "#06141a"; rr(c, -w / 2, y - h / 2, w, h, h / 2); c.fill();
  c.fillStyle = "rgba(255, 255, 255, 0.1)"; rr(c, -w / 2 + 0.05, y - h / 2 + 0.025, w * 0.5, h * 0.17, h * 0.085); c.fill();
  // Parpadea de vez en cuando (la luz se apaga un instante).
  const parpadea = (gesto === "corre" || gesto === "salta") && t % 3.3 < 0.1;
  c.fillStyle = CIAN; c.strokeStyle = CIAN; c.lineCap = "round";
  for (const l of [-1, 1]) {
    const ex = l * 0.19, ey = y + 0.006;
    if (parpadea || gesto === "barre") {
      c.lineWidth = 0.03; c.beginPath(); c.moveTo(ex - 0.09, ey + 0.02 + (gesto === "barre" ? l * -0.012 : 0)); c.lineTo(ex + 0.09, ey + 0.02 + (gesto === "barre" ? l * 0.012 : 0)); c.stroke();
    } else if (gesto === "feliz") {
      c.lineWidth = 0.045; c.beginPath(); c.arc(ex, ey + 0.045, 0.075, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    } else if (gesto === "susto" || gesto === "salta") {
      const r = gesto === "susto" ? 0.07 : 0.06;
      c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.fill();
      c.fillStyle = "#06141a"; c.beginPath(); c.arc(ex, ey, r * 0.42, 0, TAU); c.fill(); c.fillStyle = CIAN;
    } else if (gesto === "mareo") {
      c.lineWidth = 0.032;
      c.beginPath(); c.moveTo(ex - 0.06, ey - 0.05); c.lineTo(ex + 0.06, ey + 0.05); c.moveTo(ex + 0.06, ey - 0.05); c.lineTo(ex - 0.06, ey + 0.05); c.stroke();
    } else {
      // Rasgados y decididos (inclinados hacia adentro).
      const k = 0.11;
      c.beginPath();
      c.moveTo(ex - k, ey + (l < 0 ? -0.014 : 0.032)); c.lineTo(ex + k, ey + (l < 0 ? 0.032 : -0.014));
      c.lineTo(ex + k * 0.8, ey + 0.058); c.lineTo(ex - k * 0.8, ey + 0.058);
      c.closePath(); c.fill();
    }
  }
}

/** Las puntas de la cinta de luz: largas, ondeando hacia atrás con el viento. */
function puntas(c: CanvasRenderingContext2D, x: number, y: number, t: number, largo: number, viento: number): void {
  c.lineCap = "round";
  ([[0, 0, CIAN], [1, 0.11, CIAN2]] as const).forEach(([k, dy, col]) => {
    const o = Math.sin(t * 13 + k * 1.8) * 0.06 * viento, o2 = Math.sin(t * 13 + k * 1.8 + 1.3) * 0.08 * viento;
    c.strokeStyle = col; c.lineWidth = 0.06 - k * 0.012;
    c.beginPath(); c.moveTo(x, y);
    c.bezierCurveTo(x + largo * 0.35, y - 0.05 + dy + o, x + largo * 0.65, y + dy + o2, x + largo, y - 0.03 + dy * 1.4 + o2 * 1.4);
    c.stroke();
  });
}

/** Las patitas: corren, se recogen en el aire, se estiran al barrerse y se abren al chocar. */
function patas(c: CanvasRenderingContext2D, car: Carrera, fase: number, barriendo: boolean, enAire: boolean, cadera: number): void {
  for (const lado of [-1, 1]) {
    let pie: { x: number; y: number }, rodilla: { x: number; y: number }, k = 0.9;
    if (car.terminada) { pie = { x: lado * 0.3, y: 0 }; rodilla = { x: lado * 0.27, y: cadera * 0.5 }; }
    else if (barriendo) { pie = { x: lado * 0.2, y: 0.02 }; rodilla = { x: lado * 0.22, y: cadera * 0.4 }; k = 1.1; }
    else if (enAire) { const r = car.vy > 0 ? 0.1 : 0.05; pie = { x: lado * 0.16, y: -r }; rodilla = { x: lado * 0.22, y: cadera * 0.6 - r * 0.5 }; }
    else {
      const alza = Math.max(0, Math.sin(fase + (lado > 0 ? Math.PI : 0)));
      pie = { x: lado * 0.12, y: -alza * 0.2 };
      rodilla = { x: lado * (0.16 + alza * 0.06), y: (cadera + pie.y) / 2 - alza * 0.03 };
    }
    c.strokeStyle = NEGRO; c.lineWidth = 0.075;
    c.beginPath(); c.moveTo(lado * 0.08, cadera); c.quadraticCurveTo(rodilla.x, rodilla.y, pie.x, pie.y - 0.03); c.stroke();
    // Una franja de luz en el tobillo.
    c.strokeStyle = CIAN; c.lineWidth = 0.08;
    const dx = (rodilla.x - pie.x) * 0.18, dy = (rodilla.y - pie.y) * 0.18;
    c.beginPath(); c.moveTo(pie.x + dx * 0.8, pie.y - 0.03 + dy * 0.8); c.lineTo(pie.x + dx, pie.y - 0.03 + dy); c.stroke();
    botin(c, pie.x, pie.y, k);
  }
}

/** El botín ninja: negro, de dedo partido, con suela rosa. */
function botin(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  c.fillStyle = NEGRO;
  c.beginPath(); c.ellipse(x, y - 0.01, 0.1 * k, 0.07 * k, 0, Math.PI, TAU); c.fill();
  c.fillRect(x - 0.1 * k, y - 0.012, 0.2 * k, 0.02);
  c.fillStyle = ROSA; rr(c, x - 0.11 * k, y + 0.005, 0.22 * k, 0.035 * k, 0.017 * k); c.fill();
  c.strokeStyle = "#2a2933"; c.lineWidth = 0.012;
  c.beginPath(); c.moveTo(x + 0.035 * k, y - 0.06 * k); c.lineTo(x + 0.035 * k, y + 0.005); c.stroke();
}

/** Una gota de sudor: fija al asustarse; volando de vez en cuando en los niveles altos. */
function gota(c: CanvasRenderingContext2D, f: number, cy: number): void {
  const x = 0.62 + f * 0.15, y = cy - 0.3 - f * 0.1 + f * f * 0.2;
  c.globalAlpha = 1 - f * 0.9;
  c.fillStyle = "#8fd8ff";
  c.beginPath(); c.moveTo(x, y - 0.06); c.quadraticCurveTo(x + 0.04, y, x, y + 0.025); c.quadraticCurveTo(x - 0.04, y, x, y - 0.06); c.fill();
  c.globalAlpha = 1;
}

/** Piernas articuladas reutilizables para los corredores con cuerpo humanoide/animal. */
function piernasModelo(
  c: CanvasRenderingContext2D,
  car: Carrera,
  fase: number,
  barriendo: boolean,
  enAire: boolean,
  cadera: number,
  colPierna: string,
  colBota: string,
  colSuela: string,
): void {
  for (const lado of [-1, 1]) {
    let px = lado * 0.14, py = 0, rx = lado * 0.17, ry = cadera * 0.52;
    if (car.terminada) { px = lado * 0.32; py = 0; rx = lado * 0.28; ry = cadera * 0.5; }
    else if (barriendo) { px = lado * 0.24; py = 0.02; rx = lado * 0.26; ry = cadera * 0.4; }
    else if (enAire) { const r = car.vy > 0 ? 0.12 : 0.06; px = lado * 0.17; py = -r; rx = lado * 0.22; ry = cadera * 0.55 - r * 0.4; }
    else {
      const alza = Math.max(0, Math.sin(fase + (lado > 0 ? Math.PI : 0)));
      px = lado * 0.14;
      py = -alza * 0.22;
      rx = lado * (0.18 + alza * 0.06);
      ry = (cadera + py) * 0.5 - alza * 0.03;
    }
    c.strokeStyle = colPierna; c.lineWidth = 0.1;
    c.beginPath(); c.moveTo(lado * 0.11, cadera); c.quadraticCurveTo(rx, ry, px, py - 0.03); c.stroke();
    c.fillStyle = colBota;
    rr(c, px - 0.11, py - 0.06, 0.22, 0.085, 0.04); c.fill();
    c.fillStyle = colSuela;
    rr(c, px - 0.12, py + 0.01, 0.24, 0.03, 0.015); c.fill();
  }
}

/** Brazos animados al correr/saltar/barrerse. */
function brazosModelo(
  c: CanvasRenderingContext2D,
  fase: number,
  hombroY: number,
  anchoH: number,
  barriendo: boolean,
  enAire: boolean,
  colBrazo: string,
  colGuante: string,
): void {
  for (const lado of [-1, 1]) {
    const mov = barriendo ? -0.14 : enAire ? -0.22 : Math.sin(fase + (lado > 0 ? 0 : Math.PI)) * 0.16;
    const bx = lado * (anchoH + 0.12);
    const by = hombroY + 0.22 + mov;
    c.strokeStyle = colBrazo; c.lineWidth = 0.095;
    c.beginPath();
    c.moveTo(lado * anchoH, hombroY);
    c.quadraticCurveTo(lado * (anchoH + 0.15), hombroY + 0.12, bx, by);
    c.stroke();
    c.fillStyle = colGuante;
    c.beginPath(); c.arc(bx, by, 0.065, 0, TAU); c.fill();
  }
}

/** Ojos expresivos adaptables a los distintos modelos. */
function ojosModelo(c: CanvasRenderingContext2D, y: number, sep: number, gesto: Gesto, t: number, col: string): void {
  const parpadea = (gesto === "corre" || gesto === "salta") && t % 3.1 < 0.1;
  c.fillStyle = col; c.strokeStyle = col;
  for (const l of [-1, 1]) {
    const ex = l * sep;
    if (parpadea || gesto === "barre") {
      c.lineWidth = 0.03; c.beginPath(); c.moveTo(ex - 0.06, y); c.lineTo(ex + 0.06, y); c.stroke();
    } else if (gesto === "feliz") {
      c.lineWidth = 0.036; c.beginPath(); c.arc(ex, y + 0.03, 0.055, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } else if (gesto === "mareo") {
      c.lineWidth = 0.028;
      c.beginPath(); c.moveTo(ex - 0.045, y - 0.04); c.lineTo(ex + 0.045, y + 0.04);
      c.moveTo(ex + 0.045, y - 0.04); c.lineTo(ex - 0.045, y + 0.04); c.stroke();
    } else {
      const r = gesto === "susto" ? 0.058 : 0.046;
      c.beginPath(); c.arc(ex, y, r, 0, TAU); c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath(); c.arc(ex - 0.015, y - 0.015, r * 0.35, 0, TAU); c.fill();
      c.fillStyle = col;
    }
  }
}

/** Modelo 1: Campeón Dorado (trofeo atlético acorazado con corona y destellos). */
function modeloOro(c: CanvasRenderingContext2D, car: Carrera, a: AnimMancuerna, fase: number, barriendo: boolean, enAire: boolean): void {
  const cad = barriendo ? -0.16 : -0.34;
  const torsoY = barriendo ? -0.56 : -0.84;
  const cabY = barriendo ? -0.76 : -1.08;
  piernasModelo(c, car, fase, barriendo, enAire, cad, "#d97706", "#ffd43b", "#fff9db");
  brazosModelo(c, fase, torsoY + 0.08, 0.28, barriendo, enAire, "#f59f00", "#fff3bf");
  // Torso copa/escudo dorado con reflejo metálico.
  const g = c.createLinearGradient(-0.3, torsoY, 0.3, cad);
  g.addColorStop(0, "#fff3bf"); g.addColorStop(0.45, "#ffd43b"); g.addColorStop(1, "#b45309");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-0.32, torsoY); c.lineTo(0.32, torsoY);
  c.lineTo(0.22, cad + 0.04); c.lineTo(-0.22, cad + 0.04);
  c.closePath(); c.fill();
  c.strokeStyle = "#fff9db"; c.lineWidth = 0.025; c.stroke();
  // Emblema estrella central.
  estrella(c, 0, (torsoY + cad) * 0.5, 0.11, "#fff9db");
  // Cabeza casco dorado + corona real.
  c.fillStyle = "#f59f00"; c.strokeStyle = "#fff9db"; c.lineWidth = 0.024;
  rr(c, -0.22, cabY - 0.16, 0.44, 0.34, 0.14); c.fill(); c.stroke();
  c.fillStyle = "#422006";
  rr(c, -0.16, cabY - 0.05, 0.32, 0.13, 0.05); c.fill();
  ojosModelo(c, cabY + 0.015, 0.08, a.gesto, a.reloj, "#fff3bf");
  // Corona de 3 picos encima.
  c.fillStyle = "#ffd43b"; c.strokeStyle = "#fff9db"; c.lineWidth = 0.018;
  c.beginPath();
  c.moveTo(-0.18, cabY - 0.15); c.lineTo(-0.2, cabY - 0.31); c.lineTo(-0.08, cabY - 0.22);
  c.lineTo(0, cabY - 0.35); c.lineTo(0.08, cabY - 0.22);
  c.lineTo(0.2, cabY - 0.31); c.lineTo(0.18, cabY - 0.15);
  c.closePath(); c.fill(); c.stroke();
  // Destellos orbitando.
  for (let k = 0; k < 2; k++) {
    const ang = a.reloj * 4 + k * Math.PI;
    estrella(c, Math.cos(ang) * 0.46, cabY + Math.sin(ang) * 0.16, 0.055, "#fff9db");
  }
}

/** Modelo 2: Cyborg Runner (androide mecha humanoide con núcleo cian y casco angular). */
function modeloCyborg(c: CanvasRenderingContext2D, car: Carrera, a: AnimMancuerna, fase: number, barriendo: boolean, enAire: boolean): void {
  const cad = barriendo ? -0.16 : -0.35;
  const torsoY = barriendo ? -0.56 : -0.84;
  const cabY = barriendo ? -0.78 : -1.09;
  piernasModelo(c, car, fase, barriendo, enAire, cad, "#334155", "#0f172a", "#00e5ff");
  brazosModelo(c, fase, torsoY + 0.07, 0.25, barriendo, enAire, "#475569", "#00e5ff");
  // Placa pectoral angular.
  c.fillStyle = "#1e293b"; c.strokeStyle = "#00e5ff"; c.lineWidth = 0.022;
  c.beginPath();
  c.moveTo(-0.27, torsoY); c.lineTo(0.27, torsoY);
  c.lineTo(0.18, cad + 0.03); c.lineTo(-0.18, cad + 0.03);
  c.closePath(); c.fill(); c.stroke();
  // Hombreras mecha.
  c.fillStyle = "#475569";
  rr(c, -0.34, torsoY - 0.04, 0.14, 0.13, 0.03); c.fill();
  rr(c, 0.2, torsoY - 0.04, 0.14, 0.13, 0.03); c.fill();
  // Reactor cian en el pecho.
  c.fillStyle = "#00e5ff";
  c.beginPath(); c.arc(0, (torsoY + cad) * 0.5, 0.085, 0, TAU); c.fill();
  c.fillStyle = "#ffffff";
  c.beginPath(); c.arc(0, (torsoY + cad) * 0.5, 0.035, 0, TAU); c.fill();
  // Casco angular con antena lateral y visor escáner.
  c.strokeStyle = "#00e5ff"; c.lineWidth = 0.025;
  c.beginPath(); c.moveTo(0.22, cabY - 0.05); c.lineTo(0.26, cabY - 0.28); c.stroke();
  c.fillStyle = "#ff3bd4"; c.beginPath(); c.arc(0.26, cabY - 0.29, 0.035, 0, TAU); c.fill();
  c.fillStyle = "#0f172a"; c.strokeStyle = "#64748b"; c.lineWidth = 0.024;
  c.beginPath();
  c.moveTo(-0.21, cabY - 0.15); c.lineTo(0.21, cabY - 0.15);
  c.lineTo(0.24, cabY + 0.08); c.lineTo(0.12, cabY + 0.18);
  c.lineTo(-0.12, cabY + 0.18); c.lineTo(-0.24, cabY + 0.08);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#0284c7";
  rr(c, -0.18, cabY - 0.05, 0.36, 0.11, 0.04); c.fill();
  ojosModelo(c, cabY + 0.005, 0.085, a.gesto, a.reloj, "#7ef3ff");
}

/** Modelo 3: Luchador Neón (torso musculoso, cinturón campeón, capa magenta y máscara tricolor). */
function modeloLucha(c: CanvasRenderingContext2D, car: Carrera, a: AnimMancuerna, fase: number, barriendo: boolean, enAire: boolean): void {
  const cad = barriendo ? -0.16 : -0.34;
  const torsoY = barriendo ? -0.56 : -0.84;
  const cabY = barriendo ? -0.78 : -1.08;
  // Capa corta neón ondeando detrás.
  c.fillStyle = "#ff3bd4";
  c.beginPath();
  c.moveTo(-0.26, torsoY + 0.03);
  c.lineTo(0.26, torsoY + 0.03);
  c.lineTo(0.42 + Math.sin(a.reloj * 11) * 0.09, cad + 0.12);
  c.lineTo(-0.42 + Math.sin(a.reloj * 11) * 0.09, cad + 0.12);
  c.closePath(); c.fill();
  piernasModelo(c, car, fase, barriendo, enAire, cad, "#eab38f", "#dc2626", "#ffd43b");
  brazosModelo(c, fase, torsoY + 0.08, 0.27, barriendo, enAire, "#eab38f", "#ff3bd4");
  // Torso musculoso + trusa + cinturón dorado.
  c.fillStyle = "#eab38f";
  c.beginPath();
  c.moveTo(-0.29, torsoY); c.lineTo(0.29, torsoY);
  c.lineTo(0.19, cad + 0.02); c.lineTo(-0.19, cad + 0.02);
  c.closePath(); c.fill();
  c.fillStyle = "#dc2626"; rr(c, -0.2, cad - 0.07, 0.4, 0.12, 0.04); c.fill();
  c.fillStyle = "#ffd43b"; rr(c, -0.22, cad - 0.11, 0.44, 0.055, 0.02); c.fill();
  c.fillStyle = "#00e5ff"; c.beginPath(); c.arc(0, cad - 0.082, 0.035, 0, TAU); c.fill();
  // Cabeza con máscara de luchador tricolor.
  c.fillStyle = "#dc2626"; c.strokeStyle = "#ffd43b"; c.lineWidth = 0.022;
  c.beginPath(); c.arc(0, cabY, 0.22, 0, TAU); c.fill(); c.stroke();
  // Adornos dorados/blancos alrededor de los ojos.
  c.fillStyle = "#ffd43b";
  c.beginPath(); c.moveTo(-0.19, cabY - 0.06); c.lineTo(-0.04, cabY - 0.12); c.lineTo(-0.04, cabY + 0.06); c.lineTo(-0.19, cabY + 0.04); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0.19, cabY - 0.06); c.lineTo(0.04, cabY - 0.12); c.lineTo(0.04, cabY + 0.06); c.lineTo(0.19, cabY + 0.04); c.closePath(); c.fill();
  ojosModelo(c, cabY - 0.01, 0.09, a.gesto, a.reloj, "#111827");
  // Boca abierta en grito o gesto.
  c.fillStyle = "#ffffff";
  rr(c, -0.07, cabY + 0.08, 0.14, 0.05, 0.02); c.fill();
}

/** Modelo 4: Gato Atlético (sudadera azul deportiva, orejas, bigotes y cola animada). */
function modeloGato(c: CanvasRenderingContext2D, car: Carrera, a: AnimMancuerna, fase: number, barriendo: boolean, enAire: boolean): void {
  const cad = barriendo ? -0.15 : -0.32;
  const torsoY = barriendo ? -0.52 : -0.78;
  const cabY = barriendo ? -0.74 : -1.03;
  // Cola felina atigrada detrás.
  c.strokeStyle = "#fb923c"; c.lineWidth = 0.085;
  c.beginPath();
  c.moveTo(0.15, cad);
  c.quadraticCurveTo(0.54, cad - 0.16 + Math.sin(a.reloj * 10) * 0.14, 0.46, cad - 0.46);
  c.stroke();
  piernasModelo(c, car, fase, barriendo, enAire, cad, "#fb923c", "#ffffff", "#3b82f6");
  brazosModelo(c, fase, torsoY + 0.07, 0.22, barriendo, enAire, "#2563eb", "#fb923c");
  // Sudadera azul deportiva con franja blanca.
  c.fillStyle = "#2563eb";
  rr(c, -0.22, torsoY, 0.44, cad - torsoY + 0.04, 0.11); c.fill();
  c.fillStyle = "#ffffff";
  c.fillRect(-0.04, torsoY + 0.02, 0.08, cad - torsoY);
  // Cabeza felina redonda + orejas punteadas.
  c.fillStyle = "#fb923c";
  c.beginPath(); c.moveTo(-0.2, cabY - 0.08); c.lineTo(-0.26, cabY - 0.36); c.lineTo(-0.04, cabY - 0.19); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0.2, cabY - 0.08); c.lineTo(0.26, cabY - 0.36); c.lineTo(0.04, cabY - 0.19); c.closePath(); c.fill();
  c.fillStyle = "#fda4af";
  c.beginPath(); c.moveTo(-0.18, cabY - 0.11); c.lineTo(-0.22, cabY - 0.29); c.lineTo(-0.08, cabY - 0.18); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0.18, cabY - 0.11); c.lineTo(0.22, cabY - 0.29); c.lineTo(0.08, cabY - 0.18); c.closePath(); c.fill();
  c.fillStyle = "#fb923c";
  c.beginPath(); c.arc(0, cabY, 0.22, 0, TAU); c.fill();
  // Cinta deportiva azul en la frente.
  c.fillStyle = "#3b82f6"; rr(c, -0.21, cabY - 0.14, 0.42, 0.065, 0.03); c.fill();
  ojosModelo(c, cabY - 0.01, 0.085, a.gesto, a.reloj, "#0f172a");
  // Nariz y bigotes.
  c.fillStyle = "#ec4899"; c.beginPath(); c.arc(0, cabY + 0.055, 0.028, 0, TAU); c.fill();
  c.strokeStyle = "#7c2d12"; c.lineWidth = 0.014;
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(s * 0.1, cabY + 0.05); c.lineTo(s * 0.26, cabY + 0.03); c.stroke();
    c.beginPath(); c.moveTo(s * 0.1, cabY + 0.08); c.lineTo(s * 0.26, cabY + 0.1); c.stroke();
  }
}

/** Modelo 5: Llama Runner (corredor ígneo atlético con armadura de magma, cresta de fuego y brasas). */
function modeloLlama(c: CanvasRenderingContext2D, car: Carrera, a: AnimMancuerna, fase: number, barriendo: boolean, enAire: boolean): void {
  const cad = barriendo ? -0.15 : -0.33;
  const torsoY = barriendo ? -0.54 : -0.82;
  const cabY = barriendo ? -0.76 : -1.06;
  const flama = Math.sin(a.reloj * 15) * 0.05;
  // Aura de calor suave detrás del corredor.
  c.fillStyle = "rgba(255, 107, 0, 0.22)";
  c.beginPath(); c.ellipse(0, (torsoY + cad) * 0.55, 0.36, 0.45, 0, 0, TAU); c.fill();

  piernasModelo(c, car, fase, barriendo, enAire, cad, "#991b1b", "#ff6b00", "#fef08a");
  brazosModelo(c, fase, torsoY + 0.08, 0.24, barriendo, enAire, "#ea580c", "#fef08a");

  // Torso atlético de obsidiana y magma incandescente.
  const g = c.createLinearGradient(0, torsoY, 0, cad);
  g.addColorStop(0, "#fef08a"); g.addColorStop(0.35, "#ff6b00"); g.addColorStop(1, "#991b1b");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-0.26, torsoY); c.lineTo(0.26, torsoY);
  c.lineTo(0.16, cad + 0.03); c.lineTo(-0.16, cad + 0.03);
  c.closePath(); c.fill();
  c.strokeStyle = "#fef08a"; c.lineWidth = 0.02; c.stroke();
  // Grietas / núcleo solar en el pecho.
  c.fillStyle = "#ffffff";
  c.beginPath(); c.moveTo(0, torsoY + 0.08); c.lineTo(0.08, torsoY + 0.2); c.lineTo(0, torsoY + 0.32); c.lineTo(-0.08, torsoY + 0.2); c.closePath(); c.fill();

  // Cresta de llamas triple animada detrás de la cabeza.
  c.fillStyle = "#dc2626";
  c.beginPath();
  c.moveTo(-0.2, cabY - 0.04);
  c.lineTo(-0.26, cabY - 0.34 + flama);
  c.lineTo(-0.08, cabY - 0.22);
  c.lineTo(0, cabY - 0.46 - flama);
  c.lineTo(0.1, cabY - 0.22);
  c.lineTo(0.26, cabY - 0.32 + flama * 0.8);
  c.lineTo(0.2, cabY - 0.04);
  c.closePath(); c.fill();
  c.fillStyle = "#ffd43b";
  c.beginPath();
  c.moveTo(-0.12, cabY - 0.08);
  c.lineTo(0, cabY - 0.36 - flama);
  c.lineTo(0.12, cabY - 0.08);
  c.closePath(); c.fill();

  // Cabeza esculpida con visera de carbón y ojos blanco-amarillo.
  c.fillStyle = "#ea580c"; c.strokeStyle = "#ffd43b"; c.lineWidth = 0.022;
  c.beginPath(); c.arc(0, cabY, 0.2, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = "#290d07";
  rr(c, -0.16, cabY - 0.05, 0.32, 0.12, 0.05); c.fill();
  ojosModelo(c, cabY + 0.01, 0.08, a.gesto, a.reloj, "#fef08a");

  // Brasas ascendentes (más intensas al barrerse).
  const numBrasas = barriendo ? 6 : 3;
  for (let k = 0; k < numBrasas; k++) {
    const f = (a.reloj * 2.2 + k / numBrasas) % 1;
    const bx = Math.sin(k * 2.5 + a.reloj * 7) * 0.3 + f * 0.18;
    const by = cad - f * 0.9;
    c.globalAlpha = 1 - f;
    c.fillStyle = k % 2 ? "#fef08a" : "#ff6b00";
    c.beginPath(); c.arc(bx, by, 0.032 * (1 - f * 0.5), 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}

/** Modelo 6 (Navidad): Grinch Runner 2D detallado (pelaje verde sombreado, ceño fruncido, abrigo de Santa con ribete y gorro). */
function modeloGrinch(c: CanvasRenderingContext2D, car: Carrera, a: AnimMancuerna, fase: number, barriendo: boolean, enAire: boolean): void {
  const cad = barriendo ? -0.15 : -0.33;
  const torsoY = barriendo ? -0.54 : -0.82;
  const cabY = barriendo ? -0.76 : -1.06;
  piernasModelo(c, car, fase, barriendo, enAire, cad, "#4d7c0f", "#b91c1c", "#f8fafc");
  brazosModelo(c, fase, torsoY + 0.08, 0.25, barriendo, enAire, "#b91c1c", "#84cc16");

  // Abrigo rojo de Santa sombreado, cuello de peluche blanco y cinturón dorado.
  const abrigo = c.createLinearGradient(-0.26, torsoY, 0.26, cad);
  abrigo.addColorStop(0, "#ef4444"); abrigo.addColorStop(1, "#991b1b");
  c.fillStyle = abrigo;
  c.beginPath();
  c.moveTo(-0.27, torsoY); c.lineTo(0.27, torsoY);
  c.lineTo(0.23, cad + 0.04); c.lineTo(-0.23, cad + 0.04);
  c.closePath(); c.fill();
  c.fillStyle = "#f8fafc";
  c.fillRect(-0.045, torsoY, 0.09, cad - torsoY + 0.04);
  rr(c, -0.25, cad - 0.02, 0.5, 0.075, 0.035); c.fill();
  rr(c, -0.22, torsoY - 0.03, 0.44, 0.07, 0.035); c.fill();
  c.fillStyle = "#111827";
  c.fillRect(-0.24, cad - 0.11, 0.48, 0.055);
  c.fillStyle = "#ffd43b";
  rr(c, -0.06, cad - 0.12, 0.12, 0.075, 0.015); c.fill();

  const png = imagenGrinch();
  if (png) {
    c.drawImage(png, -0.34, cabY - 0.42, 0.68, 0.68);
    return;
  }

  // Cabeza pera con contorno peludo puntiagudo idéntico al banner del Grinch.
  const piel = c.createRadialGradient(-0.04, cabY - 0.05, 0.03, 0, cabY, 0.28);
  piel.addColorStop(0, "#a3e635"); piel.addColorStop(0.55, "#65a30d"); piel.addColorStop(1, "#2d4a11");
  c.fillStyle = piel; c.strokeStyle = "#1a2e05"; c.lineWidth = 0.018;
  c.beginPath();
  c.moveTo(0, cabY - 0.22);
  c.bezierCurveTo(0.14, cabY - 0.22, 0.18, cabY - 0.13, 0.2, cabY - 0.02);
  c.lineTo(0.28, cabY + 0.01); c.lineTo(0.23, cabY + 0.05);
  c.lineTo(0.3, cabY + 0.1); c.lineTo(0.22, cabY + 0.14);
  c.lineTo(0.24, cabY + 0.18);
  c.bezierCurveTo(0.15, cabY + 0.23, -0.15, cabY + 0.23, -0.24, cabY + 0.18);
  c.lineTo(-0.22, cabY + 0.14); c.lineTo(-0.3, cabY + 0.1);
  c.lineTo(-0.23, cabY + 0.05); c.lineTo(-0.28, cabY + 0.01);
  c.lineTo(-0.2, cabY - 0.02);
  c.bezierCurveTo(-0.18, cabY - 0.13, -0.14, cabY - 0.22, 0, cabY - 0.22);
  c.fill(); c.stroke();

  // Arrugas del entrecejo + ojos almendrados amarillos con brillo blanco + cejas peludas en V.
  c.strokeStyle = "#365314"; c.lineWidth = 0.012;
  c.beginPath(); c.moveTo(-0.08, cabY - 0.07); c.quadraticCurveTo(0, cabY - 0.03, 0.08, cabY - 0.07); c.stroke();
  for (const l of [-1, 1]) {
    c.save();
    c.translate(l * 0.09, cabY - 0.02);
    c.rotate(l * -0.31);
    c.fillStyle = "#fde047"; c.strokeStyle = "#1a2e05"; c.lineWidth = 0.014;
    c.beginPath(); c.ellipse(0, 0, 0.064, 0.034, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = "#b91c1c";
    c.beginPath(); c.arc(0, 0, 0.022, 0, TAU); c.fill();
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(0, 0, 0.01, 0, TAU); c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(-0.012, -0.008, 0.008, 0, TAU); c.fill();
    c.restore();
  }
  c.strokeStyle = "#1a2e05"; c.lineWidth = 0.032;
  c.beginPath();
  c.moveTo(-0.19, cabY - 0.12); c.lineTo(-0.14, cabY - 0.1); c.lineTo(-0.11, cabY - 0.125); c.lineTo(-0.02, cabY - 0.065);
  c.moveTo(0.19, cabY - 0.12); c.lineTo(0.14, cabY - 0.1); c.lineTo(0.11, cabY - 0.125); c.lineTo(0.02, cabY - 0.065);
  c.stroke();
  // Nariz pellizcada + surco vertical + mueca traviesa con hoyuelos.
  c.fillStyle = "#365314";
  c.beginPath(); c.moveTo(-0.03, cabY + 0.035); c.lineTo(0, cabY + 0.015); c.lineTo(0.03, cabY + 0.035); c.lineTo(0, cabY + 0.06); c.closePath(); c.fill();
  c.strokeStyle = "#365314"; c.lineWidth = 0.015;
  c.beginPath(); c.moveTo(0, cabY + 0.06); c.lineTo(0, cabY + 0.105); c.stroke();
  c.strokeStyle = "#1a2e05"; c.lineWidth = 0.024;
  c.beginPath(); c.moveTo(-0.15, cabY + 0.105); c.quadraticCurveTo(0, cabY + 0.185, 0.16, cabY + 0.09); c.stroke();
  c.beginPath(); c.moveTo(-0.165, cabY + 0.09); c.lineTo(-0.135, cabY + 0.12);
  c.moveTo(0.165, cabY + 0.075); c.lineTo(0.145, cabY + 0.108); c.stroke();

  // Gorro de Santa caído a un lado con ribete esponjoso y pompón.
  c.fillStyle = "#dc2626"; c.strokeStyle = "#7f1d1d"; c.lineWidth = 0.015;
  c.beginPath(); c.moveTo(-0.19, cabY - 0.14); c.quadraticCurveTo(-0.06, cabY - 0.42, 0.19, cabY - 0.34); c.lineTo(0.21, cabY - 0.14); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#f8fafc";
  rr(c, -0.21, cabY - 0.18, 0.43, 0.075, 0.036); c.fill();
  c.beginPath(); c.arc(0.21, cabY - 0.33, 0.055, 0, TAU); c.fill();
}
