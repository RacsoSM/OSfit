import { onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { tieneReviveExtra } from "./jugarRuleta";
import { fechasQueCuentan, rachaActual, rachaMasLarga } from "./rachas";

/**
 * El ranking de rachas que ve la web del cliente. Ver
 * `docs/superpowers/specs/2026-09-24-ranking-rachas-design.md`.
 *
 * Lo calcula el servidor porque las reglas solo dejan que cada cliente lea sus propias
 * asistencias, y abrirlas para esto expondria el historial completo de los demas. Aca se lee
 * todo con el Admin SDK y al navegador solo viaja lo que se pinta.
 */

export interface FilaRanking {
  puesto: number;
  nombre: string;
  racha: number;
  esTuyo: boolean;
  /**
   * Su llama va azul: alguna vez llegó a una racha de 30 (la del revive extra, ver
   * `maximoDeRevives`). Va en las dos pestañas, porque es de la persona y no de la racha.
   */
  llamaAzul: boolean;
}

export interface Ranking {
  /** Solo clientes activos. */
  actual: FilaRanking[];
  /** Todos, activos e inactivos: el salon de la fama. */
  historica: FilaRanking[];
}

export interface ClienteParaRanking {
  id: string;
  nombre: string;
  activo: boolean;
  /** El revive extra a mano: su llama va azul aunque no haya llegado a 30. */
  reviveExtraOtorgado: boolean;
}

export interface AsistenciaParaRanking {
  clienteId: string;
  fecha: string;
  asistio: boolean;
  justificada: boolean;
}

/** `activo` ausente o de tipo raro cuenta como inactivo: sale de la actual, sigue en la historica. */
export function clienteDesdeDoc(id: string, datos: Record<string, unknown>): ClienteParaRanking {
  const nombre = typeof datos.nombre === "string" && datos.nombre.trim() !== "" ? datos.nombre : "Sin nombre";
  return { id, nombre, activo: datos.activo === true, reviveExtraOtorgado: datos.reviveExtraOtorgado === true };
}

/** Mismo formato que valida `revivirRacha.ts`: AAAA-MM-DD. */
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function asistenciaDesdeDoc(datos: Record<string, unknown>): AsistenciaParaRanking | null {
  if (typeof datos.clienteId !== "string" || typeof datos.fecha !== "string") return null;
  // Sin esto, una fecha con formato raro (typo, migracion vieja) hacia que `moverDias`
  // recibiera un Date invalido y tronara con RangeError, tumbando el ranking para TODOS los
  // clientes por el dato de uno solo.
  if (!FORMATO_FECHA.test(datos.fecha)) return null;
  return {
    clienteId: datos.clienteId,
    fecha: datos.fecha,
    asistio: datos.asistio === true,
    justificada: datos.justificada === true,
  };
}

/**
 * Racha descendente y, dentro de un empate, alfabetico para que la lista no baile entre
 * aperturas. Los empates comparten puesto, y el puesto es DENSO (1, 1, 2, 2), no de
 * competencia (1, 1, 3, 3): en un top visible, saltarse puestos por un empate se lee como un
 * error, aunque cuente bien cuantas personas van arriba. Distinto del `calcularRanking` de
 * Kotlin (otra pantalla): ahi lo que importa es cuantas clientas van arriba, no el numero del
 * puesto que se muestra.
 */
function ordenar(filas: Omit<FilaRanking, "puesto">[]): FilaRanking[] {
  const ordenadas = [...filas].sort((a, b) => b.racha - a.racha || a.nombre.localeCompare(b.nombre, "es"));
  let puesto = 0;
  return ordenadas.map((f, i) => {
    if (i === 0 || f.racha !== ordenadas[i - 1].racha) puesto += 1;
    return { puesto, nombre: f.nombre, racha: f.racha, esTuyo: f.esTuyo, llamaAzul: f.llamaAzul };
  });
}

export function armarRanking(
  clientes: ClienteParaRanking[],
  asistencias: AsistenciaParaRanking[],
  clienteId: string,
  hoy: string
): Ranking {
  const porCliente = new Map<string, AsistenciaParaRanking[]>();
  for (const a of asistencias) {
    const lista = porCliente.get(a.clienteId);
    if (lista) lista.push(a);
    else porCliente.set(a.clienteId, [a]);
  }

  const actual: Omit<FilaRanking, "puesto">[] = [];
  const historica: Omit<FilaRanking, "puesto">[] = [];
  for (const c of clientes) {
    const suyas = porCliente.get(c.id) ?? [];
    const cuentan = fechasQueCuentan(suyas);
    const esTuyo = c.id === clienteId;
    const masLarga = rachaMasLarga(cuentan);
    const llamaAzul = tieneReviveExtra(suyas, c.reviveExtraOtorgado);
    if (c.activo) actual.push({ nombre: c.nombre, racha: rachaActual(cuentan, hoy), esTuyo, llamaAzul });
    historica.push({ nombre: c.nombre, racha: masLarga, esTuyo, llamaAzul });
  }
  return { actual: ordenar(actual), historica: ordenar(historica) };
}

/**
 * Solo lectura: no escribe nada. Se piden las dos colecciones completas una vez cada una; para
 * un gimnasio son pocas lecturas. Si algun dia pesa, la mejora es cachear el resultado unos
 * minutos (ver el spec).
 */
export const obtenerRanking = onCall({ region: REGION }, async (request): Promise<Ranking> => {
  const clienteId = await clienteDeLaSesion(request);
  const firestore = db();
  const [clientesSnap, asistenciasSnap] = await Promise.all([
    firestore.collection("clientes").get(),
    firestore.collection("asistencias").get(),
  ]);
  const clientes = clientesSnap.docs.filter((d) => d.get("esInvitada") !== true).map((d) => clienteDesdeDoc(d.id, d.data()));
  const asistencias = asistenciasSnap.docs
    .map((d) => asistenciaDesdeDoc(d.data()))
    .filter((a): a is AsistenciaParaRanking => a !== null);
  return armarRanking(clientes, asistencias, clienteId, hoyEnMazatlan());
});
