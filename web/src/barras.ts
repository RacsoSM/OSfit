import { unidadElegida } from "./unidadElegida";

/**
 * Las "barras" de las máquinas de placas: la pila de placas con su perno. En el gimnasio a
 * muchas se les despintó el número, así que en estas máquinas la clienta anota cuántas barras
 * puso y aquí se convierte a kg al guardar. La sesión siempre se guarda en kg: el mapa de
 * fuerza, el historial y la función `registrarSesion` no saben de barras.
 *
 * Pedido del entrenador, 2026-10-13.
 */

/**
 * Cuánto pesa una barra (kg). 4.5 kg = placa de 10 lb, lo más común en máquinas comerciales
 * (muchas europeas traen de 5 kg). Lo fijó el entrenador el 2026-10-13 "de momento", mientras
 * lo confirma en su gimnasio. Si cambia, este es el único número que hay que tocar, pero las
 * sesiones ya guardadas quedan en kg calculados con el valor anterior.
 */
export const KG_POR_BARRA = 4.5;

/**
 * En qué se anota el peso en Registro. "lb" solo con "Registrar en libras" prendido en Ajustes
 * (entrenador, 2026-10-22): entonces el selector ofrece libras en vez de kg. Como las barras,
 * las libras se convierten a kg al guardar; en todo lo demás se ve en kg.
 */
export type Unidad = "kg" | "lb" | "barras";
/** La unidad del peso libre (no de placas): kg, o lb si así lo pidió. */
export type UnidadLibre = "kg" | "lb";

/** Una libra en kg, la definición exacta. */
export const KG_POR_LB = 0.45359237;

/**
 * Los ejercicios del banco que se hacen en máquina de placas (o en polea, que cuelga de la
 * misma pila). Ahí Registro abre en barras; en todo lo demás, en kg. Fuera a propósito:
 * prensa de 45° (la "Prensa en máquina" horizontal sí es de placas), sentadilla hack, Smith
 * y elevación de talones sentado, que casi siempre son de discos; y dominadas asistidas,
 * donde la pila resta peso en vez de sumarlo.
 */
const MAQUINAS_DE_BARRAS: ReadonlySet<string> = new Set([
  "cruce-poleas",
  "aperturas-polea-media",
  "aperturas-polea-alta",
  "pec-deck",
  "prensa-horizontal-una-pierna",
  "prensa-maquina",
  "extension-cuadriceps",
  "extension-cuadriceps-unilateral",
  "curl-femoral-acostado",
  "curl-femoral-sentado",
  "abductores-maquina",
  "aductores-maquina",
  "patada-gluteo-polea",
  "jalon-al-pecho",
  "jalon-agarre-abierto",
  "jalon-triangulo",
  "jalon-supino",
  "pullover-polea",
  "remo-sentado-polea",
  "remo-maquina",
  "elevaciones-laterales-polea",
  "face-pull",
  "curl-predicador-maquina",
  "curl-polea",
  "curl-bayesiano-polea",
  "curl-polea-alta-unilateral",
  "martillo-cuerda-polea",
  "elevacion-lateral-unilateral-polea",
  "curl-femoral-parado-polea",
  "patada-gluteo-polea-agachado",
  "patada-gluteo-polea-alta",
  "abductor-polea",
  "posterior-polea-unilateral",
  "hip-thrust-maquina",
  "curl-inverso-polea",
  "curl-muneca-polea",
  "extension-triceps-polea",
  "extension-triceps-cuerda",
  "extension-triceps-trasnuca-polea",
  "crunch-polea",
  "giro-polea",
  "crunch-maquina",
  "fondos-maquina",
  "encogimientos-polea",
  // Pedidos por el entrenador el 2026-12-14.
  "press-pecho-maquina",
  "press-pecho-maquina-prono",
  "patada-gluteo-maquina",
  "pantorrilla-de-pie",
  "press-militar-maquina",
]);

/** En qué unidad abre el ejercicio en Registro: barras en las de placas, si no la que prefiere. */
export function unidadPorDefecto(ejercicioId: string, libre: UnidadLibre = "kg"): Unidad {
  // Lo que la clienta eligió en la rueda para este ejercicio manda sobre lo del entrenador.
  return unidadElegida(ejercicioId) ?? (MAQUINAS_DE_BARRAS.has(ejercicioId) ? "barras" : libre);
}

/**
 * Una pila que no es de barras iguales de 4.5 kg, en libras: la primera barra pesa `primeraLb`,
 * cada una de las siguientes suma `pasoLb` y, si hay `cambio`, desde la barra `cambio.desde`
 * cada una suma `cambio.pasoLb`.
 */
export interface Pila { primeraLb: number; pasoLb: number; barras: number; cambio?: { desde: number; pasoLb: number } }

/**
 * La prensa de Focus (y la prensa horizontal a una pierna, que se hace en ella) empieza en 10 lb
 * y sube de 20 en 20 hasta 330 lb con 17 barras (entrenador, 2026-10-29). Con 4.5 kg por barra,
 * 6 barras se guardaban como 27 kg cuando son 110 lb (49.9 kg).
 *
 * Las de espalda (jalones y remos) van de 10 en 10 lb hasta la barra 12 (120 lb) y desde la 13
 * de 20 en 20: 140, 160… hasta 220 lb con 17 barras (entrenador, 2026-12-05, con foto de la
 * pila). Antes la 13 se guardaba como 130 lb y la 17 como 170 lb.
 */
const PRENSA: Pila = { primeraLb: 10, pasoLb: 20, barras: 17 };
const ESPALDA: Pila = { primeraLb: 10, pasoLb: 10, barras: 17, cambio: { desde: 13, pasoLb: 20 } };
export const PILAS: Readonly<Record<string, Pila>> = {
  "prensa-maquina": PRENSA,
  "prensa-horizontal-una-pierna": PRENSA,
  "jalon-al-pecho": ESPALDA,
  "jalon-agarre-abierto": ESPALDA,
  "jalon-triangulo": ESPALDA,
  "jalon-supino": ESPALDA,
  "remo-sentado-polea": ESPALDA,
  "remo-maquina": ESPALDA,
};

/** Cuántas libras son esas barras en esa pila. */
export function lbDeBarras(p: Pila, barras: number): number {
  if (barras <= 0) return 0;
  const hasta = p.cambio ? Math.min(barras, p.cambio.desde - 1) : barras;
  const despues = p.cambio && barras >= p.cambio.desde ? barras - p.cambio.desde + 1 : 0;
  return p.primeraLb + (hasta - 1) * p.pasoLb + despues * (p.cambio?.pasoLb ?? 0);
}

/** Barras → kg, redondeado a décimas para no guardar 22.500000000000004. */
export function barrasAKg(barras: number, ejercicioId?: string): number {
  const pila = ejercicioId ? PILAS[ejercicioId] : undefined;
  if (pila) return barras <= 0 ? 0 : lbAKg(lbDeBarras(pila, barras));
  return Math.round(barras * KG_POR_BARRA * 10) / 10;
}

/** Kg → barras, a la barra más cercana (lo que se puede poner en la máquina). */
export function kgABarras(kg: number, ejercicioId?: string): number {
  const pila = ejercicioId ? PILAS[ejercicioId] : undefined;
  if (pila) {
    if (kg <= 0) return 0;
    const lb = kg / KG_POR_LB;
    let mejor = 1;
    for (let n = 2; n <= pila.barras; n++) {
      if (Math.abs(lbDeBarras(pila, n) - lb) < Math.abs(lbDeBarras(pila, mejor) - lb)) mejor = n;
    }
    return mejor;
  }
  return Math.round(kg / KG_POR_BARRA);
}

/** Libras → kg, a décimas como las barras: 45 lb son 20.4 kg. */
export function lbAKg(lb: number): number {
  return Math.round(lb * KG_POR_LB * 10) / 10;
}

/** Kg → libras, a la media libra (los discos en libras van de 2.5 en 2.5): 20.4 kg son 45 lb. */
export function kgALb(kg: number): number {
  return Math.round((kg / KG_POR_LB) * 2) / 2;
}

/** Lo anotado en esa unidad, en kg: lo que se guarda. Las barras dependen de la máquina (`PILAS`). */
export function aKg(n: number, unidad: Unidad, ejercicioId?: string): number {
  return unidad === "barras" ? barrasAKg(n, ejercicioId) : unidad === "lb" ? lbAKg(n) : n;
}

/** Kg a lo que se ve en esa unidad (al cambiar el selector). */
export function deKg(kg: number, unidad: Unidad, ejercicioId?: string): number {
  return unidad === "barras" ? kgABarras(kg, ejercicioId) : unidad === "lb" ? kgALb(kg) : kg;
}

/** El nombre corto de la unidad junto al número: "kg", "lb", "barras" (o "barra"). */
export function etiquetaUnidad(unidad: Unidad, cuantas?: string): string {
  if (unidad === "barras") return cuantas === "1" ? "barra" : "barras";
  return unidad;
}
