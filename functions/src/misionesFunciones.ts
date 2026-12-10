/**
 * Misiones del Arcade en Firestore (reglas en `misionesArcade.ts`): los contadores de cada quien
 * en `misionesArcade/{clienteId}` y el {X} del día en `misionesDia/{fecha}`. Solo el servidor los
 * lee y escribe (Firestore niega lo que no tiene regla).
 */
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { anotarMovimiento } from "./movimientosMonedas";
import { carteraDesdeDoc, refCartera } from "./tiendaArcade";
import { lunesDe } from "./semanaArcade";
import {
  DIARIAS, JUEGOS_MISION, PREMIOS, SEMANALES, SEMANALES_EJERCICIO, alDia, avanceDe, avancesEntre, claveMision, completaLider, detalleDe, contadoresVacios, ejercicioDeLaSemana, juegoDelDia, lleva8h,
  misionesDeLaSemana, misionesDelDia, puedeReclamar, redondearUmbral, renovaciones, siguienteLider, textoDe,
  type Avance, type Contadores, type Detalle, type EjercicioSemana, type IdMision, type Lider, type Premio, type SesionMision,
} from "./misionesArcade";

const lista = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === "string") : []);
const numero = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
const mapa = (x: unknown): Record<string, number> => {
  const r: Record<string, number> = {};
  if (x && typeof x === "object") for (const [k, v] of Object.entries(x as Record<string, unknown>)) r[k] = numero(v);
  return r;
};

export function contadoresDesdeDoc(d: DocumentData | undefined, hoy: string, lunes: string): Contadores {
  if (!d || typeof d.dia !== "string" || typeof d.semana !== "string") return contadoresVacios(hoy, lunes);
  return alDia({
    dia: d.dia, partidasDia: numero(d.partidasDia), juegosDia: lista(d.juegosDia), partidasPorJuegoDia: mapa(d.partidasPorJuegoDia),
    mejorDiaPorJuego: mapa(d.mejorDiaPorJuego), recordDia: numero(d.recordDia), robosDia: numero(d.robosDia), regalosDia: numero(d.regalosDia), hazanasDia: mapa(d.hazanasDia),
    semana: d.semana, partidasSemana: numero(d.partidasSemana), juegosRecordSemana: lista(d.juegosRecordSemana),
    diasSemana: lista(d.diasSemana), robosExitososSemana: numero(d.robosExitososSemana), lider8h: d.lider8h === true,
    reclamadas: lista(d.reclamadas),
  }, hoy, lunes);
}

export const refMisiones = (clienteId: string) => db().collection("misionesArcade").doc(clienteId);

/**
 * El juego del día y su {X}: el promedio de los récords de todos en ese juego, calculado una vez
 * al día (`misionesDia/{hoy}`) para que no cambie mientras se juega.
 */
export async function umbralDelDia(hoy: string): Promise<{ juego: string; juegoNombre: string; umbral: number }> {
  const j = juegoDelDia(hoy);
  const ref = db().collection("misionesDia").doc(hoy);
  const guardado = (await ref.get()).get("umbral");
  if (typeof guardado === "number" && guardado > 0) return { juego: j.clave, juegoNombre: j.nombre, umbral: guardado };
  const s = await db().collection(j.coleccion).select("mejor").get();
  const mejores = s.docs.map((d) => numero(d.get("mejor"))).filter((x) => x > 0);
  const umbral = redondearUmbral(mejores.length ? mejores.reduce((a, b) => a + b, 0) / mejores.length : 0);
  await ref.set({ juego: j.clave, umbral }, { merge: true });
  return { juego: j.clave, juegoNombre: j.nombre, umbral };
}

const refLider = (juego: string, lunes: string) => db().collection("lideresArcade").doc(`${juego}_${lunes}`);

function liderDesdeDoc(d: DocumentData | undefined): Lider | null {
  return d && typeof d.lider === "string" && typeof d.desde === "string" ? { lider: d.lider, puntos: numero(d.puntos), desde: d.desde } : null;
}

/**
 * Tras guardar una partida: quién va primero esta semana en ese juego. Si alguien pierde el lugar
 * tras 8 h, su misión queda cumplida. Si falla, la partida ya quedó guardada.
 */
export async function actualizarLider(juego: string, lunes: string, puntajes: readonly { clienteId: string; puntos: number }[]): Promise<void> {
  try {
    const mejor = puntajes.reduce<{ clienteId: string; puntos: number } | null>((m, p) => (!m || p.puntos > m.puntos ? p : m), null);
    const cumplio = await db().runTransaction(async (tx) => {
      const r = siguienteLider(liderDesdeDoc((await tx.get(refLider(juego, lunes))).data()), mejor, new Date().toISOString());
      if (r.lider) tx.set(refLider(juego, lunes), r.lider);
      return r.cumplioAnterior;
    });
    if (cumplio) await registrarEnMisiones(cumplio, (c) => ({ ...c, lider8h: true }));
  } catch (error) {
    logger.error("No se pudo anotar el líder de la semana", { juego, lunes, error });
  }
}

/** Los líderes de la semana de los 5 juegos, para revisar las 8 h al leer las misiones. */
export async function lideresDeLaSemana(lunes: string): Promise<(Lider | null)[]> {
  const docs = await Promise.all(JUEGOS_MISION.map((j) => refLider(j.clave, lunes).get()));
  return docs.map((d) => liderDesdeDoc(d.data()));
}

/**
 * Cambia los contadores de alguien (una partida, un robo…) y regresa las misiones vigentes que
 * avanzaron, para el aviso de 3 s. Si falla, lo hecho ya quedó guardado: no hay aviso.
 */
export async function registrarEnMisiones(clienteId: string, cambiar: (c: Contadores) => Contadores): Promise<Avance[]> {
  try {
    const hoy = hoyEnMazatlan(), lunes = lunesDe(hoy);
    const extra = { ...(await umbralDelDia(hoy)), liderAhora8h: false };
    return await db().runTransaction(async (tx) => {
      const antes = contadoresDesdeDoc((await tx.get(refMisiones(clienteId))).data(), hoy, lunes);
      const despues = cambiar(antes);
      tx.set(refMisiones(clienteId), despues);
      return avancesEntre(antes, despues, [...misionesDelDia(hoy), ...misionesDeLaSemana(lunes)], extra);
    });
  } catch (error) {
    logger.error("No se pudieron anotar las misiones", { clienteId, error });
    return [];
  }
}

const sesionDesdeDoc = (d: DocumentData): SesionMision => ({
  fecha: typeof d.fecha === "string" ? d.fecha : "",
  creada: d.creada instanceof Timestamp ? d.creada.toMillis() : 0,
  iniciada: d.iniciada instanceof Timestamp ? d.iniciada.toMillis() : 0,
  ejercicios: Array.isArray(d.ejercicios) ? d.ejercicios.filter((e: unknown) => !!e && typeof e === "object" && Array.isArray((e as { series?: unknown }).series)) : [],
});

/**
 * Minutos y récords de la semana, de sus entrenamientos guardados. Si esta semana no ha entrenado,
 * no lee nada más; si sí, lee su historial (los récords se comparan con todo lo anterior) y el
 * tipo de cada ejercicio del banco. Si falla, en cero: las misiones del Arcade siguen.
 */
async function ejercicioDe(clienteId: string, lunes: string, hoy: string): Promise<EjercicioSemana> {
  try {
    const sesiones = db().collection("clientes").doc(clienteId).collection("sesiones");
    const semana = await sesiones.where("fecha", ">=", lunes).select("fecha").limit(1).get();
    if (semana.empty) return { minutos: 0, records: 0 };
    const todas = (await sesiones.select("fecha", "creada", "iniciada", "ejercicios").get()).docs.map((d) => sesionDesdeDoc(d.data()));
    const ids = [...new Set(todas.flatMap((s) => s.ejercicios.map((e) => e.ejercicioId)).filter((x) => typeof x === "string" && x.length > 0))];
    const tipos = new Map<string, string>();
    if (ids.length) for (const d of await db().getAll(...ids.map((i) => db().collection("ejercicios").doc(i)))) tipos.set(d.id, String(d.get("tipo")));
    return ejercicioDeLaSemana(todas, tipos, lunes, hoy);
  } catch (error) {
    logger.error("No se pudo contar el entrenamiento de la semana", { clienteId, error });
    return { minutos: 0, records: 0 };
  }
}

export interface MisionVista {
  id: IdMision; texto: string; avance: number; meta: number; premio: Premio; cumplida: boolean; reclamada: boolean;
  /** Solo "1er lugar 8 horas" sin cumplir: cuándo se cumple si sigues de líder (ISO), o null si no vas primero. */
  completaEn?: string | null;
  /** Para avisar a mitad de la partida: el juego del día, su X, los juegos o días que ya cuentan. */
  detalle: Detalle;
}

/** El avance de las misiones vigentes de alguien, para la pantalla y para reclamar. */
async function vistaDe(clienteId: string, c: Contadores, hoy: string, lunes: string): Promise<{ hoy: MisionVista[]; semana: MisionVista[] }> {
  const [base, lideres, ejercicio] = await Promise.all([umbralDelDia(hoy), lideresDeLaSemana(lunes), ejercicioDe(clienteId, lunes, hoy)]);
  const ahora = Date.now();
  const extra = { ...base, liderAhora8h: lideres.some((l) => lleva8h(l, clienteId, ahora)), ejercicio };
  const ver = (id: IdMision): MisionVista => {
    const a = avanceDe(id, c, extra);
    const cumplida = a.avance >= a.meta;
    return {
      id, texto: textoDe(id, extra), ...a, premio: PREMIOS[id], cumplida, reclamada: c.reclamadas.includes(claveMision(id, c)), detalle: detalleDe(id, c, extra),
      ...(id === "lider8h" && !cumplida ? { completaEn: completaLider(lideres, clienteId, ahora) } : {}),
    };
  };
  return { hoy: misionesDelDia(hoy).map(ver), semana: misionesDeLaSemana(lunes).map(ver) };
}

/** Las misiones de hoy y de la semana de quien pregunta, con su avance y cuándo se renuevan. */
export const misMisiones = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const hoy = hoyEnMazatlan(), lunes = lunesDe(hoy);
  const c = contadoresDesdeDoc((await refMisiones(clienteId).get()).data(), hoy, lunes);
  const v = await vistaDe(clienteId, c, hoy, lunes);
  const r = renovaciones(hoy, lunes);
  const porReclamar = [...v.hoy, ...v.semana].filter((m) => m.cumplida && !m.reclamada).length;
  return { ...v, fecha: hoy, renuevaDia: r.dia, renuevaSemana: r.semana, porReclamar };
});

const ES_MISION = new Set<string>([...DIARIAS, ...SEMANALES, ...SEMANALES_EJERCICIO]);

/** Reclamar una misión cumplida: el premio a la cartera del Arcade y al historial, una sola vez. */
export const reclamarMision = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const id = (request.data as { id?: unknown } | null)?.id;
  if (typeof id !== "string" || !ES_MISION.has(id)) throw new HttpsError("invalid-argument", "mision_invalida");
  const mision = id as IdMision;
  const hoy = hoyEnMazatlan(), lunes = lunesDe(hoy);
  // El avance (incluye las 8 h de líder) se calcula antes; la transacción revisa que no se haya reclamado.
  const previo = contadoresDesdeDoc((await refMisiones(clienteId).get()).data(), hoy, lunes);
  const vista = await vistaDe(clienteId, previo, hoy, lunes);
  const m = [...vista.hoy, ...vista.semana].find((x) => x.id === mision);
  return db().runTransaction(async (tx) => {
    const [docM, docC] = await Promise.all([tx.get(refMisiones(clienteId)), tx.get(refCartera(clienteId))]);
    const c = contadoresDesdeDoc(docM.data(), hoy, lunes);
    const motivo = puedeReclamar(mision, c, [...misionesDelDia(hoy), ...misionesDeLaSemana(lunes)], !!m?.cumplida);
    if (motivo) throw new HttpsError("failed-precondition", motivo);
    const premio = PREMIOS[mision], cartera = carteraDesdeDoc(docC.data());
    tx.set(refCartera(clienteId), { monedas: cartera.monedas + premio.monedas, vidas: cartera.vidas + premio.vidas }, { merge: true });
    if (premio.monedas > 0) anotarMovimiento(tx, clienteId, premio.monedas, `Misión: ${m!.texto}`);
    tx.set(refMisiones(clienteId), { ...c, reclamadas: [...c.reclamadas, claveMision(mision, c)] });
    return { premio, monedas: cartera.monedas + premio.monedas, vidas: cartera.vidas + premio.vidas };
  });
});
