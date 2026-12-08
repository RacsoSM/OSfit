/**
 * Misiones del Arcade en Firestore (reglas en `misionesArcade.ts`): los contadores de cada quien
 * en `misionesArcade/{clienteId}` y el {X} del día en `misionesDia/{fecha}`. Solo el servidor los
 * lee y escribe (Firestore niega lo que no tiene regla).
 */
import type { DocumentData } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { db, hoyEnMazatlan } from "./comun";
import { lunesDe } from "./semanaArcade";
import {
  JUEGOS_MISION, alDia, avancesEntre, contadoresVacios, juegoDelDia, misionesDeLaSemana, misionesDelDia, redondearUmbral,
  siguienteLider, type Avance, type Contadores, type Lider,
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
    mejorDiaPorJuego: mapa(d.mejorDiaPorJuego), recordDia: numero(d.recordDia), robosDia: numero(d.robosDia),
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
