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

/** Un renglón como lo recibe la app. */
export interface Movimiento { monedas: number; texto: string; creado: string }

/** Cuántos renglones se muestran: los más recientes. */
export const MAXIMO_HISTORIAL = 50;

/** El renglón que se guarda, o null si no hay nada que anotar (0 o un número raro). */
export function movimientoDe(monedas: number, texto: string): { monedas: number; texto: string } | null {
  if (!Number.isFinite(monedas)) return null;
  const n = Math.round(monedas);
  return n === 0 ? null : { monedas: n, texto };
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
