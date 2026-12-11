/**
 * Lo del Arcade que se hizo sin internet y espera a mandarse: las partidas terminadas y los
 * jefes vencidos de Hit It.
 *
 * Los juegos ya funcionan sin red (la página y sus pedazos están guardados por el service
 * worker); lo que no podían era guardar el marcador: reintentaban en memoria y, al cerrar o
 * recargar la página, se perdía. Aquí se guarda en el teléfono (como `cola.ts` con los
 * entrenamientos) y se manda solo cuando vuelve la señal: al abrir la página, al recuperar la
 * conexión y cada minuto mientras quede algo.
 *
 * El orden importa: un jefe vencido se reclama con el nivel que el servidor ya tiene, así que
 * se manda siempre después de las partidas que lo anteceden. Se manda en orden y se frena en
 * el primero que falla por la red.
 *
 * Cada pendiente lleva de quién es: en un teléfono compartido, lo de una clienta no se manda
 * con la sesión de otra.
 */
import type { EnvioPartida } from "./ui/juegoDiscos";

export const LLAVE_COLA_ARCADE = "osfit:cola-arcade";
/** Tope de pendientes: una persona sin señal semanas no llena el teléfono. Se quedan los más nuevos. */
export const MAX_PENDIENTES = 60;

export type JuegoArcade = "discos" | "kettlebell" | "boxjump" | "pesarun" | "turboshake" | "hitit";

export type Tarea =
  | { tipo: "partida"; juego: JuegoArcade; envio: EnvioPartida }
  | { tipo: "jefe"; jefe: string; nivel: number };

export interface Pendiente { clienteId: string; tarea: Tarea }

const JUEGOS: readonly string[] = ["discos", "kettlebell", "boxjump", "pesarun", "turboshake", "hitit"];

function tareaValida(t: unknown): t is Tarea {
  if (typeof t !== "object" || t === null) return false;
  const x = t as Record<string, unknown>;
  if (x.tipo === "partida") {
    const e = x.envio as Record<string, unknown> | null;
    return typeof x.juego === "string" && JUEGOS.includes(x.juego) && typeof e === "object" && e !== null &&
      typeof e.puntos === "number" && typeof e.apilados === "number" && typeof e.duracionMs === "number";
  }
  return x.tipo === "jefe" && typeof x.jefe === "string" && typeof x.nivel === "number";
}

/** La cola guardada, o vacía si no hay o está dañada: un texto roto no tumba la página. */
export function leerColaArcade(texto: string | null): Pendiente[] {
  if (!texto) return [];
  try {
    const datos: unknown = JSON.parse(texto);
    if (!Array.isArray(datos)) return [];
    return datos.filter((p): p is Pendiente =>
      typeof p === "object" && p !== null && typeof (p as Pendiente).clienteId === "string" && tareaValida((p as Pendiente).tarea));
  } catch {
    return [];
  }
}

export interface AlmacenArcade {
  leer(): Pendiente[];
  guardar(cola: Pendiente[]): void;
}

export function almacenColaArcade(almacen: Storage | null): AlmacenArcade {
  return {
    leer() {
      try { return leerColaArcade(almacen?.getItem(LLAVE_COLA_ARCADE) ?? null); } catch { return []; }
    },
    guardar(cola) {
      try {
        if (cola.length === 0) almacen?.removeItem(LLAVE_COLA_ARCADE);
        else almacen?.setItem(LLAVE_COLA_ARCADE, JSON.stringify(cola.slice(-MAX_PENDIENTES)));
      } catch { /* almacén lleno o bloqueado: no hay dónde guardar */ }
    },
  };
}

export function pendientesArcadeDe(cola: readonly Pendiente[], clienteId: string): Pendiente[] {
  return cola.filter((p) => p.clienteId === clienteId);
}

/** Lo que el servidor rechazó para siempre: reintentarlo nunca va a pasar. Lo demás (sin red, servidor caído) se queda. */
export function rechazoDefinitivoArcade(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "functions/invalid-argument" || code === "functions/permission-denied";
}

/** El error con que un juego sabe que su marcador quedó guardado en el teléfono: no debe reintentar ni avisar de fallo. */
export const CODIGO_EN_COLA = "osfit/en-cola";
export function errorEnCola(): Error & { code: string } {
  return Object.assign(new Error("Guardado en el teléfono para mandarlo con internet"), { code: CODIGO_EN_COLA });
}
export function estaEnCola(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === CODIGO_EN_COLA;
}

/**
 * Manda los pendientes de esta clienta, en orden, y devuelve cuántos quedan. Se detiene en el
 * primero que falla por la red.
 */
export async function enviarColaArcade(
  almacen: AlmacenArcade,
  clienteId: string,
  enviar: (t: Tarea) => Promise<unknown>
): Promise<number> {
  for (;;) {
    const siguiente = pendientesArcadeDe(almacen.leer(), clienteId)[0];
    if (!siguiente) break;
    try {
      await enviar(siguiente.tarea);
    } catch (error) {
      if (!rechazoDefinitivoArcade(error)) break;
      console.warn("Arcade: el servidor rechazó un pendiente, se quita", siguiente.tarea, error);
    }
    // Se relee: pudo llegar algo nuevo mientras se mandaba. Se quita por contenido, no por posición.
    const actual = almacen.leer();
    const i = actual.findIndex((x) => x.clienteId === clienteId && JSON.stringify(x.tarea) === JSON.stringify(siguiente.tarea));
    if (i >= 0) almacen.guardar([...actual.slice(0, i), ...actual.slice(i + 1)]);
  }
  return pendientesArcadeDe(almacen.leer(), clienteId).length;
}

/**
 * Manda ya, o guarda para después. Si no hay red a la vista (`sinRed`) o ya hay algo esperando
 * (el orden manda), se guarda y se avisa al juego con `errorEnCola`. Si el envío falla por la
 * red, también se guarda. Si el servidor lo rechaza, el error pasa tal cual.
 */
export async function enviarOGuardar<R>(
  almacen: AlmacenArcade,
  clienteId: string,
  tarea: Tarea,
  enviar: (t: Tarea) => Promise<R>,
  sinRed: () => boolean
): Promise<R> {
  const guardar = (): never => {
    almacen.guardar([...almacen.leer(), { clienteId, tarea }]);
    throw errorEnCola();
  };
  if (sinRed() || pendientesArcadeDe(almacen.leer(), clienteId).length > 0) return guardar();
  try {
    return await enviar(tarea);
  } catch (error) {
    if (rechazoDefinitivoArcade(error) || (error as { code?: unknown } | null)?.code === "functions/failed-precondition") throw error;
    return guardar();
  }
}
