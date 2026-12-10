import { FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";

/**
 * Check-in "¿Cómo llegas hoy?" (entrenador, 2026-12-10; diseño en
 * `docs/superpowers/specs/2026-12-10-check-in-como-llegas-design.md`): la carita que tocó antes de
 * entrenar. Va en `estadosDia/{clienteId}_{fecha}`, de primer nivel como `cambiosDia`, para que la
 * app del entrenador la lea por fecha en Tomar asistencia. Tocar otra carita el mismo día la pisa.
 *
 * Si marca "cansado" y su check-in anterior también lo fue, al entrenador le llega un push.
 */

export type EstadoDia = "cansado" | "normal" | "energia";
const ESTADOS: readonly string[] = ["cansado", "normal", "energia"];

/** Hasta dónde se busca el check-in anterior: más atrás ya no es "seguido". */
export const DIAS_HACIA_ATRAS = 7;

const TEMA_ENTRENADOR = "entrenador";
/** El canal que ya crea la app (`Notificaciones.CANAL_AVISOS`); con otro, Android la callaría. */
const CANAL_AVISOS = "avisos_falta";

export function ayerDe(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function haceDias(fecha: string, n: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/**
 * La fecha la pone el teléfono porque sin señal se manda horas después; se acepta hoy o ayer
 * (en Mazatlán): lo de ayer es el check-in de anoche que llegó hoy, y nada más viejo cuenta.
 */
export function estadoDiaValido(x: unknown, hoy: string): { fecha: string; estado: EstadoDia } | null {
  const d = x as { fecha?: unknown; estado?: unknown } | null | undefined;
  if (!d || typeof d.fecha !== "string" || typeof d.estado !== "string") return null;
  if (!ESTADOS.includes(d.estado)) return null;
  if (d.fecha !== hoy && d.fecha !== ayerDe(hoy)) return null;
  return { fecha: d.fecha, estado: d.estado as EstadoDia };
}

/**
 * "Dos días seguidos" (entrenador) son dos entrenamientos seguidos, no dos días de calendario:
 * casi nadie entrena a diario. Por eso se mira solo su check-in anterior, sea del día que sea
 * dentro de `DIAS_HACIA_ATRAS`. Un solo aviso por día aunque cambie de carita.
 */
export function tocaAvisoCansancio(
  estado: EstadoDia,
  anteriores: readonly { fecha: string; estado: string }[],
  yaAvisado: boolean
): boolean {
  if (estado !== "cansado" || yaAvisado || anteriores.length === 0) return false;
  const ultimo = anteriores.reduce((a, b) => (b.fecha > a.fecha ? b : a));
  return ultimo.estado === "cansado";
}

export function cuerpoAvisoCansancio(nombre: string): string {
  return `${nombre} marcó Cansado dos entrenamientos seguidos. Su peso sugerido de hoy ya bajó.`;
}

export const guardarEstadoDia = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const e = estadoDiaValido(request.data, hoyEnMazatlan());
  if (!e) throw new HttpsError("invalid-argument", "estado_invalido");

  const firestore = db();
  const ref = firestore.collection("estadosDia").doc(`${clienteId}_${e.fecha}`);
  const previo = await ref.get();
  await ref.set({ clienteId, fecha: e.fecha, estado: e.estado, actualizado: FieldValue.serverTimestamp() }, { merge: true });

  if (e.estado !== "cansado" || previo.get("avisado") === true) return { ok: true as const };
  const anteriores = await firestore.collection("estadosDia")
    .where("clienteId", "==", clienteId)
    .where("fecha", ">=", haceDias(e.fecha, DIAS_HACIA_ATRAS))
    .where("fecha", "<", e.fecha)
    .get();
  const lista = anteriores.docs.map((d) => ({ fecha: String(d.get("fecha")), estado: String(d.get("estado")) }));
  if (!tocaAvisoCansancio(e.estado, lista, false)) return { ok: true as const };

  const cliente = await firestore.collection("clientes").doc(clienteId).get();
  const nombre = (cliente.get("nombre") as string | undefined)?.trim() || "Una clienta";
  // Se marca antes del push: si el push falla no se reintenta, y así tampoco se repite.
  await ref.set({ avisado: true }, { merge: true });
  try {
    await getMessaging().send({
      topic: TEMA_ENTRENADOR,
      notification: { title: "Cansancio dos entrenamientos seguidos", body: cuerpoAvisoCansancio(nombre) },
      android: { priority: "high", notification: { channelId: CANAL_AVISOS } },
    });
  } catch (error) {
    logger.error("No se pudo avisar el cansancio", { clienteId, error });
  }
  return { ok: true as const };
});
