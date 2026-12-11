import { escapar } from "./tarjetaDia";

/**
 * Aviso al entrar al Arcade con el ahorro de energía del teléfono puesto (entrenador,
 * 2026-12-11). El navegador no dice si está activo, pero el ahorro baja las animaciones a
 * unos 30 cuadros por segundo (iPhone en "Modo de bajo consumo", Android en "Ahorro de
 * energía"), así que se mide la fluidez real un instante y, si va a medio ritmo, se avisa.
 */

const LLAVE_AVISADO = "osfit-aviso-ahorro-energia";

/** Entre 25 y 36 cuadros por segundo: el medio ritmo del ahorro, no un teléfono lento ni uno normal. */
const MIN_MS = 1000 / 36;
const MAX_MS = 1000 / 25;

/** Con los tiempos entre cuadros (en ms), dice si la animación va a medio ritmo. La mediana ignora los tirones sueltos. */
export function pareceAhorroEnergia(intervalos: readonly number[]): boolean {
  if (intervalos.length < 20) return false;
  const orden = [...intervalos].sort((a, b) => a - b);
  const mediana = orden[Math.floor(orden.length / 2)];
  return mediana >= MIN_MS && mediana <= MAX_MS;
}

/** Mide unos 1.2 s de cuadros (tras 0.5 s de calma para que pase la carga) y devuelve los tiempos entre ellos. */
export function medirCuadros(espera = 500, duracion = 1200): Promise<number[]> {
  return new Promise((resolver) => {
    const intervalos: number[] = [];
    let ultimo = 0;
    const inicio = performance.now();
    const paso = (t: number) => {
      if (document.hidden) { resolver([]); return; }
      if (t - inicio > espera + duracion) { resolver(intervalos); return; }
      if (ultimo && t - inicio > espera) intervalos.push(t - ultimo);
      ultimo = t;
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}

export function ventanaAvisoEnergia(): string {
  return `
    <div class="logro-velo confirmar-velo aviso-energia-velo entrando" data-aviso-energia>
      <div class="logro-aviso tarjeta confirmar-aviso entrando" role="alertdialog" aria-modal="true" aria-labelledby="aviso-energia-texto">
        <p class="cd-titulo confirmar-texto" id="aviso-energia-texto">${escapar("Tienes el ahorro de energía activado")}</p>
        <p>${escapar("Con él los juegos del Arcade se ven con menor calidad y menos fluidez. Para jugar mejor, desactívalo (iPhone: Ajustes > Batería > Modo de bajo consumo; Android: Ajustes > Batería > Ahorro de energía), o juega así sabiendo que irá más lento.")}</p>
        <div class="cd-botones">
          <button type="button" class="boton" data-aviso-energia-cerrar>Entendido</button>
        </div>
      </div>
    </div>`;
}

let midiendo = false;

/** Se llama al entrar al Arcade: mide y, si hace falta, avisa. Una vez por sesión de la app. */
export async function avisarAhorroEnergia(medir: () => Promise<number[]> = medirCuadros): Promise<void> {
  if (midiendo) return;
  try { if (globalThis.sessionStorage?.getItem(LLAVE_AVISADO)) return; } catch { /* modo privado */ }
  midiendo = true;
  try {
    if (!pareceAhorroEnergia(await medir())) return;
    try { globalThis.sessionStorage?.setItem(LLAVE_AVISADO, "1"); } catch { /* modo privado */ }
    if (document.querySelector("[data-aviso-energia]")) return;
    document.body.insertAdjacentHTML("beforeend", ventanaAvisoEnergia());
    const velo = document.querySelector<HTMLElement>("[data-aviso-energia]")!;
    velo.addEventListener("click", (ev) => {
      const t = ev.target as HTMLElement;
      if (t === velo || t.closest("[data-aviso-energia-cerrar]")) velo.remove();
    });
    velo.querySelector<HTMLElement>("[data-aviso-energia-cerrar]")?.focus();
  } finally {
    midiendo = false;
  }
}
