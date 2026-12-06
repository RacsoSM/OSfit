import type { RespuestaPartida } from "./juegoDiscos";

/** El texto del aviso del Gato naranja. */
export const TEXTO_GLOTON = "Récord personal: tu Gato naranja te dio 1 moneda.";

/**
 * Gato naranja (poderes de las mascotas, entrenador 2026-12-06): con el poder activo, cada récord
 * personal da 1 moneda. El servidor la suma y lo avisa con `monedaGloton`; aquí solo se muestra un
 * aviso corto encima del juego. Devuelve la respuesta tal cual para envolver los `guardar`.
 */
export function avisarGloton(r: RespuestaPartida): RespuestaPartida {
  if (r.monedaGloton && typeof document !== "undefined") {
    const a = document.createElement("div");
    a.className = "aviso-gloton";
    a.setAttribute("role", "status");
    a.textContent = TEXTO_GLOTON;
    document.body.appendChild(a);
    window.setTimeout(() => a.remove(), 3600);
  }
  return r;
}
