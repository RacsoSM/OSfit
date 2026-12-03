import { FieldValue, type DocumentData } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";

/**
 * Mi rutina (entrenador, 2026-12-02): la clienta elige una de las plantillas que el entrenador
 * marcó "Mostrar en Mi rutina", cambia la casilla del lunes o regresa a su rutina anterior.
 * Ver `docs/superpowers/specs/2026-12-02-mi-rutina-design.md`.
 *
 * Ninguna toca el día del ciclo (`diaActualIndex`, `diaAnclaFecha`, `ultimoDia*`): cambiar de
 * rutina no regresa al Día 1, y `interpretar` en la web (y la app) ya acotan el índice si la
 * rutina nueva tiene menos días.
 *
 * Todas guardan `reinicioSemanalElegido`: al editar una plantilla, la app la copia entera a
 * quien la sigue (`propagarASeguidoras`) y sin esto le pisaría la casilla que eligió ella
 * (`PropagacionPlantilla.kt`).
 */

const TEMA_ENTRENADOR = "entrenador";
/** El canal que ya crea la app (`Notificaciones.CANAL_AVISOS`); con otro, Android la callaría. */
const CANAL_AVISOS = "avisos_falta";

export const CAMPO_REINICIO_ELEGIDO = "reinicioSemanalElegido";

/** Lo mínimo que se lee de una rutina embebida. El resto de sus campos viaja tal cual. */
export interface RutinaGuardada extends DocumentData {
  id?: string;
  nombre?: string;
  dias?: unknown[];
  reinicioSemanal?: boolean;
}

export interface RutinaAnterior {
  rutina: RutinaGuardada;
  plantillaOrigenId: string;
}

/**
 * La copia de una plantilla que va a `rutinaAsignada`. Lleva la plantilla entera, igual que la
 * copia que hace la app al asignar o propagar, con el id de la plantilla y la casilla de ella.
 */
export function copiaDePlantilla(plantillaId: string, plantilla: DocumentData, reinicioSemanal: boolean): RutinaGuardada {
  return { ...plantilla, id: plantillaId, reinicioSemanal };
}

/** El id de la plantilla pedida, o null si no parece uno. */
export function idPlantillaValido(x: unknown): string | null {
  return typeof x === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(x) ? x : null;
}

/**
 * Lo que queda al regresar a la anterior: se intercambian las dos, así puede ir y volver.
 *
 * Si la anterior seguía una plantilla que todavía existe, se restaura con su versión de hoy y
 * vuelve a seguirla (si el entrenador la editó mientras tanto, le llega lo nuevo). Si ya no
 * existe, se queda con la copia guardada, ahora como propia: no hay plantilla que seguir. En los
 * dos casos conserva la casilla del lunes que tenía.
 */
export function planRegreso(
  actual: { rutina: RutinaGuardada | null; plantillaOrigenId: string },
  anterior: RutinaAnterior,
  plantillaVigente: DocumentData | null,
): { rutinaAsignada: RutinaGuardada; plantillaOrigenId: string; rutinaAnterior: RutinaAnterior | null; reinicio: boolean } {
  const reinicio = anterior.rutina.reinicioSemanal === true;
  const sigue = anterior.plantillaOrigenId !== "" && plantillaVigente !== null;
  return {
    rutinaAsignada: sigue
      ? copiaDePlantilla(anterior.plantillaOrigenId, plantillaVigente, reinicio)
      : { ...anterior.rutina, reinicioSemanal: reinicio },
    plantillaOrigenId: sigue ? anterior.plantillaOrigenId : "",
    rutinaAnterior: actual.rutina ? { rutina: actual.rutina, plantillaOrigenId: actual.plantillaOrigenId } : null,
    reinicio,
  };
}

export type TipoAviso = "cambio" | "modificacion" | "regreso";

/** Los textos aprobados por el entrenador (2026-12-02). */
export function textoAviso(tipo: TipoAviso, nombre: string, rutina: RutinaGuardada): { title: string; body: string } {
  const nombreRutina = rutina.nombre?.trim() || "su rutina";
  if (tipo === "cambio") return { title: `${nombre} cambió de rutina`, body: `Ahora sigue ${nombreRutina}.` };
  if (tipo === "regreso") return { title: `${nombre} regresó a su rutina anterior`, body: `Ahora sigue ${nombreRutina}.` };
  return { title: `${nombre} modificó su rutina`, body: `${nombreRutina}.` };
}

/** Si el push falla, el cambio ya quedó guardado: la fuente de verdad es Firestore. */
async function avisarAlEntrenador(clienteId: string, nombre: string, tipo: TipoAviso, rutina: RutinaGuardada): Promise<void> {
  try {
    await getMessaging().send({
      topic: TEMA_ENTRENADOR,
      notification: textoAviso(tipo, nombre, rutina),
      android: { priority: "high", notification: { channelId: CANAL_AVISOS } },
    });
  } catch (error) {
    logger.error("No se pudo notificar el cambio de rutina", { clienteId, tipo, error });
  }
}

function nombreDe(datos: DocumentData | undefined): string {
  return (datos?.nombre as string | undefined)?.trim() || "Una clienta";
}

function reinicioDe(x: unknown): boolean {
  if (typeof x !== "boolean") throw new HttpsError("invalid-argument", "reinicio_invalido");
  return x;
}

/**
 * Usar una plantilla del entrenador. Solo las marcadas "Mostrar en Mi rutina": las demás son
 * del entrenador para asignar él, y que el navegador mande un id no basta para llevárselas.
 */
export const elegirRutina = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const datos = request.data as { plantillaId?: unknown; reinicioSemanal?: unknown } | null;
  const plantillaId = idPlantillaValido(datos?.plantillaId);
  if (plantillaId === null) throw new HttpsError("invalid-argument", "plantilla_invalida");
  const reinicio = reinicioDe(datos?.reinicioSemanal);

  const firestore = db();
  const refCliente = firestore.collection("clientes").doc(clienteId);
  const resultado = await firestore.runTransaction(async (tx) => {
    const plantilla = await tx.get(firestore.collection("rutinas").doc(plantillaId));
    if (!plantilla.exists || plantilla.get("visibleClientes") !== true) {
      throw new HttpsError("not-found", "plantilla_no_disponible");
    }
    const cliente = await tx.get(refCliente);
    const actual = (cliente.get("rutinaAsignada") as RutinaGuardada | null | undefined) ?? null;
    const origenActual = (cliente.get("plantillaOrigenId") as string | undefined) ?? "";
    const nueva = copiaDePlantilla(plantillaId, plantilla.data() ?? {}, reinicio);
    // Volver a elegir la que ya sigue solo cambia la casilla: no es otra rutina, así que no se
    // pierde la anterior guardada.
    const esLaMisma = origenActual === plantillaId;
    const cambios: DocumentData = {
      rutinaAsignada: nueva,
      plantillaOrigenId: plantillaId,
      [CAMPO_REINICIO_ELEGIDO]: reinicio,
    };
    if (!esLaMisma && actual) cambios.rutinaAnterior = { rutina: actual, plantillaOrigenId: origenActual };
    tx.update(refCliente, cambios);
    return { nueva, esLaMisma, nombre: nombreDe(cliente.data()) };
  });

  await avisarAlEntrenador(clienteId, resultado.nombre, resultado.esLaMisma ? "modificacion" : "cambio", resultado.nueva);
  return { ok: true };
});

/** Solo la casilla "Reiniciar los lunes al Día 1", sobre la rutina que tenga. */
export const cambiarReinicioSemanal = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const valor = reinicioDe((request.data as { valor?: unknown } | null)?.valor);

  const firestore = db();
  const refCliente = firestore.collection("clientes").doc(clienteId);
  const resultado = await firestore.runTransaction(async (tx) => {
    const cliente = await tx.get(refCliente);
    const actual = cliente.get("rutinaAsignada") as RutinaGuardada | null | undefined;
    if (!actual) throw new HttpsError("failed-precondition", "sin_rutina");
    // Con punto: solo ese campo de la rutina embebida, sin reescribir sus días.
    tx.update(refCliente, { "rutinaAsignada.reinicioSemanal": valor, [CAMPO_REINICIO_ELEGIDO]: valor });
    return { rutina: actual, nombre: nombreDe(cliente.data()), cambio: actual.reinicioSemanal !== valor };
  });

  // Un doble toque que deja la casilla como estaba no es una modificación que avisar.
  if (resultado.cambio) await avisarAlEntrenador(clienteId, resultado.nombre, "modificacion", resultado.rutina);
  return { ok: true, valor };
});

/** Intercambia `rutinaAsignada` con `rutinaAnterior` (ver `planRegreso`). */
export const volverARutinaAnterior = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);

  const firestore = db();
  const refCliente = firestore.collection("clientes").doc(clienteId);
  const resultado = await firestore.runTransaction(async (tx) => {
    const cliente = await tx.get(refCliente);
    const anterior = cliente.get("rutinaAnterior") as RutinaAnterior | null | undefined;
    if (!anterior?.rutina) throw new HttpsError("failed-precondition", "sin_anterior");
    const origen = anterior.plantillaOrigenId ?? "";
    const plantilla = idPlantillaValido(origen)
      ? await tx.get(firestore.collection("rutinas").doc(origen))
      : null;
    const plan = planRegreso(
      {
        rutina: (cliente.get("rutinaAsignada") as RutinaGuardada | null | undefined) ?? null,
        plantillaOrigenId: (cliente.get("plantillaOrigenId") as string | undefined) ?? "",
      },
      { rutina: anterior.rutina, plantillaOrigenId: origen },
      plantilla?.exists ? plantilla.data() ?? {} : null,
    );
    tx.update(refCliente, {
      rutinaAsignada: plan.rutinaAsignada,
      plantillaOrigenId: plan.plantillaOrigenId,
      rutinaAnterior: plan.rutinaAnterior ?? FieldValue.delete(),
      [CAMPO_REINICIO_ELEGIDO]: plan.reinicio,
    });
    return { rutina: plan.rutinaAsignada, nombre: nombreDe(cliente.data()) };
  });

  await avisarAlEntrenador(clienteId, resultado.nombre, "regreso", resultado.rutina);
  return { ok: true, nombre: resultado.rutina.nombre ?? "" };
});
