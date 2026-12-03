import { escapar } from "./tarjetaDia";

/**
 * La espera con la órbita (propuesta D de `docs/propuestas/pensando-rutina.html`): una esfera
 * que respira con dos puntitos girando y una barrita que se llena en lo que dura. La usan Mi
 * rutina (8 s antes de la recomendación), Registro (al terminar un entrenamiento) y
 * Estadísticas (al entrar). Entrenador, 2026-12-03.
 *
 * Cada espera vive aquí y no en el DOM: la ventana se repinta con cada snapshot y la animación
 * sigue donde iba (`--orbita-t`, un retraso negativo) en vez de empezar otra vez.
 */

interface Espera { inicio: number; ms: number; turno: number }

const esperas = new Map<string, Espera>();
let turnos = 0;

/** Empieza (o vuelve a empezar) la espera `clave`; al acabar llama a `alTerminar`. */
export function empezarEspera(clave: string, ms: number, alTerminar: () => void): void {
  const turno = ++turnos;
  esperas.set(clave, { inicio: Date.now(), ms, turno });
  setTimeout(() => {
    if (esperas.get(clave)?.turno !== turno) return;
    esperas.delete(clave);
    alTerminar();
  }, ms);
}

/** La quita sin avisar: al salir de la ventana a media espera. */
export function cancelarEspera(clave: string): void {
  esperas.delete(clave);
}

export function enEspera(clave: string): boolean {
  return esperas.has(clave);
}

/** La pantalla de espera; con `clave` sin espera activa, la barra sale llena. */
export function vistaEspera(clave: string, texto: string): string {
  const e = esperas.get(clave);
  const ms = e?.ms ?? 1;
  const pasado = e ? Math.min(ms, Math.max(0, Date.now() - e.inicio)) : ms;
  return `
    <div class="orbita-espera" role="status" aria-live="polite" style="--orbita-t: -${pasado}ms; --orbita-ms: ${ms}ms">
      <div class="orbita" aria-hidden="true">
        <span class="orbita-centro"></span>
        <span class="orbita-giro"><i></i></span>
        <span class="orbita-giro dos"><i></i></span>
      </div>
      <p class="orbita-texto">${escapar(texto)}</p>
      <span class="orbita-barra" aria-hidden="true"><span></span></span>
    </div>`;
}
