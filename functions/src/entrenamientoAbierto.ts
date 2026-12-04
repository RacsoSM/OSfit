import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { actualizarDuracionDelDia, marcarAsistenciaDelDia } from "./asistenciaWeb";
import {
  ID_VALIDO, fechaValida, inicioValido, leerBanco, origenValido, sesionValida, terminadaValida,
  type EjercicioSesion,
} from "./registrarSesion";

/**
 * El entrenamiento abierto, respaldado en el servidor (entrenador, 2026-12-04).
 *
 * Antes el entrenamiento vivía solo en el teléfono: si la clienta no tocaba "Terminar" y no
 * volvía a abrir la app, el cierre a las 4 horas (`cerrarSiVencido` de la web) nunca corría, no
 * llegaba nada y su día quedaba en gris hasta que el entrenador lo guardaba a mano. Ahora la
 * página manda una copia mientras entrena (`respaldarEntrenamiento`) y, si a las 4 horas no
 * llegó el entrenamiento, `cerrarEntrenamientosAbiertos` lo guarda solo con lo completo y marca
 * su asistencia. Si después llega el del teléfono, con el mismo id, lo pisa con lo que traiga.
 *
 * Un documento por clienta en `entrenamientosAbiertos/{clienteId}` (solo un entrenamiento abierto
 * a la vez). Las reglas no abren la colección: solo estas funciones la tocan.
 */

const COLECCION = "entrenamientosAbiertos";
/** GEMELO: `HORAS_CIERRE` de `web/src/registro.ts`. */
export const HORAS_CIERRE = 4;
const LIMITE_MS = HORAS_CIERRE * 3_600_000;
/** Si ya tocó "Terminar" pero no llegó (sin señal y cerró la app), se guarda poco después. */
const ESPERA_TERMINADO_MS = 20 * 60_000;

export interface RespaldoValido {
  id: string;
  fecha: string;
  iniciado: number;
  /** Cuándo anotó la última serie: el fin, si se cierra solo (como en la web). */
  anotado: number | null;
  /** Si ya tocó "Terminar": cuándo. */
  terminadaEn: number | null;
  origen: "manual" | "guiado";
}

/** Lo que manda la página, o null si no sirve. Pura para probarla. */
export function respaldoValido(data: unknown, ahora: number, hoy: string): RespaldoValido | null {
  const d = (data ?? {}) as Record<string, unknown>;
  if (typeof d.id !== "string" || !ID_VALIDO.test(d.id)) return null;
  const fecha = fechaValida(d.fecha, hoy);
  const iniciado = inicioValido(d.iniciado, ahora);
  if (!fecha || iniciado === null) return null;
  const anotado = typeof d.anotado === "number" && Number.isFinite(d.anotado) && d.anotado > iniciado ? d.anotado : null;
  const terminada = terminadaValida(d.terminadaEn, ahora);
  return {
    id: d.id, fecha, iniciado, anotado,
    terminadaEn: terminada !== null && terminada >= iniciado ? terminada : null,
    origen: origenValido((d.envio as { origen?: unknown } | null | undefined)?.origen ?? d.origen),
  };
}

/** Cuándo terminó, si se cierra solo: al tocar "Terminar", o la última serie, sin pasar de 4 horas. */
export function finDelEntrenamiento(r: Pick<RespaldoValido, "iniciado" | "anotado" | "terminadaEn">): number {
  if (r.terminadaEn !== null) return r.terminadaEn;
  const limite = r.iniciado + LIMITE_MS;
  return r.anotado !== null ? Math.min(r.anotado, limite) : limite;
}

/** Cuándo lo cierra el servidor si no llega del teléfono. */
export function venceEn(r: Pick<RespaldoValido, "iniciado" | "terminadaEn">): number {
  return r.terminadaEn !== null ? r.terminadaEn + ESPERA_TERMINADO_MS : r.iniciado + LIMITE_MS;
}

const ref = (clienteId: string) => db().collection(COLECCION).doc(clienteId);

/** Borra el respaldo si es de ese entrenamiento (o el que haya, sin id). */
export async function quitarRespaldo(clienteId: string, id?: string): Promise<void> {
  const r = ref(clienteId);
  await db().runTransaction(async (tx) => {
    const d = await tx.get(r);
    if (d.exists && (id === undefined || d.get("id") === id)) tx.delete(r);
  });
}

/**
 * La copia del entrenamiento abierto: `{ id, fecha, iniciado, anotado, terminadaEn, envio }`, con
 * `envio` como el de `registrarSesion` (solo lo completo, o null si todavía no hay nada), o
 * `{ borrar: true, id }` cuando lo descartó.
 */
export const respaldarEntrenamiento = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const data = (request.data ?? {}) as { borrar?: unknown; id?: unknown; envio?: unknown };
  if (data.borrar === true) {
    await quitarRespaldo(clienteId, typeof data.id === "string" ? data.id : undefined);
    return { ok: true };
  }
  const r = respaldoValido(data, Date.now(), hoyEnMazatlan());
  if (!r) throw new HttpsError("invalid-argument", "respaldo_invalido");

  let ejercicios: EjercicioSesion[] | null = null;
  if (data.envio && typeof data.envio === "object") {
    const envio = { ...(data.envio as object), id: r.id };
    const s = sesionValida(envio, await leerBanco(envio));
    if (typeof s !== "string") ejercicios = s.ejercicios;
  }

  const anterior = await ref(clienteId).get();
  await ref(clienteId).set({
    clienteId,
    id: r.id,
    fecha: r.fecha,
    iniciado: Timestamp.fromMillis(r.iniciado),
    anotado: r.anotado !== null ? Timestamp.fromMillis(r.anotado) : null,
    terminadaEn: r.terminadaEn !== null ? Timestamp.fromMillis(r.terminadaEn) : null,
    origen: r.origen,
    ejercicios,
    vence: Timestamp.fromMillis(venceEn(r)),
    actualizado: FieldValue.serverTimestamp(),
  });
  // La primera copia de este entrenamiento marca la asistencia, por si al iniciarlo no había señal.
  if (!anterior.exists || anterior.get("id") !== r.id) {
    await marcarAsistenciaDelDia(clienteId, r.fecha).catch((error) => {
      console.error("No se pudo marcar la asistencia con el respaldo", clienteId, r.fecha, error);
    });
  }
  return { ok: true };
});

/** Guarda un respaldo vencido como entrenamiento (si no llegó ya) y marca su asistencia. */
async function cerrarRespaldo(doc: FirebaseFirestore.QueryDocumentSnapshot): Promise<void> {
  const clienteId = doc.id;
  const id = doc.get("id") as string;
  const fecha = doc.get("fecha") as string;
  const ms = (campo: string) => (doc.get(campo) as Timestamp | null | undefined)?.toMillis() ?? null;
  const iniciado = ms("iniciado") as number;
  const ejercicios = doc.get("ejercicios") as EjercicioSesion[] | null;
  if (ejercicios && ejercicios.length > 0) {
    const sesion = db().collection("clientes").doc(clienteId).collection("sesiones").doc(id);
    const fin = finDelEntrenamiento({ iniciado, anotado: ms("anotado"), terminadaEn: ms("terminadaEn") });
    try {
      // `create`: si el del teléfono ya llegó, se queda ese, que es el completo.
      await sesion.create({
        fecha,
        creada: Timestamp.fromMillis(fin),
        iniciada: Timestamp.fromMillis(iniciado),
        origen: doc.get("origen") === "guiado" ? "guiado" : "manual",
        ejercicios,
        cerradaSola: true,
      });
      logger.info("Entrenamiento cerrado solo", { clienteId, id, fecha });
    } catch (error) {
      if ((error as { code?: number }).code !== 6) throw error; // 6 = ALREADY_EXISTS
    }
  }
  // Aunque no tenga nada completo, empezó a entrenar ese día: vino.
  await marcarAsistenciaDelDia(clienteId, fecha);
  await actualizarDuracionDelDia(clienteId, fecha);
  await db().runTransaction(async (tx) => {
    const d = await tx.get(doc.ref);
    // Si mientras tanto empezó otro, ese se queda.
    if (d.exists && d.get("id") === id) tx.delete(doc.ref);
  });
}

export const cerrarEntrenamientosAbiertos = onSchedule(
  { schedule: "every 15 minutes", timeZone: "America/Mazatlan", region: REGION },
  async () => {
    const vencidos = await db().collection(COLECCION).where("vence", "<=", Timestamp.now()).limit(200).get();
    for (const doc of vencidos.docs) {
      try {
        await cerrarRespaldo(doc);
      } catch (error) {
        logger.error("No se pudo cerrar el entrenamiento abierto", { clienteId: doc.id, error: String(error) });
      }
    }
  }
);
