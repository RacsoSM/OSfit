import { onRequest } from "firebase-functions/v2/https";
import { getAuth } from "firebase-admin/auth";
import { REGION, db } from "./comun";

/** El perfil de demostracion al que entra quien abre el link sin codigo. */
export const INVITADA_ID = "invitada-demo";

/**
 * Canjea el token del link magico por un custom token de Firebase con el claim `clienteId`.
 *
 * El claim es lo que hace que las reglas de Firestore puedan acotar al cliente a sus propios
 * datos: viaja dentro de un token firmado por Firebase, asi que el navegador no puede
 * falsificarlo.
 */
export const sesion = onRequest(
  { region: REGION, cors: true },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).json({ error: "metodo_no_permitido" });
      return;
    }

    // Link sin codigo: entra como invitada. Solo si el perfil demo existe y esta marcado
    // `esInvitada`; el claim `invitada` hace que las funciones le nieguen todo lo que escribe
    // (ver `clienteDeLaSesion`).
    if (req.body?.invitada === true) {
      const demo = await db().collection("clientes").doc(INVITADA_ID).get();
      if (!demo.exists || demo.get("esInvitada") !== true) {
        res.status(404).json({ error: "acceso_invalido" });
        return;
      }
      const customToken = await getAuth().createCustomToken(INVITADA_ID, {
        clienteId: INVITADA_ID,
        invitada: true,
      });
      res.json({ customToken, clienteId: INVITADA_ID });
      return;
    }

    const token = typeof req.body?.token === "string" ? req.body.token : "";
    if (!token) {
      res.status(400).json({ error: "falta_token" });
      return;
    }

    const doc = await db().collection("accesosWeb").doc(token).get();

    // 404 generico a proposito: no distingue "nunca existio" de "revocado", para no
    // confirmarle nada a quien pruebe tokens al azar.
    if (!doc.exists) {
      res.status(404).json({ error: "acceso_invalido" });
      return;
    }

    const clienteId = doc.get("clienteId") as string;
    const customToken = await getAuth().createCustomToken(clienteId, { clienteId });

    // Aqui ya no se cuentan entradas: lo hace `registrarEntrada`, que la pagina llama en cada
    // apertura (tambien en las que no canjean, como la pagina instalada).
    res.json({ customToken, clienteId });
  }
);
