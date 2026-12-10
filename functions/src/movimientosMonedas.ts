/**
 * El historial de las monedas del Arcade (entrenador, 2026-12-08; diseño en
 * `docs/superpowers/specs/2026-12-08-historial-pedir-monedas-design.md`): cada cambio de saldo de
 * `tiendaArcade/{id}` deja un renglón en `tiendaArcade/{id}/movimientos`, escrito en la misma
 * transacción que cambia el saldo. Solo lo escribe y lo lee el servidor: las reglas de Firestore
 * no dejan tocar `tiendaArcade` desde la app. El historial empieza el 2026-12-08: lo de antes no
 * se guardó.
 */
import { FieldValue, type Timestamp, type Transaction } from "firebase-admin/firestore";
import { onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import type { PremioCofre } from "./tiendaArcade";

/** Un renglón como lo recibe la app. */
export interface Movimiento { monedas: number; texto: string; creado: string }

/** Cuántos renglones se muestran: los más recientes. */
export const MAXIMO_HISTORIAL = 50;

/**
 * Lo que dice cada renglón. Los robos son anónimos (2026-12-06): a la víctima nunca se le dice
 * quién fue.
 */
export const TEXTOS_MOVIMIENTO = {
  revivir: () => "Revivir en partida",
  premioPartida: () => "Moneda en partida",
  hitItJefe: (jefes: string) => `Hit It: jefe ${jefes}`,
  gloton: (juego: string) => `Glotón: récord en ${juego}`,
  roboLadron: (que: string) => `Robo: ${que}`,
  roboVictima: () => "Alguien intentó robarte",
  rescatePagado: (que: string) => `Rescate de ${que}`,
  rescateCobrado: (que: string) => `Rescate de ${que}`,
};

/** El renglón que se guarda, o null si no hay nada que anotar (0 o un número raro). */
export function movimientoDe(monedas: number, texto: string): { monedas: number; texto: string } | null {
  if (!Number.isFinite(monedas)) return null;
  const n = Math.round(monedas);
  return n === 0 ? null : { monedas: n, texto };
}

/**
 * Los renglones de abrir el cofre: uno por premio con monedas, y los entrenamientos juntos en uno
 * ("3 entrenamientos"), como los muestra la app al abrirlo (`renglonesCofre` en la web).
 */
export function movimientosDelCofre(premios: readonly PremioCofre[]): { monedas: number; texto: string }[] {
  const entrenos = premios.filter((p) => p.tipo === "entreno");
  const r = premios.filter((p) => p.tipo !== "entreno" && p.monedas > 0).map((p) => ({ monedas: p.monedas, texto: p.texto }));
  const deEntrenos = entrenos.reduce((s, p) => s + p.monedas, 0);
  if (deEntrenos > 0) r.push({ monedas: deEntrenos, texto: entrenos.length === 1 ? "1 entrenamiento" : `${entrenos.length} entrenamientos` });
  return r;
}

const refMovimientos = (clienteId: string) => db().collection("tiendaArcade").doc(clienteId).collection("movimientos");

/** Anota el movimiento dentro de la transacción que cambia el saldo (`monedas`: lo que entra, + o −). */
export function anotarMovimiento(tx: Transaction, clienteId: string, monedas: number, texto: string): void {
  const m = movimientoDe(monedas, texto);
  if (!m) return;
  tx.set(refMovimientos(clienteId).doc(), { ...m, creado: FieldValue.serverTimestamp() });
}

/** Los últimos movimientos de quien pregunta, del más nuevo al más viejo. */
export const historialMonedas = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const s = await refMovimientos(clienteId).orderBy("creado", "desc").limit(MAXIMO_HISTORIAL).get();
  const movimientos: Movimiento[] = s.docs.map((d) => ({
    monedas: Number(d.get("monedas")) || 0,
    texto: String(d.get("texto") ?? ""),
    creado: (d.get("creado") as Timestamp | undefined)?.toDate().toISOString() ?? "",
  }));
  return { movimientos };
});
