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
  | { pose: "duerme" | "reposo" | "festeja" | "caricia" | "juega" | "grune" | "persigue" | "rasca" | "estira" | "sienta" | "sacude" | "caza" | "panza" | "rueda"; dur: number }
  | { ir: "otraEsquina" | "orilla" | "corre" | "olfatea" };

/** Cuánto duerme de un jalón, en segundos: la mayor parte del tiempo. */
export const sueno = (azar: () => number = Math.random): number => 90 + azar() * 90;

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

/** La esquina libre más cercana a `p` (a donde corre al soltarla). Si todas están apartadas, la más cercana. */
export function esquinaCercana(p: Punto, esq: Punto[], ocupadas: Punto[]): Punto {
  const d = (e: Punto): number => Math.hypot(e.x - p.x, e.y - p.y);
  const libres = esq.filter((e) => !ocupadas.some((o) => Math.hypot(o.x - e.x, o.y - e.y) < 12));
  return (libres.length ? libres : esq).reduce((m, e) => (d(e) < d(m) ? e : m));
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
 * Las cosas que hace una mascota despierta (entrenador, 2026-12-14: "todas en porcentajes iguales"),
 * cada una con su duración. Todas con la misma probabilidad, tanto al despertar sola como al
 * tocarla. Algunas son de una especie: tirarse panza arriba, de los gatos;
 * rodar por el piso, de los perros.
 */
export type Especie = "perro" | "gato";
export const ACTIVIDADES_COMUNES = ["festeja", "caricia", "juega", "corre", "grune", "orilla", "persigue", "rasca", "estira", "olfatea", "sienta", "sacude", "caza"] as const;
export const actividadesDe = (especie: Especie): readonly string[] => [...ACTIVIDADES_COMUNES, ...(especie === "gato" ? ["panza"] : ["rueda"])];
/** Jugar con su juguete (o ratón) y cazar una mariposa son persecuciones por la pantalla (ver `rutaDePersecucion`). */
export function actividad(id: string, azar: () => number = Math.random): Paso {
  const dur = (min: number, max: number): number => min + azar() * (max - min);
  switch (id) {
    case "festeja": return { pose: "festeja", dur: dur(3, 5) };
    case "caricia": return { pose: "caricia", dur: dur(2.5, 4) };
    case "juega": return { pose: "juega", dur: dur(20, 40) };
    case "corre": return { ir: "corre" };
    case "grune": return { pose: "grune", dur: dur(3, 4) };
    case "persigue": return { pose: "persigue", dur: dur(6, 10) };
    case "rasca": return { pose: "rasca", dur: dur(4, 6) };
    case "estira": return { pose: "estira", dur: dur(4, 5) };
    case "olfatea": return { ir: "olfatea" };
    case "sienta": return { pose: "sienta", dur: dur(8, 14) };
    case "sacude": return { pose: "sacude", dur: dur(2.5, 3.5) };
    case "caza": return { pose: "caza", dur: dur(15, 25) };
    case "panza": return { pose: "panza", dur: dur(10, 15) };
    case "rueda": return { pose: "rueda", dur: dur(8, 12) };
    default: return { ir: "orilla" };
  }
}
/** Una actividad al azar (probabilidad pareja entre las de su especie), distinta de la anterior `previa` si se da. */
export function actividadAlAzar(azar: () => number = Math.random, previa = -1, especie: Especie = "perro"): { paso: Paso; indice: number } {
  const lista = actividadesDe(especie);
  let i = Math.min(lista.length - 1, Math.floor(azar() * lista.length));
  if (i === previa) i = (i + 1) % lista.length;
  return { paso: actividad(lista[i]!, azar), indice: i };
}

/** Los puntos por los que pasa al correr: cuatro o cinco de las esquinas (en la franja de abajo o en las esquinas). */
export function puntosDeCarrera(w: number, h: number, abajo: number, azar: () => number = Math.random): Punto[] {
  const esq = esquinas(w, h, abajo);
  const r: Punto[] = [];
  let previo = -1;
  const n = 4 + Math.floor(azar() * 2);
  while (r.length < n) {
    let i = Math.min(esq.length - 1, Math.floor(azar() * esq.length));
    if (i === previo) i = (i + 1) % esq.length;
    r.push(esq[i]!); previo = i;
  }
  return r;
}

/** Al despertar sola: se despereza, hace una o dos cosas al azar, se va a otra esquina y se duerme. */
export function rutinaAlDespertar(azar: () => number = Math.random, especie: Especie = "perro"): Paso[] {
  const extra: Paso[] = [];
  let previa = -1;
  const n = 1 + Math.floor(azar() * 2);
  while (extra.length < n) {
    const { paso, indice } = actividadAlAzar(azar, previa, especie);
    extra.push(paso); previa = indice;
  }
  return [{ pose: "reposo", dur: 2.5 }, ...extra, { ir: "otraEsquina" }, { pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: sueno(azar) }];
}

/** Al tocarla: hace una cosa al azar (con la misma probabilidad que al despertar), camina a otra esquina y se vuelve a dormir. */
export function rutinaAlTocar(azar: () => number = Math.random, especie: Especie = "perro"): Paso[] {
  return [actividadAlAzar(azar, -1, especie).paso, { ir: "otraEsquina" }, { pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: sueno(azar) }];
}

/** Al festejar algo (una serie, por ejemplo): festeja ahí mismo y se vuelve a dormir. */
export function rutinaAlFestejar(azar: () => number = Math.random): Paso[] {
  return [{ pose: "festeja", dur: 2.2 }, { pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: sueno(azar) }];
}


/** Cuánto mide un recorrido que parte de `inicio` y pasa por los puntos de `ruta`, en px. */
export function longitudRuta(inicio: Punto, ruta: Punto[]): number {
  let t = 0, a = inicio;
  for (const b of ruta) { t += Math.hypot(b.x - a.x, b.y - a.y); a = b; }
  return t;
}

/**
 * El punto a `s` px del inicio del recorrido, y hacia dónde mira ahí (ángulo como el de caminar:
 * `atan2(dx, dy)`). Más allá del final se queda en el último punto.
 */
export function puntoEnRuta(inicio: Punto, ruta: Punto[], s: number): { p: Punto; rumbo: number } {
  let a = inicio, resto = Math.max(0, s), rumbo = 0;
  for (const b of ruta) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 1e-6) rumbo = Math.atan2(dx, dy);
    if (resto <= d && d > 1e-6) return { p: { x: a.x + (dx / d) * resto, y: a.y + (dy / d) * resto }, rumbo };
    resto -= d; a = b;
  }
  return { p: { ...a }, rumbo };
}

/**
 * El recorrido de una persecución (entrenador, 2026-12-14: "que se mueva por la pantalla"): de esquina
 * en esquina, siempre por las orillas (con `camino`), hasta medir al menos `largo` px. El juguete,
 * el ratón o la mariposa lo recorren y la mascota los persigue.
 */
export function rutaDePersecucion(inicio: Punto, w: number, h: number, abajo: number, largo: number, azar: () => number = Math.random): Punto[] {
  const esq = esquinas(w, h, abajo);
  const ruta: Punto[] = [];
  let actual = inicio, previa = -1;
  for (let i = 0; i < 14 && longitudRuta(inicio, ruta) < largo; i++) {
    let k = Math.min(esq.length - 1, Math.floor(azar() * esq.length));
    if (k === previa) k = (k + 1) % esq.length;
    const destino = esq[k]!;
    // No se va a la esquina en la que ya está.
    if (Math.hypot(destino.x - actual.x, destino.y - actual.y) < 40) { previa = k; continue; }
    ruta.push(...camino(actual, destino, w, abajo));
    actual = destino; previa = k;
  }
  return ruta.length ? ruta : [esq[0]!];
}
