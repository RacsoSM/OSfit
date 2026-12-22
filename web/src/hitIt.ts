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

import { BANCOS_JEFES, JEFES, bancoDeNivel, type Distribucion, type Patron } from "./hitItJefes";
export { BANCOS_JEFES, JEFES, bancoDeNivel };
export type { Patron };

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
/** Qué tan cerca (en radianes) puede quedar un cuchillo de otro, o de un obstáculo, sin chocar: lo justo para que las guardas (13 de ancho, a unos 71 del centro) apenas se toquen (entrenador, 2026-12-11). */
export const SEP_CUCHILLO = 0.19;
export const SEP_OBSTACULO = 0.21;
export const TAU = Math.PI * 2;


export interface Nivel {
  n: number;
  /** Número de jefe (1 a 20), o 0 si es un nivel normal. */
  jefe: number;
  /** La clave del dibujo del blanco (`ui/hitItEscena.ts`). */
  blanco: string;
  /** El id del jefe (`hitItJefes.ts`), o "" si es un nivel normal. */
  jefeId: string;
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

export const esJefe = (n: number): boolean => n >= CADA_JEFE && n % CADA_JEFE === 0;

/** Un decimal estable a partir de un entero (para repartir ángulos siempre igual en cada nivel). */
function azarFijo(n: number, k: number): number {
  let h = Math.imul(n * 7919 + k * 104729 + 12345, 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h & 0xffff) / 0x10000;
}

/** Los ángulos de lo que viene clavado al empezar el nivel, según cómo se reparte. */
function lugaresDe(n: number, total: number, dist: Distribucion, inicio: number): number[] {
  const paso = 0.36;
  const r: number[] = [];
  for (let i = 0; i < total; i++) {
    let a: number;
    if (dist === "grupo") a = inicio + i * paso;
    else if (dist === "opuestos") { const m = Math.ceil(total / 2); a = i < m ? inicio + i * paso : inicio + Math.PI + (i - m) * paso; }
    else if (dist === "trio") a = inicio + ((i % 3) * TAU) / 3 + Math.floor(i / 3) * paso;
    else a = inicio + (i * TAU) / Math.max(1, total) + (azarFijo(n, i + 2) - 0.5) * 0.35;
    r.push(((a % TAU) + TAU) % TAU);
  }
  return r;
}

/**
 * La definición de un nivel (1 a 100). Sube con el número: más cuchillos por lanzar, más ya
 * clavados, obstáculos desde el 3, giro más rápido, y cambios de velocidad y de sentido.
 */
export function nivelDe(nivelPedido: number, eleccion?: number): Nivel {
  const n = Math.min(NIVEL_MAXIMO, Math.max(1, Math.floor(nivelPedido)));
  const jefe = esJefe(n) ? n / CADA_JEFE : 0;
  const banco = BANCOS_JEFES[bancoDeNivel(n)]!;
  const j = jefe ? banco[eleccion === undefined ? Math.floor(azarFijo(n, 99) * banco.length) : ((Math.floor(eleccion) % banco.length) + banco.length) % banco.length]! : null;
  // Del 51 al 100 la velocidad crece más despacio, y del 76 en adelante se suma un cuchillo y un obstáculo más.
  const tarde = n > 75;
  const cuchillosBase = Math.min(tarde ? 10 : 9, 6 + Math.floor((n - 1) / 9));
  const cuchillos = j ? (j.llena ? Math.min(11, cuchillosBase + 4) : Math.min(10, cuchillosBase + 3)) : cuchillosBase;
  // Dificultad (entrenador, 2026-12-11: el 26 era el tope con todo el esfuerzo): hasta el 50 sube
  // suave; del 51 al 100 se complica bastante más, sobre todo con los jefes.
  // Cuántos cuchillos y obstáculos van clavados: como al inicio (entrenador, 2026-12-11: las
  // cantidades se quedan; lo difícil eran los patrones de giro después del nivel 25).
  const nPrevios = n === 1 ? 0 : Math.min(3, 1 + Math.floor((n - 1) / 15));
  const nObst = j ? j.obst : n < 3 ? 0 : Math.min(tarde ? 3 : 2, 1 + Math.floor((n - 3) / 20));
  const ritmo = n <= 50 ? n * 0.015 : 0.75 + (n - 50) * 0.035;
  // Los jefes hasta el 50 quedan como al principio (entrenador, 2026-12-11: estaban bien); del 51 en adelante pegan más fuerte.
  const base = j ? (n <= 50 ? j.vel * (0.9 + n * 0.03) : j.vel * (0.9 + ritmo) * 1.1) : 1.4 + ritmo;
  // En los niveles normales del 25 al 50 los patrones bruscos (frenazo, vaivén de sentido) se
  // suavizan a una ola; los jefes conservan los suyos.
  const suave = n >= 25 && n <= 50;
  let patron: Patron;
  if (j) patron = j.patron;
  else if (n === 1) patron = "constante";
  else if (n % 4 === 0 && n >= 12) patron = suave ? "ola" : "sentido";
  else if (n % 4 === 2 && n >= (n <= 50 ? 22 : 6)) patron = suave ? "ola" : "frenazo";
  else patron = "ola";
  const lugares = nPrevios + nObst;
  const inicio = azarFijo(n, 1) * TAU;
  const rel = lugaresDe(n, lugares, j ? j.distribucion : "parejo", inicio);
  // Los obstáculos van en lugares alternados entre los cuchillos.
  const obstaculos: number[] = [];
  const previos: number[] = [];
  rel.forEach((a, i) => { if (nObst > 0 && i % Math.max(1, Math.floor(lugares / nObst)) === 1 && obstaculos.length < nObst) obstaculos.push(a); else previos.push(a); });
  while (obstaculos.length < nObst && previos.length > 0) obstaculos.push(previos.pop()!);
  return {
    n, jefe, jefeId: j ? j.id : "", blanco: j ? j.id : BLANCOS_NORMALES[(n - 1) % BLANCOS_NORMALES.length]!, nombre: j ? j.nombre : "",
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

/** Cuánto antes (segundos) de un cambio brusco de giro se avisa en pantalla. */
export const VENTANA_AVISO = 0.5;

/**
 * Aviso de un cambio brusco de giro (entrenador, 2026-12-11): de 0 a 1, sube hasta que llega el
 * cambio y vale 0 si no viene ninguno en los próximos `VENTANA_AVISO` segundos. Cambios que avisan:
 * el giro que se invierte ("sentido") y el frenazo en seco ("frenazo").
 */
export function avisoCambio(nv: Pick<Nivel, "patron">, t: number): number {
  let w: number, fase0 = 0; // el cambio ocurre cuando w * t = fase0 + k * periodo
  let periodo: number;
  if (nv.patron === "sentido") { w = 0.6; periodo = Math.PI; }
  else if (nv.patron === "frenazo") { w = 1.1; periodo = TAU; fase0 = Math.PI; } // el frenazo en seco
  else return 0;
  const x = w * t;
  const falta = ((((fase0 - x) % periodo) + periodo) % periodo) / w; // segundos al próximo cambio
  if (t < 0.01 || falta > VENTANA_AVISO) return 0;
  return 1 - falta / VENTANA_AVISO;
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
  /** Moneda o vida extra pegada al borde del blanco: se obtiene al clavar un cuchillo sobre ella. */
  premio?: { tipo: "moneda" | "vida"; ang: number; recogido: boolean };
}

/** Qué tan cerca (en radianes) tiene que caer el cuchillo para llevarse el premio del borde. */
export const TOLERANCIA_PREMIO = 0.2;

/**
 * Pega un premio (moneda o vida extra) en el borde del blanco, en el lugar más libre: lo más
 * lejos posible de lo clavado y de los obstáculos. No bloquea nada: es solo un objetivo.
 */
export function ponerPremio(p: Partida, tipo: "moneda" | "vida"): void {
  const ocupados = [...p.clavados, ...p.nivel.obstaculos];
  let mejor = 0, mejorD = -1;
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    const d = ocupados.length === 0 ? Math.PI : Math.min(...ocupados.map((o) => distanciaAngular(o, a)));
    if (d > mejorD) { mejorD = d; mejor = a; }
  }
  p.premio = { tipo, ang: mejor, recogido: false };
}

export function nuevaPartida(nivel: number, eleccion?: number): Partida {
  const nv = nivelDe(nivel, eleccion);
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

/** Revivir tras un choque (con una vida): el mismo nivel sigue como estaba y el cuchillo que chocó se devuelve. */
export function revivir(p: Partida): void {
  if (p.estado !== "choque") return;
  p.estado = "jugando"; p.choqueEn = null; p.vuelos = [];
  p.porLanzar += 1; p.desdeLanzar = ENFRIAMIENTO;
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
    if (p.premio && !p.premio.recogido && distanciaAngular(rel, p.premio.ang) < TOLERANCIA_PREMIO) p.premio.recogido = true;
    evento = "clavado";
    if (p.porLanzar === 0 && p.vuelos.length === 0) { p.estado = "superado"; return "superado"; }
  }
  return evento;
}

/**
 * Cuántos cuchillos hay que clavar en el nivel `n` (en uno de jefe, el mínimo o el máximo según
 * el jefe que salga). La puntuación son los cuchillos clavados en un intento (entrenador,
 * 2026-12-11). GEMELO: `cuchillosDeNivel` en `functions/src/hitIt.ts`.
 */
export function cuchillosDeNivel(n: number, maximo = false): number {
  const base = Math.min(n > 75 ? 10 : 9, 6 + Math.floor((n - 1) / 9));
  if (!esJefe(n)) return base;
  return maximo ? Math.min(11, base + 4) : Math.min(10, base + 3);
}

/** Los cuchillos de los primeros `nivel` niveles (con el mínimo en los jefes). */
export function cuchillosHasta(nivel: number): number {
  let t = 0;
  for (let n = 1; n <= Math.min(NIVEL_MAXIMO, Math.floor(nivel)); n++) t += cuchillosDeNivel(n);
  return t;
}

/**
 * Si un intento vale la pena mandarlo: si supera lo que el servidor tiene en el récord de siempre,
 * en el nivel más alto o en la mejor marca de esta semana (la tabla semanal guarda esa última aunque
 * el récord sea más alto).
 */
export function mejoraAlgo(
  intento: { cuchillos: number; nivel: number },
  confirmado: { mejor: number; nivel: number; semana: number }
): boolean {
  return intento.cuchillos > confirmado.mejor || intento.nivel > confirmado.nivel || intento.cuchillos > confirmado.semana;
}

/** El nivel en el que iba (y se quedó) quien clavó `cuchillos`: el primero que aún no completaba. */
export function nivelDeCuchillos(cuchillos: number): number {
  for (let n = 1; n <= NIVEL_MAXIMO; n++) if (cuchillos < cuchillosHasta(n)) return n;
  return NIVEL_MAXIMO;
}

/** El nivel con el que arranca quien ya pasó `mejor`: el siguiente, sin pasar del último. */
export function nivelDeInicio(mejor: number): number {
  const m = Number.isFinite(mejor) ? Math.floor(mejor) : 0;
  return Math.min(NIVEL_MAXIMO, Math.max(1, m + 1));
}
