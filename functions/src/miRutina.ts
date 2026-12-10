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

export type TipoAviso = "cambio" | "modificacion" | "regreso" | "propia";

/** Los textos aprobados por el entrenador (2026-12-02). */
export function textoAviso(tipo: TipoAviso, nombre: string, rutina: RutinaGuardada): { title: string; body: string } {
  const nombreRutina = rutina.nombre?.trim() || "su rutina";
  if (tipo === "cambio") return { title: `${nombre} cambió de rutina`, body: `Ahora sigue ${nombreRutina}.` };
  if (tipo === "propia") {
    const dias = (rutina.dias ?? []) as { nombreDia?: string }[];
    const nombres = dias.map((d, i) => d.nombreDia?.trim() || `Día ${i + 1}`).join(", ");
    return { title: `${nombre} armó su propia rutina`, body: `${nombres} · ${dias.length} día${dias.length === 1 ? "" : "s"}.` };
  }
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

export const MAX_DIAS = 7;
export const MAX_EJERCICIOS_DIA = 20;
export const MAX_TEXTO = 60;
export const MAX_SERIES = 10;

/** El id que llevan las rutinas que arma la clienta: así "Editar" sabe que es suya. */
export const PREFIJO_PROPIA = "propia-";

/** Un ejercicio del banco: su nombre, o su nombre con los otros nombres con que se conoce. */
export type EntradaBanco = string | { nombre: string; alias?: readonly string[] };

/** Como `claveBanco` de la página: sin acentos, sin mayúsculas y sin espacios de más. */
function claveNombre(n: string): string {
  return n.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * El nombre con que se guarda: el que mandó si es el mismo ejercicio (su nombre o un alias,
 * como "Pec fly" de una rutina del coach), y si no, el del banco. Conservar el nombre de la
 * rutina mantiene ligado el historial de pesos, que se guarda por nombre.
 */
function nombreGuardado(entrada: EntradaBanco, pedido: unknown): string {
  const banco = typeof entrada === "string" ? { nombre: entrada, alias: [] } : entrada;
  if (typeof pedido !== "string") return banco.nombre;
  const limpio = pedido.trim().replace(/\s+/g, " ");
  if (!limpio || limpio.length > MAX_TEXTO) return banco.nombre;
  const validos = new Set([banco.nombre, ...(banco.alias ?? [])].map(claveNombre));
  return validos.has(claveNombre(limpio)) ? limpio : banco.nombre;
}

/**
 * La rutina que mandó "Armar la mía", ya limpia, o el motivo del rechazo. Cada ejercicio llega
 * con el id del banco y el nombre lo pone el servidor: así no hay nombres escritos a mano y
 * todo liga con su GIF. Sin variaciones (decisión del entrenador, 2026-12-02) y sin peso o nota,
 * que es cosa del coach.
 */
export function rutinaPropiaValida(
  data: unknown,
  banco: ReadonlyMap<string, EntradaBanco>,
): { nombre: string; reinicioSemanal: boolean; dias: { nombreDia: string; ejercicios: { nombre: string; series: number; repeticiones: string; pesoONota: string; biserie?: string }[] }[] } | string {
  const d = data as { nombre?: unknown; reinicioSemanal?: unknown; dias?: unknown } | null;
  if (!d || typeof d.reinicioSemanal !== "boolean") return "reinicio_invalido";
  if (!Array.isArray(d.dias) || d.dias.length < 1 || d.dias.length > MAX_DIAS) return "dias_invalidos";
  const texto = (x: unknown, siVacio: string): string | null => {
    if (x === undefined || x === null) return siVacio;
    if (typeof x !== "string") return null;
    const t = x.trim().replace(/\s+/g, " ");
    if (t.length > MAX_TEXTO) return null;
    return t || siVacio;
  };
  const nombre = texto(d.nombre, `Mi rutina de ${d.dias.length} día${d.dias.length === 1 ? "" : "s"}`);
  if (nombre === null) return "nombre_invalido";
  const dias = [];
  for (const [i, crudo] of (d.dias as unknown[]).entries()) {
    const dia = crudo as { nombreDia?: unknown; ejercicios?: unknown; variaciones?: unknown } | null;
    if (!dia || typeof dia !== "object") return "dia_invalido";
    if (dia.variaciones !== undefined) return "sin_variaciones";
    const nombreDia = texto(dia.nombreDia, `Día ${i + 1}`);
    if (nombreDia === null) return "nombre_dia_invalido";
    if (!Array.isArray(dia.ejercicios) || dia.ejercicios.length > MAX_EJERCICIOS_DIA) return "ejercicios_invalidos";
    const ejercicios = [];
    for (const e of dia.ejercicios as unknown[]) {
      const x = e as { ejercicioId?: unknown; nombre?: unknown; series?: unknown; repeticiones?: unknown; biserie?: unknown } | null;
      const entrada = typeof x?.ejercicioId === "string" ? banco.get(x.ejercicioId) : undefined;
      if (!entrada) return "ejercicio_fuera_del_banco";
      if (!Number.isInteger(x!.series) || (x!.series as number) < 1 || (x!.series as number) > MAX_SERIES) return "series_invalidas";
      const repeticiones = texto(x!.repeticiones, "");
      if (!repeticiones) return "repeticiones_invalidas";
      const marca = typeof x!.biserie === "string" && /^b\d{1,2}$/.test(x!.biserie) ? x!.biserie : undefined;
      ejercicios.push({ nombre: nombreGuardado(entrada, x!.nombre), series: x!.series as number, repeticiones, pesoONota: "", ...(marca ? { biserie: marca } : {}) });
    }
    // Una biserie vale con sus dos ejercicios seguidos; si no, el que queda va suelto.
    for (const [k, e] of ejercicios.entries()) {
      if (!e.biserie) continue;
      const cuantos = ejercicios.filter((y) => y.biserie === e.biserie).length;
      const junto = (ejercicios[k - 1]?.biserie === e.biserie ? 1 : 0) + (ejercicios[k + 1]?.biserie === e.biserie ? 1 : 0);
      if (cuantos !== 2 || junto !== 1) delete e.biserie;
    }
    dias.push({ nombreDia, ejercicios });
  }
  if (dias.every((x) => x.ejercicios.length === 0)) return "rutina_vacia";
  return { nombre, reinicioSemanal: d.reinicioSemanal, dias };
}

/** Los ids de ejercicio que pide, sin repetir y con forma de id, para leer solo esos del banco. */
export function idsPedidos(data: unknown): string[] {
  const dias = (data as { dias?: unknown } | null)?.dias;
  if (!Array.isArray(dias)) return [];
  const ids = dias.slice(0, MAX_DIAS).flatMap((d) => {
    const ej = (d as { ejercicios?: unknown } | null)?.ejercicios;
    return Array.isArray(ej) ? ej.slice(0, MAX_EJERCICIOS_DIA).map((e) => (e as { ejercicioId?: unknown } | null)?.ejercicioId) : [];
  });
  return [...new Set(ids.filter((x): x is string => typeof x === "string" && /^[A-Za-z0-9_-]{1,60}$/.test(x)))];
}

/**
 * "Armar la mía" y "Editar" (de una propia, o de la del coach, que queda como anterior). Si edita la suya (`editar` y la que tiene es
 * una propia armada por ella) se queda con su id y no toca la anterior: no es otra rutina. Si
 * no, es una rutina nueva y la que tenía queda como anterior para poder regresar.
 */
export const guardarRutinaPropia = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const data = request.data as { rutina?: unknown; editar?: unknown } | null;
  const firestore = db();
  const ids = idsPedidos(data?.rutina);
  const banco = new Map<string, EntradaBanco>();
  if (ids.length > 0) {
    const docs = await firestore.getAll(...ids.map((i) => firestore.collection("ejercicios").doc(i)));
    for (const doc of docs) {
      if (!doc.exists || typeof doc.get("nombre") !== "string") continue;
      const alias = doc.get("alias");
      banco.set(doc.id, { nombre: doc.get("nombre"), alias: Array.isArray(alias) ? alias.filter((a): a is string => typeof a === "string") : [] });
    }
  }
  const limpia = rutinaPropiaValida(data?.rutina, banco);
  if (typeof limpia === "string") throw new HttpsError("invalid-argument", limpia);

  const refCliente = firestore.collection("clientes").doc(clienteId);
  const resultado = await firestore.runTransaction(async (tx) => {
    const cliente = await tx.get(refCliente);
    const actual = (cliente.get("rutinaAsignada") as RutinaGuardada | null | undefined) ?? null;
    const origenActual = (cliente.get("plantillaOrigenId") as string | undefined) ?? "";
    const editando = data?.editar === true && origenActual === "" && (actual?.id ?? "").startsWith(PREFIJO_PROPIA);
    const nueva: RutinaGuardada = { id: editando ? actual!.id : `${PREFIJO_PROPIA}${Date.now()}`, ...limpia };
    const cambios: DocumentData = {
      rutinaAsignada: nueva,
      plantillaOrigenId: "",
      [CAMPO_REINICIO_ELEGIDO]: limpia.reinicioSemanal,
    };
    if (!editando && actual) cambios.rutinaAnterior = { rutina: actual, plantillaOrigenId: origenActual };
    tx.update(refCliente, cambios);
    return { nueva, editando, nombre: nombreDe(cliente.data()) };
  });

  await avisarAlEntrenador(clienteId, resultado.nombre, resultado.editando ? "modificacion" : "propia", resultado.nueva);
  return { ok: true, nombre: resultado.nueva.nombre ?? "" };
});
