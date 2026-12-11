import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { poderActivo, rachaPoderesDe } from "./poderesMascota";
import { cierreDe, lugares, lunesDe, semanasViejas } from "./semanaArcade";
import { bannersPuestos, carteraDesdeDoc, razaPuesta, refCartera, type PremioCofre } from "./tiendaArcade";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";
import { contarPartida, hazanasDePartida } from "./misionesArcade";
import { actualizarLider, registrarEnMisiones } from "./misionesFunciones";
import { PUNTOS_MAXIMOS, cuchillosHasta, darCuchilloDeJefe, darPremiosDeJefes, jefeValido, jefesNuevos, puntuacionPosible } from "./hitIt";

/**
 * Los juegos del Arcade de la web (entrenador, 2026-11-24) y sus tablas de puntuaciones: Torre de
 * discos y Kettlebell Bird. Cada juego es un `Juego` (su colección, su nombre, la ventana que
 * abre su aviso y lo mínimo que tarda cada punto) y tiene sus dos funciones: guardar la partida
 * y leer la tabla.
 *
 * Cada clienta tiene un documento `<colección>/{clienteId}` con su mejor puntuación de siempre
 * (la tabla "Records"). Solo estas funciones lo escriben y lo leen (las reglas lo cierran a las
 * clientas), así nadie se pone una puntuación a mano: guardar revisa que la partida sea posible.
 */

export interface Juego {
  coleccion: string;
  /** Como se dice en el aviso: "… te ha superado en <nombre>". */
  nombre: string;
  /** Para el id de los avisos y el campo `automatico`. */
  clave: string;
  /** La ventana de la web que abre su aviso. */
  ventana: string;
  /** Lo mínimo que tarda cada punto (un disco apilado, una barra pasada). */
  msMinimos: number;
  /** Cuántos `puntos` por punto acepta: Torre de discos acepta hasta 2 por las páginas viejas. */
  puntosPorPunto: number;
  /**
   * La puntuación más alta que acepta. Antes era una sola para todos (2000, pensada para Torre
   * de discos) y en Correle pa ya se pasa de ahí: esas partidas se rechazaban y no se guardaban
   * (entrenador, 2026-11-27: "supere al top 1 y no se guardó mi run").
   */
  maximo: number;
  /**
   * Hit It: la puntuación son los cuchillos clavados en un intento (entrenador, 2026-12-11). La
   * partida trae `nivel` (los niveles que pasó) y se revisa que los cuchillos cuadren con él;
   * además, al pasar un jefe por primera vez se le pagan sus premios (`hitIt.ts`).
   */
  jefes?: boolean;
  /** Mientras se prueba (Hit It, 2026-12-11): solo lo juega quien tiene `esAdministrador` en su perfil. */
  soloAdministrador?: boolean;
}

export const TORRE_DISCOS: Juego = {
  coleccion: "juegoDiscos", nombre: "Torre de discos", clave: "torreDiscos", ventana: "juego", msMinimos: 250, puntosPorPunto: 2, maximo: 2000,
};
/**
 * Box Jump: cada metro subido es un punto. Lo más rápido que se sube es con el trampolín, a
 * unos 19 m/s: menos de 40 ms por metro es imposible.
 */
export const BOX_JUMP: Juego = {
  coleccion: "juegoBoxJump", nombre: "Jumper", clave: "boxJump", ventana: "boxjump", msMinimos: 40, puntosPorPunto: 1, maximo: 100_000,
};
/**
 * Correle pa: cada metro es un punto y cada batido 5. A lo más rápido (28 m/s y una fila de
 * batidos cada 1.6 m) son ~115 puntos por segundo, y con el poder x2 (entrenador, 2026-12-09)
 * el doble, ~230 (~4.3 ms por punto): menos de 3 ms por punto es imposible. Sin tope práctico
 * de puntos: los niveles son largos y el último no acaba.
 */
export const PESA_RUN: Juego = {
  coleccion: "juegoPesaRun", nombre: "Correle pa", clave: "pesaRun", ventana: "pesarun", msMinimos: 3, puntosPorPunto: 1, maximo: 1_000_000,
};
/**
 * Turbo Shake: cada metro es un punto y cada scoop 5. Misma cota física que Correle pa.
 */
export const TURBO_SHAKE: Juego = {
  coleccion: "juegoTurboShake", nombre: "Turbo Shake", clave: "turboShake", ventana: "turboshake", msMinimos: 6, puntosPorPunto: 1, maximo: 1_000_000,
};
/** En el nivel más alto las barras van a ~0.47 s una de otra: menos de 0.35 s es imposible. */
export const KETTLEBELL_BIRD: Juego = {
  coleccion: "juegoKettlebell", nombre: "Fit Bird", clave: "kettlebellBird", ventana: "kettlebell", msMinimos: 350, puntosPorPunto: 1, maximo: 2000,
};

/**
 * Hit It: cada punto es un cuchillo clavado. Se puede tirar muy seguido (entrenador, 2026-12-10: sin
 * espera entre cuchillos): lo más rápido son ~0.07 s entre uno y otro; menos de 60 ms por
 * cuchillo es imposible.
 */
export const HIT_IT: Juego = {
  coleccion: "juegoHitIt", nombre: "Hit It", clave: "hitIt", ventana: "hitit", msMinimos: 60, puntosPorPunto: 1, maximo: PUNTOS_MAXIMOS, jefes: true,
};

export const MAXIMO_DISCOS = 2000;
const MAXIMA_DURACION_MS = 3 * 60 * 60 * 1000;

/**
 * `revividas`: cuántas vidas extra usó (entrenador, 2026-12-06: que el récord diga "30 ❤️-2").
 * Las páginas de antes no la mandan: cuenta como 0. GEMELO: `MAX_CONTINUAR` en la web.
 */
export const MAX_REVIVIDAS = 3;
export const TOPE_MONEDAS_PARTIDA_DIA = 2;
export const TOPE_VIDAS_PARTIDA_DIA = 1;
export interface Partida {
  puntos: number; apilados: number; duracionMs: number; revividas: number; monedaEnPartida?: boolean; vidaEnPartida?: boolean;
  /** Hit It: los niveles que pasó en el intento (los cuchillos son `apilados`). */
  nivel?: number;
  /** Para las misiones de una sola partida (2026-12-10): poderes distintos (Correle pa), vehículos distintos (Turbo Shake), resortes dorados (Jumper). */
  poderes?: number; vehiculos?: number; dorados?: number;
}

/** Lo más que puede mandar cada cuenta de la partida: hay 4 poderes y 4 vehículos; dorados, un tope holgado. */
const MAX_CUENTA_PARTIDA = { poderes: 4, vehiculos: 4, dorados: 1000 } as const;

/**
 * La partida si es posible, o null. Cada disco tarda un mínimo en apilarse. La puntuación es el
 * número de discos (entrenador, 2026-11-24); se aceptan aún los `puntos` hasta el doble que
 * mandaban las páginas abiertas antes del cambio, pero lo que cuenta es `apilados`.
 */
export function partidaValida(x: unknown, juego: Juego = TORRE_DISCOS): Partida | null {
  if (!x || typeof x !== "object") return null;
  const { puntos, apilados, duracionMs, revividas = 0, monedaEnPartida, vidaEnPartida, poderes, vehiculos, dorados, nivel } = x as Record<string, unknown>;
  const entero = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;
  if (!entero(puntos) || !entero(apilados) || !entero(duracionMs) || !entero(revividas) || revividas > MAX_REVIVIDAS) return null;
  if (apilados > juego.maximo || duracionMs > MAXIMA_DURACION_MS) return null;
  if (puntos < apilados || puntos > apilados * juego.puntosPorPunto) return null;
  // Hit It: los cuchillos tienen que cuadrar con los niveles que dice haber pasado.
  if (juego.jefes && (!entero(nivel) || !puntuacionPosible(apilados, nivel))) return null;
  if (duracionMs < apilados * juego.msMinimos) return null;
  return {
    puntos, apilados, duracionMs, revividas,
    ...(juego.jefes && entero(nivel) ? { nivel } : {}),
    ...(monedaEnPartida === true ? { monedaEnPartida: true } : {}),
    ...(vidaEnPartida === true ? { vidaEnPartida: true } : {}),
    // Una cuenta que no cuadra no tira la partida: solo no cuenta para la misión.
    ...(entero(poderes) && poderes > 0 && poderes <= MAX_CUENTA_PARTIDA.poderes ? { poderes } : {}),
    ...(entero(vehiculos) && vehiculos > 0 && vehiculos <= MAX_CUENTA_PARTIDA.vehiculos ? { vehiculos } : {}),
    ...(entero(dorados) && dorados > 0 && dorados <= MAX_CUENTA_PARTIDA.dorados ? { dorados } : {}),
  };
}

/** Su nombre completo, con los espacios en orden (entrenador, 2026-11-24: "nombre completo"). */
export function nombreVisible(nombre: string): string {
  const limpio = nombre.trim().replace(/\s+/g, " ");
  return limpio === "" ? "Sin nombre" : limpio;
}

/** `revividas`: las vidas extra que usó en la partida de su récord. `semanal`: su mejor de cada semana (por su lunes). */
export interface Registro { clienteId: string; nombre: string; mejor: number; revividas?: number; semanal?: Record<string, number>; nivelMejor?: number }

/** `banner`: el de la tienda del Arcade que trae puesto (`tiendaArcade.ts`), si trae. */
export interface FilaTabla { puesto: number; nombre: string; puntos: number; esTuyo: boolean; banner?: string; revividas?: number }
/** La tabla de la semana (`semanaArcade.ts`): `semana` es su lunes y `cierra` cuándo se reparten los premios (ISO). */
export interface TablaSemana { semana: string; cierra: string; filas: FilaTabla[]; tuMejor: number }
/** Los records: la mejor partida de cada quien, de siempre. Cuentan todas, activas o no. Y la de la semana. */
/** `tuNivel`: Hit It, el nivel más alto que pasó (la puntuación son cuchillos). */
export interface TablaDiscos { filas: FilaTabla[]; tuMejor: number; semana?: TablaSemana; tuNivel?: number; /** Hit It: los cofres de jefe que tiene sin abrir. */ cofres?: PremioCofre[] }

/** La tabla de la semana del lunes `semana`: la mejor partida de cada quien en esa semana. */
export function armarSemana(registros: readonly Registro[], clienteId: string, semana: string, banners: ReadonlyMap<string, string> = new Map()): TablaSemana {
  const puntajes = registros.map((r) => ({ clienteId: r.clienteId, nombre: nombreVisible(r.nombre), puntos: r.semanal?.[semana] ?? 0 }))
    .sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre, "es"));
  const filas = lugares(puntajes).map((p) => {
    const banner = banners.get(p.clienteId);
    return { puesto: p.puesto, nombre: p.nombre, puntos: p.puntos, esTuyo: p.clienteId === clienteId, ...(banner ? { banner } : {}) };
  });
  return { semana, cierra: cierreDe(semana), filas, tuMejor: registros.find((r) => r.clienteId === clienteId)?.semanal?.[semana] ?? 0 };
}

/** Las dos tablas: la de siempre y la de esta semana. */
export function armarTablas(registros: readonly Registro[], clienteId: string, banners: ReadonlyMap<string, string>, hoy: string): TablaDiscos {
  return { ...armarTabla(registros, clienteId, banners), semana: armarSemana(registros, clienteId, lunesDe(hoy), banners) };
}

export function armarTabla(registros: readonly Registro[], clienteId: string, banners: ReadonlyMap<string, string> = new Map()): TablaDiscos {
  const o = registros.filter((r) => r.mejor > 0)
    .map((r) => {
      const banner = banners.get(r.clienteId);
      return {
        nombre: nombreVisible(r.nombre), puntos: r.mejor, esTuyo: r.clienteId === clienteId,
        ...(banner ? { banner } : {}), ...(r.revividas ? { revividas: r.revividas } : {}),
      };
    })
    .sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre, "es"));
  // Empates: mismo puesto ("1, 1, 3").
  let puesto = 0;
  const filas = o.map((f, i) => {
    if (i === 0 || o[i - 1]!.puntos !== f.puntos) puesto = i + 1;
    return { puesto, ...f };
  });
  return { filas, tuMejor: registros.find((r) => r.clienteId === clienteId)?.mejor ?? 0 };
}

function semanalDesdeDoc(x: unknown): Record<string, number> {
  const r: Record<string, number> = {};
  if (x && typeof x === "object") {
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && Number.isFinite(v) && v > 0) r[k] = v;
    }
  }
  return r;
}

export function registroDesdeDoc(id: string, d: Record<string, unknown>): Registro {
  return {
    semanal: semanalDesdeDoc(d.semanal),
    clienteId: id,
    nombre: typeof d.nombre === "string" ? d.nombre : "",
    mejor: typeof d.mejor === "number" && Number.isFinite(d.mejor) ? d.mejor : 0,
    ...(typeof d.nivelMejor === "number" && Number.isInteger(d.nivelMejor) && d.nivelMejor >= 0 ? { nivelMejor: d.nivelMejor } : {}),
    revividas: typeof d.revividas === "number" && Number.isInteger(d.revividas) && d.revividas > 0 ? d.revividas : 0,
  };
}

/**
 * Hit It pasó de guardar niveles a guardar cuchillos (2026-12-11). Un registro de antes no trae
 * `nivelMejor` y su `mejor` son niveles: se lee como ese nivel y los cuchillos mínimos que pide.
 */
export function registroDeJuego(juego: Juego, r: Registro): Registro {
  if (!juego.jefes || r.nivelMejor !== undefined) return r;
  return { ...r, nivelMejor: r.mejor, mejor: Math.max(r.mejor, cuchillosHasta(r.mejor, false)) };
}

/** Las dos tablas y, en Hit It, el nivel más alto de quien pregunta. */
function tablasDe(juego: Juego, registros: readonly Registro[], clienteId: string, banners: ReadonlyMap<string, string>, hoy: string): TablaDiscos {
  const t = armarTablas(registros, clienteId, banners, hoy);
  return juego.jefes ? { ...t, tuNivel: registros.find((r) => r.clienteId === clienteId)?.nivelMejor ?? 0 } : t;
}

/** Hit It: los cofres de jefe que la clienta tiene sin abrir (se abren dentro del juego). */
async function cofresDeJefe(clienteId: string): Promise<PremioCofre[]> {
  return (carteraDesdeDoc((await refCartera(clienteId).get()).data()).cofre ?? []).filter((p) => p.tipo === "jefe");
}

async function leerTabla(juego: Juego, clienteId: string): Promise<TablaDiscos> {
  const [snap, banners, cofres] = await Promise.all([db().collection(juego.coleccion).get(), bannersPuestos(), juego.jefes ? cofresDeJefe(clienteId) : Promise.resolve(null)]);
  const t = tablasDe(juego, snap.docs.map((d) => registroDeJuego(juego, registroDesdeDoc(d.id, d.data()))), clienteId, banners, hoyEnMazatlan());
  return cofres ? { ...t, cofres } : t;
}

/**
 * A quiénes acaba de rebasar: quienes estaban arriba o empatadas con su récord anterior y ahora
 * quedaron abajo del nuevo (entrenador, 2026-11-24: "si alguien más juega y me supera, que me
 * llegue una notificación"). A quien ya iba ganando no se le avisa otra vez.
 */
export function superadas(registros: readonly Registro[], jugadoraId: string, antes: number, nuevo: number): string[] {
  if (nuevo <= antes) return [];
  return registros
    .filter((r) => r.clienteId !== jugadoraId && r.mejor > 0 && r.mejor >= antes && r.mejor < nuevo)
    .map((r) => r.clienteId);
}

export interface AvisoSuperada { id: string; titulo: string; texto: string; abrir: { ventana: string } }

/** El aviso para quien fue rebasada. El id fijo evita mandarlo dos veces si se reintenta. */
export function avisoSuperada(superadaId: string, jugadoraId: string, nombre: string, nuevo: number, juego: Juego = TORRE_DISCOS): AvisoSuperada {
  return {
    id: `auto_${juego.clave}_${superadaId}_${jugadoraId}_${nuevo}`,
    titulo: `${nombreVisible(nombre)} te ha superado en ${juego.nombre}`,
    texto: "¡Juega para intentar quitarle su lugar en el marcador!",
    abrir: { ventana: juego.ventana },
  };
}

/**
 * Con cuántas revividas queda su récord tras esta partida, o undefined si no cambia: un récord
 * nuevo trae las suyas, y empatarlo con menos lo deja más limpio.
 */
export function revividasDelRecord(antes: Registro, p: Partida): number | undefined {
  if (p.apilados > antes.mejor) return p.revividas;
  if (p.apilados === antes.mejor && p.apilados > 0 && p.revividas < (antes.revividas ?? 0)) return p.revividas;
  return undefined;
}

/** Guarda la partida (si mejora algo) y devuelve la tabla al día, con si fue récord. */
function guardarPartida(juego: Juego) {
  return onCall({ region: REGION }, async (request) => {
    const clienteId = await clienteDeLaSesion(request);
    await exigirAdministradorSiHaceFalta(juego, clienteId);
    const partida = partidaValida(request.data, juego);
    if (!partida) throw new HttpsError("invalid-argument", "partida_invalida");

    const firestore = db();
    // El nombre de hoy: si el entrenador lo corrige, la tabla se pone al día en su próxima partida.
    const nombre = ((await firestore.collection("clientes").doc(clienteId).get()).get("nombre") as string | undefined)?.trim() || "";
    const ref = firestore.collection(juego.coleccion).doc(clienteId);
    const semana = lunesDe(hoyEnMazatlan());
    const { record, mejorAntes, nivelAntes } = await firestore.runTransaction(async (tx) => {
      const antes = registroDeJuego(juego, registroDesdeDoc(clienteId, (await tx.get(ref)).data() ?? {}));
      const revividas = revividasDelRecord(antes, partida);
      // La tabla semanal: su mejor de esta semana, y fuera las semanas que ya no se guardan.
      const semanal: Record<string, number | FieldValue> = { [semana]: Math.max(antes.semanal?.[semana] ?? 0, partida.apilados) };
      for (const vieja of semanasViejas(antes.semanal ?? {}, semana)) semanal[vieja] = FieldValue.delete();
      tx.set(ref, {
        nombre,
        semanal,
        mejor: Math.max(antes.mejor, partida.apilados),
        ...(juego.jefes ? { nivelMejor: Math.max(antes.nivelMejor ?? 0, partida.nivel ?? 0) } : {}),
        partidas: FieldValue.increment(1),
        ultima: FieldValue.serverTimestamp(),
        ...(partida.apilados > antes.mejor ? { mejorEn: hoyEnMazatlan() } : {}),
        ...(revividas !== undefined ? { revividas } : {}),
      }, { merge: true });
      return { record: partida.apilados > antes.mejor, mejorAntes: antes.mejor, nivelAntes: antes.nivelMejor ?? 0 };
    });
    // El registro por fecha del administrador (`uso.ts`): un intento más hoy en este juego. Si
    // falla, la partida ya quedó guardada.
    try {
      await firestore.collection("uso").doc(clienteId).set({
        nombre, diario: { [hoyEnMazatlan()]: { [juego.clave]: FieldValue.increment(1) } },
      }, { merge: true });
    } catch (error) {
      logger.error("No se pudo anotar el intento del día", { clienteId, juego: juego.clave, error });
    }
    const [snap, banners] = await Promise.all([firestore.collection(juego.coleccion).get(), bannersPuestos()]);
    const registros = snap.docs.map((d) => registroDeJuego(juego, registroDesdeDoc(d.id, d.data())));
    if (record) await avisarSuperadas(juego, registros, clienteId, nombre, mejorAntes, partida.apilados);
    const hoy = hoyEnMazatlan();
    // Misiones (2026-12-08): quién va primero esta semana (para "1er lugar 8 horas")…
    await actualizarLider(juego.clave, semana, registros.map((r) => ({ clienteId: r.clienteId, puntos: r.semanal?.[semana] ?? 0 })));
    // …y la partida cuenta, y regresa lo que avanzó para el aviso de 3 s.
    const avances = await registrarEnMisiones(clienteId, (c) => contarPartida(c, { juego: juego.clave, puntos: partida.apilados, record, hoy, lunes: semana, hazanas: hazanasDePartida(juego.clave, partida) }));
    // Hit It: los jefes que acaba de vencer (los niveles que pasó por primera vez) dan su premio.
    const premiosJefe = juego.jefes ? await darPremiosDeJefes(clienteId, jefesNuevos(nivelAntes, partida.nivel ?? 0)) : null;
    const cofres = juego.jefes ? await cofresDeJefe(clienteId) : null;
    const [monedaGloton, monedaPartida, vidaPartida] = await Promise.all([
      record ? monedaDelGloton(clienteId, juego.nombre) : Promise.resolve(false),
      partida.monedaEnPartida ? monedaDeLaPartida(clienteId, hoy) : Promise.resolve(false),
      partida.vidaEnPartida ? vidaDeLaPartida(clienteId, hoy) : Promise.resolve(false),
    ]);
    return {
      record,
      tabla: { ...tablasDe(juego, registros, clienteId, banners, hoy), ...(cofres ? { cofres } : {}) },
      ...(monedaGloton ? { monedaGloton } : {}),
      ...(monedaPartida ? { monedaPartida } : {}),
      ...(vidaPartida ? { vidaPartida } : {}),
      ...(premiosJefe ? { premiosJefe } : {}),
      ...(avances.length ? { avances } : {}),
    };
  });
}

/**
 * Gato naranja (poderes de las mascotas, entrenador 2026-12-06): con el poder activo, cada
 * récord personal da 1 moneda. Si falla, la partida ya quedó guardada.
 */
async function monedaDelGloton(clienteId: string, nombreJuego: string): Promise<boolean> {
  try {
    const ref = refCartera(clienteId);
    if (razaPuesta(carteraDesdeDoc((await ref.get()).data())) !== "naranja") return false;
    const racha = await rachaPoderesDe(clienteId);
    return await db().runTransaction(async (tx) => {
      const c = carteraDesdeDoc((await tx.get(ref)).data());
      if (!poderActivo(c, racha, "naranja")) return false;
      tx.set(ref, { monedas: c.monedas + 1 }, { merge: true });
      anotarMovimiento(tx, clienteId, 1, TEXTOS_MOVIMIENTO.gloton(nombreJuego));
      return true;
    });
  } catch (error) {
    logger.error("No se pudo dar la moneda del gato naranja", { clienteId, error });
    return false;
  }
}

/**
 * Moneda rara encontrada durante una partida (entrenador, 2026-12-07): tope estricto de 2 por
 * día por usuario (hora de Mazatlán). Si falla, la partida ya quedó guardada.
 */
async function monedaDeLaPartida(clienteId: string, hoy: string): Promise<boolean> {
  try {
    const ref = refCartera(clienteId);
    return await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.data() as { monedasPartida?: { fecha?: unknown; cuantas?: unknown } } | undefined;
      const reg = data?.monedasPartida;
      const prev = reg?.fecha === hoy && typeof reg.cuantas === "number" && Number.isInteger(reg.cuantas) && reg.cuantas >= 0 ? reg.cuantas : 0;
      if (prev >= TOPE_MONEDAS_PARTIDA_DIA) return false;
      const c = carteraDesdeDoc(data);
      tx.set(ref, { monedas: c.monedas + 1, monedasPartida: { fecha: hoy, cuantas: prev + 1 } }, { merge: true });
      anotarMovimiento(tx, clienteId, 1, TEXTOS_MOVIMIENTO.premioPartida());
      return true;
    });
  } catch (error) {
    logger.error("No se pudo dar la moneda de la partida", { clienteId, error });
    return false;
  }
}

/**
 * Vida extra rara encontrada durante una partida (entrenador, 2026-12-07): tope estricto de 1 por
 * día por usuario (hora de Mazatlán). Si falla, la partida ya quedó guardada.
 */
async function vidaDeLaPartida(clienteId: string, hoy: string): Promise<boolean> {
  try {
    const ref = refCartera(clienteId);
    return await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.data() as { vidasPartida?: { fecha?: unknown; cuantas?: unknown } } | undefined;
      const reg = data?.vidasPartida;
      const prev = reg?.fecha === hoy && typeof reg.cuantas === "number" && Number.isInteger(reg.cuantas) && reg.cuantas >= 0 ? reg.cuantas : 0;
      if (prev >= TOPE_VIDAS_PARTIDA_DIA) return false;
      const c = carteraDesdeDoc(data);
      tx.set(ref, { vidas: c.vidas + 1, vidasPartida: { fecha: hoy, cuantas: prev + 1 } }, { merge: true });
      return true;
    });
  } catch (error) {
    logger.error("No se pudo dar la vida extra de la partida", { clienteId, error });
    return false;
  }
}

/**
 * Reclama al instante una moneda o vida extra encontrada durante una partida (tope 2 monedas y
 * 1 vida extra al día por usuario). Así el jugador la recibe de inmediato sin esperar a morir.
 */
export const reclamarPremioPartida = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const tipo = (request.data as { tipo?: unknown } | undefined)?.tipo;
  if (tipo !== "moneda" && tipo !== "vida") throw new HttpsError("invalid-argument", "premio_invalido");
  const hoy = hoyEnMazatlan();
  const ok = tipo === "moneda" ? await monedaDeLaPartida(clienteId, hoy) : await vidaDeLaPartida(clienteId, hoy);
  return { ok };
});

/**
 * Les deja el aviso en `notificaciones/`: el trigger `enviarNotificacion` lo pone en su buzón y
 * lo manda a sus teléfonos (solo a las activas con notificaciones encendidas). Si falla, la
 * partida ya quedó guardada: no se le avisa, pero no se pierde nada.
 */
async function avisarSuperadas(juego: Juego, registros: readonly Registro[], jugadoraId: string, nombre: string, antes: number, nuevo: number): Promise<void> {
  const ids = superadas(registros, jugadoraId, antes, nuevo);
  if (ids.length === 0) return;
  try {
    const lote = db().batch();
    for (const id of ids) {
      const a = avisoSuperada(id, jugadoraId, nombre, nuevo, juego);
      lote.set(db().collection("notificaciones").doc(a.id), {
        id: a.id, titulo: a.titulo, texto: a.texto,
        destino: "elegidas", clientesElegidos: [id],
        creada: FieldValue.serverTimestamp(), estado: "pendiente", enviadas: 0, fallidas: 0,
        automatico: juego.clave, abrir: a.abrir,
      });
    }
    await lote.commit();
  } catch (error) {
    logger.error(`No se pudo avisar a las superadas en ${juego.nombre}`, { jugadoraId, error });
  }
}

/** Un juego en pruebas solo lo abre quien tiene `esAdministrador`; a las demás se les niega. */
async function exigirAdministradorSiHaceFalta(juego: Juego, clienteId: string): Promise<void> {
  if (!juego.soloAdministrador) return;
  const admin = (await db().collection("clientes").doc(clienteId).get()).get("esAdministrador") === true;
  if (!admin) throw new HttpsError("permission-denied", "juego_en_pruebas");
}

function tabla(juego: Juego) {
  return onCall({ region: REGION }, async (request) => {
    const clienteId = await clienteDeLaSesion(request);
    await exigirAdministradorSiHaceFalta(juego, clienteId);
    return leerTabla(juego, clienteId);
  });
}

/**
 * Hit It: la clienta venció a un jefe. Si es la primera vez que lo vence, gana su cuchillo. Se pide
 * que ya tenga guardado un mejor nivel igual o mayor (el nivel del jefe se guardó antes).
 */
export const jefeVencidoHitIt = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministradorSiHaceFalta(HIT_IT, clienteId);
  const d = (request.data ?? {}) as { jefe?: unknown; nivel?: unknown };
  const jefe = jefeValido(d.jefe, d.nivel);
  if (!jefe) throw new HttpsError("invalid-argument", "jefe_invalido");
  const nivelMejor = registroDeJuego(HIT_IT, registroDesdeDoc(clienteId, (await db().collection(HIT_IT.coleccion).doc(clienteId).get()).data() ?? {})).nivelMejor ?? 0;
  if (nivelMejor < (d.nivel as number)) throw new HttpsError("failed-precondition", "nivel_no_alcanzado");
  return darCuchilloDeJefe(clienteId, jefe);
});

export const guardarPartidaDiscos = guardarPartida(TORRE_DISCOS);
export const tablaDiscos = tabla(TORRE_DISCOS);
export const guardarPartidaKettlebell = guardarPartida(KETTLEBELL_BIRD);
export const tablaKettlebell = tabla(KETTLEBELL_BIRD);
export const guardarPartidaBoxJump = guardarPartida(BOX_JUMP);
export const tablaBoxJump = tabla(BOX_JUMP);
export const guardarPartidaPesaRun = guardarPartida(PESA_RUN);
export const tablaPesaRun = tabla(PESA_RUN);
export const guardarPartidaTurboShake = guardarPartida(TURBO_SHAKE);
export const tablaTurboShake = tabla(TURBO_SHAKE);
export const guardarPartidaHitIt = guardarPartida(HIT_IT);
export const tablaHitIt = tabla(HIT_IT);
