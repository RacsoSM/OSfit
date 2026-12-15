/**
 * Convierte lo que la clienta dicto en un audio ("hice press banca, 60 kilos por 10, luego 65
 * por 8") en series: ejercicio del banco, peso, unidad y repeticiones.
 *
 * Es la parte sin IA del registro por voz. Recibe el texto que ya sacó Whisper, así que no sabe
 * nada de audio ni de WhatsApp, y no escribe en Firestore. Cuando algo no cuadra no adivina:
 * lo anota en `dudas` y quien la llama decide si pregunta a Haiku (`vozSeriesIA.ts`) o a la
 * clienta. Nada se guarda sin que la clienta confirme el resumen.
 */

export interface EjercicioBanco {
  id: string;
  nombre: string;
  alias?: string[];
}

export type Unidad = "kg" | "lb" | "barras";

export interface SerieDictada {
  peso: number;
  reps: number;
  unidad: Unidad;
}

export interface EjercicioDictado {
  ejercicioId: string;
  nombre: string;
  series: SerieDictada[];
}

export interface Interpretacion {
  ejercicios: EjercicioDictado[];
  dudas: string[];
}

// ---------------------------------------------------------------------------------------------
// Texto

const UNIDADES: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18,
  diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23, veinticuatro: 24,
  veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const DECENAS: Record<string, number> = {
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
};
const CENTENAS: Record<string, number> = {
  cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300,
  cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500,
};

/**
 * Minusculas, sin acentos ni puntuacion, y los numeros dichos con letra pasados a cifras.
 *
 * Whisper a veces escribe "siete barras por seis" y a veces "7 barras por 6" para el mismo audio,
 * así que todo lo que viene después trabaja solo con cifras. El punto se conserva únicamente
 * entre dígitos, porque es el decimal de "27.5".
 */
export function normalizar(texto: string): string {
  const limpio = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(?<!\d)\.|\.(?!\d)/g, " ")
    .replace(/[^a-z0-9. ]/g, " ");
  const palabras = limpio.split(/\s+/).filter(Boolean);
  const salida: string[] = [];
  for (let i = 0; i < palabras.length; ) {
    const leido = leerNumero(palabras, i);
    if (leido) {
      salida.push(String(leido.valor));
      i = leido.siguiente;
    } else {
      salida.push(palabras[i]);
      i++;
    }
  }
  // "27 punto 5", "27 y medio": se dicen así cuando el peso lleva medio kilo.
  return salida.join(" ")
    .replace(/(\d+) punto (\d)\b/g, "$1.$2")
    .replace(/(\d+) y medio\b/g, (_, n) => String(Number(n) + 0.5));
}

/** Un número escrito con letra desde la posición `i` ("ciento veinte", "treinta y cinco"). */
function leerNumero(p: string[], i: number): { valor: number; siguiente: number } | null {
  let valor = 0;
  let j = i;
  let leyo = false;
  if (p[j] in CENTENAS) {
    valor += CENTENAS[p[j]];
    j++;
    leyo = true;
  }
  if (p[j] in DECENAS) {
    valor += DECENAS[p[j]];
    j++;
    leyo = true;
    if (p[j] === "y" && p[j + 1] in UNIDADES && UNIDADES[p[j + 1]] < 10) {
      valor += UNIDADES[p[j + 1]];
      j += 2;
    }
  } else if (p[j] in UNIDADES) {
    // "un" y "una" solos son artículos ("una sentadilla"), no números.
    if (!leyo && (p[j] === "un" || p[j] === "una")) return null;
    valor += UNIDADES[p[j]];
    j++;
    leyo = true;
  }
  return leyo ? { valor, siguiente: j } : null;
}

// ---------------------------------------------------------------------------------------------
// Ejercicios

/** Por debajo de este parecido un pedazo de texto no se toma como nombre de ejercicio. */
const UMBRAL = 0.8;

function distancia(a: string, b: string): number {
  const fila = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = fila[0];
    fila[0] = i;
    for (let k = 1; k <= b.length; k++) {
      const arriba = fila[k];
      fila[k] = Math.min(fila[k] + 1, fila[k - 1] + 1, diagonal + (a[i - 1] === b[k - 1] ? 0 : 1));
      diagonal = arriba;
    }
  }
  return fila[b.length];
}

function parecido(a: string, b: string): number {
  if (!a || !b) return 0;
  return 1 - distancia(a, b) / Math.max(a.length, b.length);
}

interface Candidato {
  ejercicio: EjercicioBanco;
  parecido: number;
  palabras: number;
  delDia: boolean;
}

/**
 * El ejercicio del banco que mejor encaja en un tramo de palabras sin números.
 *
 * Compara cada nombre y apodo contra cada ventana del tramo con su mismo número de palabras,
 * porque el tramo trae ruido alrededor: "luego de eso hice una sentadilla búlgara hice con los
 * siguientes pesos". Se compara con la ventana del mismo largo y no con cualquier pedazo de
 * letras porque "hice extensión" se parece letra por letra a "hiperextensión".
 *
 * También se prueba el nombre sin una de sus palabras cortas ("en", "de", "con"), porque la
 * clienta se las come: "sentadilla Smith" por "sentadilla en Smith". Solo las cortas: quitar
 * "sentado" de "press militar sentado" lo confundiría con el press militar de pie.
 *
 * Los ejercicios de la rutina del día además se comparan contra el principio de su nombre:
 * una clienta dice "hip thrust en máquina" cuando su rutina dice "en máquina de discos", y si
 * ese es el que le toca hoy casi seguro es ese. Ver `gana` para cuándo pesa la rutina.
 */
function mejorEjercicio(tramo: string[], banco: EjercicioBanco[], delDia: Set<string>): Candidato | null {
  let mejor: Candidato | null = null;
  for (const ejercicio of banco) {
    const esDelDia = delDia.has(ejercicio.id);
    for (const nombre of [ejercicio.nombre, ...(ejercicio.alias ?? [])]) {
      const palabrasNombre = normalizar(nombre).split(" ");
      const formas = [palabrasNombre];
      palabrasNombre.forEach((palabra, k) => {
        if (palabra.length <= 3 && palabrasNombre.length >= 3) formas.push(palabrasNombre.filter((_, j) => j !== k));
      });
      if (esDelDia) for (let n = 1; n < palabrasNombre.length; n++) formas.push(palabrasNombre.slice(0, n));
      for (const forma of formas) {
        const objetivo = forma.join(" ");
        for (let i = 0; i + forma.length <= tramo.length; i++) {
          const puntaje = parecido(tramo.slice(i, i + forma.length).join(" "), objetivo);
          if (puntaje < UMBRAL) continue;
          const candidato = { ejercicio, parecido: puntaje, palabras: forma.length, delDia: esDelDia };
          if (!mejor || gana(candidato, mejor)) mejor = candidato;
        }
      }
    }
  }
  return mejor;
}

function gana(a: Candidato, b: Candidato): boolean {
  // Primero, cuánto del texto explica: parecido por palabras cubiertas. Así "press inclinado
  // con mancuernas" completo le gana al apodo "press inclinado" de la versión con barra.
  const coberturaA = a.parecido * a.palabras;
  const coberturaB = b.parecido * b.palabras;
  if (Math.abs(coberturaA - coberturaB) > 0.05) return coberturaA > coberturaB;
  // Solo cuando explican lo mismo decide la rutina de hoy. Si decidiera siempre, una rutina con
  // "press militar sentado" se quedaría con cualquier "press" que dijera la clienta.
  if (a.delDia !== b.delDia) return a.delDia;
  return a.parecido > b.parecido;
}

// ---------------------------------------------------------------------------------------------
// Series

const PALABRA_UNIDAD: Record<string, Unidad> = {
  kilos: "kg", kilo: "kg", kg: "kg", kgs: "kg",
  libras: "lb", libra: "lb", lb: "lb", lbs: "lb",
  barras: "barras", barra: "barras", barritas: "barras", barrita: "barras", placas: "barras", placa: "barras",
};

/** Límites para no guardar algo que casi seguro se entendió mal (600 kg, 300 repeticiones). */
const MAXIMO: Record<Unidad, number> = { kg: 500, lb: 1100, barras: 30 };
const MAX_REPS = 100;

const NUMERO = /^\d+(\.\d+)?$/;

/**
 * Las series de un ejercicio, a partir de lo que se dijo después de su nombre.
 *
 * La regla de fondo es emparejar los números en orden: peso, repeticiones, peso,
 * repeticiones. Cubre "60 por 10, luego 65 por 8", "15 kilos por cada pierna, 8 repeticiones"
 * y "con los mismos 15 hice 6" sin una regla para cada forma de decirlo. Antes se quitan los
 * números que no son series: "3 series" (que solo se usa para comprobar) y el peso que se
 * corrigió ("60 kilos, no, 75").
 */
function seriesDe(palabras: string[], dudas: string[], nombre: string): SerieDictada[] {
  const p = [...palabras];
  // "60 kilos no 75": se queda con lo último que dijo.
  for (let i = 0; i < p.length; i++) {
    if (p[i] !== "no") continue;
    const despues = p.slice(i + 1).findIndex((x) => NUMERO.test(x));
    let antes = i - 1;
    if (antes >= 0 && p[antes] in PALABRA_UNIDAD) antes--;
    if (despues === 0 && antes >= 0 && NUMERO.test(p[antes])) {
      p.splice(antes, i - antes + 1);
      i = antes - 1;
    }
  }

  const series: SerieDictada[] = [];
  let seriesDichas: number | null = null;
  const numeros: { valor: number; unidad: Unidad | null }[] = [];
  for (let i = 0; i < p.length; i++) {
    if (!NUMERO.test(p[i])) continue;
    if (p[i + 1] === "series" || p[i + 1] === "serie") {
      // "3 series de 15 kilos por 8": las tres iguales.
      const resto = p.slice(i + 2);
      const peso = resto.findIndex((x) => NUMERO.test(x));
      const reps = resto.findIndex((x, k) => k > peso && NUMERO.test(x));
      if (resto[0] === "de" && peso === 1 && reps > peso) {
        const unidad = PALABRA_UNIDAD[resto[peso + 1]] ?? "kg";
        for (let k = 0; k < Number(p[i]); k++) series.push({ peso: Number(resto[peso]), reps: Number(resto[reps]), unidad });
        i += 2 + reps;
        continue;
      }
      seriesDichas = Number(p[i]);
      i++;
      continue;
    }
    numeros.push({ valor: Number(p[i]), unidad: PALABRA_UNIDAD[p[i + 1]] ?? null });
  }

  if (numeros.length % 2 !== 0) {
    dudas.push(`${nombre}: no se pudo emparejar cada peso con sus repeticiones`);
    return series;
  }
  // Si una serie dice "barras" (o libras), las que no dicen unidad usan la misma: nadie repite
  // la unidad en cada serie ("9 barras por 12, luego 10 por 10").
  let ultimaUnidad: Unidad | null = null;
  for (let k = 0; k < numeros.length; k += 2) {
    const unidad = numeros[k].unidad ?? ultimaUnidad ?? "kg";
    if (numeros[k].unidad) ultimaUnidad = numeros[k].unidad;
    series.push({ peso: numeros[k].valor, reps: numeros[k + 1].valor, unidad });
  }

  if (seriesDichas !== null && seriesDichas !== series.length) {
    dudas.push(`${nombre}: dijo ${seriesDichas} series y se entendieron ${series.length}`);
  }
  revisarSeries(series, nombre, dudas);
  return series;
}

/**
 * Anota en `dudas` las series que casi seguro se entendieron mal. La usan también las
 * respuestas de Haiku: que venga de una IA no la hace más creíble.
 */
export function revisarSeries(series: SerieDictada[], nombre: string, dudas: string[]): void {
  for (const s of series) {
    if (!(s.peso > 0) || s.peso > MAXIMO[s.unidad] || !Number.isInteger(s.reps) || s.reps < 1 || s.reps > MAX_REPS) {
      dudas.push(`${nombre}: ${s.peso} ${s.unidad} por ${s.reps} no parece una serie real`);
    }
  }
  if (series.length === 0) dudas.push(`${nombre}: no se entendió ninguna serie`);
}

// ---------------------------------------------------------------------------------------------

/**
 * Lo que dictó la clienta, en ejercicios y series.
 *
 * El texto se parte en tramos de palabras sin números. Un tramo que se parece a un ejercicio
 * abre un ejercicio nuevo, y los números que le siguen son sus series. Así no hace falta una
 * lista de conectores ("luego de eso", "después hice"...): los tramos como "kilos por" o
 * "luego hice" no se parecen a ningún ejercicio y se quedan dentro del actual.
 *
 * `delDia` son los ids de la rutina de hoy, que desempatan nombres recortados o ambiguos.
 */
export function interpretarDictado(texto: string, banco: EjercicioBanco[], delDia: string[] = []): Interpretacion {
  const palabras = normalizar(texto).split(" ").filter(Boolean);
  const rutina = new Set(delDia);
  const dudas: string[] = [];
  const bloques: { ejercicio: EjercicioBanco; palabras: string[] }[] = [];
  let sinEjercicio = false;
  // "hice 3 series de press banca...": el número llega antes que el ejercicio.
  let pendiente: string[] = [];

  let i = 0;
  while (i < palabras.length) {
    const tramo: string[] = [];
    while (i < palabras.length && !NUMERO.test(palabras[i])) tramo.push(palabras[i++]);
    const numeros: string[] = [];
    while (i < palabras.length && NUMERO.test(palabras[i])) numeros.push(palabras[i++]);

    const candidato = tramo.length ? mejorEjercicio(tramo, banco, rutina) : null;
    if (candidato) {
      const previo = pendiente.length && tramo[0] === "series" ? [...pendiente, "series"] : [];
      if (pendiente.length && !previo.length) sinEjercicio = true;
      bloques.push({ ejercicio: candidato.ejercicio, palabras: [...previo, ...numeros] });
      pendiente = [];
    } else if (bloques.length) {
      bloques[bloques.length - 1].palabras.push(...tramo, ...numeros);
    } else if (numeros.length) {
      if (pendiente.length) sinEjercicio = true;
      pendiente = numeros;
    }
  }
  if (pendiente.length) sinEjercicio = true;

  if (sinEjercicio || bloques.length === 0) dudas.push("no se reconoció el ejercicio");
  const ejercicios = bloques.map((b) => ({
    ejercicioId: b.ejercicio.id,
    nombre: b.ejercicio.nombre,
    series: seriesDe(b.palabras, dudas, b.ejercicio.nombre),
  }));
  return { ejercicios, dudas };
}
