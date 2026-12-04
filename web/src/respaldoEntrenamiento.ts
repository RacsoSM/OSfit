import { paraEnviar, soloCompletas, type Borrador, type Envio } from "./registro";

/**
 * La copia del entrenamiento abierto en el servidor (entrenador, 2026-12-04): si la clienta no
 * toca "Terminar" y no vuelve a abrir la app, el servidor lo cierra solo a las 4 horas
 * (`functions/src/entrenamientoAbierto.ts`) y su día ya no queda en gris. La primera copia
 * también marca la asistencia, por si al iniciar no había señal.
 *
 * Se manda la última copia, a lo más una cada `ESPERA_MS` mientras anota (la primera de un
 * entrenamiento, al momento), y al esconder la app. Se guarda en el teléfono hasta que llega:
 * sin señal o con el modo sin datos, se manda después, como la cola de entrenamientos.
 */

export type Respaldo =
  | { id: string; fecha: string; iniciado: number; anotado?: number; terminadaEn?: number; envio: Envio | null }
  | { borrar: true; id: string };

/** La copia de un entrenamiento abierto, con solo lo completo. Null si no aplica (editar uno viejo). */
export function respaldoDeBorrador(b: Borrador): Respaldo | null {
  if (b.edicion || typeof b.iniciado !== "number") return null;
  const e = paraEnviar(soloCompletas(b));
  return {
    id: b.id, fecha: b.fecha, iniciado: b.iniciado,
    ...(typeof b.anotado === "number" ? { anotado: b.anotado } : {}),
    envio: e.ok ? e.datos : null,
  };
}

/** La copia de uno ya terminado que espera en la cola: si no llega, el servidor lo guarda. */
export function respaldoDeEnvio(e: Envio): Respaldo | null {
  if (typeof e.iniciadaEn !== "number" || !e.fecha) return null;
  return {
    id: e.id, fecha: e.fecha, iniciado: e.iniciadaEn,
    ...(typeof e.terminadaEn === "number" ? { terminadaEn: e.terminadaEn } : {}),
    envio: e,
  };
}

const LLAVE = "osfit:respaldo-entrenamiento";
export const ESPERA_MS = 20_000;

export interface OpcionesRespaldo {
  /** Cada clienta con su copia: si otra entra en el mismo teléfono no se manda a su nombre. */
  clienteId: string;
  almacen: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  enviar: (r: Respaldo) => Promise<unknown>;
  /** Si se puede mandar ahora (con señal y sin el modo sin datos). */
  puede: () => boolean;
  esperar?: (f: () => void, ms: number) => unknown;
}

export function crearRespaldo(o: OpcionesRespaldo) {
  const esperar = o.esperar ?? ((f, ms) => setTimeout(f, ms));
  let programado = false;
  let enviando = false;
  let otraVuelta = false;
  let ultimoId: string | null = null;
  const llave = `${LLAVE}:${o.clienteId}`;

  const leer = (): string | null => { try { return o.almacen?.getItem(llave) ?? null; } catch { return null; } };
  const quitar = (): void => { try { o.almacen?.removeItem(llave); } catch { /* nada */ } };

  async function mandar(): Promise<void> {
    programado = false;
    const texto = leer();
    if (!texto || !o.puede()) return;
    if (enviando) { otraVuelta = true; return; }
    enviando = true;
    otraVuelta = false;
    try {
      await o.enviar(JSON.parse(texto) as Respaldo);
      // Si mientras se mandaba anotó otra copia, esa se queda para la siguiente vuelta.
      if (leer() === texto) quitar();
    } catch (error) {
      // Rechazada para siempre (datos que no sirven): reintentarla no la arregla.
      const codigo = (error as { code?: unknown } | null)?.code;
      if (codigo === "functions/invalid-argument" && leer() === texto) quitar();
    } finally {
      enviando = false;
      if (otraVuelta) void mandar();
    }
  }

  return {
    /** Anota la copia más nueva y la manda pronto (al momento si es de otro entrenamiento o es borrar). */
    anotar(r: Respaldo): void {
      try { o.almacen?.setItem(llave, JSON.stringify(r)); } catch { /* sin almacenamiento, se intenta igual */ }
      const nuevo = r.id !== ultimoId || "borrar" in r;
      ultimoId = r.id;
      if (nuevo) { void mandar(); return; }
      if (!programado) { programado = true; esperar(() => void mandar(), ESPERA_MS); }
    },
    /** Manda la que esté pendiente (al abrir, al volver la señal, cada minuto, al esconder la app). */
    mandar,
  };
}
