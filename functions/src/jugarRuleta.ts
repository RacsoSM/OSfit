import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { faltaQueRompioLaRacha, type AsistenciaParaRacha } from "./faltaRompio";
import { fechasQueCuentan, rachaMasLarga } from "./rachas";
import {
  COLORES,
  castigoDelMes,
  mesAnterior,
  motivoDeRechazo,
  resolverTirada,
  type Color,
  type EstadoParaJugar,
  type TiradaParaCastigo,
} from "./reglasRuleta";

/** Mismo tope que `CupoRevivesCalculator.MAXIMO_POR_MES` en Kotlin y `cupo.ts` en la web. */
export const MAXIMO_POR_MES = 1;

/**
 * Quien alguna vez llegó a esta racha tiene un revive más al mes, para siempre: aunque la
 * racha se rompa después (entrenador, 2026-10-17). Se deduce de la racha MÁS LARGA de su
 * historial y no se guarda en ningún lado, por lo mismo que el cupo: si el entrenador corrige
 * asistencias, el máximo se corrige solo.
 *
 * GEMELO: `maximoPorMes` en `web/src/cupo.ts` y `CupoRevivesCalculator.maximoPorMes`.
 */
export const RACHA_PARA_REVIVE_EXTRA = 30;

/**
 * Si tiene el revive extra (y la llama azul): llegó alguna vez a una racha de 30, o el
 * entrenador se lo dio a mano con `reviveExtraOtorgado` en su ficha (la excepción de Said,
 * 2026-10-17). Ese campo solo lo escribe el entrenador (`firestore.rules`).
 */
export function tieneReviveExtra(asistencias: AsistenciaParaRacha[], otorgado: boolean): boolean {
  return otorgado || rachaMasLarga(fechasQueCuentan(asistencias)) >= RACHA_PARA_REVIVE_EXTRA;
}

/** 1 al mes para todos (entrenador, 2026-12-06: los demás se compran en la tienda del Arcade). La llama azul ya no da uno extra; se queda como insignia. Antes del castigo de la ruleta. */
export function maximoDeRevives(_asistencias: AsistenciaParaRacha[], _otorgado: boolean): number {
  return MAXIMO_POR_MES;
}

/**
 * El cupo es un solo número, derivado de las asistencias y del castigo del mes anterior.
 *
 * GEMELO: `disponiblesEnElMes` en `web/src/cupo.ts`. Tienen que dar el mismo resultado: el
 * cupo que la página le muestra al cliente y el que el servidor revalida antes de aceptar la
 * tirada son el mismo número, y dos fórmulas distintas para un mismo número es justo lo que
 * el spec prohíbe. Si acá no se restara el castigo, a una clienta castigada (máximo 2) que ya
 * gastó sus 2 revives la página le mostraría cupo 0 y le ofrecería jugar, pero el servidor
 * calcularía cupo 1 y le respondería `todavia_tiene_cupo`, rechazando la tirada que la propia
 * página acaba de ofrecerle — justo a la clienta que ya perdió una vez.
 *
 * [maximo] es el de `maximoDeRevives`: el castigo se le resta a ese (con 4, perder deja 3).
 * Es obligatorio a propósito, para que ningún llamador se quede con el 3 fijo de antes.
 */
export function calcularDisponibles(gastados: number, castigo: number, maximo: number): number {
  return Math.max(maximo - castigo - gastados, 0);
}

/**
 * Código gRPC de "el documento ya existe". Confirmado en `google-gax` (dependencia
 * transitiva de `@google-cloud/firestore`, en `node_modules/google-gax/build/src/status.js`):
 * `Status.ALREADY_EXISTS === 6`. El error que lanza `DocumentReference.create()` sobre un
 * documento existente es un `GoogleError` (`node_modules/google-gax/build/src/googleError.js`)
 * con ese número en `.code`.
 */
const CODIGO_GRPC_DOCUMENTO_EXISTENTE = 6;

/**
 * Distingue "ya existe la tirada de este mes" de cualquier otro fallo de `create()`
 * (permisos, red caída, timeout). Un `catch` sin filtrar tragaría los tres por igual y le
 * diría "ya jugaste" a un cliente que en realidad chocó con un error de red — y encima le
 * haría creer que gastó su tirada del mes sin haberla gastado.
 */
export function esErrorDeDocumentoExistente(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === CODIGO_GRPC_DOCUMENTO_EXISTENTE
  );
}

/**
 * Los campos que el premio le impone a la asistencia justificada, sea que cree el documento
 * o actualice uno existente.
 *
 * `justificadaPorCliente: false` va explícito y no solo se omite: si el entrenador había
 * desmarcado una justificada del cliente (le devolvió el cupo, así que quedó `justificada:
 * false` pero `justificadaPorCliente` se quedó en `true`), un `update` que solo tocara
 * `justificada` y `ganadaEnRuleta` dejaría las dos banderas en `true` — y `gastadosEnElMes`
 * contaría el premio como un revive gastado por el cliente. El premio se cobraría a sí mismo,
 * que es exactamente lo que existe `ganadaEnRuleta` para evitar.
 */
export const CAMPOS_PREMIO = {
  justificada: true,
  ganadaEnRuleta: true,
  justificadaPorCliente: false,
} as const;

/** Lo mínimo que necesita `crearJustificarFalta` de una asistencia ya existente. */
export interface AsistenciaExistente {
  update: (campos: Record<string, unknown>) => Promise<void>;
}

/**
 * Fábrica de `justificarFalta` para `aplicarTirada`, separada del `onCall` por el mismo
 * motivo que `aplicarTirada` se separó del resto: así se prueba en Node con un Firestore de
 * mentiras, sin arrastrar un documento ni una consulta reales.
 */
export function crearJustificarFalta(deps: {
  clienteId: string;
  buscarExistente: (fecha: string) => AsistenciaExistente | undefined;
  crearAsistencia: (datos: Record<string, unknown>) => Promise<void>;
}): (fecha: string) => Promise<void> {
  return async (fecha: string) => {
    const existente = deps.buscarExistente(fecha);
    if (existente) {
      await existente.update({ ...CAMPOS_PREMIO });
    } else {
      await deps.crearAsistencia({
        id: "",
        clienteId: deps.clienteId,
        fecha,
        asistio: false,
        ...CAMPOS_PREMIO,
        diaRutinaRealizado: null,
        nota: "",
        horaLlegada: null,
        horaSalida: null,
        duracionMinutos: null,
      });
    }
  };
}

export interface DepsTirada {
  estado: EstadoParaJugar;
  apostado: Color;
  mes: string;
  hoy: string;
  /** Inyectada para poder fijarla en las pruebas. En producción es `Math.random`. */
  azar: () => number;
  registrarTirada: (tirada: {
    mes: string;
    color: Color;
    gano: boolean;
    fecha: string;
  }) => Promise<void>;
  justificarFalta: (fecha: string) => Promise<void>;
}

/**
 * El núcleo: decide y manda escribir, sin saber qué es Firestore.
 *
 * Lanza un `Error` con el motivo como mensaje; el callable lo traduce a `HttpsError`. Así
 * esto se prueba en Node sin arrastrar `firebase-functions`.
 */
export async function aplicarTirada(deps: DepsTirada): Promise<{ gano: boolean; color: Color }> {
  if (!COLORES.includes(deps.apostado)) throw new Error("color_invalido");

  const motivo = motivoDeRechazo(deps.estado);
  if (motivo !== null) throw new Error(motivo);

  const resultado = resolverTirada(deps.apostado, deps.azar());

  // La tirada se registra SIEMPRE y primero: es lo que consume la oportunidad del mes. Si se
  // registrara después de justificar, una falla entre las dos escrituras le dejaría al
  // cliente el premio y la tirada intacta.
  await deps.registrarTirada({
    mes: deps.mes,
    color: resultado.color,
    gano: resultado.gano,
    fecha: deps.hoy,
  });

  if (resultado.gano) {
    // `faltaRota` no puede ser null acá: `motivoDeRechazo` ya devolvió `sin_falta_reparable`.
    await deps.justificarFalta(deps.estado.faltaRota as string);
  }

  return resultado;
}

/**
 * `color_invalido` va en `invalid-argument` y NO en `failed-precondition`, que es donde estaba.
 *
 * No es cosmético: la página traduce `failed-precondition` a "Ya no hay nada que revivir", y
 * eso es una frase sobre el estado de la clienta. Cuando el 2026-09-22 la web empezó a mandar
 * "rojo" contra una función desplegada que todavía esperaba "primario", la clienta —y quien
 * estaba depurando— leyó que no tenía ninguna falta que reparar, cuando lo que pasaba era que
 * el cliente y el servidor no hablaban el mismo idioma. Un desajuste de contrato tiene que
 * verse como un error, no disfrazarse de estado.
 */
const CODIGO_HTTP: Record<
  string,
  "failed-precondition" | "already-exists" | "permission-denied" | "invalid-argument"
> = {
  cuenta_pausada: "permission-denied",
  sin_falta_reparable: "failed-precondition",
  todavia_tiene_cupo: "failed-precondition",
  ya_jugo: "already-exists",
  color_invalido: "invalid-argument",
};

/**
 * La ruleta: el cliente sin cupo y con la racha rota apuesta a un color. Si acierta se le
 * justifica la falta sin gastar cupo; si falla, el mes siguiente tendrá un revive menos (2 en vez
 * de 3, o 3 en vez de 4).
 *
 * TODO lo que manda la página se revalida acá. Igual que `revivirRacha` no confía en la fecha
 * que le mandan, esta no confía en "te juro que no tengo vidas": el cupo y la falta rota se
 * recalculan sobre el historial real.
 */
export const jugarRuleta = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const datos = request.data as { color?: unknown } | undefined;
  const apostado = datos?.color as Color;

  const firestore = db();
  const hoy = hoyEnMazatlan();
  const mes = hoy.slice(0, 7);

  const clienteSnap = await firestore.collection("clientes").doc(clienteId).get();
  const activo = clienteSnap.get("activo") === true;
  const otorgado = clienteSnap.get("reviveExtraOtorgado") === true;

  const todas = await firestore.collection("asistencias").where("clienteId", "==", clienteId).get();
  const asistencias: (AsistenciaParaRacha & { justificadaPorCliente: boolean })[] = todas.docs.map(
    (d) => ({
      fecha: typeof d.get("fecha") === "string" ? (d.get("fecha") as string) : "",
      asistio: d.get("asistio") === true,
      justificada: d.get("justificada") === true,
      justificadaPorCliente: d.get("justificadaPorCliente") === true,
    })
  );

  const gastados = asistencias.filter(
    (a) => a.justificadaPorCliente && a.justificada && a.fecha.startsWith(`${mes}-`)
  ).length;

  // El castigo se lee del mismo documento que le da a la página su cupo: `ruletas/{cliente}
  // _{mes anterior}`. No hacerlo sería tener dos fórmulas para el mismo cupo (ver el
  // comentario de `calcularDisponibles`).
  const tiradaAnteriorSnap = await firestore
    .collection("ruletas")
    .doc(`${clienteId}_${mesAnterior(mes)}`)
    .get();
  const tiradaAnterior: TiradaParaCastigo | null = tiradaAnteriorSnap.exists
    ? { gano: tiradaAnteriorSnap.get("gano") === true }
    : null;
  const disponibles = calcularDisponibles(gastados, castigoDelMes(tiradaAnterior), maximoDeRevives(asistencias, otorgado));

  const refTirada = firestore.collection("ruletas").doc(`${clienteId}_${mes}`);
  const yaJugo = (await refTirada.get()).exists;

  try {
    return await aplicarTirada({
      estado: {
        activo,
        faltaRota: faltaQueRompioLaRacha(asistencias, hoy),
        disponibles,
        yaJugo,
      },
      apostado,
      mes,
      hoy,
      azar: Math.random,
      // `create()` y no `set()`: si el documento ya existe la escritura falla sola. Es lo que
      // hace atómico el "una tirada por mes" contra dos toques simultáneos desde dos
      // teléfonos, que la lectura de `yaJugo` de arriba no puede evitar por sí sola.
      registrarTirada: async (tirada) => {
        try {
          await refTirada.create({ clienteId, ...tirada });
        } catch (error) {
          if (esErrorDeDocumentoExistente(error)) throw new Error("ya_jugo");
          // Cualquier otro fallo (permisos, red caída, timeout) se deja propagar tal cual,
          // para que salga como fallo genérico y no como "ya jugaste este mes".
          throw error;
        }
      },
      justificarFalta: crearJustificarFalta({
        clienteId,
        buscarExistente: (fecha) => {
          const doc = todas.docs.find((d) => d.get("fecha") === fecha);
          return doc ? { update: (campos) => doc.ref.update(campos).then(() => {}) } : undefined;
        },
        crearAsistencia: (datos) => firestore.collection("asistencias").add(datos).then(() => {}),
      }),
    });
  } catch (error) {
    const motivo = (error as Error).message;
    const codigo = CODIGO_HTTP[motivo];
    if (codigo) throw new HttpsError(codigo, motivo);
    throw error;
  }
});
