/**
 * Cómo se mueve un PERRO de pie, actividad por actividad. Misma `Postura` que `gatoAnim.ts`, que
 * está pensado para gatos: aquí van solo las actividades en las que un perro se mueve distinto, y
 * lo demás cae en las del gato.
 *
 * Convenciones: en los giros x positivo baja el frente; en las patas negativo las lleva hacia
 * adelante. `dd` y `td` son las del lado x positivo.
 */
import { posar, quieta, PATAS, FASES_PASO, type Pata, type Postura } from "./gatoAnim";

const { sin, abs, max, min, floor, PI } = Math;
const TAU = PI * 2;
const limita = (x: number): number => max(0, min(1, x));
const paso = (a: number, b: number, x: number): number => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tramo = (a: number, b: number, x: number, s = 0.15): number => paso(a, a + s, x) * (1 - paso(b - s, b, x));
/** Un brinco entre `a` y `b`: 0 en los extremos, 1 a la mitad. */
const brinco = (a: number, b: number, x: number): number => (x > a && x < b ? sin((PI * (x - a)) / (b - a)) : 0);

const GALOPE: Record<Pata, number> = { ti: 0, td: 0.08, di: 0.5, dd: 0.58 };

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

/** Reverencia de juego: el pecho al piso, las manos al frente y las ancas arriba. */
function reverencia(p: Postura, k: number): void {
  p.cadX = 0.5 * k; p.cadY = -0.2 * k;
  for (const l of ["di", "dd"] as const) { p[`${l}_x`] = (-1.15 - 0.5) * k; p[`${l}_py`] = 0.05 * k; p[`${l}_pz`] = 0.08 * k; }
  for (const l of ["ti", "td"] as const) { p[`${l}_x`] = -0.5 * k; p[`${l}_py`] = 0.02 * k; }
}

type Gesto = (p: Postura, t: number) => void;

const PERRO: Record<string, Gesto> = {
  camina(p, t) {
    const c = t * 1.8;
    andar(p, c, FASES_PASO, 0.64, 0.4, 0.13);
    p.alto = abs(sin(c * TAU)) * 0.035;
    p.cadMeneo = sin(c * TAU) * 0.07;
    p.cueX = sin(c * TAU * 2) * 0.06; p.cueY = sin(t * 0.8) * 0.18 - p.cadMeneo;
    p.colaX = 0.4; p.colaY = sin(t * 9) * 0.3;
    p.boca = t % 5 < 3 ? 1 : 0;
  },
  /** Rastrea: la nariz pegada al piso, en zigzag, y a ratos se clava a oler algo. */
  olfatea(p, t) {
    const u = t % 3.4, clava = tramo(2.0, 3.3, u, 0.2);
    const c = (floor(t / 3.4) * 2.2 + min(u, 2.0)) * 1.3;
    andar(p, c, FASES_PASO, 0.7, 0.3 * (1 - clava), 0.09 * (1 - clava));
    const rapido = sin(t * 26);
    p.giroY = sin(t * 1.1) * 0.35;
    p.cadX = 0.2; p.cadY = -0.1;
    for (const l of PATAS) p[`${l}_x`] -= p.cadX;
    p.cueX = 0.62 + rapido * 0.04; p.cuePy = -0.42 - 0.04 * clava + rapido * 0.01; p.cuePz = 0.16;
    p.cueY = sin(t * 3.1) * 0.42 * (1 - clava) + sin(t * 9) * 0.1 * clava;
    p.cueZ = 0.3 * tramo(2.7, 3.3, u, 0.2);
    p.orejas = -0.1; p.colaX = 0.55; p.colaY = sin(t * (7 + 8 * clava)) * 0.35;
  },
  /** Descubre su cola, se lanza a dar vueltas tras ella, se marea y se le queda viendo jadeando. */
  persigue(p, t) {
    const periodo = 3.6, n = floor(t / periodo), u = t % periodo;
    const mira = tramo(0.05, 2.75, u, 0.3), gira = tramo(0.75, 2.6, u, 0.25);
    const mareo = tramo(2.6, 3.5, u, 0.2);
    p.giroY = (n + paso(0.75, 2.6, u)) * TAU * 2;
    andar(p, t * 3.2, GALOPE, 0.45, 0.6 * gira, 0.17 * gira);
    p.alto = max(0, sin(t * 3.2 * TAU)) * 0.11 * gira;
    p.cueY = 1.15 * mira; p.cueZ = -0.2 * gira + sin(t * 9) * 0.22 * mareo;
    p.cueX = 0.25 * mira - 0.12 * gira * sin(t * 3.2 * TAU); p.cuePx = 0.08 * mira; p.cuePy = -0.1 * mira;
    p.cadMeneo = 0.22 * gira; p.colaLado = -0.6 * mira; p.colaX = -0.1;
    p.colaY = sin(t * 13) * (0.12 + 0.3 * mareo);
    p.boca = 1; p.orejas = 0.5 * gira - 0.1;
  },
  /** Juega: reverencia meneando la cola, un brinco y dos ladridos invitándote. */
  juega(p, t) {
    const u = t % 3.2, lado = floor(t / 3.2) % 2 ? -1 : 1;
    const agacha = tramo(0.05, 1.55, u, 0.25), salto = brinco(1.55, 2.1, u);
    const ladra = brinco(2.25, 2.55, u) + brinco(2.7, 3.0, u);
    reverencia(p, agacha);
    p.alto = salto * 0.3 + ladra * 0.05;
    for (const l of ["di", "dd"] as const) { p[`${l}_x`] += -0.9 * salto; p[`${l}_py`] += 0.12 * salto; }
    for (const l of ["ti", "td"] as const) { p[`${l}_x`] += 0.6 * salto; p[`${l}_py`] += 0.08 * salto; }
    p.cadMeneo = sin(t * 9) * 0.16 * agacha; p.giroY = lado * 0.6 * (paso(1.55, 2.1, u) - 0.5) * (1 - paso(2.9, 3.2, u));
    p.cueX = -0.5 * agacha - 0.3 * ladra + 0.1 * salto; p.cueZ = 0.28 * sin(t * 2.6) * agacha;
    p.cuePz = 0.05 * ladra;
    p.colaX = 0.65; p.colaY = sin(t * 17) * 0.55;
    p.boca = ladra > 0.3 || agacha > 0.5 || salto > 0.2 ? 1 : 0; p.orejas = 0.3 * salto - 0.1;
  },
  /** La cacería: acecha, se queda "de muestra" con una mano levantada, se lanza y huele lo que atrapó. */
  caza(p, t) {
    const u = t % 3.6;
    const acecha = tramo(0.05, 1.3, u, 0.25), muestra = tramo(1.3, 2.25, u, 0.15);
    const salto = limita((u - 2.3) / 0.55), vuela = brinco(2.3, 2.85, u), huele = tramo(2.85, 3.55, u, 0.2);
    andar(p, t * 0.8, FASES_PASO, 0.75, 0.22 * acecha, 0.09 * acecha);
    p.cadY = -0.12 * acecha; for (const l of PATAS) p[`${l}_py`] += 0.1 * acecha;
    p.cueX = 0.38 * acecha + 0.14 * muestra + 0.55 * huele; p.cuePy = -0.22 * acecha - 0.16 * muestra - 0.34 * huele;
    p.cuePz = 0.14 * (acecha + muestra + huele);
    p.dd_x += -0.9 * muestra; p.dd_py += 0.18 * muestra; p.dd_pz = 0.06 * muestra;
    p.cadX = -0.4 * sin(TAU * salto) * (salto < 1 ? 1 : 0) + 0.18 * huele;
    for (const l of ["di", "dd"] as const) p[`${l}_x`] += -1.2 * vuela - 0.18 * huele;
    for (const l of ["ti", "td"] as const) p[`${l}_x`] += 0.9 * vuela - 0.18 * huele;
    p.alto = vuela * 0.55;
    p.colaX = 0.05 * acecha - 0.15 * muestra + 0.6 * (vuela + huele); p.colaCurva = -0.2 * (acecha + muestra);
    p.colaY = sin(t * 14) * 0.4 * huele + sin(t * 30) * 0.02 * muestra;
    p.orejas = -0.2 * muestra + 0.4 * vuela; p.boca = vuela > 0.3 ? 1 : 0;
  },
  /** Se sienta, ladea la cabeza y se rasca la oreja a toda velocidad; termina sacudiéndola. */
  rasca(p, t) {
    const u = t % 3, rasca = tramo(0.3, 2.3, u, 0.2), tiembla = sin(t * 36) * rasca;
    const sacude = tramo(2.4, 2.95, u, 0.1);
    p.cadX = -0.55; p.cadY = -0.2;
    p.di_x = 0.55; p.di_py = -0.06; p.dd_x = 0.55; p.dd_py = -0.06;
    p.ti_x = -0.95; p.ti_z = -0.2; p.ti_py = 0.04;
    p.td_x = -0.95 - 1.15 * rasca + 0.3 * tiembla; p.td_z = 0.2 + 0.35 * rasca;
    p.td_px = 0.16 * rasca; p.td_py = 0.04 + 0.24 * rasca; p.td_pz = 0.2 * rasca;
    p.cueX = 0.4; p.cueZ = -0.55 * rasca - 0.06 * tiembla + sin(t * 34) * 0.3 * sacude; p.cueY = 0.3 * rasca;
    p.cuePx = 0.1 * rasca; p.cuePy = -0.22 * rasca + 0.02 * tiembla;
    p.cerrados = rasca > 0.5 || sacude > 0.5 ? 1 : 0; p.boca = rasca > 0.5 ? 1 : 0;
    p.orejas = 0.4 * rasca + 0.25 * abs(tiembla) + 0.4 * sin(t * 34) * sacude;
    p.colaX = -0.5; p.colaLado = -0.35; p.colaY = sin(t * 4) * 0.12 * (1 - rasca);
  },
  /** Se sacude como recién bañado: de la nariz a la punta de la cola. */
  sacude(p, t) {
    const u = t % 2;
    const cabeza = tramo(0.1, 0.95, u, 0.12), cuerpo = tramo(0.4, 1.35, u, 0.15), cola = tramo(0.8, 1.7, u, 0.18);
    p.cueZ = sin(t * 30) * 0.55 * cabeza; p.cueY = sin(t * 30 + 1.6) * 0.2 * cabeza; p.cueX = 0.18 * cabeza;
    p.rodar = sin(t * 28 - 1.2) * 0.24 * cuerpo; p.cadMeneo = sin(t * 28) * 0.17 * cuerpo;
    p.giroY = sin(t * 28 - 0.6) * 0.07 * cuerpo;
    p.colaY = sin(t * 28 - 2.4) * 0.75 * cola; p.colaX = 0.35;
    const k = max(cabeza, cuerpo);
    p.cadY = -0.07 * k;
    for (const l of PATAS) { p[`${l}_py`] += 0.06 * k; p[`${l}_z`] = (l === "di" || l === "ti" ? -0.12 : 0.12) * k; }
    p.orejas = sin(t * 30) * 0.9 * cabeza;
    p.cerrados = cabeza > 0.3 || cuerpo > 0.5 ? 1 : 0;
    p.boca = u > 1.65 ? 1 : 0;
  },
  /** Panza arriba: se tira, queda sobre el lomo con las manos dobladas, se retuerce y patalea. */
  panza(p, t) {
    const echa = paso(0, 0.8, t), retuerce = tramo(1.2, 2.6, t % 3.8, 0.25);
    const s = sin(t * 8) * retuerce;
    // De lado y medio volteado, como el gato: así se le ven la panza y las patas.
    p.giroY = 1.05 * echa;
    p.rodar = -echa * (2.1 + s * 0.32);
    p.cadMeneo = s * 0.2;
    const patalea = sin(t * 12) * tramo(2.8, 3.7, t % 3.8, 0.15);
    p.di_x = (-1.25 + s * 0.25) * echa; p.dd_x = (-1.25 - s * 0.25) * echa;
    p.di_py = 0.12 * echa; p.dd_py = 0.12 * echa;
    p.ti_x = (-0.5 + sin(t * 2.6) * 0.15) * echa; p.td_x = (-0.5 - sin(t * 2.6) * 0.15 + patalea * 0.45) * echa;
    p.ti_z = -0.5 * echa; p.td_z = 0.5 * echa;
    // La cabeza no rueda con el cuerpo: se queda derecha mirándote (el cuello gira en orden ZYX,
    // así deshacer la vuelta no la ladea).
    p.cueZ = -p.rodar + sin(t * 1.5 + 1) * 0.06; p.cueY = -0.9 * echa;
    p.cuePy = -0.05 * echa; p.cuePz = 0.08 * echa;
    p.colaY = sin(t * 11) * 0.45; p.colaCurva = -0.1; p.boca = echa > 0.5 ? 1 : 0;
    p.felices = retuerce > 0.5 ? 1 : 0; p.orejas = 0.3;
  },
  /** Rueda hasta quedar panza arriba, se revuelca pataleando y completa la vuelta; luego hacia el otro lado. */
  rueda(p, t) {
    const periodo = 4.2, n = floor(t / periodo), u = t % periodo;
    const lado = n % 2 ? -1 : 1;
    const gira = paso(0.35, 1.15, u) * 0.5 + paso(3.0, 3.8, u) * 0.5;
    const echado = tramo(0.1, 3.95, u, 0.4), revuelca = tramo(1.1, 3.05, u, 0.3);
    p.rodar = lado * gira * TAU + sin(u * 8) * 0.4 * revuelca;
    const patalea = sin(t * 11) * revuelca;
    p.di_x = -1.0 * echado + patalea * 0.45; p.dd_x = -1.0 * echado - patalea * 0.45;
    p.ti_x = -0.5 * echado - patalea * 0.4; p.td_x = -0.5 * echado + patalea * 0.4;
    for (const l of ["di", "dd"] as const) p[`${l}_py`] = 0.11 * echado;
    p.ti_z = -0.35 * revuelca; p.td_z = 0.35 * revuelca;
    // La cabeza deshace la vuelta del cuerpo para quedar derecha.
    p.cueZ = -p.rodar + sin(u * 8 + 1.4) * 0.06 * revuelca;
    p.alto = 0.14 * sin(gira * PI);
    p.cadMeneo = sin(u * 8 + 1) * 0.16 * revuelca; p.cueY = -p.cadMeneo; p.cuePy = -0.05 * revuelca;
    p.colaY = sin(t * 12) * 0.45; p.boca = echado > 0.5 ? 1 : 0; p.felices = revuelca > 0.5 ? 1 : 0; p.orejas = 0.3 * echado;
  },
  /** Se enoja: se planta, baja la cabeza, orejas atrás, cola tiesa, gruñe y lanza ladridos. */
  grune(p, t) {
    const si = paso(0, 0.3, t), tiembla = sin(t * 38) * 0.012 * si;
    const u = t % 1.6, ladra = brinco(0.95, 1.2, u) + brinco(1.3, 1.55, u);
    p.giroY = 0.55 * si + tiembla;
    p.cadX = 0.14 * si; p.cadY = -0.07 * si + 0.03 * ladra; p.alto = 0.07 * ladra;
    p.di_x = -0.35 * si - 0.14 * si; p.dd_x = -0.35 * si - 0.14 * si; p.ti_x = 0.25 * si - 0.14 * si; p.td_x = 0.25 * si - 0.14 * si;
    for (const l of PATAS) { p[`${l}_z`] = (l === "di" || l === "ti" ? -0.12 : 0.12) * si; p[`${l}_py`] = 0.04 * si; }
    p.cueX = 0.34 * si - 0.55 * ladra; p.cuePy = -0.3 * si + 0.14 * ladra + tiembla; p.cuePz = 0.14 * si + 0.06 * ladra; p.cuePx = tiembla;
    p.orejas = 0.9 * si; p.boca = ladra > 0.25 ? 1 : 0; p.abre = 0.65;
    p.colaX = 0.75 * si; p.colaCurva = -0.15 * si; p.colaY = sin(t * 40) * 0.05;
  },
};

/** Cómo va el perro en el segundo `t` de la actividad `pose`. */
export function posarPerro(pose: string, t: number): Postura {
  const gesto = PERRO[pose];
  if (!gesto) return posar(pose, t);
  const p = quieta();
  gesto(p, t);
  return p;
}
