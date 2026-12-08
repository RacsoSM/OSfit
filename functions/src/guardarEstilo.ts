import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";

/**
 * Los estilos que se pueden guardar.
 *
 * GEMELO: los ids de `ESTILOS` en `web/src/estilo.ts`. Si se agrega un estilo allá y no acá,
 * la clienta lo ve en su teléfono pero no se le guarda en la cuenta.
 */
export const ESTILOS_VALIDOS = ["clasico", "pixel", "neon", "comic", "minimalista", "sakura", "halloween", "navidad"] as const;

export function esEstiloValido(valor: unknown): valor is (typeof ESTILOS_VALIDOS)[number] {
  return typeof valor === "string" && (ESTILOS_VALIDOS as readonly string[]).includes(valor);
}

/**
 * El estilo de la página, guardado en la cuenta de la clienta y no en su navegador: así lo ve
 * igual en cualquier teléfono.
 *
 * Pasa por acá y no por una regla que la deje escribir su documento porque la página no
 * escribe en Firestore por su cuenta (ver `web/src/acciones.ts`). Con una regla, cualquiera
 * con su sesión podría reescribir desde la consola cualquier campo que la regla se olvidara de
 * cerrar; acá solo se toca `estiloWeb`, y solo con un valor del catálogo.
 *
 * `update` y no `set`: el documento es del entrenador, y un `set` sin merge lo dejaría con un
 * solo campo.
 */
export const guardarEstilo = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const estilo = (request.data as { estilo?: unknown } | undefined)?.estilo;
  if (!esEstiloValido(estilo)) {
    throw new HttpsError("invalid-argument", "estilo_invalido");
  }

  await db().collection("clientes").doc(clienteId).update({ estiloWeb: estilo });
  return { ok: true as const, estilo };
});
