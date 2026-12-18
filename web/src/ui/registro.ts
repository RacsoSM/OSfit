import type { ConfigGrupos, Ejercicio, EjercicioBanco, SerieSesion, Sesion } from "../datos";
import { empezarEspera, enEspera, vistaEspera } from "./orbita";
import { lanzarPremio } from "./premio";
import { RANGOS, nombreRango, type FuerzaMusculo } from "../fuerza";
import { armarResumen, filasDelResumen, sesionDeEnvio, type FilaEjercicio, type Resumen } from "../resumen";
import { insigniaRango } from "./insigniaRango";
import { lunesDe, type SemanaCiclo } from "../ciclo";
import { COACHES, DURACIONES, INDOOR } from "../indoor";
import { factorPorOrden, type Previo } from "../fatigaOrden";
import { escalonesDe, marcaRecord, mejorSerie, metaRecord, recomendacion, serieExagerada, tocaRecord, type Escalones } from "../pesoSugerido";
import { PILAS, aKg, deKg, etiquetaUnidad, lbAKg } from "../barras";
import { abrirEn, cargaDe, pasoKg, valoresPeso, valoresReps } from "../selectorSerie";
import { abrirSelector } from "./selectorSerie";
import { recordarUnidad } from "../unidadElegida";
import { EN_PALABRAS, NOMBRE_FASE } from "./rpe";
import { claveBanco, urlGif, urlVideo, type IndiceBanco } from "../banco";
import { modoSinDatos } from "../sinDatos";
import { seccionesRegistro } from "../grupos";
import { coincide, favoritosPorSeccion, gruposPorEjercicio, textoBusqueda } from "../buscarEjercicio";
import {
  MAX_CAIDAS,
  agregarBiserie,
  agregarCaida,
  marcarCalentamiento,
  agregarEjercicio,
  agregarIndoor,
  agregarRonda,
  agregarSerie,
  borradorDeSesion,
  borradorGuiado,
  cambiarCaida,
  cambiarSerie,
  companero,
  cambiarUnidad,
  idNuevo,
  leerBorrador,
  nombresDeSesion,
  nuevoBorrador,
  paraEnviar,
  cierreAutomatico,
  textoCardio,
  HORAS_CIERRE,
  quitarBloque,
  quitarCaida,
  quitarEjercicio,
  quitarRonda,
  marcarCompleto,
  quitarSerie,
  repsDudosas,
  resumenSemana,
  resumenSeries,
  ultimasSeries,
  unidades,
  type Borrador,
  type CaidaBorrador,
  type EjercicioBorrador,
  type Envio,
  type SerieBorrador,
} from "../registro";
import { rechazoDefinitivo } from "../cola";
import { escapar } from "./tarjetaDia";
import { autollenarActivo } from "../autollenado";
import type { Unidad } from "../barras";
import { aterrizar, despegar, fundirDesdeBanco } from "./vueloRegistro";
import { confirmar } from "./confirmar";
import { conectarDeslizar } from "./deslizarRegistro";
import { cronometro, mostrarDescanso, tiempoTranscurrido } from "./cronometro";
import { descansoActivo, marcarDescanso } from "../descanso";
import { botonAtras } from "./botonAtras";
import { musculoDeSesion } from "./musculoSesion";
import { avisoMolestia } from "../cuidaMolestia";
import type { Molestia } from "../recomendarRutina";
import { etiquetaEstado, type EstadoDia } from "../estadoDia";
import { carita } from "./hojaEstado";

/**
 * La ventana Registro: la clienta anota lo que entrenó con su coach en el gym, por
 * **entrenamientos** (decisión del entrenador, 2026-10-10): toca "Iniciar entrenamiento", va
 * agregando ejercicios y al final "Terminar entrenamiento". Cada entrenamiento queda en su
 * historial con su fecha, la hora en que empezó y en que terminó.
 *
 * Vistas dentro de la misma ventana:
 *  - **inicio**: su semana (días que vino, entrenamientos, tiempo y series), el botón
 *    "Iniciar entrenamiento" con el día que le toca, y sus entrenamientos recientes.
 *  - **capturar**: el entrenamiento en curso. Un ejercicio a la vez en grande (GIF, series de
 *    peso y reps, "+ Serie", Anterior/Siguiente); los anteriores comprimidos arriba y los
 *    siguientes abajo, y al tocar uno su GIF vuela y crece hasta el lugar del activo.
 *    Mientras hay un entrenamiento abierto, Registro se abre aquí.
 *  - **elegir**: un grid con nombre y GIF, agrupado: primero los grupos que le tocan hoy según
 *    el nombre del día ("Pecho, hombro y tríceps" → Pecho, Hombro, Tríceps), con los
 *    ejercicios que el entrenador configuró para cada uno; luego los demás grupos. Lo que ya
 *    está en el entrenamiento sale en gris y no se puede volver a elegir.
 *  - **historial**: sus entrenamientos guardados, del más nuevo al más viejo. Cada uno se
 *    puede corregir ("Editar": se abre en la misma pantalla de captura con `borradorDeSesion`
 *    y al guardar va a `editarSesion`, que le respeta fecha y horas) o borrar ("Eliminar").
 *
 * Los GIF van aquí y no en la tarjeta de Inicio (decisión del entrenador, 2026-10-10): sirven
 * para reconocer qué ejercicio hizo, no para leer la rutina.
 *
 * El estado vive en el módulo y no en `main.ts`, como en `accionFalta.ts`: un snapshot que
 * repinta a destiempo no debe sacarla de la vista donde estaba. El entrenamiento en curso además
 * se guarda en el navegador en cada cambio, para que cerrar la pestaña o quedarse sin señal no
 * le borre lo que lleva anotado.
 */

export interface DatosRegistro {
  hoy: string;
  /** El día que le toca hoy según su rutina, o null (descanso o sin rutina). */
  dia: { nombreDia: string; ejercicios: Ejercicio[] } | null;
  banco: readonly EjercicioBanco[];
  indice: IndiceBanco;
  /** null mientras no llegan. */
  sesiones: Sesion[] | null;
  /** Los ejercicios que el entrenador puso en cada grupo; null si no ha configurado ninguno. */
  config: ConfigGrupos | null;
  /** Entrenamientos terminados sin internet que esperan a mandarse (`cola.ts`). */
  pendientes?: number;
  /**
   * Minutos promedio por sesión, de sus asistencias (`promedioMinutos`); null sin sesiones
   * medidas. Estaba en Inicio y se cambió de lugar con el "n / 5" (entrenador, 2026-10-14).
   */
  promedioMinutos?: number | null;
  /**
   * Su fuerza por músculo con esas sesiones (`fuerzaDelCliente`), para el resumen al terminar:
   * se calcula sin y con el entrenamiento recién hecho para ver qué subió de rango. Vacío si
   * le falta sexo o peso.
   */
  fuerza?: (sesiones: readonly Sesion[]) => Record<string, FuerzaMusculo>;
  sexo?: "H" | "M" | null;
  /** La semana del ciclo y su RPE objetivo (`ciclo.ts`), para el peso sugerido; null sin ciclo. */
  semana?: SemanaCiclo | null;
  /** La carita de hoy ("¿Cómo llegas hoy?", `estadoDia.ts`); `semana` ya trae su ajuste. */
  estadoHoy?: EstadoDia | null;
  /** Sus caritas por fecha, para el historial. */
  estadosDia?: Readonly<Record<string, EstadoDia>>;
  /** Sus calificaciones de esfuerzo por id de sesión, para estimar su 1RM (`pesoSugerido.ts`). */
  esfuerzos?: Readonly<Record<string, number>>;
  /** Las molestias que cuida su rutina (`cuidaMolestia.ts`): los ejercicios que las cargan llevan aviso. */
  cuida?: readonly Molestia[];
  /** Su gimnasio (`sede.ts`): de ahí sale cada cuánto saltan las mancuernas (`selectorSerie.ts`). */
  sede?: string | null;
}

export type Vista = "inicio" | "historial" | "elegir" | "capturar" | "resumen" | "cardio" | "indoor";

interface Estado {
  vista: Vista;
  borrador: Borrador | null;
  enVuelo: boolean;
  error: string | null;
  /** Se acaba de terminar uno: "enviado" llegó al servidor; "en-telefono", se guardó sin internet. */
  guardado: false | "enviado" | "en-telefono";
  /** Se cerró solo por llevar más de `HORAS_CIERRE` abierto (`cerrarSiVencido`): con lo completo, o descartado. */
  cierreAuto: "enviado" | "descartado" | null;
  /** El ejercicio recién agregado, para llevarle la vista al pintar. */
  enfocar: number | null;
  /** El GIF que va volando del grid a su tarjeta (ver `vueloRegistro.ts`); null si no hay. */
  vuelo: HTMLElement | null;
  /**
   * El ejercicio abierto en grande en el entrenamiento; los demás van comprimidos arriba y
   * abajo. null = el último agregado.
   */
  activo: number | null;
  /** Mensaje de que algo salió bien en el historial ("Cambios guardados"); null si no hay. */
  aviso: string | null;
  /** El id del entrenamiento que se está borrando, para deshabilitar sus botones. */
  borrando: string | null;
  /**
   * El entrenamiento desplegado en "Tu historial": undefined es el más nuevo (así abre), "" ninguno.
   */
  sesionAbierta?: string;
  /** Hacia dónde se movió la última vez: la tarjeta entra desde abajo al avanzar, desde arriba al volver. */
  avanzando: boolean;
  /** El último cambio fue deslizando de lado: la tarjeta nueva entra de lado y no de abajo. */
  lateral: boolean;
  /**
   * Se acaba de elegir del banco: la pantalla entra con un fundido rápido, sin nada que vuele
   * (opción D del entrenador, 2026-12-10). "nueva" si además entró a la tira.
   */
  desdeBanco: "nueva" | "existente" | null;
  /** El entrenamiento recién terminado, para su pantalla de resumen; null fuera de ella. */
  resumen: ResumenFinal | null;
  /**
   * "¿Qué ejercicio hiciste?": uno suelto (lo normal, y como abre siempre) o los dos de una
   * biserie (decisión del entrenador, 2026-10-15).
   */
  modoElegir: "uno" | "biserie";
  /** En modo biserie, los ids elegidos en orden: el primero es la A. */
  seleccion: string[];
  /** La serie cuyo número se tocó ("ej:serie"): debajo sale "↓ Agregar bajada". */
  menuSerie: string | null;
  /** Lo que va eligiendo en Indoor: coach, minutos (45, 60 u "otro" con lo escrito) y cansancio. */
  indoor: { coach: string | null; duracion: number | "otro"; otro: string; cansancio: number | null };
}

const LLAVE_BORRADOR = "osfit:registro-borrador";

/**
 * Hasta dónde había bajado en "¿Qué ejercicio hiciste?" la última vez: al volver a entrar se
 * queda ahí y no arriba del todo (decisión del entrenador, 2026-10-15), porque suele seguir con
 * el grupo que estaba viendo. Vuelve a 0 con cada entrenamiento nuevo.
 */
let posicionElegir = 0;

/**
 * Lo que escribió en la barra de búsqueda de "elegir" (entrenador, 2026-10-31). Vive aquí y no
 * en el HTML, como `posicionElegir`: un snapshot que llega mientras escribe repinta la pantalla y
 * no debe borrarlo. `buscando` dice si tenía el cursor en la barra, para devolvérselo después de
 * ese repintado. Vuelve a vacío cada vez que abre "elegir" con "+ Agregar ejercicio".
 */
let busqueda = "";
let buscando = false;

/**
 * El grupo que está desplegado en "elegir" (entrenador, 2026-12-11): los grupos son menús
 * plegables, todos cerrados al entrar, y solo uno abierto a la vez (al abrir otro se cierra el
 * primero). Mientras busca, se abren todos los que tienen coincidencias, sin importar este valor.
 * Vive aquí por lo mismo que `busqueda`: un repintado no debe cerrarlo.
 */
let grupoAbierto: string | null = null;

/** Si "Mostrar más grupos" está abierto en "elegir" (los grupos que no tocan hoy). */
let masGrupos = false;

/** Solo para tests: el grupo desplegado en "elegir". */
export function ponerGrupoAbierto(titulo: string | null): void {
  grupoAbierto = titulo;
}

/** Solo para tests: lo que lleva escrito en la barra de "elegir". */
export function ponerBusquedaRegistro(texto: string): void {
  busqueda = texto;
}

/** Se llama justo antes de salir de "elegir", por donde sea. */
function recordarPosicionElegir(): void {
  if (estado.vista === "elegir") posicionElegir = window.scrollY;
}

const estado: Estado = {
  vista: "inicio",
  borrador: (() => {
    try { return leerBorrador(localStorage.getItem(LLAVE_BORRADOR)); } catch { return null; }
  })(),
  enVuelo: false,
  error: null,
  guardado: false,
  cierreAuto: null,
  enfocar: null,
  vuelo: null,
  activo: null,
  aviso: null,
  borrando: null,
  avanzando: true,
  lateral: false,
  desdeBanco: null,
  resumen: null,
  modoElegir: "uno",
  seleccion: [],
  menuSerie: null,
  indoor: { coach: null, duracion: 45, otro: "", cansancio: null },
};

const VISTAS: readonly Vista[] = ["inicio", "historial", "elegir", "capturar", "resumen", "cardio", "indoor"];

/**
 * La pantalla que dice el historial, al hacer "atrás" (`alRetrocederSub` de `navegacion.ts`).
 * null es la de entrada: inicio, o el entrenamiento si hay uno abierto (`ventanaRegistro`).
 */
export function vistaDesdeHistorial(vista: string | null): void {
  recordarPosicionElegir();
  estado.vista = VISTAS.includes(vista as Vista) ? (vista as Vista) : "inicio";
  estado.error = null;
}

/** Solo para los tests: poner la ventana en una vista y con un borrador dados. */
export function ponerEstadoRegistro(
  parcial: Partial<Pick<Estado, "vista" | "borrador" | "error" | "activo" | "resumen" | "modoElegir" | "seleccion" | "menuSerie">>
): void {
  Object.assign(estado, {
    guardado: false, cierreAuto: null, enVuelo: false, error: null, activo: null, aviso: null, borrando: null, resumen: null,
    modoElegir: "uno", seleccion: [], menuSerie: null,
  }, parcial);
}

/**
 * Qué hay abierto en Registro, para el botón de la tarjeta del día: "nuevo" es un
 * entrenamiento en curso (se continúa), "edicion" la corrección de uno pasado.
 */
export function entrenamientoAbierto(): "nuevo" | "edicion" | null {
  const b = estado.borrador;
  return !b ? null : b.edicion ? "edicion" : "nuevo";
}

/**
 * "▶ Empezar" en la tarjeta del día (backlog 2, punto 7): abre la misma pantalla de captura
 * de Registro con los ejercicios que le recomienda su rutina ya cargados, el primero en grande.
 * Con un entrenamiento ya abierto no arma otro: la deja en el que lleva. Devuelve si empezó
 * uno nuevo, para que quien la llama marque la asistencia como con "Iniciar entrenamiento".
 */
export function empezarGuiado(d: DatosRegistro, ahora = Date.now()): boolean {
  estado.guardado = false;
  estado.cierreAuto = null;
  estado.error = null;
  estado.aviso = null;
  if (estado.borrador) {
    estado.vista = "capturar";
    return false;
  }
  if (!d.dia) return false;
  guardarBorrador(borradorGuiado(idNuevo(), d.hoy, ahora, d.dia, d.indice, d.sesiones ?? [], "kg", autollenarActivo()));
  posicionElegir = 0;
  estado.vista = "capturar";
  estado.activo = 0;
  estado.avanzando = true;
  estado.lateral = false;
  return true;
}

/**
 * Lo mismo que "▶ Iniciar entrenamiento" dentro de Registro, para quien no entrena a distancia
 * y toca el botón o la carta de Inicio (entrenador, 2026-12-18): entrenamiento en blanco, sin
 * ejercicios cargados. Con uno abierto lo deja en el que lleva. Devuelve si empezó uno nuevo,
 * para que quien la llama marque la asistencia.
 */
export function empezarEnBlanco(d: Pick<DatosRegistro, "hoy">, ahora = Date.now()): boolean {
  estado.guardado = false;
  estado.cierreAuto = null;
  estado.error = null;
  estado.aviso = null;
  estado.vista = "capturar";
  if (estado.borrador) return false;
  guardarBorrador(nuevoBorrador(idNuevo(), d.hoy, ahora));
  posicionElegir = 0;
  return true;
}

/**
 * Cierra el entrenamiento abierto si lleva más de `HORAS_CIERRE` (entrenador, 2026-10-20): lo
 * manda por la cola con lo completo, o lo descarta si no tiene nada completo. El entrenamiento
 * vive solo en el teléfono, así que esto lo revisa la página (`main.ts`: al abrir, al volver y
 * cada minuto); no hay servidor que pueda cerrarlo. Devuelve si cerró algo, para repintar.
 */
export function cerrarSiVencido(
  acciones: Pick<AccionesRegistro, "encolar" | "enviarAhora">,
  ahora = Date.now()
): boolean {
  const r = cierreAutomatico(estado.borrador, ahora);
  if (!r) return false;
  if (r.tipo === "enviar") {
    acciones.encolar?.(r.datos);
    acciones.enviarAhora?.();
  }
  guardarBorrador(null);
  Object.assign(estado, {
    vista: "inicio", resumen: null, error: null, guardado: false, activo: null, menuSerie: null,
    cierreAuto: r.tipo === "enviar" ? "enviado" : "descartado",
  });
  return true;
}

/** Avisa de cada cambio del entrenamiento abierto, para respaldarlo en el servidor (`main.ts`). */
let alCambiarBorrador: ((b: Borrador | null, antes: Borrador | null) => void) | null = null;
export function avisarCambiosDelBorrador(f: typeof alCambiarBorrador): void {
  alCambiarBorrador = f;
}

/** El entrenamiento abierto, si hay. */
export function borradorAbierto(): Borrador | null {
  return estado.borrador;
}

function guardarBorrador(b: Borrador | null): void {
  const antes = estado.borrador;
  estado.borrador = b;
  try { alCambiarBorrador?.(b, antes); } catch { /* el respaldo no detiene el registro */ }
  try {
    if (b) localStorage.setItem(LLAVE_BORRADOR, JSON.stringify(b));
    else localStorage.removeItem(LLAVE_BORRADOR);
  } catch { /* sin almacenamiento se pierde el respaldo, no el registro en curso */ }
}

function enPalabras(fecha: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long",
  }).format(new Date(`${fecha}T12:00:00Z`));
}

function hora(t: { toDate(): Date } | null | undefined): string | null {
  if (!t) return null;
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mazatlan", hour: "numeric", minute: "2-digit",
  }).format(t.toDate());
}

function gif(ruta: string | null | undefined, clase: string, lado: number): string {
  const url = urlGif(ruta);
  // `alt` vacío: el nombre va justo al lado y un lector de pantalla lo diría dos veces.
  return url
    ? `<img class="${clase}" src="${escapar(url)}" alt="" width="${lado}" height="${lado}" loading="lazy" decoding="async">`
    : `<span class="${clase} registro-sin-gif" aria-hidden="true"></span>`;
}


const ICONO_BUSCAR = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

/**
 * Filtra "elegir" en el lugar, sin repintar: con cada letra repintar tiraría el foco del teclado y
 * volvería a cargar todos los GIF. Esconde las opciones que no coinciden, los grupos que quedan
 * vacíos y los rótulos; si no queda nada, avisa.
 */
function aplicarBusqueda(raiz: HTMLElement): void {
  let algo = false;
  for (const seccion of raiz.querySelectorAll<HTMLElement>(".registro-seccion")) {
    let hay = false;
    for (const op of seccion.querySelectorAll<HTMLElement>("[data-buscar]")) {
      const si = coincide(op.dataset.buscar ?? "", busqueda);
      op.hidden = !si;
      hay ||= si;
    }
    seccion.hidden = !hay;
    algo ||= hay;
    const abierto = busqueda.trim() !== "" || seccion.dataset.grupo === (grupoAbierto ?? undefined);
    const grid = seccion.querySelector<HTMLElement>(".registro-grid");
    if (grid) grid.hidden = !abierto;
    seccion.querySelector(".registro-grupo")?.setAttribute("aria-expanded", String(abierto));
  }
  const mas = raiz.querySelector<HTMLElement>(".registro-mas");
  if (mas) mas.hidden = busqueda.trim() === "" && !masGrupos;
  const botonMas = raiz.querySelector<HTMLElement>("#registro-mas-boton");
  if (botonMas) {
    botonMas.hidden = busqueda.trim() !== "";
    botonMas.setAttribute("aria-expanded", String(masGrupos));
    const t = botonMas.querySelector(".registro-mas-titulo");
    if (t) t.textContent = masGrupos ? "Mostrar menos grupos" : "Mostrar más grupos";
  }
  const sin = raiz.querySelector<HTMLElement>("#registro-sin-resultados");
  if (sin) sin.hidden = algo;
  // Mientras busca, "Más ejercicios" y "Hoy te toca…" ya no dicen nada: los grupos están revueltos.
  for (const rotulo of raiz.querySelectorAll<HTMLElement>(".registro-separador")) {
    rotulo.hidden = busqueda.trim() !== "";
  }
}

/**
 * El aviso cuando escribe muchas reps (backlog 2, punto 15.4), con las palabras del
 * entrenador. Va en `body` y no dentro de `#registro`: no se repinta con la ventana.
 */
export function avisoReps(reps: number): string {
  return `
    <div class="reps-velo" id="reps-velo">
      <div class="reps-aviso tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="reps-titulo">
        <p class="reps-titulo" id="reps-titulo">¿Estás seguro que hiciste ${reps} reps?</p>
        <p class="reps-texto">No es que desconfíe de ti o algo, pero son muchas.</p>
        <button type="button" class="boton secundario" data-reps="corregir">No, me equivoqué</button>
        <button type="button" class="boton" data-reps="seguir">Sí, continuar</button>
      </div>
    </div>`;
}

/**
 * El aviso cuando una serie pasa en más de 20 % su máximo (entrenador, 2026-12-02), con el mismo
 * velo que el de las reps y sus palabras: "¿seguro? No es que no te crea, pero es muy pesado".
 */
export function avisoPeso(texto: string): string {
  return `
    <div class="reps-velo" id="reps-velo">
      <div class="reps-aviso tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="peso-titulo">
        <p class="reps-titulo" id="peso-titulo">¿Seguro que hiciste ${escapar(texto)}?</p>
        <p class="reps-texto">No es que no te crea, pero es muy pesado.</p>
        <button type="button" class="boton secundario" data-reps="corregir">No, me equivoqué</button>
        <button type="button" class="boton" data-reps="seguir">Sí, continuar</button>
      </div>
    </div>`;
}

/**
 * Al terminar un entrenamiento con el modo sin datos puesto (pedido del entrenador,
 * 2026-10-20): queda en el teléfono y no sale hasta que lo quite, así que se le dice en una
 * ventana y no solo en la nota del resumen, que se puede pasar por alto. Mismo velo que el de
 * las reps; "Quitar el modo" solo se ofrece si hay quien lo apague.
 */
export function avisoTerminadoSinDatos(puedeApagar: boolean): string {
  return `
    <div class="reps-velo" id="sin-datos-velo">
      <div class="reps-aviso tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="sin-datos-titulo" aria-describedby="sin-datos-texto">
        <p class="reps-titulo" id="sin-datos-titulo">📱 Tu entrenamiento quedó guardado en tu teléfono</p>
        <p class="reps-texto" id="sin-datos-texto">Para mandarlo al servidor se necesita conexión a internet. Te recomendamos que, cuando tengas conexión, quites el modo sin datos en Ajustes: se enviará solo.</p>
        ${puedeApagar ? `<button type="button" class="boton secundario" data-sin-datos-fin="apagar">Ya tengo internet: quitar el modo</button>` : ""}
        <button type="button" class="boton" data-sin-datos-fin="entendido">Entendido</button>
      </div>
    </div>`;
}

function mostrarTerminadoSinDatos(apagar: (() => void) | undefined): void {
  if (document.querySelector("#sin-datos-velo")) return;
  document.body.insertAdjacentHTML("beforeend", avisoTerminadoSinDatos(apagar !== undefined));
  const velo = document.querySelector<HTMLElement>("#sin-datos-velo");
  if (!velo) return;
  velo.querySelector<HTMLElement>('[data-sin-datos-fin="entendido"]')?.focus();
  velo.addEventListener("click", (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLElement>("[data-sin-datos-fin]");
    if (!boton) return;
    velo.remove();
    if (boton.dataset.sinDatosFin === "apagar") apagar?.();
  });
}

/** Las reps que ya confirmó ("ej:serie:reps"), para no volver a preguntar por las mismas. */
const repsConfirmadas = new Set<string>();

// ── Inicio e historial ───────────────────────────────────────────────────────

function textoSerie(s: SerieSesion, tipo: "tiempo" | "cardio" | "otro", ejercicioId?: string): string {
  if (tipo === "cardio") return textoCardio(s, ejercicioId);
  const una = (x: { reps: number; peso: number | null }) => tipo === "tiempo"
    ? `${x.reps} s`
    : x.peso === null ? `× ${x.reps}` : x.peso === 0 && tipo === "otro" ? `Tu peso × ${x.reps}` : `${x.peso} kg × ${x.reps}`;
  // Las bajadas del dropset, pegadas a su serie: "40 kg × 10 ↓ 30 kg × 8".
  return (s.calentamiento ? "C · " : "") + [s, ...(s.caidas ?? [])].map(una).join(" ↓ ");
}

/** "10:32 a. m. – 11:20 a. m. · 48 min", o solo la hora de fin si no se sabe cuándo empezó. */
function horario(s: Sesion): string {
  const fin = hora(s.creada);
  const inicio = hora(s.iniciada);
  if (!fin) return "";
  if (!inicio || !s.iniciada || !s.creada) return `Terminado a las ${fin}`;
  const minutos = Math.round((s.creada.toDate().getTime() - s.iniciada.toDate().getTime()) / 60_000);
  return `${inicio} – ${fin}${minutos > 0 ? ` · ${minutos} min` : ""}`;
}

const ICONO_RELOJ = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
const ICONO_SERIES = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>`;
const ICONO_FLECHA = `<svg class="registro-hist-flecha" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;

/** El RPE con un puntito del color de su escala: el color dice el esfuerzo sin gritar. */
function rpePunto(rpe: number | undefined): string {
  if (rpe === undefined || !(rpe >= 1 && rpe <= 10)) return "";
  const c = COLORES_ESFUERZO[Math.round(rpe) - 1]!;
  return `<span class="registro-rpe" style="--c:${c}" aria-label="Qué tan pesado estuvo: ${rpe} de 10">RPE ${rpe}</span>`;
}

function seriesDe(s: Sesion): number {
  return s.ejercicios.reduce((n, e) => n + e.series.length, 0);
}

/** Lo que duró, o null si no se sabe cuándo empezó. */
function minutosDe(s: Sesion): number | null {
  if (!s.iniciada || !s.creada) return null;
  const m = Math.round((s.creada.toDate().getTime() - s.iniciada.toDate().getTime()) / 60_000);
  return m > 0 ? m : null;
}

/**
 * Una tarjeta de "Tu historial" (entrenador, 2026-12-10): fecha y músculo con el velo de su
 * color, el RPE con puntito y, desplegada, cada ejercicio con sus series en pastillas y
 * Editar/Eliminar. Plegada solo dice cuánto duró y cuántas series.
 */
function tarjetaSesion(s: Sesion, banco: readonly EjercicioBanco[], rpe: number | undefined, abierta: boolean, llego?: EstadoDia): string {
  const m = musculoDeSesion(s, banco);
  const cuando = horario(s);
  const cuantos = s.ejercicios.length === 1 ? "1 ejercicio" : `${s.ejercicios.length} ejercicios`;
  const n = seriesDe(s);
  const datos = `
      <p class="registro-hist-datos">
        ${cuando ? `<span>${ICONO_RELOJ}${escapar(cuando)}</span>` : ""}
        <span>${ICONO_SERIES}${n === 1 ? "1 serie" : `${n} series`} · ${cuantos}</span>
      </p>`;
  const detalle = !abierta ? "" : (() => {
    const filas = s.ejercicios.map((e, i) => {
      const delBanco = banco.find((x) => x.id === e.ejercicioId)?.tipo;
      const tipo = delBanco === "tiempo" || delBanco === "cardio" ? delBanco : "otro";
      // En una biserie, el primero de los dos es la A.
      const letra = !e.biserie ? null : s.ejercicios[i - 1]?.biserie === e.biserie ? "B" : "A";
      const marca = letra ? `<span class="registro-letra" aria-label="Biserie, ejercicio ${letra}">${letra}</span>` : "";
      return `
        <li class="registro-hist-ej${letra === "B" ? " biserie-b" : ""}">
          <span class="registro-hist-nombre">${marca}${escapar(e.nombre)}</span>
          <span class="registro-hist-series">${e.series.map((x) => `<span>${escapar(textoSerie(x, tipo, e.ejercicioId))}</span>`).join("")}</span>
        </li>`;
    }).join("");
    const off = estado.borrando === s.id ? "disabled" : "";
    return `
      <ul class="registro-hist">${filas}</ul>
      <div class="registro-hist-acciones">
        <button class="registro-hist-accion" data-editar="${escapar(s.id)}" ${off}>Editar</button>
        <button class="registro-hist-accion peligro" data-borrar="${escapar(s.id)}" ${off}>${estado.borrando === s.id ? "Eliminando…" : "Eliminar"}</button>
      </div>`;
  })();
  return `
    <div class="tarjeta registro-hist-tarjeta${abierta ? " abierta" : ""}" style="--m:${m.color}">
      <button type="button" class="registro-hist-cab" data-abrir-sesion="${escapar(s.id)}" aria-expanded="${abierta}">
        <span class="registro-hist-textos">
          <span class="registro-hist-fecha">${escapar(enPalabras(s.fecha))}</span>
          <span class="registro-hist-musculo">${escapar(m.titulo)}</span>
        </span>
        <span class="registro-hist-lado"><span class="registro-hist-rpe">${rpePunto(rpe)}${caritaDeSesion(llego)}</span>${ICONO_FLECHA}</span>
      </button>
      ${datos}
      ${detalle}
    </div>`;
}

/**
 * La carita de "¿Cómo llegas hoy?" de ese día, chiquita debajo del RPE, en "Tu historial" y en
 * "Recientes" (entrenador, 2026-12-10).
 * Va por fecha y no por entrenamiento: con dos el mismo día, las dos llevan la última que tocó.
 */
function caritaDeSesion(llego: EstadoDia | undefined): string {
  if (!llego) return "";
  return `<span class="registro-hist-carita" role="img" aria-label="Llegó: ${escapar(etiquetaEstado(llego, null))}">${carita(llego)}</span>`;
}

/** "1 h 41", "52 min". */
function duracion(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const resto = minutos % 60;
  return `${Math.floor(minutos / 60)} h${resto ? ` ${String(resto).padStart(2, "0")}` : ""}`;
}

const DIA_CORTO = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];

/**
 * Una fila de "Recientes" (propuesta 3 del entrenador, 2026-12-10): la fecha, el músculo
 * principal con un velo de su color, los ejercicios en un renglón, lo que duró y las series.
 * Toda la fila lleva al historial, que es donde se ven las series.
 */
/** Lo que se bajó dentro de "Recientes", para no perderlo al repintar. */
let bajadoRecientes = 0;

function filaReciente(s: Sesion, banco: readonly EjercicioBanco[], rpe: number | undefined, llego?: EstadoDia): string {
  const fecha = new Date(`${s.fecha}T12:00:00Z`);
  const m = musculoDeSesion(s, banco);
  const n = seriesDe(s);
  const minutos = minutosDe(s);
  const tiempo = minutos !== null ? duracion(minutos) : horario(s);
  return `
    <button class="tarjeta registro-reciente" data-accion="historial" style="--m:${m.color}">
      <span class="registro-reciente-fecha" aria-hidden="true">
        <span>${DIA_CORTO[fecha.getUTCDay()]}</span>
        <strong>${fecha.getUTCDate()}</strong>
      </span>
      <span class="registro-reciente-texto">
        <span class="sr-solo">${escapar(enPalabras(s.fecha))} · </span>
        <span class="registro-reciente-cab">
          <span class="registro-reciente-titulo">${escapar(m.titulo)}</span><span class="registro-hist-rpe">${rpePunto(rpe)}${caritaDeSesion(llego)}</span>
        </span>
        <span class="registro-reciente-ejercicios">${escapar(nombresDeSesion(s))}</span>
        <span class="registro-reciente-detalle">
          ${tiempo ? `<span>${ICONO_RELOJ}${escapar(tiempo)}</span>` : ""}
          <span>${ICONO_SERIES}${n === 1 ? "1 serie" : `${n} series`}</span>
        </span>
      </span>
    </button>`;
}

/**
 * Inicio de Registro: su semana (los días que vino, cuántos entrenamientos, tiempo y series),
 * el botón para empezar y sus entrenamientos recientes. Todo sale de lo que ella anotó; de la
 * rutina solo se toma el nombre del día que le toca, para el botón.
 */
/** Cuándo sale lo que espera en la cola: con el modo sin datos, hasta que lo apague. */
function cuandoSeEnvia(): string {
  return modoSinDatos() ? "cuando desactives el modo sin datos" : "solo en cuanto tengas internet";
}

function vistaInicio(d: DatosRegistro): string {
  const n = d.pendientes ?? 0;
  // Recién terminado y todavía en la cola (sin internet, o mandándose por detrás): se dice que
  // está en el teléfono. Cuando la cola queda vacía es un guardado normal.
  const aviso = estado.cierreAuto === "enviado"
    ? `<p class="aviso-ok">⏰ Tu entrenamiento llevaba más de ${HORAS_CIERRE} horas abierto: lo cerramos solo y lo guardamos con las series que completaste.</p>`
    : estado.cierreAuto === "descartado"
      ? `<p class="registro-pendientes">⏰ Tu entrenamiento llevaba más de ${HORAS_CIERRE} horas abierto y no tenía ninguna serie completa, así que lo descartamos.</p>`
    : estado.guardado && n > 0
    ? `<p class="aviso-ok">¡Entrenamiento guardado en tu teléfono! 📱 Se enviará ${cuandoSeEnvia()}.</p>`
    : estado.guardado ? `<p class="aviso-ok">¡Entrenamiento guardado! 💪</p>`
    : n > 0 ? `<p class="registro-pendientes">📤 ${n === 1 ? "1 entrenamiento espera" : `${n} entrenamientos esperan`} ${modoSinDatos() ? "a que desactives el modo sin datos" : "internet"} para enviarse.</p>`
    : "";
  const sesiones = d.sesiones ?? [];
  const semana = resumenSemana(sesiones, d.hoy, d.banco);

  const dias = semana.dias.map((x) => {
    // Palomita en los días que entrenó, como "Tu semana" de Inicio (entrenador, 2026-12-10).
    const clase = `${x.entreno ? " hecho" : ""}${x.esHoy ? " es-hoy" : ""}`;
    const estadoDia = x.entreno ? "entrenaste" : x.esHoy ? "hoy" : "sin entrenamiento";
    return `
      <li class="registro-semana-dia">
        <span class="registro-semana-letra" aria-hidden="true">${x.letra}</span>
        <span class="registro-semana-num${clase}" aria-label="${escapar(`${enPalabras(x.fecha)}, ${estadoDia}`)}">${x.entreno ? ICONO_PALOMITA : x.numero}</span>
      </li>`;
  }).join("");

  const promedio = d.promedioMinutos ?? null;
  const datos = `
    <div class="registro-datos">
      <div class="registro-dato"><strong>${promedio === null ? "—" : duracion(promedio)}</strong><span>promedio por sesión</span></div>
      <div class="registro-dato"><strong>${semana.minutos === null ? "—" : duracion(semana.minutos)}</strong><span>entrenando</span></div>
      <div class="registro-dato"><strong>${semana.series}</strong><span>series</span></div>
    </div>
    ${semana.minutosCardio > 0 ? `<p class="registro-semana-cardio">🏃 ${duracion(semana.minutosCardio)} de cardio esta semana</p>` : ""}`;

  const nombreDia = d.dia?.nombreDia.trim();
  const boton = `<button class="boton registro-boton-iniciar" data-accion="iniciar">▶ Iniciar entrenamiento${nombreDia ? ` · ${escapar(nombreDia)}` : ""}</button>`;

  const recientes = d.sesiones === null
    ? `<p class="accion-nota" style="text-align:center">Cargando tu historial…</p>`
    : sesiones.length === 0
      ? `<p class="accion-nota" style="text-align:center">Aquí se van a ir guardando tus entrenamientos.</p>`
      : `
        <div class="registro-recientes-cabecera">
          <p class="registro-recientes-titulo">Recientes</p>
          <button class="boton-texto" data-accion="historial">Ver todo · ${sesiones.length === 1 ? "1 entrenamiento" : `${sesiones.length} entrenamientos`}</button>
        </div>
        <div class="registro-recientes-lista${sesiones.length > 3 ? " desliza" : ""}" id="registro-recientes-lista">
          ${sesiones.map((s) => filaReciente(s, d.banco, d.esfuerzos?.[s.id], d.estadosDia?.[s.fecha])).join("")}
        </div>`;

  return `
    ${aviso}
    <p class="confirmar-titulo registro-semana-titulo">Tu semana</p>
    <div class="tarjeta registro-semana">
      <ol class="registro-semana-dias">${dias}</ol>
      ${datos}
    </div>
    ${boton}
    ${recientes}`;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function nombreSemana(lunes: string, hoy: string): string {
  const esta = lunesDe(hoy);
  const d = new Date(`${esta}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7);
  if (lunes === esta) return "Esta semana";
  if (lunes === d.toISOString().slice(0, 10)) return "Semana pasada";
  const l = new Date(`${lunes}T12:00:00Z`);
  return `Semana del ${l.getUTCDate()} de ${MESES[l.getUTCMonth()]}`;
}

/**
 * "Tu historial" por semanas, cada una con su total (entrenador, 2026-12-10). El más nuevo abre
 * desplegado; los demás se despliegan al tocarlos.
 */
function vistaHistorial(d: DatosRegistro): string {
  let lista: string;
  if (d.sesiones === null) lista = `<p class="accion-nota" style="text-align:center">Cargando tu historial…</p>`;
  else if (d.sesiones.length === 0) lista = `<p class="accion-nota" style="text-align:center">Todavía no tienes entrenamientos guardados.</p>`;
  else {
    const abierta = estado.sesionAbierta ?? d.sesiones[0]?.id;
    const semanas = new Map<string, Sesion[]>();
    for (const s of d.sesiones) {
      const l = lunesDe(s.fecha);
      semanas.set(l, [...(semanas.get(l) ?? []), s]);
    }
    lista = [...semanas.entries()].map(([lunes, ss]) => {
      const series = ss.reduce((n, s) => n + seriesDe(s), 0);
      return `
        <div class="registro-hist-semana">
          <p class="registro-recientes-titulo">${nombreSemana(lunes, d.hoy)}</p>
          <span>${ss.length === 1 ? "1 entrenamiento" : `${ss.length} entrenamientos`} · ${series === 1 ? "1 serie" : `${series} series`}</span>
        </div>
        ${ss.map((s) => tarjetaSesion(s, d.banco, d.esfuerzos?.[s.id], s.id === abierta, d.estadosDia?.[s.fecha])).join("")}`;
    }).join("");
  }
  const aviso = estado.aviso ? `<p class="aviso-ok">${escapar(estado.aviso)}</p>` : "";
  const error = estado.error ? `<p class="aviso-error" style="margin:0 0 12px">${escapar(estado.error)}</p>` : "";
  return `
    ${botonAtras(`data-accion="volver"`)}
    <p class="confirmar-titulo" style="margin-bottom:12px">Tu historial</p>
    ${aviso}${error}
    ${lista}`;
}

// ── Elegir ───────────────────────────────────────────────────────────────────

/**
 * Una tarjeta del grid. Lo que ya está en el entrenamiento sale en gris y deshabilitado: ya lo
 * eligió, y sus series se capturan en la pantalla del entrenamiento.
 */
function opcion(e: EjercicioBanco, grupos: readonly string[] = [], favorito = false): string {
  const ya = estado.borrador?.ejercicios.some((x) => x.ejercicioId === e.id) ?? false;
  // En modo biserie, tocar marca (A o B) en vez de agregar.
  const biserie = estado.modoElegir === "biserie";
  const k = biserie ? estado.seleccion.indexOf(e.id) : -1;
  const letra = k === 0 ? "A" : k === 1 ? "B" : null;
  // Indoor (la clase con coach) no se agrega de un toque: abre su pantalla, como en cardio.
  const accion = biserie ? `data-biserie-elegir="${escapar(e.id)}" aria-pressed="${letra !== null}"`
    : e.id === INDOOR ? `data-accion="indoor"` : `data-agregar="${escapar(e.id)}"`;
  const texto = textoBusqueda(e, grupos);
  return `
    <button class="registro-opcion${ya ? " agregado" : ""}${favorito ? " favorito" : ""}${letra ? " marcada" : ""}" ${accion}
            ${ya ? `disabled aria-label="${escapar(e.nombre)}, ya está en tu entrenamiento"` : ""}
            data-buscar="${escapar(texto)}"${coincide(texto, busqueda) ? "" : " hidden"}>
      ${favorito ? `<span class="registro-favorito"><span class="registro-favorito-estrella" aria-hidden="true"></span>Favorito</span>` : ""}
      ${letra ? `<span class="registro-marca" aria-label="Ejercicio ${letra}">${letra}</span>` : ""}
      ${gif(e.gifRuta, "registro-opcion-gif", 160)}
      <span class="registro-opcion-nombre">${escapar(e.nombre)}</span>
      ${ya ? `<span class="registro-opcion-ya">✓ Ya en tu entrenamiento</span>` : ""}
    </button>`;
}

/**
 * El cronómetro arriba del entrenamiento en curso, desde que lo inició. No en una corrección
 * (ya terminó) ni en los borradores de antes de guardar la hora de inicio.
 */
function cronometroDelBorrador(clase = ""): string {
  const b = estado.borrador;
  if (!b || b.edicion || typeof b.iniciado !== "number") return "";
  return cronometro(b.iniciado, Date.now(), descansoActivo() ? b.ultimaSerie ?? null : undefined, clase);
}

/** "1:24 de descanso", arriba de la serie, con el cronómetro de descanso prendido. */
function etiquetaDescanso(ms: number): string {
  return `<p class="registro-descanso">${tiempoTranscurrido(ms)} de descanso</p>`;
}

/**
 * Tras escribir o agregar la serie j del ejercicio i: si acaba de quedar completa, el descanso
 * vuelve a 0:00 (ver `descanso.ts`). Devuelve el borrador, marcado o tal cual.
 */
function conDescanso(b: Borrador, i: number, j: number): Borrador {
  return marcarDescanso(b, i, j, Date.now());
}

/**
 * El color de cada grupo muscular en "elegir" (entrenador, 2026-12-11): la raya de la banda y su
 * insignia. "Otros" y lo que no esté aquí usa el gris de siempre.
 */
const COLOR_GRUPO: Readonly<Record<string, string>> = {
  pecho: "#FF7A6B", espalda: "#5BB8FF", hombro: "#FFB454", trapecio: "#C79BFF",
  biceps: "#5EE0A0", triceps: "#F28BC8", antebrazo: "#B5C96B", cuadriceps: "#4FD6D0",
  gluteo: "#FF9A5C", femoral: "#9AA8FF", pantorrilla: "#7FD66B", abdomen: "#FFD84F",
  cardio: "#FF6B93",
};

/**
 * Abajo, en modo biserie: lo elegido (A y B) y "Agregar biserie", que se habilita con los dos.
 * Fija sobre la barra de abajo, para no tener que bajar hasta el final del grid.
 */
function barraBiserie(banco: readonly EjercicioBanco[]): string {
  const nombre = (k: number) => banco.find((x) => x.id === estado.seleccion[k])?.nombre;
  const [a, c] = [nombre(0), nombre(1)];
  const texto = !a ? "Toca el ejercicio <strong>A</strong>"
    : `<span><strong>A</strong> ${escapar(a)}</span><span>${c ? `<strong>B</strong> ${escapar(c)}` : "Ahora toca el <strong>B</strong>"}</span>`;
  return `
    <div class="registro-espacio-biserie" aria-hidden="true"></div>
    <div class="registro-barra-biserie">
      <span class="registro-barra-biserie-texto">${texto}</span>
      <button class="boton" data-accion="agregar-biserie" ${a && c ? "" : "disabled"}>Agregar biserie</button>
    </div>`;
}

/**
 * Las secciones de "¿Qué ejercicio hiciste?" con el cardio como un grupo más (entrenador,
 * 2026-12-10: un solo "+ Agregar ejercicio" y el cardio dentro). Va después de lo que le toca hoy
 * y antes de lo demás; sus máquinas salen solo ahí. No en biserie ni al corregir uno guardado
 * (el cardio no se agregaba en esos casos).
 */
function seccionesConCardio(d: DatosRegistro): ReturnType<typeof seccionesRegistro> {
  const secciones = seccionesRegistro(d.dia?.nombreDia ?? null, d.banco, d.config);
  if (estado.modoElegir === "biserie" || estado.borrador?.edicion || !hayCardio(d)) return secciones;
  const maquinas = maquinasCardio(d);
  const ids = new Set(maquinas.map((m) => m.id));
  const resto = secciones
    .map((x) => ({ ...x, ejercicios: x.ejercicios.filter((e) => !ids.has(e.id)) }))
    .filter((x) => x.ejercicios.length > 0);
  const k = resto.findIndex((x) => !x.delDia);
  const cardio = { titulo: "Cardio", grupo: "cardio-maquinas", delDia: false, ejercicios: maquinas };
  return k < 0 ? [...resto, cardio] : [...resto.slice(0, k), cardio, ...resto.slice(k)];
}

function vistaElegir(d: DatosRegistro): string {
  if (d.banco.length === 0) {
    return `
      ${botonAtras(`data-accion="volver"`)}
      <p class="accion-nota">Cargando ejercicios…</p>`;
  }
  const secciones = seccionesConCardio(d);
  const porEjercicio = gruposPorEjercicio(secciones);
  const texto = (e: EjercicioBanco) => textoBusqueda(e, porEjercicio.get(e.id));
  const hayDelDia = secciones.some((x) => x.delDia);
  const favoritos = favoritosPorSeccion(secciones, d.sesiones);
  // Con día de hoy, solo se ven sus grupos (en tarjetas grandes), Abdomen y Cardio; el resto
  // queda tras "Mostrar más grupos" (entrenador, 2026-12-14). Sin día de hoy, todos como antes.
  const colapsar = hayDelDia;
  const fijo = (x: { grupo?: string | null; delDia: boolean }) => x.delDia || x.grupo === "abdomen" || x.grupo === "cardio-maquinas";
  const buscandoAhora = busqueda.trim() !== "";
  const pintar = (x: (typeof secciones)[number]) => {
    // Cada grupo es un menú plegable: su banda es un botón y el grid se muestra solo si está
    // abierto (o si la búsqueda lo abre). La barra con el cronómetro va antes y fuera de las
    // secciones: un sticky solo se pega dentro de su padre.
    const abierto = buscandoAhora || grupoAbierto === x.titulo;
    const color = COLOR_GRUPO[x.grupo ?? ""] ?? "#8A8A8A";
    // Sus favoritos del grupo van hasta arriba (los demás conservan su orden).
    const favs = favoritos.get(x.titulo) ?? [];
    const ordenados = [...favs.map((id) => x.ejercicios.find((e) => e.id === id)!), ...x.ejercicios.filter((e) => !favs.includes(e.id))];
    const tarjeta = colapsar && x.delDia;
    const miniaturas = tarjeta
      ? `<span class="registro-hoy-minis">${ordenados.slice(0, 4).map((e) => `<span class="registro-hoy-mini${favs.includes(e.id) ? " favorito" : ""}">${gif(e.gifRuta, "registro-hoy-mini-gif", 72)}</span>`).join("")}</span>`
      : "";
    const banda = tarjeta
      ? `<button type="button" class="registro-grupo registro-grupo-hoy-tarjeta del-dia"
        style="--gc:${color}" data-grupo-abrir="${escapar(x.titulo)}" aria-expanded="${abierto}">
        <span class="registro-hoy-fila">
          <span class="registro-grupo-nombre">${escapar(x.titulo)}</span>
          <span class="registro-grupo-hoy">Hoy</span>
          <span class="registro-grupo-flecha" aria-hidden="true"></span>
        </span>
        <span class="registro-hoy-cuenta">${x.ejercicios.length === 1 ? "1 ejercicio" : `${x.ejercicios.length} ejercicios`}</span>
        ${miniaturas}
      </button>`
      : `<button type="button" class="registro-grupo${x.delDia ? " del-dia" : ""}"
        style="--gc:${color}" data-grupo-abrir="${escapar(x.titulo)}" aria-expanded="${abierto}">
        <span class="registro-grupo-nombre">${escapar(x.titulo)}</span>
        ${x.delDia ? `<span class="registro-grupo-hoy">Hoy</span>` : ""}
        <span class="registro-grupo-flecha" aria-hidden="true"></span>
      </button>`;
    // Cada grupo va envuelto para esconderlo entero cuando la búsqueda no deja nada en él.
    const hay = x.ejercicios.some((e) => coincide(texto(e), busqueda));
    return `
      <div class="registro-seccion" data-grupo="${escapar(x.titulo)}"${hay ? "" : " hidden"}>
        ${banda}
        <div class="registro-grid"${abierto ? "" : " hidden"}>${ordenados.map((e) => opcion(e, porEjercicio.get(e.id), favs.includes(e.id))).join("")}</div>
      </div>`;
  };
  let cuerpo: string;
  if (!colapsar) {
    let separado = false;
    cuerpo = secciones.map((x) => {
      let antes = "";
      if (hayDelDia && !x.delDia && !separado) {
        separado = true;
        antes = `<p class="registro-separador"${buscandoAhora ? " hidden" : ""}>Más ejercicios</p>`;
      }
      return antes + pintar(x);
    }).join("");
  } else {
    const resto = secciones.filter((x) => !fijo(x));
    const botonMas = resto.length === 0 ? "" : `
      <button type="button" class="registro-mas-boton" id="registro-mas-boton" data-mas-grupos aria-expanded="${masGrupos}"${buscandoAhora ? " hidden" : ""}>
        <span class="registro-mas-texto">
          <span class="registro-mas-titulo">${masGrupos ? "Mostrar menos grupos" : "Mostrar más grupos"}</span>
          <span class="registro-mas-nombres">${escapar(resto.slice(0, 4).map((x) => x.titulo).join(", "))}${resto.length > 4 ? ` y ${resto.length - 4} más` : ""}</span>
        </span>
        <span class="registro-mas-puntos" aria-hidden="true">${resto.slice(0, 5).map((x) => `<span style="background:${COLOR_GRUPO[x.grupo ?? ""] ?? "#8A8A8A"}"></span>`).join("")}</span>
        <span class="registro-grupo-flecha" aria-hidden="true"></span>
      </button>`;
    cuerpo = secciones.filter(fijo).map(pintar).join("") + botonMas
      + `<div class="registro-mas"${buscandoAhora || masGrupos ? "" : " hidden"}>${resto.map(pintar).join("")}</div>`;
  }
  const algo = secciones.some((x) => x.ejercicios.some((e) => coincide(texto(e), busqueda)));
  const buscador = `
    <label class="registro-buscar registro-buscar-alto">
      <span class="registro-buscar-icono" aria-hidden="true">${ICONO_BUSCAR}</span>
      <input type="search" id="registro-buscar" value="${escapar(busqueda)}" placeholder="Buscar ejercicio"
             aria-label="Buscar ejercicio" autocomplete="off" enterkeyhint="search">
    </label>
    <p class="accion-nota registro-sin-resultados" id="registro-sin-resultados"${algo ? " hidden" : ""}>
      No encontramos ese ejercicio. Prueba con otra palabra.
    </p>`;
  const biserie = estado.modoElegir === "biserie";
  const modo = `
    <div class="registro-modo" role="group" aria-label="Qué vas a agregar">
      <button data-modo="uno" aria-pressed="${!biserie}" class="${biserie ? "" : "activa"}">Ejercicio</button>
      <button data-modo="biserie" aria-pressed="${biserie}" class="${biserie ? "activa" : ""}">Biserie</button>
    </div>`;
  // El reloj también va en el ☰ al elegir ejercicio (entrenador, 2026-12-14).
  return `
    ${botonAtras(`data-accion="volver"`)}
    ${cronometroDelBorrador("en-elegir")}
    ${buscador}
    ${modo}
    ${biserie ? `<p class="accion-nota registro-modo-nota">Elige los dos ejercicios, en el orden en que los haces.</p>` : ""}
    ${cuerpo}
    ${biserie ? barraBiserie(d.banco) : ""}`;
}

// ── Capturar ─────────────────────────────────────────────────────────────────

// ── Peso sugerido (entrenador, 2026-12-01; la cuenta en `pesoSugerido.ts`) ─────

/** Con qué se sugiere, puesto en cada pintado de Registro. */
let paraSugerir: { semana: SemanaCiclo; sesiones: readonly Sesion[]; banco: readonly EjercicioBanco[]; hoy: string; cansado: boolean } | null = null;

/** El banco y la sede de la clienta, puestos en cada pintado de Registro, para los pesos de la rueda. */
let bancoRegistro: readonly EjercicioBanco[] = [];
let sedeRegistro: string | null = null;
/** Los ejercicios corporales o de tiempo a los que ya les agregó peso extra (por id de ejercicio). */
const conPesoExtra = new Set<string>();

const delBancoDe = (id: string): EjercicioBanco | undefined => bancoRegistro.find((b) => b.id === id);
/** De cuánto en cuánto suben sus kg: mancuernas por sede, prensa de discos de 5, barra de 2.5. */
const pasoDe = (e: EjercicioBorrador): number => pasoKg(cargaDe({ nombre: e.nombre, pesoPorMancuerna: delBancoDe(e.ejercicioId)?.pesoPorMancuerna }), sedeRegistro);
/** Si la serie lleva columna de peso: los de peso siempre; los corporales y de tiempo solo con peso extra. */
const llevaPeso = (e: EjercicioBorrador): boolean =>
  e.tipo === "peso" || ((e.tipo === "corporal" || e.tipo === "tiempo") &&
    (conPesoExtra.has(e.ejercicioId) || e.series.some((s) => s.peso.trim() !== "" || (s.caidas ?? []).some((c) => c.peso.trim() !== ""))));

/** Las molestias que cuida su rutina, puestas en cada pintado de Registro (`cuidaMolestia.ts`). */
let molestiasCuidadas: readonly Molestia[] = [];

/**
 * Debajo del peso sugerido: el aviso amarillo, si su rutina cuida una molestia (rodilla, hombro o
 * espalda baja) y el ejercicio la carga (entrenador, 2026-12-08).
 */
function notaMolestia(delBanco: EjercicioBanco | undefined, letra?: "A" | "B"): string {
  const aviso = avisoMolestia(molestiasCuidadas, delBanco);
  return aviso ? `<p class="registro-aviso-molestia" role="note">${insignia(letra)}${aviso}</p>` : "";
}

/**
 * Cuánto baja el peso sugerido por el lugar del ejercicio en la rutina (entrenador, 2026-12-15;
 * la cuenta en `fatigaOrden.ts`): 1 si va primero o no cansa su músculo.
 */
function factorOrden(e: EjercicioBorrador): number {
  if (!paraSugerir) return 1;
  const lista = estado.borrador?.ejercicios ?? [];
  const pos = lista.indexOf(e);
  if (pos <= 0) return 1;
  const musculosDe = (id: string) => paraSugerir?.banco.find((b) => b.id === id)?.musculos;
  const previos: Previo[] = [];
  for (const x of lista.slice(0, pos)) {
    const musculos = musculosDe(x.ejercicioId);
    if (musculos && x.series.length > 0) previos.push({ musculos, series: x.series.length });
  }
  return factorPorOrden(paraSugerir.sesiones, e.ejercicioId, previos, musculosDe(e.ejercicioId), musculosDe);
}

/**
 * El peso sugerido del ejercicio, ya en la unidad en que anota ("32.5", "6" barras): uno solo
 * para todas sus series, sacado del historial (ver `repsObjetivo`), así no cambia mientras
 * anota. Null si no aplica: no es de peso, se corrige un entrenamiento viejo o nunca lo ha hecho
 * con peso.
 */
export function pesoSugerido(e: EjercicioBorrador): { valor: string; repsMin: number; repsMax: number } | null {
  if (!paraSugerir || e.tipo !== "peso" || estado.borrador?.edicion) return null;
  const mejorBruta = mejorSerie(paraSugerir.sesiones, e.ejercicioId);
  if (!mejorBruta) return null;
  const f = factorOrden(e);
  const mejor = f === 1 ? mejorBruta : { ...mejorBruta, peso: mejorBruta.peso * f, unoRm: mejorBruta.unoRm * f };
  const u = e.unidad ?? "kg";
  const r = recomendacion(mejor, paraSugerir.semana, escalonesPara(e.ejercicioId, u, pasoDe(e)));
  const valor = u === "kg" ? r.kg : deKg(r.kg, u, e.ejercicioId);
  return valor > 0 ? { valor: String(valor), repsMin: r.repsMin, repsMax: r.repsMax } : null;
}

/**
 * El intento de récord de la última serie (entrenador, 2026-12-09; la cuenta en `pesoSugerido.ts`):
 * en la semana de fuerza, la primera vez que hace el ejercicio en la semana. No si su rutina cuida
 * una molestia que el ejercicio carga: ese no se empuja al máximo. Tampoco si llegó cansada.
 */
export function recordSugerido(e: EjercicioBorrador): { valor: string; reps: number } | null {
  if (!paraSugerir || e.tipo !== "peso" || estado.borrador?.edicion) return null;
  // Con la carita "Cansado" no se empuja al máximo (check-in, 2026-12-10).
  if (paraSugerir.cansado) return null;
  const hoy = paraSugerir.hoy;
  if (!tocaRecord(paraSugerir.sesiones, e.ejercicioId, paraSugerir.semana, lunesDe(hoy), hoy)) return null;
  if (avisoMolestia(molestiasCuidadas, paraSugerir.banco.find((b) => b.id === e.ejercicioId))) return null;
  const marca = marcaRecord(paraSugerir.sesiones, e.ejercicioId);
  if (!marca) return null;
  const u = e.unidad ?? "kg";
  const r = metaRecord(marca, escalonesPara(e.ejercicioId, u, pasoDe(e)));
  const valor = u === "kg" ? r.kg : deKg(r.kg, u, e.ejercicioId);
  return valor > 0 ? { valor: String(valor), reps: r.reps } : null;
}

/** La serie `j` es la del intento de récord: la última, y nunca la primera (sin series antes, no se calienta). */
const esSerieRecord = (e: EjercicioBorrador, j: number): boolean => j >= 1 && j === e.series.length - 1;

/**
 * Los pesos que hay para ese ejercicio, en kg: barras de su pila, libras de 5 en 5, mancuernas y
 * discos de 2.5 en 2.5 kg.
 */
function escalonesPara(id: string, u: Unidad, paso = 2.5): Escalones {
  // Una máquina con pila conocida solo tiene los pesos de sus barras, se anote en la unidad que se anote.
  if (u === "barras" || PILAS[id]) {
    const kgDe = (n: number) => aKg(n, "barras", id);
    return {
      cerca: (kg) => kgDe(Math.max(1, deKg(kg, "barras", id))),
      arriba: (kg) => kgDe(deKg(kg, "barras", id) + 1),
      abajo: (kg) => { const n = deKg(kg, "barras", id); return n > 1 ? kgDe(n - 1) : null; },
    };
  }
  if (u === "lb") {
    const lb = (kg: number) => Math.round(deKg(kg, "lb", id) / 5) * 5;
    return {
      cerca: (kg) => lbAKg(Math.max(5, lb(kg))),
      arriba: (kg) => lbAKg(lb(kg) + 5),
      abajo: (kg) => (lb(kg) > 5 ? lbAKg(lb(kg) - 5) : null),
    };
  }
  return escalonesDe(paso);
}

/**
 * Arriba de las series: el peso sugerido para la semana y "Usar en mis series", que lo escribe
 * en las que todavía no tienen peso (no se escribe solo: algo copiado se guardaba sin que ella lo
 * revisara, ver `agregarEjercicio`). Si nunca lo ha hecho, qué buscar con el RPE de la semana.
 */
/** La letra de la biserie (A o B) delante de una nota que va a lo ancho, debajo de los dos ejercicios. */
const insignia = (letra?: "A" | "B"): string => (letra ? `<span class="registro-letra">${letra}</span>` : "");

function notaSugerida(e: EjercicioBorrador, i: number, letra?: "A" | "B"): string {
  if (!paraSugerir || e.tipo !== "peso" || estado.borrador?.edicion) return "";
  const s = paraSugerir.semana;
  const sug = pesoSugerido(e);
  if (!sug) {
    const semana = `Semana de ${NOMBRE_FASE[s.fase].toLowerCase()} · RPE ${s.rpe}`;
    return `<p class="accion-nota registro-sugerido-nota">${insignia(letra)}${semana}. ${EN_PALABRAS[s.fase]}</p>`;
  }
  const u = e.unidad ?? "kg";
  const faltan = e.series.some((x) => x.peso.trim() === "");
  const record = recordSugerido(e);
  // Solo el sugerido y sus reps, con "Usar" a un lado (entrenador, 2026-12-02 y 2026-12-10:
  // sin el desglose de la mejor serie ni la semana y su RPE en pantalla).
  return `
      <div class="registro-sugerido">
        <p class="registro-sugerido-peso">${insignia(letra)}<span class="registro-sugerido-titulo">Peso sugerido</span> <strong>${escapar(sug.valor)} ${etiquetaUnidad(u, sug.valor)}</strong> <span class="registro-sugerido-reps">× ${sug.repsMin} a ${sug.repsMax} reps</span></p>
        ${record ? `<p class="registro-sugerido-record">${ESTRELLA}<span><span class="registro-sugerido-titulo">Última serie: intento de récord</span> <strong>${escapar(record.valor)} ${etiquetaUnidad(u, record.valor)}</strong> <span class="registro-sugerido-reps">× ${record.reps} reps</span></span></p>` : ""}
        ${faltan ? `<button type="button" class="registro-sugerido-usar" data-usar-sugerido="${i}" aria-label="Usar el peso sugerido en mis series">Usar</button>` : ""}
      </div>`;
}

/** Los campos de peso y reps de una serie o de una bajada (`k`). */
function camposSerie(e: EjercicioBorrador, i: number, j: number, s: CaidaBorrador, donde: string, k?: number): string {
  const caida = k === undefined ? "" : ` data-caida="${k}"`;
  // En las series (no en las bajadas) el campo vacío muestra el peso sugerido, tenue; en la
  // última, el del intento de récord (y sus reps).
  const record = k === undefined && esSerieRecord(e, j) ? recordSugerido(e) : null;
  const reps = `
    <label class="registro-campo selector">
      <input inputmode="none" readonly tabindex="-1" data-ej="${i}" data-serie="${j}"${caida} data-campo="reps"
             value="${escapar(s.reps)}" placeholder="${record ? record.reps : 0}" aria-label="${escapar(donde)}, ${e.tipo === "tiempo" ? "segundos" : "repeticiones"}">
      <span>${e.tipo === "tiempo" ? "seg" : "reps"}</span>
    </label>`;
  const u = e.unidad ?? "kg";
  const nombre = u === "barras" ? "barras" : u === "lb" ? "libras" : "kilos";
  const sug = record ? { valor: record.valor } : k === undefined ? pesoSugerido(e) : null;
  const marcador = sug ? sug.valor : e.tipo === "corporal" ? "+0" : "0";
  const peso = !llevaPeso(e) ? "" : `
    <label class="registro-campo selector">
      <input inputmode="none" readonly tabindex="-1" data-ej="${i}" data-serie="${j}"${caida} data-campo="peso"
             value="${escapar(s.peso)}" placeholder="${escapar(marcador)}" aria-label="${escapar(donde)}, ${nombre}">
      <span>${u}</span>
    </label>
    <span class="registro-por" aria-hidden="true">×</span>`;
  return `${peso}${reps}`;
}

/**
 * Una serie con sus bajadas. En los de peso el número de la serie se puede tocar: abre
 * "↓ Agregar bajada" para anotar un dropset (decisión del entrenador, 2026-10-15: un botón en
 * cada serie ocupaba demasiado). En una biserie el número es la letra (A o B) y la serie no
 * lleva ✕: se quita la ronda entera.
 */
function filaSerie(e: EjercicioBorrador, i: number, s: SerieBorrador, j: number, letra?: "A" | "B"): string {
  const donde = letra ? `${e.nombre}, ronda ${j + 1}` : s.calentamiento ? `Calentamiento` : `Serie ${j + 1}`;
  // C verde en un calentamiento, D azul en un dropset; las demás se numeran sin contar los
  // calentamientos (C, 1, 2, 3).
  const calienta = !letra && !!s.calentamiento;
  const esDrop = !letra && !calienta && (s.caidas?.length ?? 0) > 0;
  const nTrabajo = e.series.slice(0, j + 1).filter((x) => !x.calentamiento).length;
  const rotulo = letra ?? (calienta ? "C" : esDrop ? "D" : String(nTrabajo));
  const abierto = estado.menuSerie === `${i}:${j}`;
  const clase = `registro-serie-num${letra ? " letra" : ""}${calienta ? " calentamiento" : ""}${esDrop ? " dropset" : ""}`;
  const num = e.tipo === "peso"
    ? `<button class="${clase} tocable${abierto ? " abierto" : ""}" data-menu-serie="${i}:${j}" aria-expanded="${abierto}"
              aria-label="${escapar(donde)}: ${calienta ? "calentamiento" : esDrop ? "dropset" : "calentamiento o drop"}">${rotulo}</button>`
    : `<span class="${clase}">${rotulo}</span>`;
  const quitar = letra ? "" : `<button class="registro-quitar" data-quitar-serie="${i}:${j}" aria-label="Quitar serie ${j + 1}">✕</button>`;
  const caidas = (s.caidas ?? []).map((c, k) => `
    <div class="registro-serie registro-caida">
      <span class="registro-serie-num caida" aria-hidden="true">↓</span>
      ${camposSerie(e, i, j, c, `${donde}, bajada ${k + 1}`, k)}
      <button class="registro-quitar" data-quitar-caida="${i}:${j}:${k}" aria-label="Quitar bajada ${k + 1} de ${escapar(donde)}">✕</button>
    </div>`).join("");
  const lleno = (s.caidas?.length ?? 0) >= MAX_CAIDAS;
  const menu = !abierto ? "" : `
    <div class="registro-menu-serie">
      ${s.calentamiento ? "" : lleno ? `<span class="accion-nota">Ya tiene ${MAX_CAIDAS} bajadas.</span>`
        : `<button class="registro-menu-opcion" data-agregar-caida="${i}:${j}">↓ Agregar bajada (drop)</button>`}
      ${letra || (s.caidas?.length ?? 0) > 0 ? "" : `<button class="registro-menu-opcion" data-calentamiento="${i}:${j}:${s.calentamiento ? "0" : "1"}">${s.calentamiento ? "Quitar calentamiento" : "Marcar como calentamiento"}</button>`}
      <button class="registro-menu-opcion tenue" data-menu-serie="">Cancelar</button>
    </div>`;
  const descanso = s.descanso !== undefined && descansoActivo() ? etiquetaDescanso(s.descanso) : "";
  return `${descanso}
    <div class="registro-serie">
      ${num}
      ${camposSerie(e, i, j, s, donde)}
      ${quitar}
    </div>${menu}${caidas}`;
}

const LLAVE_PISTA_DROP = "osfit:pista-drop";

/**
 * "Toca el número de una serie…", hasta que agregue su primer drop: tocar el número no se
 * adivina, pero una vez aprendido el aviso sobra.
 */
function pistaDrop(): string {
  try { if (localStorage.getItem(LLAVE_PISTA_DROP)) return ""; } catch { /* sin almacenamiento, se muestra */ }
  return `<p class="accion-nota registro-pista-drop">Toca el número de una serie para marcarla como calentamiento o agregarle un drop.</p>`;
}

/** El índice del ejercicio abierto en grande, dentro de rango. */
function indiceActivo(b: Borrador): number {
  const ultimo = b.ejercicios.length - 1;
  return Math.min(Math.max(estado.activo ?? ultimo, 0), ultimo);
}

/**
 * Lo que se ve en grande: el video en bucle si el ejercicio lo tiene, si no el GIF. Mudo,
 * en bucle, en línea y solo: así lo deja reproducir iOS sin que la clienta toque nada. El
 * GIF va de póster para que no haya un hueco mientras el video carga.
 *
 * Las rutas se toman del banco vivo y no de la copia del borrador: un video subido con el
 * entrenamiento ya abierto aparece sin tener que empezar otro.
 */
function medioGrande(e: EjercicioBorrador, delBanco: EjercicioBanco | undefined): string {
  return medioDelEjercicio(delBanco?.gifRuta ?? e.gifRuta, delBanco?.videoRuta);
}

/**
 * Un ejercicio en grande: su video HD en bucle si lo tiene (con el GIF de póster), o su GIF.
 * Lo usan la tarjeta activa de Registro y Estadísticas, para que se vea igual en las dos.
 */
export function medioDelEjercicio(gifRuta: string | null | undefined, videoRuta: string | null | undefined): string {
  const video = urlVideo(videoRuta);
  // Sin datos, el GIF: el video no se guarda en el teléfono y bajarlo es justo lo que se evita.
  if (!video || modoSinDatos()) return gif(gifRuta, "registro-ej-gif", 180);
  const poster = urlGif(gifRuta);
  return `<video class="registro-ej-gif registro-ej-video" src="${escapar(video)}"
      ${poster ? `poster="${escapar(poster)}"` : ""} width="260" height="260"
      autoplay muted loop playsinline preload="auto" disablepictureinpicture aria-hidden="true"></video>`;
}

/** La nota de cómo se anota el peso, si hace falta. */
function notaPeso(e: EjercicioBorrador, delBanco: EjercicioBanco | undefined): string {
  // Los estándares de fuerza de mancuernas cuentan una sola (`docs/estandares-fuerza/`).
  const libre = e.unidad === "lb" ? "lb" : "kg";
  return e.tipo === "corporal"
    ? `<p class="accion-nota">Con tu peso corporal. En ${libre}, solo si agregaste peso extra.</p>`
    : e.unidad === "barras"
      ? `<p class="accion-nota">Cuántas barras de la máquina pusiste.</p>`
      : delBanco?.notaPeso
        ? `<p class="accion-nota">${escapar(delBanco.notaPeso)}</p>`
        : delBanco?.pesoPorMancuerna
          ? `<p class="accion-nota">En ${libre}, el peso de una mancuerna.</p>`
          : "";
}

/**
 * Anterior/Siguiente entre lo que se ve en grande: un ejercicio suelto o una biserie entera
 * (`unidades`). Cada botón lleva al primer ejercicio de la unidad de al lado.
 */
function navUnidades(b: Borrador, us: readonly number[][], ua: number): string {
  if (us.length <= 1) return "";
  // Cuenta ejercicios, no unidades, para que cuadre con la tira de arriba: la biserie es "5 y 6 de 7".
  const u = us[ua];
  const cuenta = u.length === 2 ? `${u[0] + 1} y ${u[1] + 1} de ${b.ejercicios.length}` : `${u[0] + 1} de ${b.ejercicios.length}`;
  const antes = us[ua - 1]?.[0];
  const despues = us[ua + 1]?.[0];
  return `
      <div class="registro-nav">
        <button class="registro-nav-boton" data-activar="${antes ?? ""}" ${antes === undefined ? "disabled" : ""}>‹ Anterior</button>
        <span class="registro-nav-cuenta">${cuenta}<span class="registro-nav-pista">desliza ‹ ›</span></span>
        <button class="registro-nav-boton" data-activar="${despues ?? ""}" ${despues === undefined ? "disabled" : ""}>Siguiente ›</button>
      </div>`;
}

/**
 * El ejercicio activo, en grande: el GIF a lo ancho, sus series y cómo moverse al anterior o
 * al siguiente. Es el único con campos: los demás solo muestran su resumen.
 */
/**
 * Abajo del entrenamiento (entrenador, 2026-12-10): el bote de basura en la esquina y "Terminar
 * entrenamiento" a lo ancho en el mismo renglón; el cardio se agrega desde "+ Agregar ejercicio".
 */
const ICONO_BASURA = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/></svg>`;

const ICONO_PALOMITA = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

/**
 * El botón para marcar el ejercicio como completo (entrenador, 2026-12-10): primero en el
 * guiado y luego en cualquier entrenamiento, también los armados en Registro. No en la corrección
 * de uno ya guardado. Ya marcado, el mismo botón lo desmarca.
 */
function botonCompleto(e: EjercicioBorrador, i: number, marcable: boolean): string {
  if (!marcable) return "";
  // Arriba a la izquierda de la tarjeta, una palomita con su texto (entrenador, 2026-12-10,
  // propuesta "B"): "Completar" y, ya tocada, "Completado" en verde. La misma la desmarca.
  const hecho = e.completo === true;
  return `<button class="registro-completo${hecho ? " hecho" : ""}" data-completo="${i}" aria-pressed="${hecho}"
      aria-label="${hecho ? `${escapar(e.nombre)} completado; toca para desmarcarlo` : `Marcar ${escapar(e.nombre)} como completado`}">
      <span class="registro-completo-circulo">${ICONO_PALOMITA}</span><span>${hecho ? "Completado" : "Completar"}</span></button>`;
}

const claseCompleto = (e: EjercicioBorrador, marcable: boolean): string => (marcable && e.completo ? " completo" : "");

/** Un mensaje breve abajo de la pantalla que se quita solo. */
let mensajeVivo: HTMLElement | null = null;
function mensajito(texto: string): void {
  if (typeof document === "undefined") return;
  mensajeVivo?.remove();
  const m = document.createElement("div");
  m.className = "registro-mensajito";
  m.setAttribute("role", "status");
  m.textContent = texto;
  document.body.appendChild(m);
  mensajeVivo = m;
  setTimeout(() => { m.classList.add("sale"); setTimeout(() => m.remove(), 300); }, 1800);
}

function tarjetaActiva(e: EjercicioBorrador, i: number, nav: string, delBanco?: EjercicioBanco, marcable = false): string {
  // Indoor no tiene campos: lo que eligió y "Cambiar", que regresa a su pantalla.
  if (e.ejercicioId === INDOOR) {
    return `
    <div class="tarjeta registro-ejercicio activo${claseCompleto(e, marcable)}" data-indice="${i}">
      <div class="registro-activo-gif">
        ${medioGrande(e, delBanco)}
        <button class="registro-quitar registro-quitar-ej" data-quitar-ej="${i}" aria-label="Quitar ${escapar(e.nombre)}">✕</button>
        ${botonCompleto(e, i, marcable)}
      </div>
      <p class="registro-activo-nombre">${escapar(e.nombre)}</p>
      <p class="registro-objetivo">${escapar(resumenSeries(e))}</p>
      <button class="boton secundario" data-accion="indoor">Cambiar</button>
      ${nav}
    </div>`;
  }
  if (e.tipo === "cardio") {
    const s = e.series[0] ?? { reps: "", peso: "" };
    const campo = (c: "reps" | "inclinacion" | "velocidad", valor: string | undefined) =>
      `data-ej="${i}" data-serie="0" data-campo="${c}" value="${escapar(valor ?? "")}"`;
    return `
    <div class="tarjeta registro-ejercicio activo${claseCompleto(e, marcable)}" data-indice="${i}">
      <div class="registro-activo-gif">
        ${medioGrande(e, delBanco)}
        <button class="registro-quitar registro-quitar-ej" data-quitar-ej="${i}" aria-label="Quitar ${escapar(e.nombre)}">✕</button>
        ${botonCompleto(e, i, marcable)}
      </div>
      <p class="registro-activo-nombre">${escapar(e.nombre)}</p>
      ${camposCardio(e.ejercicioId, campo("reps", s.reps), campo("inclinacion", s.inclinacion), campo("velocidad", s.velocidad))}
      ${nav}
    </div>`;
  }
  return `
    <div class="tarjeta registro-ejercicio activo${claseCompleto(e, marcable)}" data-indice="${i}">
      <div class="registro-activo-gif">
        ${medioGrande(e, delBanco)}
        <button class="registro-quitar registro-quitar-ej" data-quitar-ej="${i}" aria-label="Quitar ${escapar(e.nombre)}">✕</button>
        ${botonCompleto(e, i, marcable)}
      </div>
      <p class="registro-activo-nombre">${escapar(e.nombre)}</p>
      ${e.objetivo ? `<p class="registro-objetivo">Tu rutina: ${escapar(e.objetivo)}</p>` : ""}
      ${notaPeso(e, delBanco)}
      ${notaSugerida(e, i)}
      ${notaMolestia(delBanco)}
      ${e.tipo === "peso" ? pistaDrop() : ""}
      ${e.series.map((s, j) => filaSerie(e, i, s, j)).join("")}
      ${(e.tipo === "corporal" || e.tipo === "tiempo") && !llevaPeso(e) ? `<button class="registro-peso-extra" data-peso-extra="${i}">+ Peso extra</button>` : ""}
      <button class="registro-mas-serie" data-agregar-serie="${i}">+ Serie</button>
      ${nav}
    </div>`;
}

/**
 * Una biserie abierta en grande: los dos ejercicios lado a lado (A y B) y sus series por
 * rondas, A y luego B (decisión del entrenador, 2026-10-15). Las rondas se agregan y se quitan
 * para los dos a la vez; la ✕ de arriba saca la biserie entera.
 */
function tarjetaBiserie(b: Borrador, iA: number, iB: number, nav: string, banco: readonly EjercicioBanco[], marcable = false): string {
  const par = [iA, iB].map((i) => ({ i, e: b.ejercicios[i], delBanco: banco.find((x) => x.id === b.ejercicios[i].ejercicioId) }));
  const ejercicios = par.map(({ i, e, delBanco }, k) => `
      <div class="registro-biserie-ej">
        ${gif(delBanco?.gifRuta ?? e.gifRuta, "registro-ej-gif", 160)}
        <p class="registro-biserie-nombre"><span class="registro-letra">${k === 0 ? "A" : "B"}</span>${escapar(e.nombre)}</p>
        ${notaPeso(e, delBanco)}
        </div>`).join("");
  // El peso sugerido y los avisos van a lo ancho, con su letra, debajo de los dos: en la columna
  // (media pantalla) se partían en muchos renglones y en algunos iPhone se encimaban con la
  // primera ronda (entrenador, 2026-12-10).
  const notas = par.map(({ i, e, delBanco }, k) => `${notaSugerida(e, i, k === 0 ? "A" : "B")}${notaMolestia(delBanco, k === 0 ? "A" : "B")}`).join("");
  const [a, c] = par.map((x) => x.e);
  const rondas = Array.from({ length: Math.max(a.series.length, c.series.length) }, (_, j) => `
      <div class="registro-ronda">
        <div class="registro-ronda-cab">
          <span>Ronda ${j + 1}</span>
          <button class="registro-quitar" data-quitar-ronda="${iA}:${j}" aria-label="Quitar ronda ${j + 1}">✕</button>
        </div>
        ${a.series[j] ? filaSerie(a, iA, a.series[j], j, "A") : ""}
        ${c.series[j] ? filaSerie(c, iB, c.series[j], j, "B") : ""}
      </div>`).join("");
  return `
    <div class="tarjeta registro-ejercicio registro-biserie activo${claseCompleto(a, marcable)}" data-indice="${iA}">
      <div class="registro-biserie-cab">
        ${botonCompleto(a, iA, marcable)}
        <span>Biserie</span>
        <button class="registro-quitar" data-quitar-biserie="${iA}" aria-label="Quitar la biserie de ${escapar(a.nombre)} y ${escapar(c.nombre)}">✕</button>
      </div>
      <div class="registro-biserie-ejs">${ejercicios}</div>
      ${notas ? `<div class="registro-biserie-notas">${notas}</div>` : ""}
      ${a.tipo === "peso" || c.tipo === "peso" ? pistaDrop() : ""}
      ${rondas}
      <button class="registro-mas-serie" data-agregar-ronda="${iA}">+ Ronda</button>
      ${nav}
    </div>`;
}

/** Las series con algo anotado. */
const llenas = (e: EjercicioBorrador): number => e.series.filter((x) => x.reps.trim() !== "" || x.peso.trim() !== "").length;

/**
 * Una miniatura de la tira de arriba: el GIF numerado. Completado lleva palomita; empezado, su
 * avance ("1/3"); el abierto va marcado. Tocarla lo abre (`abrir`: en una biserie, su A).
 */
function miniatura(e: EjercicioBorrador, i: number, abrir: number, actual: boolean, marcable: boolean): string {
  const hecho = marcable && e.completo === true;
  const n = llenas(e);
  const clase = hecho ? "hecho" : actual ? "actual" : n > 0 ? "empezado" : "pendiente";
  const estadoTexto = hecho ? ", completado" : n > 0 ? `, ${n} de ${e.series.length} series` : "";
  return `
      <button type="button" class="registro-tira-ej ${clase}${actual ? " abierto" : ""}" data-activar="${abrir}"
              aria-label="${i + 1}. ${escapar(e.nombre)}${estadoTexto}"${actual ? ' aria-current="true"' : ""}>
        <span class="registro-tira-gif">
          ${gif(e.gifRuta, "registro-tira-img", 54)}
          ${hecho ? `<span class="registro-tira-palomita">${ICONO_PALOMITA}</span>` : n > 0 ? `<span class="registro-tira-avance">${n}/${e.series.length}</span>` : ""}
        </span>
        <span class="registro-tira-num" aria-hidden="true">${i + 1}</span>
      </button>`;
}

/**
 * La tira de miniaturas de arriba del entrenamiento (propuesta C del entrenador, 2026-12-10), en
 * lugar de las filas comprimidas: todos los ejercicios en orden, para ver de un vistazo cuáles
 * faltan y saltar a cualquiera; la biserie va con sus dos pegadas. Al final, "+ Agregar", además
 * del botón de abajo (entrenador, 2026-12-10: "que esté de las dos formas").
 */
function tiraEjercicios(b: Borrador, us: readonly number[][], ua: number, marcable: boolean): string {
  const fichas = us.map((u, k) => {
    const actual = k === ua;
    if (u.length === 1) return miniatura(b.ejercicios[u[0]], u[0], u[0], actual, marcable);
    return `<span class="registro-tira-bis">${miniatura(b.ejercicios[u[0]], u[0], u[0], actual, marcable)}${miniatura(b.ejercicios[u[1]], u[1], u[0], actual, marcable)}</span>`;
  }).join("");
  // En uno en curso la cabecera va vacía (`cabeceraRegistro`): la tira sube al renglón del ☰, en
  // su propio espacio que se desliza sin pasar por debajo del ☰; el reloj va escondido en el ☰.
  const subir = !b.edicion;
  return `
    <div class="registro-tira${subir ? " arriba" : ""}" id="registro-tira">
      ${fichas}
      <button type="button" class="registro-tira-ej registro-tira-mas" data-accion="agregar" ${estado.enVuelo ? "disabled" : ""}>
        <span class="registro-tira-gif" aria-hidden="true">+</span><span class="registro-tira-num">Agregar</span>
      </button>
    </div>`;
}

/** Arriba la tira con todos; debajo, el activo en grande. */
function ejerciciosDelEntrenamiento(b: Borrador, banco: readonly EjercicioBanco[]): string {
  const us = unidades(b);
  const a = indiceActivo(b);
  const ua = Math.max(0, us.findIndex((u) => u.includes(a)));
  // Marcar como completo: en cualquier entrenamiento en curso, no al corregir uno ya guardado.
  const marcable = !b.edicion;
  const nav = navUnidades(b, us, ua);
  const u = us[ua];
  const activa = u.length === 2
    ? tarjetaBiserie(b, u[0], u[1], nav, banco, marcable)
    : tarjetaActiva(b.ejercicios[u[0]], u[0], nav, banco.find((x) => x.id === b.ejercicios[u[0]].ejercicioId), marcable);
  return `
    ${tiraEjercicios(b, us, ua, marcable)}
    ${activa}`;
}

// ── Cardio ───────────────────────────────────────────────────────────────────

/** El orden de las máquinas en "¿En qué hiciste cardio?"; las que se agreguen después van al final. */
const ORDEN_CARDIO = ["caminadora", "escaladora", "eliptica", "bicicleta"];

function maquinasCardio(d: DatosRegistro): EjercicioBanco[] {
  const pos = (id: string) => (ORDEN_CARDIO.indexOf(id) + 1 || 99);
  return d.banco.filter((b) => b.tipo === "cardio").sort((a, b) => pos(a.id) - pos(b.id) || a.nombre.localeCompare(b.nombre, "es"));
}

/** Sin máquinas en el banco (antes de cargarlas), el botón no sale: no habría qué elegir. */
function hayCardio(d: DatosRegistro): boolean {
  return d.banco.some((b) => b.tipo === "cardio");
}

/** La caminadora y la elíptica son las únicas con inclinación. */
const CON_INCLINACION = new Set(["caminadora", "eliptica"]);

/**
 * Los renglones de una máquina en el entrenamiento, en vez de la tabla de series: minutos y,
 * opcionales, inclinación y velocidad. Cada argumento son los atributos que ligan el campo a su
 * serie del borrador.
 */
function camposCardio(id: string, minutos: string, inclinacion: string, velocidad: string): string {
  const renglon = (titulo: string, nota: string, atributos: string, modo: "numeric" | "decimal") => `
      <label class="cardio-campo">
        <span>${titulo}${nota ? `<small>${nota}</small>` : ""}</span>
        <input class="cardio-input" ${atributos} inputmode="${modo}" placeholder="0" autocomplete="off">
      </label>`;
  return `
    <div class="cardio-campos">
      ${renglon("Minutos", "", minutos, "numeric")}
      ${CON_INCLINACION.has(id) ? renglon("Inclinación", "opcional", inclinacion, "decimal") : ""}
      ${renglon("Velocidad", id === "caminadora" ? "km/h · opcional" : "opcional", velocidad, "decimal")}
    </div>`;
}

function vistaCardio(d: DatosRegistro): string {
  // Indoor (la clase de bici con coach) no se agrega de un toque: abre su pantalla.
  const tarjetas = maquinasCardio(d).map((m) => m.id === INDOOR ? `
      <button class="cardio-maquina cardio-indoor" data-accion="indoor">
        ${gif(m.gifRuta, "cardio-maquina-gif", 160)}
        <span class="cardio-indoor-etiqueta">Clase</span>
        <span>${escapar(m.nombre)}</span>
      </button>` : `
      <button class="cardio-maquina" data-agregar="${escapar(m.id)}">
        ${gif(m.gifRuta, "cardio-maquina-gif", 160)}
        <span>${escapar(m.nombre)}</span>
      </button>`).join("");
  return `
    ${botonAtras(`data-accion="volver"`)}
    <p class="confirmar-titulo cardio-titulo">¿En qué hiciste cardio?</p>
    <div class="cardio-maquinas">${tarjetas}</div>
    <p class="accion-nota">Se agrega a tu entrenamiento como un ejercicio más: ahí anotas los minutos, la inclinación y la velocidad.</p>`;
}

/** La silueta de una entrenadora: la misma imagen genérica para las tres coaches. */
const SILUETA_COACH = `<svg class="indoor-coach-foto" viewBox="0 0 120 120" aria-hidden="true">
  <defs><linearGradient id="silueta-f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9c6ff"/><stop offset="1" stop-color="#9f7bff"/></linearGradient>
  <linearGradient id="silueta-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#efe7ff"/></linearGradient></defs>
  <rect width="120" height="120" fill="url(#silueta-f)"/>
  <path d="M72 30 Q92 32 90 58 Q88 70 80 74 Q86 60 80 46 Z" fill="url(#silueta-s)" opacity=".95"/>
  <circle cx="60" cy="48" r="20" fill="url(#silueta-s)"/>
  <path d="M22 120 Q24 88 60 84 Q96 88 98 120 Z" fill="url(#silueta-s)"/>
  <path d="M44 86 Q40 102 42 120 M76 86 Q80 102 78 120" stroke="#9f7bff" stroke-opacity=".35" stroke-width="3" fill="none"/>
  <rect x="41" y="36" width="38" height="5" rx="2.5" fill="#9f7bff" opacity=".55"/>
</svg>`;

/**
 * Indoor (entrenador, 2026-12-02): con qué coach, cuánto duró (45, 60 u otro) y qué tanto se
 * cansó, del 1 al 10. "Agregar" se activa con las tres.
 */
function vistaIndoor(d: DatosRegistro): string {
  const e = d.banco.find((x) => x.id === INDOOR);
  const s = estado.indoor;
  const coaches = COACHES.map((c) => {
    const el = s.coach === c.id;
    return `<button type="button" class="indoor-coach${el ? " elegida" : ""}" data-indoor-coach="${c.id}" aria-pressed="${el}">
        ${SILUETA_COACH}<span><b>${escapar(c.nombre)}</b><small>Indoor</small></span><span class="indoor-marca" aria-hidden="true">${el ? "✓" : ""}</span>
      </button>`;
  }).join("");
  const tiempos = [...DURACIONES.map((m) => {
    const el = s.duracion === m;
    return `<button type="button" class="indoor-tiempo${el ? " elegido" : ""}" data-indoor-duracion="${m}" aria-pressed="${el}">${m}<small>min</small></button>`;
  }), `<button type="button" class="indoor-tiempo${s.duracion === "otro" ? " elegido" : ""}" data-indoor-duracion="otro" aria-pressed="${s.duracion === "otro"}">Otro<small>${s.duracion === "otro" && s.otro.trim() ? `${escapar(s.otro.trim())} min` : "escribe"}</small></button>`].join("");
  const otro = s.duracion === "otro" ? `
    <label class="indoor-otro"><input id="indoor-otro" inputmode="numeric" value="${escapar(s.otro)}" placeholder="0" aria-label="Minutos"><span>minutos</span></label>` : "";
  const cansancio = COLORES_ESFUERZO.map((c, k) => {
    const n = k + 1, el = s.cansancio === n;
    return `<button type="button" class="esfuerzo-num${el ? " elegido" : ""}" data-indoor-cansancio="${n}" style="--c:${c}" aria-pressed="${el}" aria-label="${n} de 10">${n}</button>`;
  }).join("");
  return `
    ${botonAtras(estado.borrador?.edicion ? `data-accion="volver"` : `data-accion="a-elegir"`)}
    <div class="indoor-cabeza">${gif(e?.gifRuta, "indoor-cabeza-gif", 56)}<div><p class="confirmar-titulo">Indoor</p><p class="accion-nota">Clase de bici con coach</p></div></div>
    <p class="confirmar-titulo indoor-pregunta">¿Con qué coach lo hiciste?</p>
    ${coaches}
    <p class="confirmar-titulo indoor-pregunta indoor-separada">¿Cuánto duró?</p>
    <div class="indoor-tiempos">${tiempos}</div>
    ${otro}
    <p class="confirmar-titulo indoor-pregunta indoor-separada">¿Qué tanto te cansaste hoy?</p>
    <div class="tarjeta esfuerzo">
      <div class="esfuerzo-escala" role="group" aria-label="Del 1, muy ligero, al 10, al máximo">${cansancio}</div>
      <div class="esfuerzo-extremos" aria-hidden="true"><span>Muy ligero</span><span>Al máximo</span></div>
    </div>
    ${estado.error ? `<p class="aviso-error">${escapar(estado.error)}</p>` : ""}
    <button class="boton" data-accion="indoor-agregar">Agregar a mi entrenamiento</button>`;
}

/** Los minutos elegidos en Indoor, o null si "otro" no es un número entero válido. */
function minutosIndoor(): number | null {
  const s = estado.indoor;
  if (s.duracion !== "otro") return s.duracion;
  const n = Number(s.otro.trim());
  return Number.isInteger(n) && n >= 1 && n <= 300 ? n : null;
}

function vistaCapturar(d: DatosRegistro): string {
  const b = estado.borrador;
  if (!b) return "";
  const error = estado.error ? `<p class="aviso-error" style="margin:0 0 12px">${escapar(estado.error)}</p>` : "";
  const hay = b.ejercicios.length > 0;
  const vacio = hay ? "" : `
    <div class="registro-vacio"><div class="tarjeta vacio">
      ${b.edicion ? "" : `<button class="registro-basura esquina" data-accion="descartar" aria-label="Eliminar entrenamiento" ${estado.enVuelo ? "disabled" : ""}>${ICONO_BASURA}</button>`}
      <p><strong>Agrega tu primer ejercicio</strong></p>
      <p style="color: var(--texto-tenue); font-size: 14px">Elige el que te puso tu coach y anota tus series.</p>
    </div></div>`;
  // Los de su rutina que no están en el banco no se pueden guardar: se le dice cuáles, para
  // que elija el más parecido del grid si quiere anotarlos.
  const faltan = b.guiado?.sinLigar ?? [];
  const sinLigar = faltan.length === 0 ? "" : `
    <p class="accion-nota registro-sin-ligar">${faltan.length === 1 ? "Este ejercicio de tu rutina no está" : "Estos ejercicios de tu rutina no están"} en la lista: ${escapar(faltan.join(", "))}. Si los haces, agrega el más parecido con "+ Agregar ejercicio".</p>`;
  const off = estado.enVuelo ? "disabled" : "";
  return `
    ${cronometroDelBorrador()}
    ${hay ? ejerciciosDelEntrenamiento(b, d.banco) : ""}
    ${vacio}
    ${sinLigar}
    ${error}
    <button class="boton${hay ? " secundario" : ""}" data-accion="agregar" ${off}>+ Agregar ejercicio</button>
    ${b.edicion ? `
    ${hay ? `<button class="boton" data-accion="guardar" ${off}>${estado.enVuelo ? "Guardando…" : "Guardar cambios"}</button>` : ""}
    <button class="boton-texto registro-eliminar" data-accion="descartar" ${off}>Cancelar cambios</button>` : `
    ${hay ? `
    <div class="registro-final">
      <button class="registro-basura" data-accion="descartar" aria-label="Eliminar entrenamiento" ${off}>${ICONO_BASURA}</button>
      <button class="boton" data-accion="guardar" ${off}>${estado.enVuelo ? "Guardando…" : "Terminar entrenamiento"}</button>
    </div>` : ""}`}`;
}

// ── Resumen ──────────────────────────────────────────────────────────────────

/**
 * Al terminar un entrenamiento, de Registro o guiado: cuánto duró y cuánto hizo, si algún
 * músculo subió de rango, y los músculos que trabajó. Ver `resumen.ts`.
 */
/**
 * El resumen al terminar, con lo que se arma en la pantalla: el día de la rutina, los ejercicios
 * con su pastilla (`filasDelResumen`) y "¿Qué tan pesado estuvo?" (entrenador, 2026-11-24).
 */
export type ResumenFinal = Resumen & {
  dia: string | null;
  sesionId?: string;
  filas?: FilaEjercicio[];
  /** Lo que eligió en la escala del 1 al 10; null mientras no toca ninguno. */
  esfuerzo?: number | null;
};

/** Verde → amarillo → rojo, como la escala de esfuerzo de los gimnasios. */
const COLORES_ESFUERZO = ["#2ea44f", "#46ad3f", "#6db534", "#94b92c", "#b9b628", "#d6a626", "#e48d27", "#e56e2a", "#df4f2d", "#d1312c"];

/** La escala del 1 al 10, con el número elegido relleno de su color. */
export function escalaEsfuerzo(elegido: number | null | undefined): string {
  const botones = COLORES_ESFUERZO.map((c, i) => {
    const n = i + 1;
    const activo = elegido === n;
    return `<button type="button" class="esfuerzo-num${activo ? " elegido" : ""}" data-esfuerzo="${n}" style="--c:${c}"
      aria-pressed="${activo}" aria-label="${n} de 10">${n}</button>`;
  }).join("");
  return `
    <div class="tarjeta esfuerzo">
      <p class="esfuerzo-titulo">¿Qué tan pesado estuvo tu entrenamiento?</p>
      <div class="esfuerzo-escala" role="group" aria-label="Del 1, muy ligero, al 10, al máximo">${botones}</div>
      <div class="esfuerzo-extremos" aria-hidden="true"><span>Muy ligero</span><span>Al máximo</span></div>
      ${elegido ? `<p class="esfuerzo-gracias">¡Gracias! Quedó guardado.</p>` : ""}
    </div>`;
}

const ESTRELLA = `<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>`;

/** Los ejercicios del entrenamiento: su GIF chiquito, sus series y su pastilla. */
export function listaEjerciciosResumen(filas: readonly FilaEjercicio[]): string {
  if (filas.length === 0) return "";
  return `
    <div class="tarjeta resumen-ejercicios">
      <p class="tarjeta-titulo">Tus ejercicios</p>
      <ul class="resumen-lista">
        ${filas.map((f) => `
          <li class="resumen-ej${f.etiqueta?.tipo === "record" ? " record" : ""}">
            ${gif(f.gifRuta, "resumen-ej-gif", 46)}
            <span class="resumen-ej-texto">
              <span class="resumen-ej-nombre">${escapar(f.nombre)}</span>
              <span class="resumen-ej-series">${escapar(f.series)}</span>
            </span>
            ${f.etiqueta ? `<span class="resumen-pastilla ${f.etiqueta.tipo}">${f.etiqueta.tipo === "record" ? ESTRELLA : ""}${escapar(f.etiqueta.texto)}</span>` : ""}
          </li>`).join("")}
      </ul>
    </div>`;
}

/**
 * La lista de ejercicios del resumen ocupa todo el espacio libre hasta la barra de abajo: en cada
 * teléfono caben los que quepan (mínimo dos) y el resumen sigue en una sola pantalla. Si hay
 * más, se desliza dentro de su tarjeta y el siguiente asoma desvanecido.
 */
function ajustarListaResumen(): void {
  const lista = document.querySelector<HTMLElement>(".resumen-lista");
  const botones = document.querySelector<HTMLElement>(".resumen-botones");
  const fila = lista?.querySelector<HTMLElement>("li");
  if (!lista || !botones || !fila) return;
  const barra = [...document.querySelectorAll<HTMLElement>("#barra, #barra > *")].find((b) => b.offsetHeight > 0);
  const limite = (barra ? barra.getBoundingClientRect().top : window.innerHeight) - 14;
  lista.style.maxHeight = "none";
  lista.classList.remove("desliza");
  const libre = limite - botones.getBoundingClientRect().bottom;
  if (libre >= 0) return; // Caben todas.
  const alto = fila.offsetHeight;
  const cabe = Math.max(alto * 2 + 18, lista.offsetHeight + libre);
  lista.style.maxHeight = `${Math.floor(cabe)}px`;
  lista.classList.add("desliza");
}

function vistaResumen(r: ResumenFinal, sexo: "H" | "M"): string {
  const dato = (valor: string, texto: string) =>
    `<div class="registro-dato"><strong>${escapar(valor)}</strong><span>${texto}</span></div>`;
  const datos = `
    <div class="registro-datos resumen-datos">
      ${dato(r.minutos === null ? "—" : duracion(r.minutos), "entrenando")}
      ${dato(String(r.ejercicios), r.ejercicios === 1 ? "ejercicio" : "ejercicios")}
      ${dato(String(r.series), r.series === 1 ? "serie" : "series")}
      ${dato(`${r.kilos.toLocaleString("es-MX")} kg`, "levantados")}
    </div>`;
  const subidas = r.subidas.length === 0 ? "" : `
    <div class="tarjeta resumen-subidas">
      <p class="tarjeta-titulo">${r.subidas.length === 1 ? "¡Subiste de rango!" : "¡Subiste de rango en " + r.subidas.length + " músculos!"}</p>
      ${r.subidas.map((s) => `
        <div class="resumen-subida">
          ${insigniaRango(s.despues, 44, `resumen-${s.musculo}`)}
          <span class="resumen-subida-texto">
            <strong>${escapar(s.nombre)}</strong>
            <span>${s.antes === null ? "" : `${escapar(nombreRango(RANGOS[s.antes].desde, sexo))} → `}${escapar(nombreRango(s.nivel, sexo))}</span>
          </span>
        </div>`).join("")}
    </div>`;
  const nota = r.enTelefono
    ? `<p class="registro-pendientes">📱 Se guardó en tu teléfono y se enviará ${cuandoSeEnvia()}.</p>`
    : "";
  return `
    ${r.sesionId ? escalaEsfuerzo(r.esfuerzo) : ""}
    <div class="resumen">
      <p class="resumen-titulo"><span class="resumen-emoji" aria-hidden="true">${r.subidas.length > 0 ? "🏆" : "🎉"}</span> ¡Entrenamiento terminado!</p>
      ${r.dia ? `<p class="resumen-dia">${escapar(r.dia)}</p>` : ""}
    </div>
    ${nota}
    ${datos}
    ${listaEjerciciosResumen(r.filas ?? [])}
    ${subidas}
    <div class="resumen-botones">
      <button class="boton" data-accion="listo">Listo</button>
      <button class="boton secundario" data-accion="ver-musculos">💪 Mis músculos</button>
    </div>`;
}

/**
 * Lo que va en la cabecera, junto al ☰, al corregir un entrenamiento ya guardado: "Editando
 * entrenamiento" y su fecha. En uno en curso va vacía, para que lo primero sea la tira de
 * ejercicios (entrenador, 2026-12-10; antes decía "Entrenando · …" y desde cuándo). Null en las
 * demás vistas: la cabecera queda vacía. Se llama después de `ventanaRegistro`, que es la que
 * decide en qué vista se queda.
 */
export function cabeceraRegistro(): { titulo: string; detalle: string } | null {
  const b = estado.borrador;
  if (estado.vista !== "capturar" || !b || !b.edicion) return null;
  return { titulo: "Editando entrenamiento", detalle: enPalabras(b.fecha) };
}

/**
 * El resumen que sale tras la órbita entra con premio (`ui/premio.ts`) una sola vez:
 * `premioPendiente` lo pide al pintar y `premioPorLanzar`, al conectar.
 */
let premioPendiente = false;
let premioPorLanzar = false;
export function marcarPremioResumen(): void { premioPendiente = true; }

/** Cuánto dura la órbita antes del resumen de un entrenamiento recién terminado. */
export const MS_ESPERA_RESUMEN = 3500;

/** Lo que va en `#contenido` con Registro abierto. */
export function ventanaRegistro(d: DatosRegistro): string {
  paraSugerir = d.semana && d.sesiones ? { semana: d.semana, sesiones: d.sesiones, banco: d.banco, hoy: d.hoy, cansado: d.estadoHoy === "cansado" } : null;
  molestiasCuidadas = d.cuida ?? [];
  bancoRegistro = d.banco;
  sedeRegistro = d.sede ?? null;
  // Con un entrenamiento abierto, Registro se abre en él; sin uno, no hay qué capturar ni elegir.
  if (estado.vista === "inicio" && estado.borrador) estado.vista = "capturar";
  if ((estado.vista === "capturar" || estado.vista === "elegir" || estado.vista === "cardio" || estado.vista === "indoor") && !estado.borrador) estado.vista = "inicio";
  if (estado.vista === "resumen" && !estado.resumen) estado.vista = "inicio";
  const cuerpo = estado.vista === "resumen" && estado.resumen && enEspera("registro") ? vistaEspera("registro", "Analizando tu entrenamiento")
    : estado.vista === "resumen" && estado.resumen ? vistaResumen(estado.resumen, d.sexo === "M" ? "M" : "H")
    : estado.vista === "elegir" ? vistaElegir(d)
    : estado.vista === "capturar" ? vistaCapturar(d)
    : estado.vista === "historial" ? vistaHistorial(d)
    : estado.vista === "cardio" ? vistaCardio(d)
    : estado.vista === "indoor" ? vistaIndoor(d)
    : vistaInicio(d);
  const conPremio = premioPendiente && estado.vista === "resumen" && !!estado.resumen && !enEspera("registro");
  if (conPremio) { premioPendiente = false; premioPorLanzar = true; }
  return `<div id="registro" class="registro${conPremio ? " con-premio" : ""}">${cuerpo}</div>`;
}

// ── Conectar ─────────────────────────────────────────────────────────────────

function seriesDeLaRutina(d: DatosRegistro, e: EjercicioBanco): number | null {
  const enRutina = d.dia?.ejercicios.find((x) => d.indice.get(claveBanco(x.nombre))?.id === e.id);
  return enRutina && enRutina.series > 0 ? enRutina.series : null;
}

export interface AccionesRegistro {
  /** Guarda un entrenamiento nuevo (`registrarSesion`). */
  guardar: (envio: Envio) => Promise<unknown>;
  /** Guarda la corrección de uno ya guardado (`editarSesion`). */
  editar: (envio: Envio) => Promise<unknown>;
  /** Borra uno del historial (`borrarSesion`). */
  borrar: (id: string) => Promise<unknown>;
  /** Guarda en el teléfono uno nuevo que no se pudo mandar, para mandarlo después (`cola.ts`). */
  encolar?: (envio: Envio) => void;
  /** Manda ya lo que está en la cola, sin esperar al siguiente intento (`enviarCola`). */
  enviarAhora?: () => void;
  /** Al iniciar un entrenamiento nuevo: marca su asistencia de hoy (`marcarAsistencia`). */
  alIniciar?: () => void;
  /**
   * Antes de iniciar uno nuevo: el check-in "¿Cómo llegas hoy?" (`hojaEstado.ts`). False si
   * cerró la hoja sin elegir: entonces no se inicia.
   */
  antesDeIniciar?: () => Promise<boolean>;
  /**
   * Cada cambio de pantalla, para que el gesto de "atrás" las recorra (`irSub` de
   * `navegacion.ts`). `marcar` anota la pantalla en la que quedó sin moverse.
   */
  navegar?: (vista: Vista, modo: "adelante" | "volver" | "reemplazar" | "marcar") => void;
  /** "Ver mis músculos" del resumen: abre la ventana Músculos. */
  verMusculos?: () => void;
  /** "¿Qué tan pesado estuvo?": guarda el número que tocó (`esfuerzo.ts`). */
  calificar?: (sesionId: string, esfuerzo: number) => void;
  /** Quita el modo sin datos (`sinDatos.ts`), desde el aviso al terminar con el modo puesto. */
  apagarSinDatos?: () => void;
}

/**
 * Cuelga los eventos de la vista recién pintada. Uno solo, delegado en `#registro`: el
 * contenido se rehace con cada repintado, y uno por botón obligaría a recolgarlos todos.
 *
 * Escribir en un campo NO repinta: solo actualiza el borrador. Repintar en cada tecla
 * reconstruiría el input y el teclado del teléfono se cerraría bajo el dedo.
 */
export function conectarRegistro(
  d: DatosRegistro,
  repintar: () => void,
  acciones: AccionesRegistro
): void {
  const raiz = document.querySelector<HTMLElement>("#registro");
  if (!raiz) return;
  // "Recientes" se desliza dentro de su espacio: cada repintado la volvería a subir, así que se
  // le devuelve lo que ya se había bajado.
  // La tira de miniaturas del entrenamiento se corre para que el abierto quede a la vista.
  const tira = raiz.querySelector<HTMLElement>("#registro-tira");
  const abierto = tira?.querySelector<HTMLElement>(".registro-tira-ej.abierto");
  if (tira && abierto) {
    const fin = abierto.parentElement === tira ? abierto : abierto.parentElement!;
    tira.scrollLeft = fin.offsetLeft - (tira.clientWidth - fin.offsetWidth) / 2;
  }
  const recientes = raiz.querySelector<HTMLElement>("#registro-recientes-lista");
  if (recientes) {
    recientes.scrollTop = bajadoRecientes;
    recientes.addEventListener("scroll", () => { bajadoRecientes = recientes.scrollTop; }, { passive: true });
  }

  // Tocar un grupo lo despliega y cierra el que estaba abierto; tocarlo otra vez lo cierra.
  for (const banda of raiz.querySelectorAll<HTMLElement>("[data-grupo-abrir]")) {
    banda.addEventListener("click", () => {
      if (busqueda.trim() !== "") return;
      const titulo = banda.dataset.grupoAbrir ?? null;
      grupoAbierto = grupoAbierto === titulo ? null : titulo;
      aplicarBusqueda(raiz);
    });
  }

  raiz.querySelector<HTMLElement>("[data-mas-grupos]")?.addEventListener("click", () => {
    masGrupos = !masGrupos;
    aplicarBusqueda(raiz);
  });

  const buscar = raiz.querySelector<HTMLInputElement>("#registro-buscar");
  if (buscar) {
    buscar.addEventListener("input", () => {
      busqueda = buscar.value;
      aplicarBusqueda(raiz);
    });
    buscar.addEventListener("focus", () => { buscando = true; });
    // Si el repintado la quita mientras tiene el foco, algunos navegadores mandan `blur`: ese no
    // cuenta, la clienta no se salió de la barra.
    buscar.addEventListener("blur", () => { if (buscar.isConnected) buscando = false; });
    // Un snapshot repintó mientras escribía: le devuelve el cursor al final de lo que llevaba.
    if (buscando) {
      buscar.focus({ preventScroll: true });
      buscar.setSelectionRange(buscar.value.length, buscar.value.length);
    }
  }

  const ir = (vista: Vista, modo: "adelante" | "volver" | "reemplazar" = "volver") => {
    recordarPosicionElegir();
    estado.vista = vista;
    estado.error = null;
    if (vista !== "historial") estado.aviso = null;
    acciones.navegar?.(vista, modo);
    repintar();
    // Cada pantalla arranca arriba, menos "elegir", que vuelve a donde se quedó.
    window.scrollTo(0, vista === "elegir" ? posicionElegir : 0);
  };
  // La pantalla en la que quedó (puede haberla decidido `ventanaRegistro` sola).
  acciones.navegar?.(estado.vista, "marcar");

  /**
   * Abre en grande otro ejercicio del entrenamiento: tocando su miniatura en la tira, con
   * Anterior/Siguiente o deslizando la tarjeta (`lateral`). Su GIF chico vuela y crece hasta
   * el lugar del activo.
   */
  const activar = (i: number, lateral: boolean) => {
    const b = estado.borrador;
    if (!b) return;
    // Se va de unidad en unidad: una biserie se abre entera, por su primer ejercicio.
    const us = unidades(b);
    const actual = us.findIndex((u) => u.includes(indiceActivo(b)));
    const destino = us.findIndex((u) => u.includes(i));
    if (!Number.isInteger(i) || destino < 0 || destino === actual) return;
    const primero = us[destino][0];
    const origen = raiz.querySelector<HTMLElement>(`.registro-tira-ej[data-activar="${primero}"] .registro-tira-gif`);
    estado.vuelo?.remove();
    estado.vuelo = despegar(origen);
    estado.avanzando = destino > actual;
    estado.lateral = lateral;
    estado.activo = primero;
    estado.enfocar = primero;
    estado.menuSerie = null;
    repintar();
  };

  /** Sale del banco hacia el entrenamiento, con un fundido rápido (ver `fundirDesdeBanco`). */
  const salirDelBanco = (nueva: boolean) => {
    estado.vuelo?.remove();
    estado.vuelo = null;
    estado.desdeBanco = nueva ? "nueva" : "existente";
    repintar();
  };

  raiz.addEventListener("click", (ev) => {
    // El aviso de reps sale al soltar el campo, que puede ser justo al tocar un botón
    // ("Terminar entrenamiento"): ese toque no cuenta hasta que conteste.
    if (document.querySelector("#reps-velo")) return;
    const el = (ev.target as HTMLElement).closest<HTMLElement>("button");
    if (!el || el.hasAttribute("disabled")) return;
    const b = estado.borrador;

    if (el.dataset.esfuerzo && estado.resumen?.sesionId) {
      const n = Number(el.dataset.esfuerzo);
      if (Number.isInteger(n) && n >= 1 && n <= 10) {
        estado.resumen.esfuerzo = n;
        acciones.calificar?.(estado.resumen.sesionId, n);
        repintar();
      }
      return;
    }
    const accion = el.dataset.accion;
    if (accion === "cardio" && b && !b.edicion) {
      ir("cardio", estado.vista === "indoor" ? "volver" : "adelante");
      return;
    }
    if (accion === "indoor" && b) {
      // Si ya estaba en el entrenamiento, abre con lo que tenía para cambiarlo.
      const ya = b.ejercicios.find((x) => x.ejercicioId === INDOOR)?.series[0];
      const min = ya ? Number(ya.reps) : 45;
      estado.indoor = ya
        ? { coach: ya.coach ?? null, duracion: (DURACIONES as readonly number[]).includes(min) ? (min as 45 | 60) : "otro", otro: (DURACIONES as readonly number[]).includes(min) ? "" : String(min), cansancio: ya.cansancio ? Number(ya.cansancio) : null }
        : { coach: null, duracion: 45, otro: "", cansancio: null };
      ir("indoor", "adelante");
      return;
    }
    if (el.dataset.indoorCoach) { estado.indoor.coach = el.dataset.indoorCoach; estado.error = null; repintar(); return; }
    if (el.dataset.indoorDuracion) {
      const v = el.dataset.indoorDuracion;
      estado.indoor.duracion = v === "otro" ? "otro" : Number(v);
      estado.error = null;
      repintar();
      if (v === "otro") document.querySelector<HTMLInputElement>("#indoor-otro")?.focus();
      return;
    }
    if (el.dataset.indoorCansancio) { estado.indoor.cansancio = Number(el.dataset.indoorCansancio); estado.error = null; repintar(); return; }
    if (accion === "indoor-agregar" && b) {
      const e = d.banco.find((x) => x.id === INDOOR);
      const min = minutosIndoor(), { coach, cansancio } = estado.indoor;
      if (!e) return;
      if (!coach) { estado.error = "Elige con qué coach lo hiciste."; repintar(); return; }
      if (min === null) { estado.error = "Escribe cuántos minutos duró (un número entero)."; repintar(); return; }
      if (cansancio === null) { estado.error = "Elige qué tanto te cansaste, del 1 al 10."; repintar(); return; }
      guardarBorrador(agregarIndoor(b, e, min, coach, cansancio));
      const k = estado.borrador?.ejercicios.findIndex((x) => x.ejercicioId === INDOOR) ?? -1;
      estado.enfocar = k; estado.activo = k; estado.avanzando = true; estado.lateral = false;
      estado.vista = "capturar"; estado.error = null;
      acciones.navegar?.("capturar", "volver");
      repintar();
      return;
    }
    if (accion === "iniciar") {
      const iniciar = () => {
        estado.guardado = false;
        estado.cierreAuto = null;
        if (!estado.borrador) {
          guardarBorrador(nuevoBorrador(idNuevo(), d.hoy, Date.now()));
          acciones.alIniciar?.();
          posicionElegir = 0;
        }
        ir("capturar", "adelante");
      };
      if (b || !acciones.antesDeIniciar) { iniciar(); return; }
      void acciones.antesDeIniciar().then((si) => { if (si) iniciar(); });
      return;
    }
    // Desde Indoor se regresa a la lista de ejercicios, donde ahora está el cardio (2026-12-10).
    if (accion === "a-elegir" && b) { ir("elegir", "volver"); return; }
    if (accion === "agregar" && b) {
      // Siempre abre en "Ejercicio": la biserie es la excepción.
      estado.modoElegir = "uno";
      estado.seleccion = [];
      estado.menuSerie = null;
      busqueda = "";
      grupoAbierto = null;
      masGrupos = false;
      buscando = false;
      ir("elegir", "adelante");
      return;
    }
    if (accion === "listo" || accion === "ver-musculos") {
      estado.resumen = null;
      estado.guardado = false;
      if (accion === "ver-musculos" && acciones.verMusculos) {
        estado.vista = "inicio";
        acciones.verMusculos();
        return;
      }
      ir("inicio");
      return;
    }
    if (accion === "historial") { estado.guardado = false; estado.aviso = null; estado.sesionAbierta = undefined; ir("historial", "adelante"); return; }
    // Volver siempre lleva al entrenamiento si hay uno abierto, y si no, al inicio de Registro.
    if (accion === "volver") { ir(b ? "capturar" : "inicio"); return; }
    if (accion === "descartar") {
      if (b?.edicion) {
        void confirmar("¿Salir sin guardar los cambios? El entrenamiento se queda como estaba.", { aceptar: "Salir" })
          .then((si) => { if (!si) return; guardarBorrador(null); ir("historial"); });
        return;
      }
      // Con el bote de basura siempre se pregunta, lleve algo o no, con este texto tal cual
      // (entrenador, 2026-12-10).
      if (!b) { guardarBorrador(null); ir("inicio"); return; }
      void confirmar("Este botón ELIMINA TODO el entrenamiento, ¿estás seguro?", { aceptar: "Eliminar", peligro: true })
        .then((si) => { if (!si) return; guardarBorrador(null); ir("inicio"); });
      return;
    }
    if (accion === "guardar" && b) {
      const envio = paraEnviar(b);
      if (!envio.ok) { estado.error = envio.error; repintar(); return; }
      const edicion = b.edicion === true;
      // Uno nuevo lleva su día y la hora en que terminó: si se manda tarde, valen esos.
      const datos: Envio = edicion ? envio.datos : { ...envio.datos, fecha: b.fecha, terminadaEn: Date.now() };
      /** El resumen se arma con lo que había antes de guardar: así se ve qué subió de rango. */
      const resumir = (enTelefono: boolean): void => {
        const previas = d.sesiones ?? [];
        const fuerza = d.fuerza ?? (() => ({}));
        estado.resumen = {
          ...armarResumen({
            envio: datos,
            iniciado: b.iniciado,
            terminado: datos.terminadaEn ?? Date.now(),
            banco: d.banco,
            fuerzaAntes: fuerza(previas),
            fuerzaDespues: fuerza([sesionDeEnvio(datos, b.fecha, d.banco), ...previas]),
            enTelefono,
            guiado: b.guiado !== undefined,
          }),
          dia: b.guiado?.nombreDia || null,
          sesionId: datos.id,
          // Contra las de antes, sin esta misma (al corregir una ya guardada viene en `previas`).
          filas: filasDelResumen(b.ejercicios, datos, previas.filter((x) => x.id !== datos.id), d.banco),
          esfuerzo: null,
        };
      };
      /** Antes del resumen, unos segundos de órbita (entrenador, 2026-12-03). Solo al terminar uno nuevo. */
      const conEspera = (): void => empezarEspera("registro", MS_ESPERA_RESUMEN, () => { marcarPremioResumen(); repintar(); });
      /** Sin internet: se queda en el teléfono y se manda solo cuando vuelva la señal. */
      const enTelefono = (): void => {
        acciones.encolar?.(datos);
        estado.enVuelo = false;
        resumir(true);
        guardarBorrador(null);
        estado.guardado = "en-telefono";
        conEspera();
        ir("resumen", "reemplazar");
        if (modoSinDatos()) mostrarTerminadoSinDatos(acciones.apagarSinDatos);
      };
      const puedeEsperar = !edicion && acciones.encolar !== undefined;
      // Si el teléfono ya sabe que no hay red, ni se intenta: sería esperar a que falle.
      if (puedeEsperar && (navigator.onLine === false || modoSinDatos())) { enTelefono(); return; }
      // Uno nuevo no espera al servidor (tarda 1 a 4 s): se guarda en la cola del teléfono, sale
      // el resumen al instante y la cola lo manda por detrás (`enviarAhora`), con sus
      // reintentos. Mandarlo dos veces no lo duplica: el id lo pone el borrador.
      if (puedeEsperar && acciones.enviarAhora) {
        acciones.encolar!(datos);
        resumir(false);
        guardarBorrador(null);
        estado.guardado = "enviado";
        conEspera();
        ir("resumen", "reemplazar");
        acciones.enviarAhora();
        return;
      }
      estado.enVuelo = true;
      estado.error = null;
      repintar();
      (edicion ? acciones.editar : acciones.guardar)(datos).then(
        () => {
          estado.enVuelo = false;
          guardarBorrador(null);
          if (edicion) {
            // Antes de `ir`: al llegar al historial, el aviso ya tiene que estar.
            estado.vista = "historial";
            estado.aviso = "Cambios guardados ✓";
            ir("historial");
          } else {
            resumir(false);
            estado.guardado = "enviado";
            conEspera();
            ir("resumen", "reemplazar");
          }
        },
        (error) => {
          if (puedeEsperar && !rechazoDefinitivo(error)) { enTelefono(); return; }
          // El borrador se queda: con señal de vuelta, "Guardar" reescribe la misma sesión.
          estado.enVuelo = false;
          estado.error = modoSinDatos()
            ? "Estás en modo sin datos: desactívalo en Ajustes para guardar los cambios. Lo que anotaste sigue aquí."
            : "No se pudo guardar. Revisa tu conexión e intenta otra vez; lo que anotaste sigue aquí.";
          repintar();
        }
      );
      return;
    }

    // Historial: desplegar uno, corregirlo o borrarlo.
    if (el.dataset.abrirSesion !== undefined) {
      const id = el.dataset.abrirSesion;
      const abierta = estado.sesionAbierta ?? d.sesiones?.[0]?.id;
      estado.sesionAbierta = abierta === id ? "" : id;
      repintar();
      return;
    }
    if (el.dataset.editar !== undefined) {
      const s = d.sesiones?.find((x) => x.id === el.dataset.editar);
      if (!s) return;
      // Hay un solo borrador: si tiene uno en curso, primero que lo termine o lo descarte.
      if (b) {
        alert(b.edicion
          ? "Ya estás editando otro entrenamiento. Guarda o cancela esos cambios primero."
          : "Tienes un entrenamiento en curso. Termínalo o descártalo antes de editar uno pasado.");
        return;
      }
      guardarBorrador(borradorDeSesion(s, d.banco));
      estado.activo = 0;
      estado.aviso = null;
      ir("capturar", "adelante");
      return;
    }
    if (el.dataset.borrar !== undefined) {
      const id = el.dataset.borrar;
      const s = d.sesiones?.find((x) => x.id === id);
      if (!s || estado.borrando) return;
      void confirmar(`¿Eliminar tu entrenamiento del ${enPalabras(s.fecha)}? No se puede deshacer.`, { aceptar: "Eliminar", peligro: true }).then((si) => {
      if (!si || estado.borrando) return;
      estado.borrando = id;
      estado.error = null;
      estado.aviso = null;
      repintar();
      acciones.borrar(id).then(
        () => { estado.borrando = null; estado.aviso = "Entrenamiento eliminado"; repintar(); },
        () => {
          estado.borrando = null;
          estado.error = modoSinDatos()
            ? "Estás en modo sin datos: desactívalo en Ajustes para eliminarlo."
            : "No se pudo eliminar. Revisa tu conexión e intenta otra vez.";
          repintar();
        }
      );
      });
      return;
    }

    // Abrir en grande otro ejercicio del entrenamiento: tocando su fila comprimida o con
    // Anterior/Siguiente. Su GIF chico vuela y crece hasta el lugar del activo.
    if (el.dataset.activar !== undefined) {
      activar(Number(el.dataset.activar), false);
      return;
    }

    // "¿Qué ejercicio hiciste?" en modo biserie: elegir la A y la B, y agregarlas.
    if (el.dataset.modo === "uno" || el.dataset.modo === "biserie") {
      estado.modoElegir = el.dataset.modo;
      estado.seleccion = [];
      repintar();
      return;
    }
    if (el.dataset.biserieElegir !== undefined) {
      const elegido = el.dataset.biserieElegir;
      const sel = estado.seleccion;
      // Tocar uno marcado lo desmarca; con los dos ya elegidos, el nuevo reemplaza a la B.
      estado.seleccion = sel.includes(elegido) ? sel.filter((x) => x !== elegido)
        : sel.length < 2 ? [...sel, elegido] : [sel[0], elegido];
      repintar();
      return;
    }
    if (accion === "agregar-biserie" && b) {
      recordarPosicionElegir();
      const [ea, ec] = estado.seleccion.map((x) => d.banco.find((e) => e.id === x));
      if (!ea || !ec) return;
      const con = (e: EjercicioBanco) => ({ e, previas: ultimasSeries(d.sesiones ?? [], e.id), seriesRutina: seriesDeLaRutina(d, e) });
      const nuevo = agregarBiserie(b, con(ea), con(ec), "kg", autollenarActivo());
      if (nuevo === b) return;
      guardarBorrador(nuevo);
      const iA = nuevo.ejercicios.findIndex((x) => x.ejercicioId === ea.id);
      estado.activo = iA;
      estado.enfocar = iA;
      estado.avanzando = true;
      estado.lateral = false;
      estado.modoElegir = "uno";
      estado.seleccion = [];
      estado.vista = "capturar";
      estado.error = null;
      acciones.navegar?.("capturar", "volver");
      salirDelBanco(true);
      return;
    }

    const id = el.dataset.agregar;
    if (id && b) {
      recordarPosicionElegir();
      const e = d.banco.find((x) => x.id === id);
      if (!e) return;
      const ya = b.ejercicios.findIndex((x) => x.ejercicioId === id);
      if (ya < 0) {
        guardarBorrador(agregarEjercicio(b, e, ultimasSeries(d.sesiones ?? [], id), seriesDeLaRutina(d, e), "kg", autollenarActivo()));
      }
      estado.enfocar = ya < 0 ? (estado.borrador?.ejercicios.length ?? 1) - 1 : ya;
      // El que acaba de elegir pasa a ser el activo, en grande.
      estado.activo = estado.enfocar;
      estado.avanzando = true;
      estado.lateral = false;
      estado.vista = "capturar";
      estado.error = null;
      acciones.navegar?.("capturar", "volver");
      salirDelBanco(ya < 0);
      return;
    }
    if (!b) return;
    if (el.dataset.quitarEj !== undefined) {
      const quitado = Number(el.dataset.quitarEj);
      const actual = indiceActivo(b);
      guardarBorrador(quitarEjercicio(b, quitado));
      // Queda abierto el que estaba debajo (o el anterior si era el último).
      estado.activo = quitado < actual ? actual - 1 : actual;
      repintar();
      return;
    }
    if (el.dataset.usarSugerido !== undefined) {
      const i = Number(el.dataset.usarSugerido);
      const e = b.ejercicios[i];
      if (!e) return;
      let nuevo = b;
      const record = recordSugerido(e);
      e.series.forEach((x, j) => {
        const sug = x.peso.trim() !== "" ? null : record && esSerieRecord(e, j) ? record : pesoSugerido(e);
        if (sug) nuevo = cambiarSerie(nuevo, i, j, "peso", sug.valor);
      });
      guardarBorrador(nuevo);
      repintar();
      return;
    }
    if (el.dataset.completo !== undefined) {
      const i = Number(el.dataset.completo);
      if (!b.ejercicios[i]) return;
      const marcar = !b.ejercicios[i].completo;
      guardarBorrador(marcarCompleto(b, i, marcar));
      repintar();
      if (marcar) mensajito("Ejercicio marcado como completado");
      return;
    }
    if (el.dataset.pesoExtra !== undefined) {
      const e = b.ejercicios[Number(el.dataset.pesoExtra)];
      if (!e) return;
      conPesoExtra.add(e.ejercicioId);
      repintar();
      return;
    }
    if (el.dataset.agregarSerie !== undefined) {
      const i = Number(el.dataset.agregarSerie);
      const nuevo = agregarSerie(b, i);
      // "+ Serie" copia la anterior: si ya entra completa, es la serie que acaba de hacer.
      guardarBorrador(conDescanso(nuevo, i, (nuevo.ejercicios[i]?.series.length ?? 1) - 1));
      repintar();
      return;
    }
    if (el.dataset.quitarBiserie !== undefined) {
      const iA = Number(el.dataset.quitarBiserie);
      const nombres = [iA, iA + 1].map((i) => b.ejercicios[i]?.nombre).filter(Boolean).join(" y ");
      void confirmar(`¿Quitar la biserie de ${nombres} y lo que anotaste en ella?`, { aceptar: "Quitar", peligro: true }).then((si) => {
        const actual = estado.borrador;
        if (!si || !actual) return;
        guardarBorrador(quitarBloque(actual, iA));
        // Queda abierto lo que estaba debajo (o lo anterior si era lo último).
        estado.activo = iA;
        estado.menuSerie = null;
        repintar();
      });
      return;
    }
    if (el.dataset.agregarRonda !== undefined) {
      const i = Number(el.dataset.agregarRonda);
      const otro = companero(b, i);
      // La ronda nueva copia la anterior: si entra completa, se cuenta la A y luego la B.
      const nuevo = [i, otro ?? i].sort((x, y) => x - y).reduce(
        (acc, k) => conDescanso(acc, k, (acc.ejercicios[k]?.series.length ?? 1) - 1), agregarRonda(b, i));
      guardarBorrador(nuevo);
      repintar();
      return;
    }
    if (el.dataset.quitarRonda !== undefined) {
      const [i, j] = el.dataset.quitarRonda.split(":").map(Number);
      guardarBorrador(quitarRonda(b, i, j));
      estado.menuSerie = null;
      repintar();
      return;
    }
    // Dropset: tocar el número de la serie abre "↓ Agregar bajada"; tocarlo otra vez lo cierra.
    if (el.dataset.menuSerie !== undefined) {
      const serie = el.dataset.menuSerie;
      estado.menuSerie = serie === "" || serie === estado.menuSerie ? null : serie;
      repintar();
      return;
    }
    if (el.dataset.calentamiento !== undefined) {
      const [i, j, v] = el.dataset.calentamiento.split(":").map(Number);
      guardarBorrador(marcarCalentamiento(b, i, j, v === 1));
      estado.menuSerie = null;
      repintar();
      return;
    }
    if (el.dataset.agregarCaida !== undefined) {
      const [i, j] = el.dataset.agregarCaida.split(":").map(Number);
      const nuevo = agregarCaida(b, i, j);
      guardarBorrador(nuevo);
      estado.menuSerie = null;
      // Ya sabe que el número se toca: la pista sobra.
      try { localStorage.setItem(LLAVE_PISTA_DROP, "1"); } catch { /* se seguirá mostrando */ }
      repintar();
      // Directo a escribir el peso de la bajada nueva.
      const k = (nuevo.ejercicios[i]?.series[j]?.caidas?.length ?? 1) - 1;
      const campoNuevo = document.querySelector<HTMLInputElement>(
        `#registro input[data-ej="${i}"][data-serie="${j}"][data-caida="${k}"][data-campo="${nuevo.ejercicios[i] && llevaPeso(nuevo.ejercicios[i]) ? "peso" : "reps"}"]`
      );
      if (campoNuevo) abrirSelectorDe(campoNuevo);
      return;
    }
    if (el.dataset.quitarCaida !== undefined) {
      const [i, j, k] = el.dataset.quitarCaida.split(":").map(Number);
      guardarBorrador(quitarCaida(b, i, j, k));
      repintar();
      return;
    }
    if (el.dataset.quitarSerie !== undefined) {
      const [i, j] = el.dataset.quitarSerie.split(":").map(Number);
      guardarBorrador(quitarSerie(b, i, j));
      estado.menuSerie = null;
      repintar();
    }
  });

  // Los minutos de "Otro" en Indoor: se guardan sin repintar (cerraría el teclado).
  raiz.querySelector<HTMLInputElement>("#indoor-otro")?.addEventListener("input", (ev) => {
    estado.indoor.otro = (ev.target as HTMLInputElement).value;
    const etiqueta = raiz.querySelector<HTMLElement>('[data-indoor-duracion="otro"] small');
    if (etiqueta) etiqueta.textContent = estado.indoor.otro.trim() ? `${estado.indoor.otro.trim()} min` : "escribe";
  });

  /**
   * El selector de rueda (entrenador, 2026-12-14): tocar el peso o las reps de una serie abre dos
   * ruedas, ya paradas en lo que recomienda la app (`selectorSerie.ts`). Los campos son de solo
   * lectura: ya no se teclea, salvo con "Otro valor".
   */
  function abrirSelectorDe(input: HTMLInputElement): void {
    const b = estado.borrador;
    const { ej, serie, caida } = input.dataset;
    if (!b || ej === undefined || serie === undefined) return;
    const i = Number(ej), j = Number(serie), k = caida === undefined ? undefined : Number(caida);
    const e = b.ejercicios[i];
    const s = e?.series[j];
    const fila = k === undefined ? s : s?.caidas?.[k];
    if (!e || !s || !fila) return;
    const tiempo = e.tipo === "tiempo";
    const carga = cargaDe({ nombre: e.nombre, pesoPorMancuerna: delBancoDe(e.ejercicioId)?.pesoPorMancuerna });
    const conPeso = llevaPeso(e);
    const extra = e.tipo !== "peso";
    const unidadActual = (): Unidad => estado.borrador?.ejercicios[i]?.unidad ?? "kg";
    const construirPeso = (u: Unidad, escrito: string, preferido: number | null) => {
      const vals = valoresPeso({ unidad: u, ejercicioId: e.ejercicioId, carga, sede: sedeRegistro, extra });
      // Sin nada escrito ni recomendado, abre en el primer peso real y no en el 0.
      return abrirEn(vals, escrito, preferido, vals[1] ?? 0);
    };

    // De dónde parten: lo recomendado (en la última serie, el intento de récord), si no la serie
    // de antes; en una bajada, un 20 % menos que su serie.
    const record = k === undefined && esSerieRecord(e, j) ? recordSugerido(e) : null;
    const sug = record ? null : k === undefined ? pesoSugerido(e) : null;
    const anterior = k === undefined && j > 0 ? e.series[j - 1] : undefined;
    const numero = (t: string | undefined): number | null => {
      const n = Number((t ?? "").trim().replace(",", "."));
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const pesoPref = record ? numero(record.valor) : sug ? numero(sug.valor)
      : k !== undefined ? (numero(s.peso) ? numero(s.peso)! * 0.8 : null) : numero(anterior?.peso);
    const repsPref = record ? record.reps : sug ? Math.round((sug.repsMin + sug.repsMax) / 2)
      : numero(anterior?.reps) ?? (tiempo ? 30 : 10);

    const u0 = unidadActual();
    abrirSelector({
      titulo: `${e.nombre} · ${k === undefined ? `Serie ${j + 1}` : `Serie ${j + 1}, bajada ${k + 1}`}`,
      peso: conPeso
        ? {
          unidad: u0,
          unidades: e.tipo === "peso" ? ["barras", "kg", "lb"] : ["kg", "lb"],
          rueda: construirPeso(u0, fila.peso, pesoPref),
          nota: e.tipo === "corporal" ? "Peso extra, además de tu cuerpo" : delBancoDe(e.ejercicioId)?.pesoPorMancuerna ? "Por mancuerna" : undefined,
        }
        : null,
      reps: { rueda: abrirEn(valoresReps(tiempo), fila.reps, repsPref, tiempo ? 30 : 10), etiqueta: tiempo ? "segundos" : "reps" },
      cambiarUnidad: (u, valorActual) => {
        const antes = unidadActual();
        const kg = aKg(valorActual, antes, e.ejercicioId);
        if (estado.borrador) guardarBorrador(cambiarUnidad(estado.borrador, i, u));
        recordarUnidad(e.ejercicioId, u);
        return construirPeso(u, "", deKg(kg, u, e.ejercicioId));
      },
      agregarExtra: !conPeso ? () => {
        conPesoExtra.add(e.ejercicioId);
        repintar();
        setTimeout(() => {
          const nuevo = document.querySelector<HTMLInputElement>(
            `#registro input[data-ej="${i}"][data-serie="${j}"]${k === undefined ? ":not([data-caida])" : `[data-caida="${k}"]`}[data-campo="peso"]`);
          if (nuevo) abrirSelectorDe(nuevo);
        }, 0);
      } : undefined,
      alCerrar: () => repintar(),
      alListo: ({ peso, reps }) => {
        let nuevo = estado.borrador;
        if (!nuevo) return;
        const poner = (campo: "peso" | "reps", valor: string) => {
          nuevo = k === undefined ? cambiarSerie(nuevo!, i, j, campo, valor) : cambiarCaida(nuevo!, i, j, k, campo, valor);
        };
        if (peso !== null) poner("peso", peso);
        poner("reps", reps);
        const marcado = k === undefined ? conDescanso(nuevo!, i, j) : nuevo!;
        guardarBorrador({ ...marcado, anotado: Date.now() });
        repintar();
        if (marcado !== nuevo && descansoActivo() && marcado.ultimaSerie !== undefined) mostrarDescanso(marcado.ultimaSerie);
        // Las preguntas de "¿de verdad fueron tantas?" corren como al soltar un campo escrito.
        setTimeout(() => {
          document.querySelector<HTMLInputElement>(
            `#registro input[data-ej="${i}"][data-serie="${j}"]${k === undefined ? ":not([data-caida])" : `[data-caida="${k}"]`}[data-campo="reps"]`)
            ?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
        }, 0);
      },
    });
  }
  raiz.addEventListener("click", (ev) => {
    const campo = (ev.target as HTMLElement).closest<HTMLElement>(".registro-campo.selector");
    const input = campo?.querySelector<HTMLInputElement>("input[data-campo]");
    if (!input) return;
    ev.preventDefault();
    abrirSelectorDe(input);
  });

  raiz.addEventListener("input", (ev) => {
    const input = ev.target as HTMLInputElement;
    const { ej, serie, campo, caida } = input.dataset;
    if (!estado.borrador || ej === undefined || serie === undefined) return;
    if (campo !== "reps" && campo !== "peso" && campo !== "inclinacion" && campo !== "velocidad") return;
    const cambiado = caida === undefined
      ? cambiarSerie(estado.borrador, Number(ej), Number(serie), campo, input.value)
      : campo === "reps" || campo === "peso"
        ? cambiarCaida(estado.borrador, Number(ej), Number(serie), Number(caida), campo, input.value)
        : estado.borrador;
    const i = Number(ej), j = Number(serie);
    const marcado = caida === undefined ? conDescanso(cambiado, i, j) : cambiado;
    // La hora de su última anotación: con la que se cierra si se olvida de terminarlo.
    guardarBorrador({ ...marcado, anotado: Date.now() });
    // Aquí no se repinta (cerraría el teclado): el descanso se actualiza a mano.
    if (marcado !== cambiado && descansoActivo() && marcado.ultimaSerie !== undefined) {
      mostrarDescanso(marcado.ultimaSerie);
      const ms = marcado.ejercicios[i]?.series[j]?.descanso;
      if (ms !== undefined) input.closest(".registro-serie")?.insertAdjacentHTML("beforebegin", etiquetaDescanso(ms));
    }
  });

  /**
   * Al tocar un campo de peso o reps se selecciona lo que ya tiene, para teclear el número
   * nuevo encima en vez de borrarlo a mano. En iOS un `select()` dentro del `focus` se pierde
   * con el toque que lo enfocó, así que se repite después de ese toque (`setTimeout`).
   */
  raiz.addEventListener("focusin", (ev) => {
    const input = ev.target as HTMLElement;
    if (!(input instanceof HTMLInputElement) || !input.dataset.campo) return;
    const seleccionar = () => {
      if (document.activeElement === input) input.setSelectionRange(0, input.value.length);
    };
    seleccionar();
    setTimeout(seleccionar, 0);
  });

  /**
   * Más de 20 reps: al soltar el campo pregunta si de verdad fueron tantas. "No, me equivoqué"
   * la regresa al campo con el número seleccionado para corregirlo; "Sí, continuar" lo deja.
   */
  raiz.addEventListener("focusout", (ev) => {
    const input = ev.target as HTMLElement;
    if (!(input instanceof HTMLInputElement) || input.dataset.campo !== "reps") return;
    if (document.querySelector("#reps-velo")) return;
    const { ej, serie, caida } = input.dataset;
    const tipo = estado.borrador?.ejercicios[Number(ej)]?.tipo;
    if (tipo === undefined) return;
    const reps = repsDudosas(input.value, tipo);
    const clave = `${ej}:${serie}:${caida ?? ""}:${reps}`;
    if (reps === null || repsConfirmadas.has(clave)) return;

    document.body.insertAdjacentHTML("beforeend", avisoReps(reps));
    const velo = document.querySelector<HTMLElement>("#reps-velo");
    if (!velo) return;
    velo.querySelector<HTMLElement>('[data-reps="seguir"]')?.focus();
    velo.addEventListener("click", (e) => {
      const boton = (e.target as HTMLElement).closest<HTMLElement>("[data-reps]");
      if (!boton) return;
      velo.remove();
      if (boton.dataset.reps === "seguir") {
        repsConfirmadas.add(clave);
        return;
      }
      const campoReps = document.querySelector<HTMLInputElement>(
        `#registro input[data-ej="${ej}"][data-serie="${serie}"]${caida === undefined ? ":not([data-caida])" : `[data-caida="${caida}"]`}[data-campo="reps"]`
      );
      if (campoReps) abrirSelectorDe(campoReps);
    });
  });

  /**
   * Una serie muy por encima de su máximo (`serieExagerada`): al soltar el peso o las reps, si ya
   * están los dos, pregunta si de verdad fue así. "No, me equivoqué" la regresa al peso para
   * corregirlo. No se pregunta al corregir un entrenamiento ya guardado.
   */
  raiz.addEventListener("focusout", (ev) => {
    const input = ev.target as HTMLElement;
    if (!(input instanceof HTMLInputElement) || (input.dataset.campo !== "peso" && input.dataset.campo !== "reps")) return;
    if (input.dataset.caida !== undefined || document.querySelector("#reps-velo") || estado.borrador?.edicion) return;
    const i = Number(input.dataset.ej), j = Number(input.dataset.serie);
    const e = estado.borrador?.ejercicios[i], s = e?.series[j];
    if (!e || !s || e.tipo !== "peso") return;
    const peso = Number(s.peso.trim().replace(",", ".")), reps = Number(s.reps.trim());
    if (!(peso > 0) || !(reps >= 1)) return;
    const u = e.unidad ?? "kg";
    const kg = aKg(peso, u, e.ejercicioId);
    const clave = `peso:${i}:${j}:${peso}:${reps}`;
    if (repsConfirmadas.has(clave) || !serieExagerada(d.sesiones ?? [], e.ejercicioId, kg, reps)) return;
    document.body.insertAdjacentHTML("beforeend", avisoPeso(`${peso} ${etiquetaUnidad(u, String(peso))} × ${reps}`));
    const velo = document.querySelector<HTMLElement>("#reps-velo");
    if (!velo) return;
    velo.querySelector<HTMLElement>('[data-reps="seguir"]')?.focus();
    velo.addEventListener("click", (ev2) => {
      const boton = (ev2.target as HTMLElement).closest<HTMLElement>("[data-reps]");
      if (!boton) return;
      velo.remove();
      if (boton.dataset.reps === "seguir") { repsConfirmadas.add(clave); return; }
      const campoPeso = document.querySelector<HTMLInputElement>(`#registro input[data-ej="${i}"][data-serie="${j}"]:not([data-caida])[data-campo="peso"]`);
      if (campoPeso) abrirSelectorDe(campoPeso);
    });
  });

  if (estado.vista === "resumen" && premioPorLanzar) {
    premioPorLanzar = false;
    lanzarPremio(raiz);
  }
  if (estado.vista === "resumen") {
    requestAnimationFrame(ajustarListaResumen);
    window.removeEventListener("resize", ajustarListaResumen);
    window.addEventListener("resize", ajustarListaResumen);
  }
  if (estado.vista === "capturar" && estado.enfocar !== null) {
    const tarjeta = raiz.querySelector<HTMLElement>(`.registro-ejercicio[data-indice="${estado.enfocar}"]`);
    const clon = estado.vuelo;
    const banco = estado.desdeBanco;
    estado.enfocar = null;
    estado.vuelo = null;
    estado.desdeBanco = null;
    if (banco) fundirDesdeBanco(tarjeta);
    else aterrizar(clon, tarjeta, estado.avanzando, estado.lateral);
  }

  if (estado.vista === "capturar" && estado.borrador) {
    const us = unidades(estado.borrador);
    const ua = us.findIndex((u) => u.includes(indiceActivo(estado.borrador!)));
    conectarDeslizar(
      raiz.querySelector<HTMLElement>(".registro-ejercicio.activo"),
      (hacia) => {
        const destino = us[ua + (hacia === "siguiente" ? 1 : -1)];
        if (destino) activar(destino[0], true);
      }
    );
  }
}
