import { KG_POR_LB, PILAS, barrasAKg, lbDeBarras, type Unidad } from "./barras";

/**
 * Lo que ofrece el selector de rueda de Registro para peso y repeticiones (entrenador,
 * 2026-12-14): en vez de teclear, la clienta gira una rueda de kg (o barras, o lb) y otra de reps.
 * Aquí viven solo las cuentas (qué valores hay, y en cuál abre); la hoja está en
 * `ui/selectorSerie.ts`. Todo puro.
 *
 * Cada ejercicio tiene sus pesos de verdad: las mancuernas del gimnasio, los discos de una barra,
 * la prensa de discos. El de las mancuernas cambia con la sede.
 */

/** Qué se carga: de ahí salen el salto y el tope de la rueda de peso. */
export type Carga = "mancuerna" | "barra" | "prensa";

/** Hasta dónde llega la rueda de reps (y de segundos en los ejercicios de tiempo). */
export const REPS_MAX = 50;
export const SEGUNDOS_MAX = 300;
export const SEGUNDOS_PASO = 5;
/** El peso extra de los ejercicios corporales y de tiempo (chaleco, disco): hasta aquí. */
export const EXTRA_MAX_KG = 100;
/** Si el ejercicio es de barras y no tiene pila propia (`PILAS`), hasta cuántas barras. */
export const BARRAS_MAX = 20;

const TOPE_KG: Readonly<Record<Carga, number>> = { mancuerna: 70, barra: 250, prensa: 400 };

/**
 * Cuánto salta cada mancuerna en el gimnasio de la clienta (entrenador, 2026-12-14): de 2.5 en
 * 2.5 en Focus Novum y de 2 en 2 en Smart Fit. Sin sede cuenta como Focus Novum.
 */
export function pasoMancuerna(sede: string | null | undefined): number {
  return sede?.startsWith("smart-fit") ? 2 : 2.5;
}

/**
 * Qué se carga en el ejercicio, deducido de su nombre (entrenador, 2026-12-14): las mancuernas
 * (o lo que el banco marca por mancuerna), las prensas y el hack con discos, y todo lo demás
 * como barra o disco libre.
 */
export function cargaDe(e: { nombre: string; pesoPorMancuerna?: boolean }): Carga {
  const nombre = e.nombre.toLowerCase();
  if (e.pesoPorMancuerna || nombre.includes("mancuerna")) return "mancuerna";
  if (nombre.includes("prensa") || nombre.includes("hack")) return "prensa";
  return "barra";
}

/** De cuánto en cuánto sube el peso en kg de esa carga. */
export function pasoKg(carga: Carga, sede: string | null | undefined): number {
  return carga === "mancuerna" ? pasoMancuerna(sede) : carga === "prensa" ? 5 : 2.5;
}

const lista = (desde: number, hasta: number, paso: number): number[] => {
  const v: number[] = [];
  for (let x = desde; x <= hasta + 1e-9; x += paso) v.push(Math.round(x * 100) / 100);
  return v;
};

/**
 * Los pesos de la rueda, en la unidad en que anota. `extra` es el peso extra de un corporal o de
 * un ejercicio de tiempo: discos o chaleco, de 2.5 en 2.5 hasta `EXTRA_MAX_KG`.
 */
function valoresSinCero(o: { unidad: Unidad; ejercicioId: string; carga: Carga; sede?: string | null; extra?: boolean }): number[] {
  if (o.unidad === "barras") return lista(1, PILAS[o.ejercicioId]?.barras ?? BARRAS_MAX, 1);
  // Las máquinas con pila conocida (prensa de Focus, jalones y remos) solo tienen los pesos de
  // sus barras: en kg o lb la rueda trae justo esos, con su salto (de 20 en 20 lb desde la 13 en
  // los jalones), no uno parejo (entrenador, 2026-12-14).
  const pila = PILAS[o.ejercicioId];
  if (pila && !o.extra) {
    return lista(1, pila.barras, 1).map((n) => (o.unidad === "lb" ? lbDeBarras(pila, n) : barrasAKg(n, o.ejercicioId)));
  }
  const topeKg = o.extra ? EXTRA_MAX_KG : TOPE_KG[o.carga];
  if (o.unidad === "lb") return lista(5, Math.ceil(topeKg / KG_POR_LB / 5) * 5, 5);
  return lista(o.extra ? 2.5 : pasoKg(o.carga, o.sede), topeKg, o.extra ? 2.5 : pasoKg(o.carga, o.sede));
}

/** La rueda de peso empieza en 0: cualquier ejercicio se puede anotar sin peso (entrenador, 2026-12-14). */
export function valoresPeso(o: { unidad: Unidad; ejercicioId: string; carga: Carga; sede?: string | null; extra?: boolean }): number[] {
  return [0, ...valoresSinCero(o)];
}

/** Las repeticiones (1 a 50) o, en los de tiempo, los segundos (de 5 en 5 hasta 5 minutos). */
export function valoresReps(tiempo: boolean): number[] {
  return tiempo ? lista(SEGUNDOS_PASO, SEGUNDOS_MAX, SEGUNDOS_PASO) : lista(1, REPS_MAX, 1);
}

/**
 * En qué posición abre la rueda: en lo que ya tiene escrito la serie, si no en lo recomendado
 * (`preferido`), y si tampoco hay, en el valor más cercano a `respaldo`. Un valor que no está en la
 * rueda (un 33 de antes de este selector) se agrega en su lugar, para no cambiarle lo que anotó.
 */
export function abrirEn(valores: readonly number[], actual: string, preferido?: number | null, respaldo = 0): { valores: number[]; indice: number } {
  const escrito = actual.trim() === "" ? NaN : Number(actual.trim().replace(",", "."));
  // Un 0 escrito vale (peso en cero) si la rueda lo trae.
  const exacto = Number.isFinite(escrito) && (escrito > 0 || (escrito === 0 && valores.includes(0)));
  const meta = exacto ? escrito : preferido != null && preferido > 0 ? preferido : respaldo;
  let v = [...valores];
  if (exacto && !v.includes(escrito)) {
    v.push(escrito);
    v = v.sort((a, b) => a - b);
  }
  let indice = 0;
  v.forEach((x, i) => { if (Math.abs(x - meta) < Math.abs(v[indice] - meta)) indice = i; });
  return { valores: v, indice };
}
