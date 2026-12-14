/**
 * Cómo se mueve el gato de pie, actividad por actividad, como se mueve un gato de verdad. Son puros
 * números (sin three.js): `posar` dice cómo va cada parte en el segundo `t` de esa actividad y
 * `gatoGlb.ts` se lo pone a los huesos. Las medidas son las del modelo de Blender; en los giros,
 * x positivo baja el frente y en las patas negativo las lleva hacia adelante.
 *
 * Patas: `di`/`dd` las de adelante (izquierda y derecha) y `ti`/`td` las de atrás.
 */
export const PATAS = ["di", "dd", "ti", "td"] as const;
export type Pata = (typeof PATAS)[number];

const CANALES = [
  // todo el cuerpo: altura, vuelta sobre sí (giroY) y rodar sobre su eje largo
  "alto", "giroY", "rodar",
  // cadera (cabeceo, meneo, altura) y lomo arqueado
  "cadX", "cadY", "cadMeneo", "lomo",
  // cabeza: giros y corrimientos
  "cueX", "cueY", "cueZ", "cuePx", "cuePy", "cuePz",
  // orejas hacia atrás; cola: cuánto se levanta, cuánto se enrosca, meneo y enrosque de lado
  "orejas", "colaX", "colaCurva", "colaY", "colaLado",
  // cara: ojos felices o cerrados (0 a 1), qué tan abiertos, y la boca
  "felices", "cerrados", "abre", "boca",
] as const;

type CanalPata = `${Pata}_${"x" | "z" | "px" | "py" | "pz"}`;
export type Postura = Record<(typeof CANALES)[number] | CanalPata, number>;

/**
 * En qué orden gira el cuello: primero el cabeceo, luego voltear y al final ladear. Así `cueZ = -rodar`
 * deja la cabeza derecha aunque además voltee; con otro orden sale chueca.
 */
export const ORDEN_CUELLO = "ZYX";

export function quieta(): Postura {
  const p = {} as Postura;
  for (const c of CANALES) p[c] = 0;
  for (const l of PATAS) for (const e of ["x", "z", "px", "py", "pz"] as const) p[`${l}_${e}`] = 0;
  p.abre = 1;
  return p;
}

const { sin, cos, abs, max, min, PI } = Math;
const TAU = PI * 2;
const limita = (x: number): number => max(0, min(1, x));
/** 0 antes de `a`, 1 después de `b`, suave en medio. */
const paso = (a: number, b: number, x: number): number => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 1 entre `a` y `b`, con entrada y salida suaves de `s` segundos. */
const tramo = (a: number, b: number, x: number, s = 0.15): number => paso(a, a + s, x) * (1 - paso(b - s, b, x));

/**
 * Un paso de cada pata. `fases` dice cuándo le toca a cada una (0 a 1) y `apoyo` qué parte del
 * ciclo está en el piso: ahí va de adelante hacia atrás a velocidad pareja, y en el resto se
 * levanta y regresa.
 */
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

/** El paso del gato: atrás izquierda, adelante izquierda, atrás derecha, adelante derecha. */
export const FASES_PASO: Record<Pata, number> = { ti: 0, di: 0.75, td: 0.5, dd: 0.25 };
/** El galope: las dos de atrás casi juntas y luego las dos de adelante. */
const FASES_GALOPE: Record<Pata, number> = { ti: 0, td: 0.08, di: 0.5, dd: 0.58 };

/** Echa el cuerpo hacia abajo `cuanto` sin que las patas atraviesen el piso: se abren. */
function agachar(p: Postura, cuanto: number): void {
  p.cadY -= cuanto;
  for (const l of PATAS) p[`${l}_py`] += cuanto * 0.85;
}

/** Las patas se quedan derechas aunque la cadera se incline. */
function patasAlPiso(p: Postura): void {
  for (const l of PATAS) p[`${l}_x`] -= p.cadX;
}

type Gesto = (p: Postura, t: number) => void;

const GESTOS: Record<string, Gesto> = {
  camina(p, t) {
    const c = t * 1.7;
    andar(p, c, FASES_PASO, 0.68, 0.42, 0.11);
    p.alto = abs(sin(c * TAU)) * 0.025;
    p.cadMeneo = sin(c * TAU) * 0.05;
    p.cueX = sin(c * TAU * 2) * 0.04; p.cueY = sin(t * 0.7) * 0.15 - p.cadMeneo;
    p.colaX = 0.35; p.colaCurva = -0.1; p.colaY = sin(c * TAU - 1) * 0.12;
  },
  corre(p, t) {
    const c = t * 2.6;
    andar(p, c, FASES_GALOPE, 0.42, 0.85, 0.18);
    p.alto = max(0, sin(c * TAU + 0.6)) * 0.16;
    p.cadX = sin(c * TAU) * 0.13; p.cadY = -0.04;
    p.cueX = -p.cadX * 0.7; p.cuePz = 0.08; p.cuePy = -0.08;
    p.orejas = 0.8; p.colaX = -0.35; p.colaCurva = -0.25; p.colaY = sin(c * TAU - 2) * 0.1;
    p.felices = 0;
  },
  /** Husmea: camina despacito con la nariz al piso, se detiene a oler y sigue. */
  olfatea(p, t) {
    const c = t * 0.9;
    andar(p, c, FASES_PASO, 0.72, 0.28, 0.07);
    const huele = tramo(0.9, 2, t % 2.4, 0.2);
    p.cadX = 0.14; p.cadY = -0.07; patasAlPiso(p);
    p.cueX = 0.5 + sin(t * 17) * 0.035 * huele;
    p.cuePy = -0.34 - 0.06 * huele + sin(t * 17 + 1) * 0.012 * huele; p.cuePz = 0.13;
    p.cueY = sin(t * 1.9) * 0.28; p.cueZ = sin(t * 1.3) * 0.08;
    p.orejas = -0.15; p.colaX = 0.45; p.colaCurva = 0.05; p.colaY = sin(t * 2.2) * 0.15;
  },
  /** Persigue su cola: la mira de reojo, se lanza a dar vueltas, se para a buscarla y repite. */
  persigue(p, t) {
    const periodo = 2.6, n = Math.floor(t / periodo), u = t % periodo;
    const vuelta = paso(0.55, 2.25, u);
    p.giroY = (n + vuelta) * TAU * 1.5;
    const girando = tramo(0.55, 2.25, u, 0.25);
    andar(p, t * 3.4, FASES_GALOPE, 0.5, 0.5 * girando, 0.13 * girando);
    p.alto = max(0, sin(t * 3.4 * TAU)) * 0.07 * girando;
    p.cueY = 1.15; p.cueZ = -0.2; p.cueX = 0.22; p.cuePx = 0.08; p.cuePy = -0.08;
    p.colaLado = -0.55; p.colaX = -0.2; p.colaY = sin(t * 11) * 0.1;
    p.cadMeneo = 0.18 * girando; p.lomo = 0.04;
    p.orejas = -0.1 + 0.6 * girando;
  },
  /** Juega con lo que tiene enfrente: se agazapa y le tira manotazos con una mano y con la otra. */
  juega(p, t) {
    const u = t % 1.8;
    const una = tramo(0.1, 0.55, u, 0.12), otra = tramo(0.95, 1.4, u, 0.12);
    p.cadX = 0.17; p.cadY = -0.08; patasAlPiso(p);
    p.dd_x += -1.35 * una + sin(t * 24) * 0.3 * una; p.dd_py += 0.2 * una; p.dd_pz = 0.12 * una;
    p.di_x += -1.35 * otra + sin(t * 24) * 0.3 * otra; p.di_py += 0.2 * otra; p.di_pz = 0.12 * otra;
    p.cueX = 0.2; p.cuePy = -0.14; p.cuePz = 0.06; p.cueY = -0.22 * una + 0.22 * otra; p.cueZ = 0.18 * sin(t * 1.7);
    p.cadMeneo = sin(t * 7) * 0.05;
    p.colaX = 0.35; p.colaY = sin(t * 7) * 0.32; p.colaCurva = 0.08;
    p.orejas = -0.15; p.boca = una + otra > 0.6 ? 1 : 0;
  },
  /** La cacería: se agazapa mirando fijo, menea la cola y las ancas, y salta sobre la presa. */
  caza(p, t) {
    const u = t % 2.3;
    const agazapa = 1 - paso(1.05, 1.2, u) + paso(1.9, 2.3, u);
    const meneo = tramo(0.25, 1.1, u);
    const salto = limita((u - 1.1) / 0.55), vuela = salto > 0 && salto < 1 ? sin(PI * salto) : 0;
    agachar(p, 0.2 * agazapa);
    p.cadX = 0.1 * agazapa - 0.45 * sin(TAU * salto) * (salto < 1 ? 1 : 0);
    p.cadMeneo = sin(t * 17) * 0.13 * meneo;
    for (const l of ["ti", "td"] as const) p[`${l}_x`] = -p.cadX * agazapa + sin(t * 17 + (l === "ti" ? 0 : PI)) * 0.18 * meneo + 0.95 * vuela;
    for (const l of ["di", "dd"] as const) p[`${l}_x`] = -p.cadX * agazapa - 1.25 * vuela - 0.3 * agazapa;
    p.alto = vuela * 0.55;
    p.cueX = 0.12 * agazapa - 0.2 * vuela; p.cuePy = -0.2 * agazapa; p.cuePz = 0.1 * agazapa;
    p.colaX = -0.55 * agazapa + 0.5 * vuela; p.colaCurva = -0.22 * agazapa; p.colaY = sin(t * 9) * 0.3 * meneo;
    p.orejas = -0.1 + 0.3 * vuela; p.boca = vuela > 0.4 ? 1 : 0;
  },
  /** Se sienta y se rasca detrás de la oreja con la pata de atrás, a ratos. */
  rasca(p, t) {
    const u = t % 2.2, rasca = tramo(0.35, 1.75, u, 0.2), tiembla = sin(t * 24) * rasca;
    p.giroY = -1.55 * paso(0, 0.3, t);
    p.cadX = -0.5; p.cadY = -0.1;
    p.di_x = 0.5; p.di_py = -0.12; p.dd_x = 0.5; p.dd_py = -0.12;
    p.ti_x = -1.15; p.ti_z = -0.2;
    p.td_x = -1.15 - 0.95 * rasca + 0.24 * tiembla; p.td_z = 0.2 + 0.35 * rasca;
    p.td_px = 0.2 * rasca; p.td_py = 0.28 * rasca; p.td_pz = 0.3 * rasca;
    p.cueX = 0.32 + 0.08 * rasca; p.cueZ = -0.5 * rasca - 0.04 * tiembla; p.cueY = 0.28 * rasca;
    p.cuePx = 0.1 * rasca; p.cuePy = -0.2 * rasca + 0.015 * tiembla;
    p.felices = rasca > 0.5 ? 1 : 0; p.orejas = 0.35 * rasca + 0.15 * abs(tiembla);
    p.colaX = -0.6; p.colaLado = -0.3; p.colaY = sin(t * 1.5) * 0.1;
  },
  /** Se estira: primero hunde el pecho con las manos al frente y la cola arriba; luego estira las patas de atrás. */
  estira(p, t) {
    const u = t % 4.6, frente = tramo(0.1, 2.7, u, 0.6), atras = tramo(2.7, 4.5, u, 0.5), tiembla = sin(t * 30) * 0.012;
    p.cadX = 0.42 * frente - 0.16 * atras; p.cadY = -0.12 * frente;
    for (const l of ["di", "dd"] as const) { p[`${l}_x`] = -1.6 * frente - p.cadX * (1 - frente); p[`${l}_pz`] = 0.1 * frente; p[`${l}_py`] = 0.04 * frente; }
    for (const l of ["ti", "td"] as const) { p[`${l}_x`] = -p.cadX + 0.6 * atras; p[`${l}_pz`] = -0.1 * atras; p[`${l}_py`] = -0.05 * frente; }
    p.cueX = -0.5 * frente - 0.2 * atras + tiembla; p.cuePy = -0.12 * frente; p.cuePz = 0.08;
    const bosteza = tramo(1, 2.2, u, 0.3);
    p.boca = bosteza > 0.5 ? 1 : 0; p.cerrados = bosteza > 0.4 ? 1 : 0; p.orejas = 0.4 * bosteza;
    p.lomo = -0.05 * frente; p.colaX = 0.55 * frente; p.colaCurva = 0.1 * frente; p.colaY = sin(t * 3) * 0.08 + tiembla * 4;
  },
  /** Se sacude: la sacudida empieza en la cabeza, baja al cuerpo y sale por la cola. */
  sacude(p, t) {
    const u = t % 1.7;
    const cabeza = tramo(0.1, 0.75, u, 0.12), cuerpo = tramo(0.35, 1.05, u, 0.15), cola = tramo(0.65, 1.35, u, 0.18);
    p.cueZ = sin(t * 34) * 0.38 * cabeza; p.cueY = sin(t * 34 + 1.6) * 0.14 * cabeza; p.cueX = 0.1 * cabeza;
    p.rodar = sin(t * 30 - 1.2) * 0.13 * cuerpo; p.cadMeneo = sin(t * 30) * 0.09 * cuerpo;
    p.colaY = sin(t * 30 - 2.4) * 0.5 * cola; p.colaX = 0.3;
    agachar(p, 0.05 * max(cabeza, cuerpo));
    p.orejas = 0.5 * cabeza + abs(sin(t * 34)) * 0.4 * cabeza;
    p.cerrados = cabeza > 0.4 || cuerpo > 0.6 ? 1 : 0;
  },
  /** Panza arriba: se deja caer de lado, enseña la panza, encoge las manos y te mira. */
  panza(p, t) {
    const echa = paso(0, 0.9, t), amasa = sin(t * 5.5);
    p.giroY = 1.05 * echa;
    p.rodar = -echa * (2 + sin(t * 1.5) * 0.3);
    p.di_x = -0.9 * echa + amasa * 0.35 * echa; p.dd_x = -0.9 * echa - amasa * 0.35 * echa;
    p.di_py = 0.1 * echa; p.dd_py = 0.1 * echa;
    p.ti_x = -0.35 * echa + sin(t * 2.6) * 0.25; p.td_x = -0.35 * echa - sin(t * 2.6) * 0.25;
    p.ti_z = -0.35 * echa; p.td_z = 0.35 * echa;
    // La cabeza no rueda con el cuerpo: se queda casi derecha, ladeada, mirando hacia ti.
    p.cueZ = -p.rodar + sin(t * 1.5 + 1) * 0.06; p.cueY = -0.9 * echa;
    p.colaLado = -0.3 * echa; p.colaY = sin(t * 2.4) * 0.3; p.colaCurva = -0.1;
    p.felices = tramo(1.4, 3.6, t % 4.2, 0.1); p.orejas = 0.2;
  },
  /** Rodar de un lado a otro (perros). */
  rueda(p, t) {
    GESTOS.panza!(p, t);
    p.rodar = -paso(0, 0.6, t) * (0.5 - 0.5 * cos(t * 1.8)) * 2.4;
    p.cueZ = -p.rodar; p.felices = 1; p.boca = 1;
  },
  /** Se enoja: se planta de lado, arquea el lomo, esponja la cola hacia arriba y bufa. */
  grune(p, t) {
    const si = paso(0, 0.3, t), tiembla = sin(t * 34) * 0.012 * si;
    p.giroY = 0.75 * si;
    p.lomo = 0.24 * si; p.alto = 0.02 * si;
    for (const l of PATAS) p[`${l}_z`] = (l === "di" || l === "ti" ? -0.08 : 0.08) * si;
    p.cueY = -0.6 * si; p.cueX = 0.2 * si; p.cuePy = -0.14 * si + tiembla; p.cuePx = tiembla;
    p.orejas = si; p.boca = t % 1.4 < 0.9 ? 1 : 0; p.abre = 0.75;
    p.colaX = 0.9 * si; p.colaCurva = -0.18 * si; p.colaY = sin(t * 4) * 0.14;
  },
};

export const GESTOS_DE_PIE = Object.keys(GESTOS);

/** Cómo va el gato en el segundo `t` de la actividad `pose`. */
export function posar(pose: string, t: number): Postura {
  const p = quieta();
  (GESTOS[pose] ?? (() => {}))(p, t);
  return p;
}

/** Va de `a` a `b`; `w` de 0 a 1. Las vueltas completas no se deshacen. */
export function mezclar(a: Postura, b: Postura, w: number): Postura {
  const p = {} as Postura;
  for (const k in b) {
    const c = k as keyof Postura;
    let de = a[c];
    if (c === "giroY") de = b[c] + Math.atan2(sin(de - b[c]), cos(de - b[c]));
    p[c] = de + (b[c] - de) * w;
  }
  return p;
}
