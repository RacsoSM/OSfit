/**
 * El cronómetro del entrenamiento: corre desde que tocó "Iniciar entrenamiento" (Registro) o
 * "▶ Empezar entrenamiento guiado" (tarjeta del día). No guarda nada propio: cuenta desde
 * `Borrador.iniciado`, que ya vive en el navegador, así que cerrar la pestaña o cambiar de
 * ventana no lo reinicia.
 *
 * Se pinta como cualquier otro HTML (`cronometro`) y un solo intervalo actualiza cada segundo
 * todo lo que lleve `data-desde`. Así no hace falta repintar la página cada segundo, que
 * cerraría el teclado bajo el dedo mientras escribe sus series.
 */

/** "4:07", "12:30", "1:05:09". */
export function tiempoTranscurrido(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/**
 * `descanso`: con el cronómetro de descanso prendido (Ajustes), desde cuándo cuenta (ms), o null
 * si todavía no completa ninguna serie: va escondido y `mostrarDescanso` lo destapa sin repintar.
 * Sin él (undefined), solo el tiempo entrenando.
 *
 * Va escondido en el menú (diseño B del entrenador, 2026-12-14): una etiqueta chica pegada al ☰
 * con la cifra que se mira entre series (el descanso, o el total si no hay descanso) y, al tocarla,
 * un cuadrito con las dos. El ☰ sigue abriendo el menú.
 */
export function cronometro(desde: number, ahora = Date.now(), descanso?: number | null, clase = ""): string {
  const hay = descanso !== undefined;
  const dd = descanso ?? ahora;
  const texto = tiempoTranscurrido(ahora - dd);
  const oculto = descanso === null ? " hidden" : "";
  return `
    <div class="cronometro-menu${clase ? ` ${clase}` : ""}">
      <button type="button" class="cronometro-chip" aria-expanded="false" aria-label="Ver el tiempo del entrenamiento">
        <span class="cronometro-tiempo cronometro-chip-total" data-desde="${desde}">${tiempoTranscurrido(ahora - desde)}</span>${hay ? `
        <span class="cronometro-descanso"${oculto}><span class="cronometro-tiempo" data-desde="${dd}">${texto}</span></span>` : ""}
      </button>
      <div class="cronometro-popover" hidden>
        <div class="cronometro-fila" role="timer" aria-label="Tiempo entrenando"><span>Entrenando</span><b class="cronometro-tiempo" data-desde="${desde}">${tiempoTranscurrido(ahora - desde)}</b></div>${hay ? `
        <div class="cronometro-fila cronometro-descanso"${oculto} role="timer" aria-label="Tiempo descansando"><span>Descanso</span><b class="cronometro-tiempo" data-desde="${dd}">${texto}</b></div>` : ""}
      </div>
    </div>`;
}

/**
 * El descanso vuelve a 0:00 desde `desde`, sin repintar la página (cerraría el teclado mientras
 * escribe su serie). Si va escondido porque no había ninguna serie completa, se destapa.
 */
export function mostrarDescanso(desde: number): void {
  document.querySelectorAll<HTMLElement>(".cronometro-descanso").forEach((caja) => {
    caja.hidden = false;
    const tiempo = caja.querySelector<HTMLElement>("[data-desde]");
    if (!tiempo) return;
    tiempo.dataset.desde = String(desde);
    tiempo.textContent = tiempoTranscurrido(Date.now() - desde);
  });
}

let intervalo: ReturnType<typeof setInterval> | null = null;

/** Una sola vez al armar la página. */
export function iniciarCronometros(): void {
  if (intervalo !== null) return;
  // Tocar la etiqueta abre o cierra el cuadrito; tocar en cualquier otro lado lo cierra.
  document.addEventListener("click", (e) => {
    const chip = (e.target as Element | null)?.closest<HTMLElement>(".cronometro-chip");
    document.querySelectorAll<HTMLElement>(".cronometro-menu").forEach((caja) => {
      const pop = caja.querySelector<HTMLElement>(".cronometro-popover");
      const boton = caja.querySelector<HTMLElement>(".cronometro-chip");
      if (!pop || !boton) return;
      const abrir = chip === boton && pop.hidden;
      pop.hidden = !abrir;
      boton.setAttribute("aria-expanded", String(abrir));
    });
  });
  intervalo = setInterval(() => {
    const ahora = Date.now();
    document.querySelectorAll<HTMLElement>("[data-desde]").forEach((el) => {
      const texto = tiempoTranscurrido(ahora - Number(el.dataset.desde));
      if (el.textContent !== texto) el.textContent = texto;
    });
  }, 1000);
}
