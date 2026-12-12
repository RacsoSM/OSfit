import { db, hoyEnMazatlan } from "./comun";
import { RACHA_MINIMA_PODER, rachaDePoderes, type AsistenciaParaPoderes } from "./rachaPoderes";
import { lunesDe } from "./cambiarSemana";
import { razaPuesta, type Cartera, type Mascota } from "./tiendaArcade";

/**
 * Los poderes de las mascotas (entrenador, 2026-12-06; plan en
 * `docs/superpowers/plans/2026-12-06-poderes-mascotas.md`). Cada raza tiene un poder fijo que
 * solo funciona con la mascota puesta y con racha de poderes de 3 o más. Ninguno toca la
 * probabilidad de la ruleta de Robos: solo lo que se paga, lo que se pierde o a dónde van las
 * monedas. GEMELO de los textos: `PODERES` en `web/src/ui/tiendaArcade.ts`.
 */

/** Si el poder de [raza] está activo para quien tiene esta cartera y esta racha. */
export function poderActivo(c: Pick<Cartera, "mascota" | "mascotas">, racha: number, raza: Mascota): boolean {
  return razaPuesta(c) === raza && racha >= RACHA_MINIMA_PODER;
}

/** Siamés: los robos cuestan 20% menos, redondeado hacia abajo, nunca menos de 1. */
export function costoConSiames(costo: number, activo: boolean): number {
  return activo ? Math.max(1, Math.floor(costo * 0.8)) : costo;
}

/** Gato negro: si el robo sale ATRAPADO, recupera la mitad de lo pagado (hacia abajo). */
export function devolucionGatoNegro(pagado: number, activo: boolean): number {
  return activo ? Math.floor(pagado / 2) : 0;
}

/** Golden: cada 5 compras con el Golden activo, la siguiente sale gratis. */
export const COMPRAS_GOLDEN = 5;

/** El precio a cobrar y cómo queda el contador del Golden. */
export function precioConGolden(c: Pick<Cartera, "comprasGolden">, precio: number, activo: boolean): { precio: number; comprasGolden: number } {
  const llevaba = c.comprasGolden ?? 0;
  if (!activo) return { precio, comprasGolden: llevaba };
  if (llevaba >= COMPRAS_GOLDEN) return { precio: 0, comprasGolden: 0 };
  return { precio, comprasGolden: llevaba + 1 };
}

/** Pug: una revivida gratis al día. */
export function siestaDisponible(c: Pick<Cartera, "siestaUsada">, hoy: string, activo: boolean): boolean {
  return activo && c.siestaUsada !== hoy;
}

/** Reno: cuántos comodines puede tener guardados para que le den el gratis de la semana. */
export const TOPE_COMODIN_RENO = 2;

/** Reno: si ya le toca el comodín gratis de esta semana (líder, racha de 3 o más, no lo recibió ya y tiene menos de 2). */
export function puedeRecibirComodinNavidad(c: Pick<Cartera, "mascota" | "mascotas" | "comodines" | "renoComodin">, racha: number, hoy: string): boolean {
  return poderActivo(c, racha, "reno") && c.renoComodin !== lunesDe(hoy) && c.comodines < TOPE_COMODIN_RENO;
}

/** Reno: 1 comodín gratis por semana. Si no le toca, la cartera queda igual. */
export function comodinDeNavidad<C extends Pick<Cartera, "mascota" | "mascotas" | "comodines" | "renoComodin">>(c: C, racha: number, hoy: string): { cartera: C; otorgado: boolean } {
  if (!puedeRecibirComodinNavidad(c, racha, hoy)) return { cartera: c, otorgado: false };
  return { cartera: { ...c, comodines: c.comodines + 1, renoComodin: lunesDe(hoy) }, otorgado: true };
}

/** La racha de poderes de un cliente, hoy. */
export async function rachaPoderesDe(clienteId: string): Promise<number> {
  const todas = await db().collection("asistencias").where("clienteId", "==", clienteId).get();
  const asistencias: AsistenciaParaPoderes[] = todas.docs.map((d) => ({
    fecha: String(d.get("fecha") ?? ""),
    asistio: d.get("asistio") === true,
    justificada: d.get("justificada") === true,
    justificadaPorCliente: d.get("justificadaPorCliente") === true,
    comodinTienda: d.get("comodinTienda") === true,
    ganadaEnRuleta: d.get("ganadaEnRuleta") === true,
  }));
  return rachaDePoderes(asistencias, hoyEnMazatlan());
}
