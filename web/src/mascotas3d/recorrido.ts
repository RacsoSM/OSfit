/**
 * Por dónde anda la mascota que acompaña (`acompanante.ts`), sin nada de three.js para poder
 * probarlo: las orillas de la pantalla y el camino de un punto a otro sin cruzar por en medio.
 */
export interface Punto { x: number; y: number }

/** Qué tan pegada a la orilla va (px del borde al centro de la mascota). */
export const ORILLA = 34;

/**
 * Las orillas por donde anda, según el tamaño de la pantalla (entrenador, 2026-12-06: "que cuando
 * camine siempre sea pegado a los bordes"): sube y baja pegada a la orilla izquierda o a la
 * derecha, y cruza pegada a la barra de abajo. Desde `arriba` (para no tapar el título).
 */
export function zonas(w: number, h: number, abajo: number): { arriba: number; abajo: number; izq: number; der: number } {
  return { arriba: Math.min(h * 0.28, 170), abajo, izq: ORILLA, der: w - ORILLA };
}

/** De qué lado de la pantalla está un punto: -1 izquierda, 1 derecha, 0 en medio. */
const ladoDe = (p: Punto, w: number): -1 | 0 | 1 => (p.x < w * 0.3 ? -1 : p.x > w * 0.7 ? 1 : 0);

/**
 * El camino de `a` a `b` sin pasar por en medio: si no están en la misma orilla de un lado, baja
 * a la franja de abajo, cruza y sube.
 */
export function camino(a: Punto, b: Punto, w: number, abajo: number): Punto[] {
  const la = ladoDe(a, w), lb = ladoDe(b, w);
  if (la !== 0 && la === lb) return [b];
  const r: Punto[] = [];
  if (a.y < abajo - 4) r.push({ x: a.x, y: abajo });
  if (Math.abs(a.x - b.x) > 2) r.push({ x: b.x, y: abajo });
  if (b.y < abajo - 4) r.push(b);
  return r.length ? r : [b];
}


/**
 * Lo que hace la mascota, paso por paso (entrenador, 2026-12-06: "que la mayor parte del tiempo se
 * la pase dormido en alguna esquina, y que si lo tocas se levante y camine un poco hacia otra
 * esquina y se vuelva a dormir, luego cada equis tiempo alternar entre las distintas animaciones").
 * Un paso es una pose por un rato o caminar a algún lado; a dónde exactamente se decide al momento
 * (la pantalla puede cambiar de tamaño).
 */
export type Paso =
  | { pose: "duerme" | "reposo" | "festeja" | "caricia" | "juega" | "grune"; dur: number }
  | { ir: "otraEsquina" | "orilla" | "corre" };

/** Cuánto duerme de un jalón, en segundos: la mayor parte del tiempo. */
export const sueno = (azar: () => number = Math.random): number => 70 + azar() * 90;

/** Las cuatro esquinas de su recorrido: las dos de abajo (sobre la barra) y lo alto de cada orilla. */
export function esquinas(w: number, h: number, abajo: number): Punto[] {
  const z = zonas(w, h, abajo);
  return [{ x: z.izq, y: abajo }, { x: z.der, y: abajo }, { x: z.izq, y: z.arriba }, { x: z.der, y: z.arriba }];
}

/** Una esquina distinta de la más cercana a `p`. */
export function otraEsquina(p: Punto, esq: Punto[], azar: () => number = Math.random): Punto {
  const cerca = esq.reduce((m, e) => (Math.hypot(e.x - p.x, e.y - p.y) < Math.hypot(m.x - p.x, m.y - p.y) ? e : m), esq[0]!);
  const otras = esq.filter((e) => e !== cerca);
  return otras[Math.min(otras.length - 1, Math.floor(azar() * otras.length))]!;
}

/**
 * Con varias mascotas (la manada, entrenador 2026-12-06): una esquina distinta de la más cercana
 * y que no haya apartado otra mascota (`ocupadas`, a dónde van o donde duermen las demás). Si no
 * queda ninguna libre, cualquier otra.
 */
export function esquinaLibre(p: Punto, esq: Punto[], ocupadas: Punto[], azar: () => number = Math.random): Punto {
  const cerca = esq.reduce((m, e) => (Math.hypot(e.x - p.x, e.y - p.y) < Math.hypot(m.x - p.x, m.y - p.y) ? e : m), esq[0]!);
  const libres = esq.filter((e) => e !== cerca && !ocupadas.some((o) => Math.hypot(o.x - e.x, o.y - e.y) < 12));
  return libres.length ? libres[Math.min(libres.length - 1, Math.floor(azar() * libres.length))]! : otraEsquina(p, esq, azar);
}

/**
 * Las cosas que hace una mascota despierta (entrenador, 2026-12-14: "todas en porcentajes iguales"):
 * festejar, recibir caricias, jugar con su juguete, correr, gruñir y pasear por la orilla. Todas
 * con la misma probabilidad, tanto al despertar sola como al tocarla.
 */
export const ACTIVIDADES = 6;
export function actividad(i: number, azar: () => number = Math.random): Paso {
  switch (i) {
    case 0: return { pose: "festeja", dur: 2.2 };
    case 1: return { pose: "caricia", dur: 2 };
    case 2: return { pose: "juega", dur: 6 + azar() * 2 };
    case 3: return { ir: "corre" };
    case 4: return { pose: "grune", dur: 3 };
    default: return { ir: "orilla" };
  }
}
/** Una actividad al azar (índice parejo entre las seis), distinta de la anterior `previa` si se da. */
export function actividadAlAzar(azar: () => number = Math.random, previa = -1): { paso: Paso; indice: number } {
  let i = Math.min(ACTIVIDADES - 1, Math.floor(azar() * ACTIVIDADES));
  if (i === previa) i = (i + 1) % ACTIVIDADES;
  return { paso: actividad(i, azar), indice: i };
}

/** Los puntos por los que pasa al correr: tres de las orillas (en la franja de abajo o en las esquinas). */
export function puntosDeCarrera(w: number, h: number, abajo: number, azar: () => number = Math.random): Punto[] {
  const esq = esquinas(w, h, abajo);
  const r: Punto[] = [];
  let previo = -1;
  while (r.length < 3) {
    let i = Math.min(esq.length - 1, Math.floor(azar() * esq.length));
    if (i === previo) i = (i + 1) % esq.length;
    r.push(esq[i]!); previo = i;
  }
  return r;
}

/** Al despertar sola: se despereza, hace una o dos cosas al azar, se va a otra esquina y se duerme. */
export function rutinaAlDespertar(azar: () => number = Math.random): Paso[] {
  const extra: Paso[] = [];
  let previa = -1;
  const n = 1 + Math.floor(azar() * 2);
  while (extra.length < n) {
    const { paso, indice } = actividadAlAzar(azar, previa);
    extra.push(paso); previa = indice;
  }
  return [{ pose: "reposo", dur: 2.5 }, ...extra, { ir: "otraEsquina" }, { pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: sueno(azar) }];
}

/** Al tocarla: hace una cosa al azar (con la misma probabilidad que al despertar), camina a otra esquina y se vuelve a dormir. */
export function rutinaAlTocar(azar: () => number = Math.random): Paso[] {
  return [actividadAlAzar(azar).paso, { ir: "otraEsquina" }, { pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: sueno(azar) }];
}

/** Al festejar algo (una serie, por ejemplo): festeja ahí mismo y se vuelve a dormir. */
export function rutinaAlFestejar(azar: () => number = Math.random): Paso[] {
  return [{ pose: "festeja", dur: 2.2 }, { pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: sueno(azar) }];
}
