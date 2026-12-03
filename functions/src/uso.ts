import { FieldValue, type DocumentData, type Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import { BOX_JUMP, KETTLEBELL_BIRD, PESA_RUN, TORRE_DISCOS, type Juego } from "./juegoDiscos";

/**
 * El registro de uso para el administrador (entrenador, 2026-12-03): cuántas veces entra cada
 * cliente a la app (eso ya lo contaba `registrarEntrada`), al Arcade y a Mi rutina, y cuántos intentos lleva en cada juego.
 *
 * Las entradas van en `uso/{clienteId}` (`arcade` y `miRutina`, cada una con `veces` y
 * `ultima`); solo las escribe `registrarVisita` y nadie las lee desde la web (las reglas no
 * abren `uso/`). Los intentos ya los cuenta cada juego en su colección (`partidas`, una por
 * partida guardada), así que salen de ahí, también los de antes de este registro. Por fecha
 * (`diario.<AAAA-MM-DD>.<juego>`, en la hora de Mazatlán) los anota `guardarPartida` desde el
 * 2026-12-03.
 *
 * `datosAdministrador` lo junta todo, y solo para quien tiene `esAdministrador` en su perfil
 * (se pone a mano, como `pruebasEspacio`).
 */

export const VENTANAS_CONTADAS = ["arcade", "miRutina"] as const;
export type VentanaContada = (typeof VENTANAS_CONTADAS)[number];

export const JUEGOS: readonly Juego[] = [TORRE_DISCOS, KETTLEBELL_BIRD, BOX_JUMP, PESA_RUN];

export function ventanaValida(x: unknown): VentanaContada {
  const v = (x as { ventana?: unknown } | null)?.ventana;
  if (typeof v !== "string" || !(VENTANAS_CONTADAS as readonly string[]).includes(v)) {
    throw new HttpsError("invalid-argument", "ventana_invalida");
  }
  return v as VentanaContada;
}

export const registrarVisita = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const ventana = ventanaValida(request.data);
  const nombre = ((await db().collection("clientes").doc(clienteId).get()).get("nombre") as string | undefined)?.trim() || "";
  await db().collection("uso").doc(clienteId).set({
    nombre,
    [ventana]: { veces: FieldValue.increment(1), ultima: FieldValue.serverTimestamp() },
  }, { merge: true });
  return { ok: true };
});

export interface Visitas { veces: number; ultima: number | null }
export interface FilaUso {
  id: string;
  nombre: string;
  /** Las veces que abrió la app (`entradas` y `ultimoAcceso` de su `accesosWeb`, de `registrarEntrada`). */
  app: Visitas;
  arcade: Visitas;
  miRutina: Visitas;
  /** Intentos por juego, con la `clave` del juego. */
  intentos: Record<string, number>;
  /** Intentos por fecha (AAAA-MM-DD) y juego. */
  porDia: Record<string, Record<string, number>>;
}
export interface DatosAdministrador {
  juegos: { clave: string; nombre: string }[];
  filas: FilaUso[];
}

const numero = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0);
function visitas(x: unknown): Visitas {
  const v = (x ?? {}) as { veces?: unknown; ultima?: Timestamp };
  return { veces: numero(v.veces), ultima: typeof v.ultima?.toMillis === "function" ? v.ultima.toMillis() : null };
}

function porDia(x: unknown): Record<string, Record<string, number>> {
  const r: Record<string, Record<string, number>> = {};
  if (!x || typeof x !== "object") return r;
  for (const [fecha, juegos] of Object.entries(x as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !juegos || typeof juegos !== "object") continue;
    const dia: Record<string, number> = {};
    for (const [clave, n] of Object.entries(juegos as Record<string, unknown>)) if (numero(n) > 0) dia[clave] = numero(n);
    if (Object.keys(dia).length > 0) r[fecha] = dia;
  }
  return r;
}

/**
 * Una fila por cliente que entró a alguna de las dos ventanas o jugó algo. El nombre sale de
 * su perfil (`nombres`); si ya no está, del registro.
 */
export function armarDatos(
  nombres: ReadonlyMap<string, string>,
  uso: readonly { id: string; data: DocumentData }[],
  partidas: ReadonlyMap<string, readonly { id: string; data: DocumentData }[]>,
  accesos: readonly DocumentData[] = [],
): DatosAdministrador {
  const filas = new Map<string, FilaUso>();
  const fila = (id: string, nombre: unknown): FilaUso => {
    let f = filas.get(id);
    if (!f) {
      f = { id, nombre: "", app: { veces: 0, ultima: null }, arcade: { veces: 0, ultima: null }, miRutina: { veces: 0, ultima: null }, intentos: {}, porDia: {} };
      filas.set(id, f);
    }
    if (!f.nombre) f.nombre = nombres.get(id) || (typeof nombre === "string" ? nombre.trim() : "");
    return f;
  };
  for (const u of uso) {
    const f = fila(u.id, u.data.nombre);
    f.arcade = visitas(u.data.arcade);
    f.miRutina = visitas(u.data.miRutina);
    f.porDia = porDia(u.data.diario);
  }
  for (const a of accesos) {
    if (typeof a.clienteId !== "string" || a.clienteId === "" || numero(a.entradas) === 0) continue;
    fila(a.clienteId, "").app = visitas({ veces: a.entradas, ultima: a.ultimoAcceso });
  }
  for (const [clave, docs] of partidas) {
    for (const d of docs) {
      const n = numero(d.data.partidas);
      if (n > 0) fila(d.id, d.data.nombre).intentos[clave] = n;
    }
  }
  for (const f of filas.values()) if (!f.nombre) f.nombre = "Sin nombre";
  return {
    juegos: JUEGOS.map((j) => ({ clave: j.clave, nombre: j.nombre })),
    filas: [...filas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  };
}

export const datosAdministrador = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const firestore = db();
  if ((await firestore.collection("clientes").doc(clienteId).get()).get("esAdministrador") !== true) {
    throw new HttpsError("permission-denied", "sin_administrador");
  }
  const [clientes, uso, accesos, ...juegos] = await Promise.all([
    firestore.collection("clientes").select("nombre").get(),
    firestore.collection("uso").get(),
    firestore.collection("accesosWeb").select("clienteId", "entradas", "ultimoAcceso").get(),
    ...JUEGOS.map((j) => firestore.collection(j.coleccion).select("nombre", "partidas").get()),
  ]);
  const nombres = new Map(clientes.docs.map((d) => [d.id, ((d.get("nombre") as string | undefined) ?? "").trim()]));
  const partidas = new Map(JUEGOS.map((j, i) => [j.clave, juegos[i].docs.map((d) => ({ id: d.id, data: d.data() }))]));
  return armarDatos(nombres, uso.docs.map((d) => ({ id: d.id, data: d.data() })), partidas, accesos.docs.map((d) => d.data()));
});
