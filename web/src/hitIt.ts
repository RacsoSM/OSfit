/**
 * Hit It (Arcade, entrenador 2026-12-10; `docs/superpowers/specs/2026-12-10-hit-it-design.md`): un
 * toque lanza un cuchillo al blanco que gira. Si toca otro ya clavado o un obstáculo, se pierde
 * el intento y se repite el nivel. La puntuación es el nivel más alto que se pasó (100 niveles, un
 * jefe cada 5). Aquí solo la lógica; la pantalla es `ui/hitIt.ts`.
 *
 * Ángulos en radianes, en el sistema del lienzo: 0 es a la derecha y `PI / 2` es abajo, de donde
 * entra el cuchillo. Lo clavado se guarda en ángulo relativo al blanco (`rel`): su lugar en
 * pantalla es `rel + rot`.
 *
 * GEMELO: `NIVEL_MAXIMO` y `CADA_JEFE` en `functions/src/hitIt.ts`.
 */

export const NIVEL_MAXIMO = 100;
export const CADA_JEFE = 5;
/** Por donde entra el cuchillo: abajo. */
export const ENTRADA = Math.PI / 2;
/** Lo que tarda el cuchillo en llegar al blanco, en segundos. */
export const VUELO = 0.1;
/**
 * Lo mínimo entre un lanzamiento y el siguiente (entrenador, 2026-12-10: se puede tirar muy
 * seguido, y si se tira demasiado pegado los cuchillos chocan, que es parte de la dificultad). Solo
 * evita que un mismo toque cuente dos veces.
 */
export const ENFRIAMIENTO = 0.16;
/** Qué tan cerca (en radianes) puede quedar un cuchillo de otro, o de un obstáculo, sin chocar. */
export const SEP_CUCHILLO = 0.22;
export const SEP_OBSTACULO = 0.26;
export const TAU = Math.PI * 2;

export type Patron = "constante" | "ola" | "sentido" | "frenazo" | "tictac";

export interface Nivel {
  n: number;
  /** Número de jefe (1 a 20), o 0 si es un nivel normal. */
  jefe: number;
  /** La clave del dibujo del blanco (`ui/hitItEscena.ts`). */
  blanco: string;
  /** Nombre del jefe, o "" si es un nivel normal. */
  nombre: string;
  /** Cuántos cuchillos hay que lanzar. */
  cuchillos: number;
  /** Cuchillos ya clavados al empezar (ángulos relativos). */
  previos: number[];
  /** Obstáculos clavados (ángulos relativos): chocar con ellos pierde el intento. */
  obstaculos: number[];
  patron: Patron;
  /** Velocidad base de giro en rad/s. */
  base: number;
  /** Radio del blanco en unidades del tablero. */
  radio: number;
}

/** Los blancos de los niveles normales, en orden. */
/** Un solo blanco para todos los niveles normales (entrenador, 2026-12-10); los jefes traen el suyo. */
export const BLANCOS_NORMALES = ["tronco"] as const;

/** Los 20 jefes: su blanco, su nombre y cómo se mueve. */
export const JEFES: readonly { blanco: string; nombre: string; patron: Patron; vel: number; obst: number }[] = [
  { blanco: "manzana", nombre: "Manzana", patron: "constante", vel: 1.0, obst: 0 },
  { blanco: "diana", nombre: "Diana", patron: "ola", vel: 1.0, obst: 1 },
  { blanco: "sandia", nombre: "Sandía", patron: "constante", vel: 1.1, obst: 3 },
  { blanco: "zombie", nombre: "Zombie", patron: "sentido", vel: 1.0, obst: 2 },
  { blanco: "pizza", nombre: "Pizza", patron: "constante", vel: 1.35, obst: 2 },
  { blanco: "galleta", nombre: "Galleta", patron: "frenazo", vel: 1.2, obst: 2 },
  { blanco: "reloj", nombre: "Reloj", patron: "tictac", vel: 1.1, obst: 2 },
  { blanco: "calabaza", nombre: "Calabaza", patron: "ola", vel: 1.2, obst: 3 },
  { blanco: "planeta", nombre: "Planeta", patron: "sentido", vel: 1.3, obst: 3 },
  { blanco: "ojo", nombre: "Ojo gigante", patron: "sentido", vel: 1.45, obst: 3 },
  // Del 11 al 20 (entrenador, 2026-12-10: el juego pasó a 100 niveles).
  { blanco: "naranja", nombre: "Naranja", patron: "ola", vel: 1.0, obst: 3 },
  { blanco: "dona", nombre: "Dona", patron: "frenazo", vel: 1.0, obst: 3 },
  { blanco: "balon", nombre: "Balón", patron: "sentido", vel: 1.05, obst: 3 },
  { blanco: "queso", nombre: "Queso", patron: "ola", vel: 1.1, obst: 3 },
  { blanco: "tomate", nombre: "Tomate", patron: "tictac", vel: 1.1, obst: 3 },
  { blanco: "limon", nombre: "Limón", patron: "frenazo", vel: 1.15, obst: 3 },
  { blanco: "pomelo", nombre: "Pomelo", patron: "sentido", vel: 1.15, obst: 3 },
  { blanco: "futbol", nombre: "Fútbol", patron: "ola", vel: 1.1, obst: 3 },
  { blanco: "vinilo", nombre: "Vinilo", patron: "ola", vel: 1.0, obst: 3 },
  { blanco: "sol", nombre: "Sol", patron: "sentido", vel: 1.05, obst: 3 },
];

export const esJefe = (n: number): boolean => n >= CADA_JEFE && n % CADA_JEFE === 0;

/** Un decimal estable a partir de un entero (para repartir ángulos siempre igual en cada nivel). */
function azarFijo(n: number, k: number): number {
  let h = Math.imul(n * 7919 + k * 104729 + 12345, 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h & 0xffff) / 0x10000;
}

/**
 * La definición de un nivel (1 a 100). Sube con el número: más cuchillos por lanzar, más ya
 * clavados, obstáculos desde el 3, giro más rápido, y cambios de velocidad y de sentido.
 */
export function nivelDe(nivelPedido: number): Nivel {
  const n = Math.min(NIVEL_MAXIMO, Math.max(1, Math.floor(nivelPedido)));
  const jefe = esJefe(n) ? n / CADA_JEFE : 0;
  const j = jefe ? JEFES[jefe - 1]! : null;
  // Del 51 al 100 la velocidad crece más despacio, y del 76 en adelante se suma un cuchillo y un obstáculo más.
  const tarde = n > 75;
  const cuchillosBase = Math.min(tarde ? 10 : 9, 6 + Math.floor((n - 1) / 9));
  const cuchillos = jefe ? Math.min(10, cuchillosBase + 3) : cuchillosBase;
  const nPrevios = n === 1 ? 0 : Math.min(3, 1 + Math.floor((n - 1) / 15));
  const nObst = j ? j.obst : n < 3 ? 0 : Math.min(tarde ? 3 : 2, 1 + Math.floor((n - 3) / 20));
  const ritmo = n <= 50 ? n * 0.03 : 1.5 + (n - 50) * 0.012;
  const base = j ? j.vel * (0.9 + ritmo) : 1.4 + ritmo;
  let patron: Patron;
  if (j) patron = j.patron;
  else if (n === 1) patron = "constante";
  else if (n % 4 === 0) patron = "sentido";
  else if (n % 4 === 2 && n >= 6) patron = "frenazo";
  else patron = "ola";
  // Los lugares de lo clavado: se reparten parejo y se mueven un poco con el número de nivel.
  const lugares = nPrevios + nObst;
  const inicio = azarFijo(n, 1) * TAU;
  const rel: number[] = [];
  for (let i = 0; i < lugares; i++) rel.push((inicio + (i * TAU) / Math.max(1, lugares) + (azarFijo(n, i + 2) - 0.5) * 0.35) % TAU);
  // Los obstáculos van en lugares alternados entre los cuchillos.
  const obstaculos: number[] = [];
  const previos: number[] = [];
  rel.forEach((a, i) => { if (nObst > 0 && i % Math.max(1, Math.floor(lugares / nObst)) === 1 && obstaculos.length < nObst) obstaculos.push(a); else previos.push(a); });
  while (obstaculos.length < nObst && previos.length > 0) obstaculos.push(previos.pop()!);
  return {
    n, jefe, blanco: j ? j.blanco : BLANCOS_NORMALES[(n - 1) % BLANCOS_NORMALES.length]!, nombre: j ? j.nombre : "",
    cuchillos, previos, obstaculos, patron, base, radio: jefe ? 52 : 49,
  };
}

/** La velocidad de giro (rad/s, con signo) del nivel en el instante `t` (segundos). */
export function velocidad(nv: Pick<Nivel, "patron" | "base">, t: number): number {
  switch (nv.patron) {
    case "constante": return nv.base;
    case "ola": return nv.base * (1 + 0.45 * Math.sin(t * 0.9));
    case "sentido": return nv.base * (Math.sin(t * 0.6) >= 0 ? 1 : -1) * (1 + 0.25 * Math.sin(t * 1.7));
    case "frenazo": return nv.base * Math.max(0.12, 1.5 * Math.sin(t * 1.1)) ;
    case "tictac": return nv.base * (Math.sin(t * 4) > 0 ? 1.7 : 0.4);
  }
}

/** La distancia angular más corta entre dos ángulos (0 a PI). */
export function distanciaAngular(a: number, b: number): number {
  let d = Math.abs(((a - b) % TAU + TAU) % TAU);
  if (d > Math.PI) d = TAU - d;
  return d;
}

/** ¿Un cuchillo que entra en `rel` choca con lo que ya hay? */
export function choca(rel: number, cuchillos: readonly number[], obstaculos: readonly number[]): boolean {
  return cuchillos.some((c) => distanciaAngular(c, rel) < SEP_CUCHILLO) || obstaculos.some((o) => distanciaAngular(o, rel) < SEP_OBSTACULO);
}

export type Estado = "jugando" | "superado" | "choque";
export type Evento = "clavado" | "choque" | "superado";

export interface Partida {
  nivel: Nivel;
  estado: Estado;
  /** Segundos desde que empezó el nivel. */
  t: number;
  /** El giro actual del blanco. */
  rot: number;
  /** Lo clavado, ángulos relativos (incluye los del inicio). */
  clavados: number[];
  /** Cuántos cuchillos faltan por lanzar (sin contar los que van en el aire). */
  porLanzar: number;
  /** Los cuchillos en el aire: cuántos segundos lleva cada uno, del más viejo al más nuevo. */
  vuelos: number[];
  /** Segundos desde el último lanzamiento. */
  desdeLanzar: number;
  /** El ángulo relativo del cuchillo que chocó, para dibujarlo. */
  choqueEn: number | null;
}

export function nuevaPartida(nivel: number): Partida {
  const nv = nivelDe(nivel);
  return { nivel: nv, estado: "jugando", t: 0, rot: 0, clavados: [...nv.previos], porLanzar: nv.cuchillos, vuelos: [], desdeLanzar: ENFRIAMIENTO, choqueEn: null };
}

/** Un toque: lanza el cuchillo si se puede (puede haber varios en el aire). Devuelve si salió. */
export function lanzar(p: Partida): boolean {
  if (p.estado !== "jugando" || p.porLanzar <= 0 || p.desdeLanzar < ENFRIAMIENTO) return false;
  p.vuelos.push(0);
  p.porLanzar--;
  p.desdeLanzar = 0;
  return true;
}

/** Avanza `dt` segundos. Devuelve lo que pasó en este paso (el último de los que llegaron). */
export function avanzar(p: Partida, dt: number): Evento | null {
  if (p.estado !== "jugando") return null;
  const paso = Math.min(dt, 0.05);
  p.t += paso;
  p.desdeLanzar += paso;
  p.rot += velocidad(p.nivel, p.t) * paso;
  let evento: Evento | null = null;
  for (let i = 0; i < p.vuelos.length; i++) p.vuelos[i]! += paso;
  // Llegan en el orden en que salieron; cada uno se clava (o choca) donde está el blanco al llegar.
  while (p.vuelos.length > 0 && p.vuelos[0]! >= VUELO) {
    p.vuelos.shift();
    const rel = ((ENTRADA - p.rot) % TAU + TAU) % TAU;
    if (choca(rel, p.clavados, p.nivel.obstaculos)) {
      p.estado = "choque";
      p.choqueEn = rel;
      p.vuelos = [];
      return "choque";
    }
    p.clavados.push(rel);
    evento = "clavado";
    if (p.porLanzar === 0 && p.vuelos.length === 0) { p.estado = "superado"; return "superado"; }
  }
  return evento;
}

/** El nivel con el que arranca quien ya pasó `mejor`: el siguiente, sin pasar del último. */
export function nivelDeInicio(mejor: number): number {
  const m = Number.isFinite(mejor) ? Math.floor(mejor) : 0;
  return Math.min(NIVEL_MAXIMO, Math.max(1, m + 1));
}
