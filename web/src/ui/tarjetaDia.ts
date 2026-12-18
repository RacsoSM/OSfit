import type { Asistencia, Cliente, DiaRutina, Ejercicio } from "../datos";
import { DESCANSO, interpretar } from "../dia";
import { conPesosPropios } from "../pesosPropios";
import { variacionQueToca } from "../variacion";
import { claveBanco, urlGif, type IndiceBanco } from "../banco";

/**
 * Sábado o domingo. Desde 2026-10-17 se entrena también en fin de semana, pero es opcional:
 * no se ofrece "Hoy no voy a poder ir" ni "Revivir mi racha" (faltar no rompe la racha).
 */
export function esFinDeSemana(fecha: string): boolean {
  const dia = new Date(`${fecha}T12:00:00`).getUTCDay();
  return dia === 0 || dia === 6;
}

/**
 * Escapa a mano y no con un `<div>` de usar y tirar por dos razones: los tests corren sin DOM,
 * y el truco del `textContent` deja las comillas intactas — inofensivas en texto, pero esto
 * también termina dentro de atributos (`src`, `alt`) donde una comilla sí escapa del valor.
 */
export function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * La tarjeta muestra el nombre del día **y los ejercicios**. Hasta el 2026-09-15 no los
 * mostraba a propósito, y aquella decisión quedó revertida por el entrenador: ver
 * `docs/superpowers/specs/2026-09-15-rutinas-en-la-web-design.md`, sección "Lo que este spec
 * revierte, a propósito". La lista de ejercicios no es un error; no la quites.
 */
/**
 * `pesoONota` es texto libre escrito por el entrenador —a veces "30 kg", a veces "bajarle,
 * se lastimó"— y termina dentro del HTML, así que pasa por `escapar()` como todo lo demás.
 */
/**
 * Los ejercicios que le tocan hoy en ese día. Aplica el invariante de `DiaRutina`: sin
 * variaciones manda la lista base; con variaciones, la que le toca a esta clienta hoy.
 * Espejo de `ejerciciosDe` + `VariacionCalculator` en Kotlin.
 */
function ejerciciosDeHoy(
  dia: DiaRutina,
  indiceDia: number,
  asistencias: Asistencia[],
  hoy: string
): Ejercicio[] {
  const variaciones = dia.variaciones ?? [];
  if (variaciones.length === 0) return dia.ejercicios ?? [];
  const cual = variacionQueToca(indiceDia, asistencias, hoy, variaciones.length);
  return variaciones[cual]?.ejercicios ?? [];
}

/**
 * Los pesos propios sólo mandan mientras siga una plantilla. Con rutina propia, `rutinaAsignada`
 * ya trae los suyos plegados dentro, y aplicarlos otra vez pisaría lo que el entrenador acabe de
 * escribirle en su editor.
 */
function conSusPesos(cliente: Cliente, ejercicios: Ejercicio[]): Ejercicio[] {
  const sigueUnaPlantilla = (cliente.plantillaOrigenId ?? "").trim() !== "";
  return sigueUnaPlantilla ? conPesosPropios(ejercicios, cliente.pesoPorEjercicio) : ejercicios;
}

/**
 * El GIF chiquito del ejercicio, del banco por su nombre (la rutina no guarda la ruta). Sin
 * banco todavía, o sin GIF, la pesa: el renglón no salta cuando llega.
 */
function gifDe(nombre: string, indice: IndiceBanco | null | undefined): string {
  const url = urlGif(indice?.get(claveBanco(nombre))?.gifRuta);
  // `alt` vacío: el nombre va justo al lado y un lector de pantalla lo diría dos veces.
  return url
    ? `<img class="dh-gif" src="${escapar(url)}" alt="" width="56" height="56" loading="lazy" decoding="async">`
    : `<span class="dh-gif dh-sin-gif" aria-hidden="true"></span>`;
}

/**
 * Con más de `MAX_SIN_PLEGAR` ejercicios se ven los primeros `VISIBLES_PLEGADO` y un "Ver N
 * ejercicios más", para que Inicio quepa en una pantalla con "Tu semana" (entrenador,
 * 2026-12-10). Con 5 se ven todos: un "Ver 1 ejercicio más" ahorraría un renglón por otro.
 */
const MAX_SIN_PLEGAR = 5;
const VISIBLES_PLEGADO = 4;

function listaEjercicios(ejercicios: Ejercicio[], indice: IndiceBanco | null | undefined, abiertos = false): string {
  if (ejercicios.length === 0) {
    return `
      <p class="dh-sin-ejercicios">Tu entrenador todavía no cargó los ejercicios de este día.</p>`;
  }

  // El GIF a la izquierda, el nombre con el peso o la nota del entrenador debajo, y las series en
  // una pastilla a la derecha (propuesta C del entrenador, 2026-11-26).
  const plegable = ejercicios.length > MAX_SIN_PLEGAR;
  const visibles = plegable && !abiertos ? ejercicios.slice(0, VISIBLES_PLEGADO) : ejercicios;
  const ocultos = ejercicios.length - VISIBLES_PLEGADO;
  const filas = visibles
    .map((e) => `
        <li class="dh-ejercicio">
          ${gifDe(e.nombre ?? "", indice)}
          <span class="dh-ej-texto">
            <span class="dh-ej-nombre">${escapar(e.nombre ?? "")}</span>
            ${e.pesoONota ? `<span class="dh-nota">${escapar(e.pesoONota)}</span>` : ""}
          </span>
          <span class="dh-series">${escapar(String(e.series ?? ""))} × ${escapar(e.repeticiones ?? "")}</span>
        </li>`)
    .join("");

  // Sin el crédito "Animaciones © Gym visual": el entrenador tiene un acuerdo directo con ellos
  // para usarlas (2026-11-26).
  const flecha = `<svg class="dh-mas-flecha" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
  const mas = !plegable
    ? ""
    : `<button type="button" class="dh-mas${abiertos ? " abierto" : ""}" id="dh-mas" aria-expanded="${abiertos}">
        ${abiertos ? "Ver menos" : `Ver ${ocultos} ${ocultos === 1 ? "ejercicio" : "ejercicios"} más`}${flecha}
      </button>`;
  return `<ul class="dh-ejercicios">${filas}</ul>${mas}`;
}

/**
 * El día que le toca hoy y sus ejercicios, o null si hoy no toca nada (sin rutina o
 * descanso). El fin de semana toca como cualquier día (2026-10-17: antes no había día). Es la misma cuenta que pinta la tarjeta; la usa Registro para ofrecer
 * primero los ejercicios del día.
 */
export function diaDeHoy(
  cliente: Cliente,
  hoy: string,
  asistencias: Asistencia[] = []
): { nombreDia: string; ejercicios: Ejercicio[] } | null {
  const dias = cliente.rutinaAsignada?.dias ?? [];
  if (dias.length === 0) return null;
  const trio = {
    dia: cliente.ultimoDia,
    fecha: cliente.ultimoDiaFecha,
    esAncla: cliente.ultimoDiaEsAncla,
  };
  const indice = interpretar(trio, dias.length, hoy, cliente.rutinaAsignada?.reinicioSemanal ?? false);
  if (indice === DESCANSO || indice === null) return null;
  const dia = dias[indice];
  if (!dia) return null;
  return {
    nombreDia: dia.nombreDia ?? "",
    ejercicios: conSusPesos(cliente, ejerciciosDeHoy(dia, indice, asistencias, hoy)),
  };
}

/**
 * El botón del entrenamiento guiado (backlog 2, punto 7): grande y lo primero de la tarjeta.
 * Abre la pantalla de captura de Registro con los ejercicios de hoy ya cargados. Con uno
 * abierto, lo continúa. Sin ejercicios en el día no hay qué guiar y no sale.
 */
export function botonEntrenar(
  dia: { ejercicios: readonly Ejercicio[] } | null,
  abierto: "nuevo" | "edicion" | null,
  /** Quien no entrena a distancia no tiene guiado: su botón abre Registro vacío (2026-12-18). */
  aDistancia = true
): string {
  if (aDistancia && (!dia || dia.ejercicios.length === 0)) return "";
  const texto = abierto === "nuevo"
    ? "Continuar entrenamiento"
    : aDistancia ? "Empezar entrenamiento guiado" : "Iniciar entrenamiento";
  // Triángulo dibujado y no el carácter ▶: el carácter se sienta en la línea base de la fuente
  // y se ve más alto que el texto; el SVG se centra exacto con `align-items: center`.
  const play = `<svg class="dh-empezar-play" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5v15l13-7.5z" fill="currentColor"/></svg>`;
  return `<button id="empezar-entrenamiento" class="boton dh-empezar">${play}<span>${texto}</span></button>`;
}

/** El índice del día que le toca hoy, o null (sin rutina, descanso o sin datos). */
export function indiceDeHoy(cliente: Cliente, hoy: string): number | null {
  const dias = cliente.rutinaAsignada?.dias ?? [];
  const i = interpretar(
    { dia: cliente.ultimoDia, fecha: cliente.ultimoDiaFecha, esAncla: cliente.ultimoDiaEsAncla },
    dias.length, hoy, cliente.rutinaAsignada?.reinicioSemanal ?? false
  );
  return typeof i === "number" ? i : null;
}

export function tarjetaDia(
  cliente: Cliente,
  hoy: string,
  acciones = "",
  asistencias: Asistencia[] = [],
  entrenar = "",
  indiceBanco: IndiceBanco | null = null,
  /** La pastilla del RPE, la barra del bloque y la sugerencia (`ui/rpe.ts`); vacías, no sale nada. */
  rpe: { pastilla?: string; barra?: string; nota?: string } = {},
  /** Si "Ver N ejercicios más" está desplegado (`listaEjercicios`). */
  ejerciciosAbiertos = false
): string {
  const dias = cliente.rutinaAsignada?.dias ?? [];

  if (dias.length === 0) {
    return `
      <div class="tarjeta vacio">
        <div class="vacio-emoji">🌱</div>
        <p><strong>Todavía no tienes rutina</strong></p>
        <p style="color: var(--texto-tenue); font-size: 14px">
          Tu entrenador te la asigna y aparece aquí.
        </p>
      </div>`;
  }

  const reinicioSemanal = cliente.rutinaAsignada?.reinicioSemanal ?? false;
  const trio = {
    dia: cliente.ultimoDia,
    fecha: cliente.ultimoDiaFecha,
    esAncla: cliente.ultimoDiaEsAncla,
  };

  // El fin de semana se entrena como cualquier día (decisión del entrenador, 2026-10-17).
  // Antes aquí salía "Hoy toca descansar, el lunes te toca…".
  const indice = interpretar(trio, dias.length, hoy, reinicioSemanal);

  if (indice === DESCANSO) {
    return `
      <div class="tarjeta vacio">
        <div class="vacio-emoji">😴</div>
        <p><strong>Hoy toca descansar</strong></p>
        <p style="color: var(--texto-tenue); font-size: 14px">
          Ya completaste tu semana. El lunes empiezas de nuevo.
        </p>
      </div>`;
  }

  if (indice === null) return "";

  // Diseño del entrenador (2026-11-26): el nombre del día con la pastilla del RPE de la semana a
  // la derecha, los ejercicios con su GIF y abajo el botón de empezar con las dos acciones como renglón partido
  // (E). Sin fondo de color: la tarjeta es como las demás y el color de la paleta solo marca lo
  // importante. Las acciones van DENTRO de esta tarjeta, no en una aparte: las dos hablan del
  // día que le toca hoy — cambiarlo o avisar que no viene — así que se leen junto al día.
  const nombre = escapar(dias[indice]?.nombreDia ?? "");
  return `
    <div class="tarjeta dia-hoy">
      <div class="dh-cabecera">
        <div class="dh-textos">
          <p class="tarjeta-titulo">Hoy te toca<span class="sr-solo"> el día ${indice + 1}</span></p>
          <p class="dh-nombre">${nombre}</p>
        </div>
        ${rpe.pastilla ?? ""}
      </div>
      ${rpe.barra ?? ""}
      ${rpe.nota ?? ""}
      ${listaEjercicios(
        dias[indice]
          ? conSusPesos(cliente, ejerciciosDeHoy(dias[indice], indice, asistencias, hoy))
          : [],
        indiceBanco,
        ejerciciosAbiertos
      )}
      ${entrenar}
      ${acciones.trim() ? `<div class="dh-acciones">${acciones}</div>` : ""}
    </div>`;
}
