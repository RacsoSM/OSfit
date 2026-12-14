/**
 * Cómo se mueve un reno en cada actividad de pie. Mismos canales que `gatoAnim.ts`; lo que aquí no
 * aparece (ojos, medidas, mezclas) se comporta igual que en el gato.
 *
 * x positivo baja el frente; en las patas, x negativo las lleva hacia adelante. di/dd adelante,
 * ti/td atrás.
 */
import { quieta, PATAS, FASES_PASO, type Pata, type Postura } from "./gatoAnim";

const { sin, cos, abs, max, min, PI } = Math;
const TAU = PI * 2;
const limita = (x: number): number => max(0, min(1, x));
const paso = (a: number, b: number, x: number): number => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tramo = (a: number, b: number, x: number, s = 0.15): number => paso(a, a + s, x) * (1 - paso(b - s, b, x));

/** Un paso: en `apoyo` la pata va en el piso hacia atras; en el resto se levanta alto y regresa. */
function andar(p: Postura, ciclo: number, fases: Record<Pata, number>, apoyo: number, largo: number, alto: number): void {
  for (const l of PATAS) {
    const f = (((ciclo + fases[l]) % 1) + 1) % 1;
    if (f < apoyo) p[`${l}_x`] = -largo + 2 * largo * (f / apoyo);
    else {
      const u = (f - apoyo) / (1 - apoyo);
      p[`${l}_x`] = largo - 2 * largo * u * u * (3 - 2 * u);
      p[`${l}_py`] = sin(PI * u) * alto;
    }
  }
}
/** El trote: las patas en diagonal se mueven juntas. */
const TROTE: Record<Pata, number> = { di: 0, td: 0.02, dd: 0.5, ti: 0.52 };
/** El salto largo del venado: primero empujan las de atras, despues caen las de adelante. */
const BOTE: Record<Pata, number> = { ti: 0, td: 0.05, di: 0.42, dd: 0.47 };

function patasAlPiso(p: Postura): void { for (const l of PATAS) p[`${l}_x`] -= p.cadX; }

/** Un coletazo corto de venado cada `cada` segundos. */
const coletazo = (p: Postura, t: number, cada = 2.3): void => { p.colaY += sin(t * 22) * 0.4 * tramo(0, 0.5, t % cada, 0.1); };
/** Un tic de orejas. */
const orejeo = (p: Postura, t: number): void => { p.orejas += sin(t * 25) * 0.25 * tramo(0, 0.3, (t + 1.1) % 2.9, 0.08); };

/** Brinco con las cuatro patas tiesas (el "stotting" de los venados). `u` va de 0 a 1. */
function botar(p: Postura, u: number, alto: number): void {
  if (u <= 0 || u >= 1) return;
  const aire = sin(PI * u);
  p.alto += aire * alto;
  for (const l of PATAS) { p[`${l}_x`] += (l[0] === "d" ? -0.22 : 0.22) * aire; p[`${l}_py`] += 0.05 * aire; }
  p.cadX += -0.1 * sin(TAU * u);
  p.colaX = 0.8 * aire;
}

type Gesto = (p: Postura, t: number) => void;

export const GESTOS_RENO: Record<string, Gesto> = {
  /** Paso de reno: levanta bien las pezunas y cabecea al compas. */
  camina(p, t) {
    const c = t * 1.35;
    andar(p, c, FASES_PASO, 0.66, 0.38, 0.17);
    p.alto = abs(sin(c * TAU)) * 0.02;
    p.cueX = sin(c * TAU * 2) * 0.07; p.cuePz = sin(c * TAU * 2 + 0.8) * 0.035;
    p.cueY = sin(t * 0.6) * 0.12;
    orejeo(p, t); coletazo(p, t, 3.1);
  },
  /** Galope a saltos, con un momento en el aire. */
  corre(p, t) {
    const c = t * 1.9;
    andar(p, c, BOTE, 0.4, 0.8, 0.2);
    p.alto = max(0, sin(c * TAU + 0.4)) * 0.3;
    p.cadX = sin(c * TAU) * 0.15;
    p.cueX = -p.cadX * 0.8 - 0.05; p.cuePz = 0.06;
    p.orejas = 0.7; p.colaX = 0.75;
  },
  /** Pasta: camina despacito, baja el cuello, mordisquea, levanta la cabeza a mirar y sigue. */
  olfatea(p, t) {
    const u = t % 5.2;
    const pasta = tramo(0.3, 3.9, u, 0.6), mira = tramo(4.0, 5.2, u, 0.4);
    const avanza = 1 - tramo(1.0, 3.6, u, 0.4);
    andar(p, t * 0.8, FASES_PASO, 0.75, 0.2 * avanza, 0.08 * avanza);
    p.cadX = 0.12 * pasta; p.cadY = -0.04 * pasta; patasAlPiso(p);
    p.cueX = 0.62 * pasta; p.cuePy = -0.46 * pasta + sin(t * 3.1) * 0.03 * pasta; p.cuePz = 0.1 * pasta;
    p.boca = pasta > 0.8 && (t * 3.2) % 1 < 0.5 ? 1 : 0;
    p.cueY = sin(t * 1.4) * 0.16 * pasta + sin((u - 4) * 2.6) * 0.45 * mira;
    p.cueX -= 0.08 * mira;
    p.orejas = -0.2 * mira; orejeo(p, t); coletazo(p, t, 1.9);
  },
  /** Se mira la cola: trotecito en circulo volteando sobre el hombro, con brinquitos. */
  persigue(p, t) {
    const periodo = 3.4, n = Math.floor(t / periodo), u = t % periodo;
    const gira = paso(0.7, 2.9, u);
    p.giroY = (n + gira) * TAU;
    const trota = tramo(0.7, 2.9, u, 0.35);
    andar(p, t * 1.9, TROTE, 0.55, 0.36 * trota, 0.2 * trota);
    p.alto = abs(sin(t * 1.9 * TAU)) * 0.08 * trota;
    p.cueY = 0.85 - 0.25 * trota; p.cueZ = -0.12; p.cueX = 0.06; p.cuePx = 0.04;
    p.cadMeneo = 0.1;
    p.colaY = sin(t * 14) * 0.35; p.colaX = 0.5;
    orejeo(p, t);
  },
  /** Juega: patea el piso, hace una reverencia con la cabeza, brinca y suelta una coz. */
  juega(p, t) {
    const u = t % 4.2;
    const patea = tramo(0.1, 1.2, u, 0.2), rev = tramo(1.1, 1.8, u, 0.25), coz = tramo(3.15, 3.85, u, 0.2);
    const raspa = sin(u * 13);
    p.dd_x = (-0.45 + raspa * 0.35) * patea; p.dd_py = max(0, cos(u * 13)) * 0.14 * patea;
    p.cueX = 0.32 * patea + 0.45 * rev; p.cuePy = -0.14 * patea - 0.22 * rev;
    p.cadX = 0.13 * rev; patasAlPiso(p);
    botar(p, (u - 1.9) / 0.55, 0.34); botar(p, (u - 2.55) / 0.55, 0.28);
    p.cadX += 0.34 * coz;
    for (const l of ["ti", "td"] as const) { p[`${l}_x`] = p[`${l}_x`] * (1 - coz) + 0.75 * coz; p[`${l}_py`] += 0.22 * coz; }
    for (const l of ["di", "dd"] as const) p[`${l}_x`] -= 0.34 * coz;
    p.cueZ = 0.2 * sin(t * 5) * (rev + coz);
    p.felices = u > 1.9 && u < 3.1 ? 1 : 0;
    p.colaY += sin(t * 16) * 0.25; p.colaX = max(p.colaX, 0.45);
    orejeo(p, t);
  },
  /** Con la mariposa: la olfatea estirando el cuello, se sorprende y bota tras ella. */
  caza(p, t) {
    const u = t % 3.2;
    const acecha = tramo(0.1, 1.4, u, 0.35), susto = tramo(1.35, 1.75, u, 0.12);
    p.cueX = 0.16 * acecha - 0.3 * susto; p.cuePz = 0.14 * acecha; p.cueY = sin(t * 2.3) * 0.22 * acecha;
    p.orejas = -0.3 * (acecha + susto);
    p.di_x = -0.5 * tramo(0.5, 1.3, u, 0.3); p.di_py = 0.1 * tramo(0.5, 1.3, u, 0.3);
    botar(p, (u - 1.75) / 0.6, 0.42); botar(p, (u - 2.45) / 0.55, 0.26);
    p.boca = susto > 0.6 ? 1 : 0;
    coletazo(p, t, 1.6);
  },
  /** Se rasca de pie, con la pezuna de atras, ladeando la cabeza hacia ella. */
  rasca(p, t) {
    const u = t % 2.8, r = tramo(0.3, 2.4, u, 0.45), tiembla = sin(t * 26) * tramo(0.8, 2.0, u, 0.2);
    p.td_x = -1.85 * r + 0.18 * tiembla; p.td_z = 0.55 * r; p.td_py = 0.3 * r; p.td_px = 0.14 * r; p.td_pz = 0.14 * r;
    p.cadMeneo = -0.2 * r; p.rodar = 0.06 * r;
    p.cueY = -0.5 * r; p.cueX = 0.34 * r; p.cueZ = -0.38 * r + 0.05 * tiembla; p.cuePy = -0.16 * r; p.cuePx = 0.06 * r;
    p.cerrados = r > 0.6 ? 1 : 0; p.orejas = 0.3 * r + 0.2 * abs(tiembla);
    p.colaY = sin(t * 1.5) * 0.15;
  },
  /** Se estira como venado: cuello largo al frente, lomo hundido, patas traseras atras y bosteza. */
  estira(p, t) {
    const u = t % 4.4, e = tramo(0.2, 3.6, u, 0.8), bosteza = tramo(1.2, 2.6, u, 0.3);
    p.cadY = -0.07 * e; p.lomo = -0.07 * e;
    for (const l of ["ti", "td"] as const) { p[`${l}_x`] = 0.55 * e; p[`${l}_pz`] = -0.1 * e; }
    for (const l of ["di", "dd"] as const) { p[`${l}_x`] = -0.3 * e; p[`${l}_pz`] = 0.04 * e; }
    p.cueX = -0.3 * e + 0.55 * tramo(0.6, 3.2, u, 0.7); p.cuePz = 0.2 * e; p.cuePy = -0.06 * e;
    p.boca = bosteza > 0.5 ? 1 : 0; p.cerrados = bosteza > 0.4 ? 1 : 0; p.orejas = 0.5 * bosteza;
    p.colaX = 0.7 * e;
  },
  /** Se sacude la nieve: empieza en la cabeza (los cuernos pesan: gira poco), baja al lomo y la cola. */
  sacude(p, t) {
    const u = t % 2.0;
    const cabeza = tramo(0.15, 0.9, u, 0.15), cuerpo = tramo(0.5, 1.3, u, 0.18), cola = tramo(0.9, 1.6, u, 0.18);
    p.cueZ = sin(t * 24) * 0.22 * cabeza; p.cueY = sin(t * 24 + 1.6) * 0.2 * cabeza; p.cueX = 0.14 * cabeza; p.cuePy = -0.1 * cabeza;
    p.rodar = sin(t * 27 - 1.2) * 0.1 * cuerpo; p.cadMeneo = sin(t * 27) * 0.08 * cuerpo;
    for (const l of PATAS) p[`${l}_z`] = (l === "di" || l === "ti" ? -0.1 : 0.1) * max(cabeza, cuerpo);
    p.colaY = sin(t * 30 - 2.4) * 0.5 * cola; p.colaX = 0.35;
    p.orejas = abs(sin(t * 24)) * 0.8 * cabeza;
    p.cerrados = cabeza > 0.4 || cuerpo > 0.6 ? 1 : 0;
  },
  /** Se echa de costado con las patas estiradas y la cabeza levantada, como descansan los renos. */
  panza(p, t) {
    const e = paso(0, 1.1, t), respira = sin(t * 2.1);
    p.rodar = 1.35 * e; p.lomo = 0.02 * respira * e;
    p.di_x = -0.75 * e; p.dd_x = (-0.45 + 0.12 * sin(t * 1.3)) * e;
    p.ti_x = -0.6 * e; p.td_x = (-0.35 + 0.1 * sin(t * 1.3 + 2)) * e;
    // La cabeza no rueda con el cuerpo: queda derecha y solo voltea (el cuello gira en orden ZYX).
    p.cueZ = -p.rodar; p.cueY = sin(t * 0.7) * 0.3 * e; p.cuePy = 0.06 * e;
    p.colaY = sin(t * 2.4) * 0.15;
    p.felices = tramo(1.8, 3.4, t % 4.6, 0.1); orejeo(p, t);
  },
  /** Se revuelca: se deja caer de costado, se talla el lomo pataleando y vuelve a echarse. */
  rueda(p, t) {
    const e = paso(0, 0.9, t), u = max(0, t - 0.9) % 3.6;
    const talla = tramo(0.2, 2.2, u, 0.35);
    p.rodar = (1.35 + 0.55 * sin(u * 5.2) * talla) * e;
    for (const [i, l] of PATAS.entries()) p[`${l}_x`] = (-0.45 + sin(t * 9 + i * 1.7) * 0.55 * talla) * e;
    p.cueZ = -p.rodar; p.cueY = sin(t * 2.6) * 0.15 * talla; p.cueX = -0.1 * talla; p.cuePy = 0.06 * e;
    p.colaY = sin(t * 9) * 0.3 * talla;
    p.felices = talla > 0.5 ? 1 : 0; p.boca = talla > 0.6 ? 1 : 0;
  },
  /** Se planta: baja los cuernos, raspa el piso y resopla. */
  grune(p, t) {
    const si = paso(0, 0.4, t), u = t % 1.9, raspa = tramo(0.15, 1.1, u, 0.15);
    p.cueX = 0.55 * si; p.cuePy = -0.24 * si; p.cuePz = 0.1 * si;
    p.cueZ = sin(t * 3.4) * 0.12 * si;
    p.dd_x = (-0.45 + 0.4 * sin(u * 14)) * raspa; p.dd_py = max(0, cos(u * 14)) * 0.13 * raspa;
    const embiste = tramo(1.3, 1.75, u, 0.18);
    p.cuePz += 0.16 * embiste; p.cadX = 0.06 * embiste; for (const l of PATAS) p[`${l}_x`] -= p.cadX;
    p.orejas = 0.8 * si; p.boca = u > 1.3 && u < 1.7 ? 1 : 0; p.abre = 0.75;
    p.colaX = 0.8 * si;
  },
};

export function posar(pose: string, t: number): Postura {
  const p = quieta();
  (GESTOS_RENO[pose] ?? (() => {}))(p, t);
  return p;
}
