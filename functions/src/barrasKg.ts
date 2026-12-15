/**
 * Barras y libras a kg, para lo que se registra por voz: la sesión siempre se guarda en kg.
 *
 * GEMELO: `aKg` y `PILAS` de `web/src/barras.ts` (functions y web son dos proyectos npm
 * separados). Si cambia el peso de una barra o una pila allá, cambia acá.
 */
import type { Unidad } from "./vozSeries";

export const KG_POR_BARRA = 4.5;
export const KG_POR_LB = 0.45359237;

interface Pila { primeraLb: number; pasoLb: number; barras: number; cambio?: { desde: number; pasoLb: number } }

const PRENSA: Pila = { primeraLb: 10, pasoLb: 20, barras: 17 };
const ESPALDA: Pila = { primeraLb: 10, pasoLb: 10, barras: 17, cambio: { desde: 13, pasoLb: 20 } };
const PILAS: Readonly<Record<string, Pila>> = {
  "prensa-maquina": PRENSA,
  "prensa-horizontal-una-pierna": PRENSA,
  "jalon-al-pecho": ESPALDA,
  "jalon-agarre-abierto": ESPALDA,
  "jalon-triangulo": ESPALDA,
  "jalon-supino": ESPALDA,
  "remo-sentado-polea": ESPALDA,
  "remo-maquina": ESPALDA,
};

function lbDeBarras(p: Pila, barras: number): number {
  if (barras <= 0) return 0;
  const hasta = p.cambio ? Math.min(barras, p.cambio.desde - 1) : barras;
  const despues = p.cambio && barras >= p.cambio.desde ? barras - p.cambio.desde + 1 : 0;
  return p.primeraLb + (hasta - 1) * p.pasoLb + despues * (p.cambio?.pasoLb ?? 0);
}

function lbAKg(lb: number): number {
  return Math.round(lb * KG_POR_LB * 10) / 10;
}

/** Lo dictado en esa unidad, en kg, redondeado a décimas como en la web. */
export function aKg(n: number, unidad: Unidad, ejercicioId: string): number {
  if (unidad === "lb") return lbAKg(n);
  if (unidad === "barras") {
    const pila = PILAS[ejercicioId];
    if (pila) return n <= 0 ? 0 : lbAKg(lbDeBarras(pila, n));
    return Math.round(n * KG_POR_BARRA * 10) / 10;
  }
  return n;
}
