/**
 * El marco de los juegos del Arcade: la pantalla del juego va fija desde arriba de la pantalla
 * hasta la barra de abajo (sin el título, que se esconde en los juegos). Compartido por los tres juegos.
 *
 * Bug (2026-11-25, "quise jugar mientras estaba con un entrenamiento abierto y desapareció la
 * kettlebell y la barra inferior"): en el iPhone, con la app instalada, si el teclado estaba
 * abierto (anotando reps) y la clienta se va a otra ventana, el input enfocado se destruye con
 * el teclado arriba y iOS puede dejar la vista corrida: lo que se ve ya no coincide con
 * `window.innerHeight`. La barra fija de abajo queda fuera de la pantalla y el juego, medido
 * contra esa altura falsa, crece de más: la kettlebell y las barras de abajo quedan debajo de lo
 * visible. Y como en el juego la página no se mueve, ya no había cómo arreglarlo con el dedo.
 *
 * Por eso aquí se mide contra `visualViewport` (lo que de verdad se ve), la barra se vuelve a
 * subir a la vista si quedó abajo, y se vuelve a medir cuando el teclado termina de cerrarse.
 */

/** Lo que se ve de la página, en coordenadas de la vista de `position: fixed`. */
function visible(): { arriba: number; abajo: number } {
  const vv = window.visualViewport;
  if (!vv) return { arriba: 0, abajo: window.innerHeight };
  return { arriba: Math.max(0, vv.offsetTop), abajo: Math.min(window.innerHeight, vv.offsetTop + vv.height) };
}

function barraFija(): HTMLElement | null {
  return document.querySelector<HTMLElement>("#barra .barra");
}

/** Pone `pantalla` desde arriba hasta la barra, dentro de lo que se ve. */
export function ajustarMarcoJuego(pantalla: HTMLElement | null): void {
  if (!pantalla) return;
  const v = visible();
  const barra = barraFija();
  if (barra) {
    // Si la vista quedó más corta que el alto de la página, la barra (fija al fondo) quedó
    // abajo de lo visible: se sube lo que haga falta.
    const sobra = Math.round(window.innerHeight - v.abajo);
    barra.style.bottom = sobra > 1 ? `${sobra}px` : "";
  }
  // Sin el título de arriba (va escondido en los juegos): el juego empieza hasta arriba, solo
  // respetando la muesca o la barra de estado del teléfono.
  const visibleBarra = barra && barra.offsetHeight > 0 ? barra : null;
  const abajo = visibleBarra ? Math.min(v.abajo, visibleBarra.getBoundingClientRect().top) : v.abajo;
  pantalla.style.top = `calc(env(safe-area-inset-top) + ${Math.max(0, Math.round(v.arriba))}px)`;
  pantalla.style.bottom = `${Math.max(0, Math.round(window.innerHeight - abajo))}px`;
}

/** Al salir de los juegos, la barra vuelve a su lugar de siempre. */
export function soltarMarcoJuego(): void {
  const barra = barraFija();
  if (barra) barra.style.bottom = "";
}

/**
 * Al abrir un juego: cierra el teclado si quedó abierto, regresa la página arriba y mide ahora y
 * otra vez cuando el teclado termina de bajar (en iOS tarda ~300 ms en acomodar la vista).
 */
export function prepararMarcoJuego(medir: () => void): void {
  const enfocado = document.activeElement;
  if (enfocado instanceof HTMLElement && enfocado !== document.body) enfocado.blur();
  window.scrollTo(0, 0);
  medir();
  requestAnimationFrame(medir);
  setTimeout(medir, 350);
  setTimeout(medir, 900);
}

/** Vuelve a medir cada vez que cambia lo que se ve (teclado, rotación, barra de Safari). */
export function vigilarMarcoJuego(medir: () => void): void {
  window.addEventListener("resize", medir);
  window.visualViewport?.addEventListener("resize", medir);
  window.visualViewport?.addEventListener("scroll", medir);
}

let avisado = false;

/**
 * Pinta un cuadro sin que un error lo congele todo: si un cuadro falla, el juego sigue con el
 * siguiente (antes, un error dejaba el canvas detenido a medio pintar).
 */
export function pintarSeguro(pintar: () => void): void {
  try {
    pintar();
  } catch (e) {
    if (!avisado) { avisado = true; console.error("Error al pintar el juego", e); }
  }
}

/**
 * La resolución interna de los juegos: hasta 1.5 píxeles del lienzo por punto de pantalla
 * (entrenador, 2026-11-27: "en iPhone tiene un leve retraso"). Los iPhone tienen 3, y pintar el
 * lienzo entero 60 veces por segundo a esa densidad hacía que se saltaran cuadros; a 1.5 se ve
 * casi igual y es la mitad de píxeles que a 2.
 *
 * Y aun así, en algunos iPhone se seguía viendo trabado (entrenador, 2026-12-01: en unos va
 * perfecto y en otros no). Por eso la densidad baja sola si el teléfono no alcanza
 * (`registrarCuadro`): 1.5 → 1.25 → 1 → 0.8. El nivel se guarda en el teléfono, así la siguiente
 * partida ya arranca a la densidad que ese teléfono aguanta.
 */
const TOPES = [1.5, 1.25, 1] as const;

/**
 * `-4` (2026-12-15): en todos los juegos se veía menos nítido en iPhone (la densidad había bajado sola
 * y se quedó guardada); se vuelve a 1.5 para todos, ya no baja de 1 y el bajón pide más tirones.
 * `-3` (2026-12-10): con el tope de 1.25 en iPhone y la prueba de 30 parejos, los juegos se veían
 * "demasiado pixelados" (entrenador); se quitó el tope y todos arrancan otra vez en 1.5.
 * `-2` (2026-12-06): las mascotas 3D que acompañan cargaban el teléfono al entrar a los juegos y
 * a varios les bajó la calidad para siempre; con la llave nueva todos arrancan otra vez arriba.
 */
const LLAVE_CALIDAD = "osfit:calidad-juegos-4";
/** Ventanas fluidas seguidas (unos 20 s jugando) para volver a subir un nivel. */
const VENTANAS_PARA_SUBIR = 10;

function nivelGuardado(): number {
  try {
    const n = Number(localStorage.getItem(LLAVE_CALIDAD));
    return Number.isInteger(n) && n >= 0 && n < TOPES.length ? n : 0;
  } catch { return 0; }
}

let nivelCalidad = -1;

function nivelActual(): number {
  if (nivelCalidad < 0) nivelCalidad = nivelGuardado();
  return nivelCalidad;
}

export function densidadJuego(): number {
  return Math.min(TOPES[nivelActual()], window.devicePixelRatio || 1);
}

/**
 * Cuadros tirones: un intervalo de más de 1.5 veces el ritmo normal (la mediana de la ventana)
 * es un cuadro que se saltó. Con la mediana y no con 16.7 ms fijos, el modo de bajo consumo del
 * iPhone (que limita a 30 cuadros por segundo, parejos) no se confunde con un teléfono lento.
 */
const CUADROS_VENTANA = 120;
/** Los primeros cuadros al abrir un juego traen la carga (imágenes, fuentes): no cuentan. */
const CUADROS_IGNORADOS = 45;
const PROPORCION_TIRONES = 0.15;

let intervalos: number[] = [];
let fluidas = 0;
let ignorar = CUADROS_IGNORADOS;
let anterior = 0;

/** Al arrancar o reanudar un juego: lo de antes (otra ventana, pausa) no se mide. */
export function reiniciarMedicion(): void {
  intervalos = [];
  fluidas = 0;
  lentasSeguidas = 0;
  ignorar = CUADROS_IGNORADOS;
  anterior = 0;
  if (prueba) { cambiarNivel(prueba.nivelAntes); prueba = null; }
  pasoComun.reiniciar();
}

/**
 * Movimiento parejo (entrenador, 2026-12-10: en iPhone el juego no se ve fluido "ni al mover el
 * personaje ni al brincar", en Samsung sí). Los juegos movían todo según el tiempo exacto entre
 * cuadros, pero ese tiempo llega con ruido: un cuadro marca 14 ms y el siguiente 19, aunque la
 * pantalla los mostró a 16.7 parejos. Movido con ese ruido, el personaje avanza a saltitos.
 *
 * Aquí el paso se ajusta al ritmo real de la pantalla (60, 120, 30 cuadros por segundo...):
 * siempre un número entero de refrescos. Lo que se redondea no se pierde: se guarda y se cobra en
 * los cuadros siguientes, así el juego no se adelanta ni se atrasa con el tiempo de verdad.
 */
export function crearPasoParejo(): { paso(crudoMs: number): number; reiniciar(): void; refresco(): number } {
  const muestras: number[] = [];
  let refresco = 0;
  let deuda = 0;
  let cuenta = 0;
  const CONOCIDOS = [1000 / 120, 1000 / 90, 1000 / 60, 1000 / 48, 1000 / 40, 1000 / 30];
  function estimar(): void {
    const orden = [...muestras].sort((a, b) => a - b);
    // El cuarto más rápido: los cuadros saltados (dos refrescos) no lo mueven.
    const r = orden[Math.floor(orden.length / 4)];
    const cercano = CONOCIDOS.find((c) => Math.abs(r - c) / c < 0.12);
    refresco = cercano ?? r;
  }
  return {
    paso(crudoMs: number): number {
      if (!(crudoMs > 0) || crudoMs > 250) { deuda = 0; return Math.max(0, crudoMs || 0); }
      if (crudoMs >= 4) {
        muestras.push(crudoMs);
        if (muestras.length > 60) muestras.shift();
        if (muestras.length >= 12 && (refresco === 0 || ++cuenta % 15 === 0)) estimar();
      }
      // Cuadros más rápidos que el ritmo estimado (la pantalla subió de 30 a 60): tal cual, hasta
      // que la estimación se ponga al día. Redondearlos hacia arriba aceleraría el juego.
      if (refresco === 0 || crudoMs < refresco * 0.7) { deuda = 0; return crudoMs; }
      const total = crudoMs + deuda;
      const veces = Math.max(1, Math.round(total / refresco));
      const paso = veces * refresco;
      // La deuda nunca pasa de medio refresco: un hueco largo de verdad no se arrastra.
      deuda = Math.max(-refresco / 2, Math.min(refresco / 2, total - paso));
      return paso;
    },
    reiniciar(): void { deuda = 0; },
    refresco: () => refresco,
  };
}

const pasoComun = crearPasoParejo();

/**
 * Cada juego, en cada cuadro: cuántos segundos avanzar, parejo con la pantalla. `ultimo` es el
 * tiempo del cuadro anterior (o de cuando arrancó); `tope` el máximo de siempre de cada juego.
 */
export function pasoParejo(ahora: number, ultimo: number, tope: number): number {
  return Math.min(tope, pasoComun.paso(ahora - ultimo) / 1000);
}

/** El ritmo de una ventana de cuadros: su intervalo típico (la mediana) y qué parte fueron tirones. */
export function medirVentana(muestras: readonly number[]): { mediana: number; tirones: number } {
  if (muestras.length === 0) return { mediana: 0, tirones: 0 };
  const orden = [...muestras].sort((a, b) => a - b);
  const mediana = orden[Math.floor(orden.length / 2)];
  return { mediana, tirones: muestras.filter((x) => x > mediana * 1.5).length / muestras.length };
}

/** Si una ventana de cuadros salió con muchos tirones, baja un nivel la densidad. */
export function evaluarCuadros(muestras: readonly number[]): boolean {
  if (muestras.length === 0) return false;
  return medirVentana(muestras).tirones > PROPORCION_TIRONES;
}

/**
 * Lo que se midió en la última ventana y cuánto tarda el juego en armar cada cuadro, para el
 * renglón de la pausa (entrenador, 2026-12-10: en iPhone no se ve fluido y en Samsung sí). Con
 * eso se distingue un teléfono que va a 30 cuadros parejos (modo de bajo consumo) de uno que se
 * salta cuadros por lo que dibuja.
 */
let ultimaVentana: { mediana: number; tirones: number } | null = null;
/**
 * Lento pero parejo (2026-12-10): un teléfono que no alcanza a dibujar a 60 se queda en 30
 * parejos, sin tirones, y antes la resolución nunca bajaba. Pero el modo de bajo consumo también
 * da 30 parejos y ahí bajarla solo se ve peor. Se prueba: se baja un nivel y si la siguiente
 * ventana va claramente más rápido se queda; si no, se regresa y en esta sesión ya no se intenta.
 */
const MEDIANA_LENTA = 24;
let prueba: { nivelAntes: number; medianaAntes: number } | null = null;
let topado = false;
/** El nivel más alto que se ha visto ir a todo ritmo tras una prueba: no se sube de ahí. */
let mejorProbado = -1;
let trabajoMs = 0;
let lentasSeguidas = 0;

/** Cada juego, al terminar su cuadro: cuánto tardó en calcularlo y pintarlo (ms). */
export function registrarTrabajo(ms: number): void {
  if (!(ms >= 0)) return;
  trabajoMs = trabajoMs > 0 ? trabajoMs * 0.95 + ms * 0.05 : ms;
}

export function textoRendimiento(): string {
  if (!ultimaVentana || ultimaVentana.mediana <= 0) return "";
  const fps = Math.round(1000 / ultimaVentana.mediana);
  const trabajo = trabajoMs > 0 ? ` · ${trabajoMs.toFixed(1)} ms por cuadro` : "";
  return `${fps} cuadros/s · ${Math.round(ultimaVentana.tirones * 100)} % con tirón${trabajo} · resolución ${densidadJuego()}×`;
}

/** El renglón de rendimiento de la pausa (entrenador, 2026-12-14: en todos los juegos). */
export function rendimientoPausa(): string {
  const t = textoRendimiento();
  return t ? `<p class="jd-rendimiento">${t}</p>` : "";
}

/** Cada juego la llama en cada cuadro con el tiempo de `requestAnimationFrame`. */
export function registrarCuadro(ahora: number): void {
  const intervalo = anterior > 0 ? ahora - anterior : 0;
  anterior = ahora;
  // Sin cuadro anterior, o una pausa larga (cambió de app, se bloqueó): no es un tirón.
  if (intervalo <= 0 || intervalo > 250) return;
  if (ignorar > 0) { ignorar -= 1; return; }
  intervalos.push(intervalo);
  if (intervalos.length < CUADROS_VENTANA) return;
  ultimaVentana = medirVentana(intervalos);
  const lento = ultimaVentana.tirones > PROPORCION_TIRONES;
  if (!lento) lentasSeguidas = 0;
  intervalos = [];
  if (prueba) {
    const antes = prueba;
    prueba = null;
    if (ultimaVentana.mediana < antes.medianaAntes * 0.85) { mejorProbado = nivelActual(); fluidas = 0; return; }
    // No cambió nada: el teléfono está topado (bajo consumo); se regresa a como estaba.
    topado = true;
    cambiarNivel(antes.nivelAntes);
    return;
  }
  if (!lento) {
    // La prueba nunca baja de 1 punto por píxel: más abajo ya se ve pixelado.
    if (ultimaVentana.mediana > MEDIANA_LENTA && !topado && (TOPES[nivelActual() + 1] ?? 0) >= 1) {
      prueba = { nivelAntes: nivelActual(), medianaAntes: ultimaVentana.mediana };
      fluidas = 0;
      cambiarNivel(nivelActual() + 1);
      return;
    }
    // Un tirón pasajero no la deja abajo para siempre: si va fluido un rato, sube un nivel.
    const techo = Math.max(0, mejorProbado);
    if (++fluidas < VENTANAS_PARA_SUBIR || nivelActual() <= techo) return;
    fluidas = 0;
    cambiarNivel(nivelActual() - 1);
    return;
  }
  fluidas = 0;
  // Un bache pasajero (se cortó el internet, cargó algo) no baja la calidad: hacen falta dos
  // ventanas lentas seguidas (entrenador, 2026-12-14: al quitar el internet bajó a 1×).
  if (++lentasSeguidas < 2) return;
  lentasSeguidas = 0;
  if (nivelActual() >= TOPES.length - 1) return;
  cambiarNivel(nivelActual() + 1);
}

function cambiarNivel(n: number): void {
  nivelCalidad = n;
  try { localStorage.setItem(LLAVE_CALIDAD, String(nivelCalidad)); } catch { /* sin almacenamiento, solo esta vez */ }
  // El cambio de tamaño del lienzo cuesta un cuadro: se deja asentar antes de volver a medir.
  ignorar = CUADROS_IGNORADOS;
}

/**
 * El tamaño en pantalla del lienzo, sin preguntárselo al navegador en cada cuadro: leer
 * `clientWidth` justo después de cambiar el marcador obliga a recalcular el acomodo de la página
 * en ese mismo cuadro, y en iPhone eso se notaba como tirones. Se actualiza con un
 * `ResizeObserver` (rotación, teclado, barra de Safari).
 */
const medidas = new WeakMap<HTMLCanvasElement, { w: number; h: number }>();

export function medidaLienzo(canvas: HTMLCanvasElement): { w: number; h: number } {
  let m = medidas.get(canvas);
  if (m) return m;
  if (typeof ResizeObserver === "undefined") return { w: canvas.clientWidth, h: canvas.clientHeight };
  const nueva = { w: canvas.clientWidth, h: canvas.clientHeight };
  medidas.set(canvas, nueva);
  new ResizeObserver(() => { nueva.w = canvas.clientWidth; nueva.h = canvas.clientHeight; }).observe(canvas);
  m = nueva;
  return m;
}

/**
 * La esquina de arriba a la izquierda de los juegos (entrenador, 2026-12-01): jugando, ⏸ abre la
 * pausa (Reanudar o Salir al Arcade); en la portada o al perder, ← regresa al Arcade. Los dos
 * llevan `data-<prefijo>` para que los atienda el listener de clics de cada juego, y por ser
 * botones el toque no cuenta como jugada. Cuál se ve lo decide el CSS con `.en-juego`.
 */
export function botonesEsquinaJuego(prefijo: string): string {
  return `<button type="button" class="jd-esquina jd-pausar" data-${prefijo}="pausar" aria-label="Pausa">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="3.8" height="14" rx="1.2"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2"/></svg>
      </button>
      <button type="button" class="jd-esquina jd-salir" data-${prefijo}="salir" aria-label="Volver al Arcade">
        <svg viewBox="0 0 24 24" aria-hidden="true" class="trazo"><path d="M19 12H5"/><path d="M11 5l-7 7 7 7"/></svg>
      </button>`;
}

let salir: () => void = () => {};

/** Lo pone `main.ts`: cómo regresar al Arcade desde un juego. */
export function alSalirDelJuego(f: () => void): void {
  salir = f;
}

export function salirDelJuego(): void {
  salir();
}
