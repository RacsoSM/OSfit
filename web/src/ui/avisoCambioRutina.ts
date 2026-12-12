/**
 * La ventana emergente de Inicio que invita a cambiar de rutina (entrenador, 2026-12-12): a las
 * clientas que ya llevan mucho tiempo con la misma estructura se les sugiere hacer el test de
 * Mi rutina y mirar la recomendada. Dos botones: "Tomar test de recomendación" (abre Mi rutina
 * directo en el cuestionario) e "Ignorar" (cierra el aviso).
 *
 * Lo enciende el entrenador por clienta: `avisoCambioRutina` en su documento trae el id de la
 * campaña (por ejemplo "2026-12"). Lo que ya contestó se recuerda en el teléfono por ese id,
 * con cualquiera de los dos botones, así que sale una sola vez por campaña; una campaña nueva
 * (otro id) vuelve a salir.
 */

/** La campaña por avisar, o null si no hay una encendida o ya la contestó. */
export function cambioRutinaPorAvisar(campana: string | null | undefined, visto: string | null): string | null {
  if (typeof campana !== "string" || campana.trim() === "") return null;
  return campana === visto ? null : campana;
}

/** El "pop" de entrada solo la primera vez: `#contenido` se rehace en cada snapshot. */
let yaEntro = false;

export function avisoCambioRutina(campana: string | null): string {
  if (!campana) return "";
  const entrada = yaEntro ? "" : " entrando";
  yaEntro = true;
  return `
    <div class="logro-velo${entrada}">
      <div class="logro-aviso aviso-resumen tarjeta${entrada}" role="dialog" aria-modal="true" aria-labelledby="cambio-rutina-titulo">
        <p class="logro-titulo" id="cambio-rutina-titulo">Es momento de renovar tu rutina</p>
        <p class="logro-texto">Detectamos que llevas una cantidad de tiempo considerable usando la misma estructura en tu rutina de entrenamiento, podrías considerar nuevas propuestas para nuevos estímulos.</p>
        <button class="boton" id="cambio-rutina-test">Tomar test de recomendación</button>
        <button class="boton secundario" id="cambio-rutina-ignorar">Ignorar</button>
      </div>
    </div>`;
}

/** Se vuelve a colgar en cada repintado, como el resto de `conectar*`. */
export function conectarAvisoCambioRutina(tomarTest: () => void, ignorar: () => void): void {
  document.querySelector("#cambio-rutina-test")?.addEventListener("click", tomarTest);
  document.querySelector("#cambio-rutina-ignorar")?.addEventListener("click", ignorar);
}
