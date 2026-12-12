import type { Cliente, ConfigGrupos, DiaRutina, EjercicioBanco, Ejercicio, Rutina } from "../datos";
import { claveBanco, urlGif, type IndiceBanco } from "../banco";
import {
  TEXTO_NIVEL, recomendarRutina,
  type Molestia, type PlantillaVisible, type Recomendada, type Respuestas,
} from "../recomendarRutina";
import { escapar } from "./tarjetaDia";
import { cancelarEspera, empezarEspera, vistaEspera } from "./orbita";
import { cerrarArmado, conectarArmar, empezarArmado, esPropiaDeElla, vistaArmar, LAPIZ, type EnvioRutinaPropia } from "./armarRutina";

/**
 * Mi rutina (entrenador, 2026-12-02; diseños A en el canvas "Mi rutina — diseños"): ver la
 * rutina que tiene, contestar el cuestionario, ver la recomendación y cambiarse, o regresar a
 * la anterior. Ver `docs/superpowers/specs/2026-12-02-mi-rutina-design.md`.
 *
 * Todo el estado vive en el módulo y no en el DOM, como en "cambiar mi día": un snapshot de
 * Firestore repinta, y no debe sacarla del cuestionario ni cerrarle la hoja a medio elegir.
 */

export interface DatosMiRutina {
  cliente: Cliente;
  /** Índice del día de hoy, o null (descanso o sin rutina). */
  indiceHoy: number | null;
  indiceBanco: IndiceBanco;
  /** Las plantillas de Mi rutina; null mientras llegan. */
  plantillas: readonly PlantillaVisible[] | null;
  /** Para "Armar mi rutina". */
  banco: readonly EjercicioBanco[];
  configGrupos: ConfigGrupos | null;
}

type IdPregunta = keyof Respuestas;
interface Opcion { id: string; texto: string }
interface Pregunta { id: IdPregunta; titulo: string; varias?: boolean; opciones: Opcion[] }

/**
 * Las 6 preguntas. Cada respuesta tiene su imagen, `public/cuestionario/<pregunta>-<respuesta>.webp`
 * (ver `precargarCuestionario`).
 */
export const PREGUNTAS: readonly Pregunta[] = [
  { id: "objetivo", titulo: "¿Cuál es tu objetivo?", opciones: [
    { id: "grasa", texto: "Bajar grasa" },
    { id: "musculo", texto: "Ganar músculo" },
    { id: "fuerza", texto: "Fuerza" },
    { id: "tonificar", texto: "Tonificar" },
    { id: "salud", texto: "Salud general" },
  ] },
  { id: "experiencia", titulo: "¿Cuánto llevas entrenando?", opciones: [
    { id: "empiezo", texto: "Apenas empiezo" },
    { id: "menos6", texto: "Menos de 6 meses" },
    { id: "6a24", texto: "6 a 24 meses" },
    { id: "mas2", texto: "Más de 2 años" },
  ] },
  { id: "dias", titulo: "¿Cuántos días a la semana vienes?", opciones: [
    { id: "2", texto: "2 días" },
    { id: "3", texto: "3 días" },
    { id: "4", texto: "4 días" },
    { id: "5", texto: "5 días" },
    { id: "6", texto: "6 días" },
  ] },
  { id: "minutos", titulo: "¿Cuánto tiempo tienes por sesión?", opciones: [
    { id: "45", texto: "45 min" },
    { id: "60", texto: "60 min" },
    { id: "90", texto: "90 min" },
    { id: "120", texto: "2 h o más" },
  ] },
  { id: "zona", titulo: "¿Qué zona te interesa más?", opciones: [
    { id: "pierna", texto: "Pierna y glúteo" },
    { id: "superior", texto: "Tren superior" },
    { id: "parejo", texto: "Todo parejo" },
  ] },
  { id: "molestias", titulo: "¿Alguna molestia?", varias: true, opciones: [
    { id: "rodilla", texto: "Rodilla" },
    { id: "hombro", texto: "Hombro" },
    { id: "espalda", texto: "Espalda baja" },
    { id: "ninguna", texto: "Ninguna" },
  ] },
];

/** Solo en su navegador: el entrenador no ve las respuestas (decisión del 2026-12-02). */
const LLAVE_RESPUESTAS = "osfit:miRutina:respuestas";

type Pantalla = "rutina" | "cuestionario" | "pensando" | "recomendacion" | "armar";

let pantalla: Pantalla = "rutina";
let paso = 0;
let respuestas: Partial<Respuestas> = {};
/** Los días abiertos; null = todavía no toca nada (todos cerrados). */
let abiertos: Set<number> | null = null;
/** La plantilla que se está viendo en la recomendación; null = la recomendada. */
let viendo: string | null = null;
/** Los días abiertos de la plantilla que se está viendo (se cierran al cambiar de plantilla). */
let abiertosRec = new Set<number>();
/** Recién tocó "Ver": la tarjeta entra con su animación una vez, no en cada repintado. */
let animarVista = false;
/** La hoja "¿Usar esta rutina?" abierta, con su casilla. */
let hoja: { plantillaId: string; reinicio: boolean } | null = null;
let dialogoRegresar = false;
let enviando = false;
let error: string | null = null;
let aviso: string | null = null;
/** Cuánto bajó en la caja de días (rutinas de 6 días o más); se conserva al repintar. */
let desplazamientoDias = 0;

/**
 * Deja Mi rutina lista para abrir directo en el cuestionario (el aviso "renovar tu rutina"):
 * mismo arranque que el botón "Buscar otra rutina".
 */
export function empezarTestRutina(): void {
  respuestas = leerRespuestas(typeof localStorage === "undefined" ? null : localStorage);
  pantalla = "cuestionario";
  paso = 0;
  aviso = null;
  error = null;
}

/** Al salir de la ventana: la próxima vez abre en su rutina. */
export function reiniciarMiRutina(): void {
  pantalla = "rutina";
  paso = 0;
  abiertos = null;
  cerrarArmado();
  viendo = null;
  abiertosRec = new Set();
  hoja = null;
  desplazamientoDias = 0;
  dialogoRegresar = false;
  error = null;
  aviso = null;
  cancelarEspera("miRutina");
  if (typeof document !== "undefined") document.body.classList.remove("mr-sin-menu");
}

export function leerRespuestas(almacen: Pick<Storage, "getItem"> | null): Partial<Respuestas> {
  try {
    const x = JSON.parse(almacen?.getItem(LLAVE_RESPUESTAS) ?? "null") as Partial<Respuestas> | null;
    return x && typeof x === "object" ? x : {};
  } catch {
    return {};
  }
}

function guardarRespuestas(): void {
  try { localStorage.setItem(LLAVE_RESPUESTAS, JSON.stringify(respuestas)); } catch { /* modo privado */ }
}

function completas(r: Partial<Respuestas>): r is Respuestas {
  return PREGUNTAS.every((p) => r[p.id] !== undefined);
}

/** Los ejercicios que se muestran de un día: con variaciones, la primera. */
export function ejerciciosDelDia(dia: DiaRutina): Ejercicio[] {
  const v = dia.variaciones?.find((x) => (x.ejercicios ?? []).length > 0);
  return v ? v.ejercicios : dia.ejercicios ?? [];
}

function gif(ruta: string | null | undefined): string {
  const url = urlGif(ruta);
  return url
    ? `<img class="resumen-ej-gif" src="${escapar(url)}" alt="" width="46" height="46" loading="lazy" decoding="async">`
    : `<span class="resumen-ej-gif registro-sin-gif" aria-hidden="true"></span>`;
}

function filasEjercicios(ejercicios: readonly Ejercicio[], indice: IndiceBanco): string {
  if (ejercicios.length === 0) return `<p class="mr-vacio">Sin ejercicios.</p>`;
  return `<ul class="resumen-lista">${ejercicios.map((e) => `
    <li class="resumen-ej">
      ${gif(indice.get(claveBanco(e.nombre ?? ""))?.gifRuta)}
      <span class="resumen-ej-texto">
        <span class="resumen-ej-nombre">${escapar(e.nombre ?? "")}</span>
        <span class="resumen-ej-series">${escapar(`${e.series ?? ""} serie${e.series === 1 ? "" : "s"} × ${e.repeticiones ?? ""}`)}</span>
      </span>
    </li>`).join("")}</ul>`;
}

/** Desde cuántos días la lista se desliza dentro de su caja. */
export const DIAS_PARA_CARRUSEL = 6;

/**
 * Los días, como renglones dentro de la misma tarjeta que el nombre de la rutina (propuesta A
 * de `docs/propuestas/rutina-unida.html`, entrenador, 2026-12-03). Con 6 o más no caben y "Armar mi rutina" quedaría abajo de la pantalla
 * (entrenador, 2026-12-03): van en una caja que se desliza hacia abajo, con unos 5 a la vista.
 */
function diasPlegables(rutina: Rutina, indiceHoy: number | null, indice: IndiceBanco): string {
  const tarjetas = tarjetasDias(rutina, indiceHoy, indice);
  if (tarjetas.length < DIAS_PARA_CARRUSEL) return `<div class="mr-dias-unidos">${tarjetas.join("")}</div>`;
  return `<div class="mr-dias-unidos mr-carrusel" id="mr-carrusel" tabindex="0" aria-label="Días de la rutina">${tarjetas.join("")}</div>`;
}

function tarjetasDias(rutina: Rutina, indiceHoy: number | null, indice: IndiceBanco): string[] {
  // Todos empiezan cerrados; se abren los que ella toque.
  abiertos ??= new Set();
  const abiertosAhora = abiertos;
  return rutina.dias.map((dia, i) => {
    const abierto = abiertosAhora.has(i);
    const ejercicios = ejerciciosDelDia(dia);
    return `
      <div class="mr-dia${abierto ? " abierto" : ""}${i === indiceHoy ? " hoy" : ""}">
        <button type="button" class="mr-dia-cabeza" data-mr-dia="${i}" aria-expanded="${abierto}">
          <span class="mr-dia-numero">${i + 1}</span>
          <span class="mr-dia-texto">
            <span class="mr-dia-nombre">${escapar(dia.nombreDia || `Día ${i + 1}`)}</span>
            <span class="mr-dia-cuantos">${ejercicios.length} ejercicio${ejercicios.length === 1 ? "" : "s"}</span>
          </span>
          ${i === indiceHoy ? `<span class="mr-hoy">Hoy</span>` : ""}
          <span class="mr-flecha" aria-hidden="true">›</span>
        </button>
        ${abierto ? `<div class="mr-dia-cuerpo">${filasEjercicios(ejercicios, indice)}</div>` : ""}
      </div>`;
  });
}

function vistaRutina(d: DatosMiRutina): string {
  const { cliente } = d;
  const rutina = cliente.rutinaAsignada;
  const anterior = cliente.rutinaAnterior?.rutina ?? null;
  const delCoach = (cliente.plantillaOrigenId ?? "") !== "";
  const cabeza = rutina && rutina.dias.length > 0
    ? `
      <div class="tarjeta mr-actual">
        <div class="mr-actual-cabeza">
          <button type="button" class="boton-lapiz mr-lapiz" id="mr-editar" aria-label="Editar rutina" title="Editar rutina">${LAPIZ}</button>
          <p class="mr-etiqueta">${delCoach ? "Rutina del coach" : "Rutina propia"} · ${rutina.dias.length} día${rutina.dias.length === 1 ? "" : "s"}</p>
          <p class="mr-nombre">${escapar(rutina.nombre || "Mi rutina")}</p>
        </div>
        ${diasPlegables(rutina, d.indiceHoy, d.indiceBanco)}
      </div>`
    : `
      <div class="tarjeta vacio">
        <div class="vacio-emoji">📋</div>
        <p>Todavía no tienes una rutina.</p>
        <p class="mr-nota">Contesta unas preguntas y te recomendamos una.</p>
      </div>`;
  // La invitación al cuestionario va siempre arriba y llamativa (entrenador, 2026-12-03),
  // debajo del título "Mi rutina". La etiqueta
  // "Nuevo" se queda un tiempo; se quita cuando el entrenador lo pida.
  const invitacion = `
      <button type="button" class="mr-descubre" id="mr-buscar">
        <span class="mr-descubre-texto">
          <span class="mr-descubre-chico">✨ Nuevo</span>
          <b>Conoce tu rutina ideal</b>
          <span>Contesta 6 preguntas y te recomendamos la que va contigo.</span>
        </span>
        <span class="mr-descubre-flecha" aria-hidden="true">›</span>
      </button>`;
  return `
    <div class="mi-rutina">
      ${invitacion}
      ${aviso ? `<p class="aviso-ok">${escapar(aviso)}</p>` : ""}
      ${cabeza}
      ${error ? `<p class="aviso-error">${escapar(error)}</p>` : ""}
      <div class="mr-acciones">
        <button type="button" class="boton secundario" id="mr-armar">Armar mi rutina</button>
        ${anterior ? `<button type="button" class="boton secundario" id="mr-regresar" ${enviando ? "disabled" : ""}>Regresar a ${escapar(anterior.nombre || "mi rutina anterior")}</button>` : ""}
      </div>
    </div>
    ${dialogoRegresar && anterior ? dialogoDeRegreso(rutina, anterior) : ""}`;
}

function dialogoDeRegreso(actual: Rutina | null, anterior: Rutina): string {
  return `
    <div class="logro-velo mr-velo" data-mr-cerrar>
      <div class="logro-aviso tarjeta mr-dialogo" role="dialog" aria-modal="true" aria-labelledby="mr-dialogo-titulo">
        <p class="cd-titulo" id="mr-dialogo-titulo">¿Regresar a tu rutina anterior?</p>
        <div class="mr-cambio">
          <div><small>Ahora</small><b>${escapar(actual?.nombre || "Sin rutina")}</b></div>
          <span aria-hidden="true">→</span>
          <div><small>Regresas a</small><b>${escapar(anterior.nombre || "Rutina anterior")}</b></div>
        </div>
        <p class="mr-nota">Sigues en el día en el que vas. Le avisaremos a tu coach.</p>
        <div class="cd-botones">
          <button type="button" class="boton secundario" id="mr-regresar-no" ${enviando ? "disabled" : ""}>Cancelar</button>
          <button type="button" class="boton" id="mr-regresar-si" ${enviando ? "disabled" : ""}>${enviando ? "Regresando…" : "Regresar"}</button>
        </div>
      </div>
    </div>`;
}

/** La imagen de una respuesta del cuestionario. */
const imagenDe = (pregunta: string, opcion: string) => `/cuestionario/${pregunta}-${opcion}.webp`;
/** Las que ya están en caché (o fallaron): solo esas tarjetas se muestran. */
const imagenesListas = new Set<string>();
const imagenesPedidas = new Set<string>();
let repintarCuestionario: (() => void) | null = null;

/**
 * Baja las imágenes del cuestionario en cuanto abre Mi rutina. Mientras una no llega, su
 * tarjeta no se ve (ni color ni texto): el entrenador prefirió eso al color de relleno
 * (2026-12-03). Al llegar las de la pregunta abierta, repinta.
 */
function precargarCuestionario(): void {
  if (typeof Image === "undefined") return;
  for (const p of PREGUNTAS) for (const o of p.opciones) {
    const url = imagenDe(p.id, o.id);
    if (imagenesPedidas.has(url)) continue;
    imagenesPedidas.add(url);
    const img = new Image();
    const listo = () => {
      imagenesListas.add(url);
      if (pantalla === "cuestionario" && PREGUNTAS[paso]?.id === p.id) repintarCuestionario?.();
    };
    img.onload = () => { img.decode().catch(() => {}).finally(listo); };
    img.onerror = listo;
    img.src = url;
  }
}

function vistaCuestionario(): string {
  const p = PREGUNTAS[paso]!;
  const valor = respuestas[p.id];
  const elegidas = p.varias
    ? ((valor as string[] | undefined) ?? null)
    : valor === undefined ? [] : [String(valor)];
  // "Ninguna" es una lista vacía: se marca solo si ya contestó esta pregunta.
  const marcada = (id: string) => p.varias
    ? (elegidas !== null && (id === "ninguna" ? elegidas.length === 0 : elegidas.includes(id)))
    : (elegidas ?? []).includes(id);
  const tarjetas = p.opciones.map((o) => `
    <button type="button" class="mr-opcion${marcada(o.id) ? " elegida" : ""}${imagenesListas.has(imagenDe(p.id, o.id)) ? "" : " pendiente"}"
            data-mr-opcion="${o.id}" aria-pressed="${marcada(o.id)}"
            style="background-image: url('${imagenDe(p.id, o.id)}')">
      <span class="mr-opcion-texto">${escapar(o.texto)}</span>
      <span class="mr-palomita" aria-hidden="true">✓</span>
    </button>`).join("");
  return `
    <div class="mi-rutina mr-cuestionario">
      <div class="mr-avance">
        <button type="button" class="mr-icono" id="mr-atras" aria-label="Atrás">‹</button>
        <div class="mr-avance-texto">
          <small>Pregunta ${paso + 1} de ${PREGUNTAS.length}</small>
          <span class="mr-barra"><span style="width: ${((paso + 1) / PREGUNTAS.length) * 100}%"></span></span>
        </div>
        <button type="button" class="mr-icono" id="mr-cerrar" aria-label="Cerrar">✕</button>
      </div>
      <p class="mr-pregunta">${escapar(p.titulo)}</p>
      ${p.varias ? `<p class="mr-nota">Puedes marcar varias.</p>` : ""}
      <div class="mr-opciones${p.opciones.length % 2 ? " impar" : ""}">${tarjetas}</div>
      ${p.varias ? `<button type="button" class="boton" id="mr-siguiente" ${elegidas === null ? "disabled" : ""}>Ver mi recomendación</button>` : ""}
    </div>`;
}

function datosDe(p: PlantillaVisible): string {
  const e = p.etiquetas ?? {};
  return [
    TEXTO_NIVEL[e.nivel as keyof typeof TEXTO_NIVEL],
    `${p.dias.length} día${p.dias.length === 1 ? "" : "s"}`,
    e.minutos ? `${e.minutos} min` : null,
  ].filter(Boolean).join(" · ");
}

/**
 * La nota de alimentación según el objetivo, debajo de las palomitas de la recomendación; Salud general no lleva (entrenador,
 * 2026-12-03).
 */
export const NOTA_OBJETIVO: Readonly<Record<string, string>> = {
  grasa: "Es importante mantener un déficit calórico y una dieta controlada para lograr bajar grasa.",
  musculo: "Es importante mantener un superávit calórico y una dieta controlada para lograr ganar músculo.",
  fuerza: "Es importante mantener un ligero superávit calórico y una dieta controlada para lograr ganar fuerza.",
  tonificar: "Es importante mantener un ligero déficit calórico y una dieta alta en proteína para lograr tonificar.",
};

function notaObjetivo(): string {
  const nota = NOTA_OBJETIVO[String(respuestas.objetivo ?? "")];
  return nota ? `<div class="mr-nota-objetivo"><p>${escapar(nota)}</p></div>` : "";
}

function vistaRecomendacion(d: DatosMiRutina): string {
  if (!completas(respuestas)) { pantalla = "cuestionario"; return vistaCuestionario(); }
  if (d.plantillas === null) return `<div class="tarjeta vacio"><p>Buscando rutinas…</p></div>`;
  const { mejor, alternativas } = recomendarRutina(d.plantillas, respuestas, d.cliente.sexo, {
    plantillaId: d.cliente.plantillaOrigenId, nombre: d.cliente.rutinaAsignada?.nombre,
  });
  // Sin flecha de atrás ni ☰ (entrenador, 2026-12-03): la ✕ toma el lugar del ☰ y se queda
  // fija en la pantalla aunque baje. El ☰ y la campana se esconden con `mr-sin-menu`.
  const cabeza = `
    <div class="mr-avance mr-avance-fija">
      <div class="mr-avance-texto"><small>Tu recomendación</small></div>
      <button type="button" class="mr-icono mr-cerrar-fija" id="mr-cerrar" aria-label="Cerrar">✕</button>
    </div>`;
  if (!mejor) {
    return `
      <div class="mi-rutina">
        ${cabeza}
        <div class="tarjeta vacio">
          <div class="vacio-emoji">🧩</div>
          <p>Aún no hay una rutina para eso.</p>
          <p class="mr-nota">Puedes armar la tuya, día por día.</p>
        </div>
        <button type="button" class="boton" id="mr-armar">Armar mi rutina</button>
        <button type="button" class="boton secundario" id="mr-otra-vez">Cambiar mis respuestas</button>
      </div>`;
  }
  const todas: Recomendada[] = [mejor, ...alternativas];
  const vista = todas.find((r) => r.plantilla.id === viendo) ?? mejor;
  const otras = todas.filter((r) => r !== vista);
  const p = vista.plantilla;
  const esLaActual = d.cliente.plantillaOrigenId === p.id;
  return `
    <div class="mi-rutina">
      ${cabeza}
      <div class="tarjeta mr-recomendada${animarVista ? " mr-entrando" : ""}">
        <p class="mr-etiqueta">${vista === mejor ? "Te recomendamos" : "También te puede servir"}</p>
        <p class="mr-nombre">${escapar(p.nombre || "Rutina")}</p>
        ${p.descripcion ? `<p class="mr-descripcion">${escapar(p.descripcion)}</p>` : ""}
        <p class="mr-datos">${escapar(datosDe(p))}</p>
        ${vista.razones.length > 0 ? `<ul class="mr-razones">${vista.razones.slice(0, 3).map((r) => `<li>${escapar(r)}</li>`).join("")}</ul>` : ""}
        ${notaObjetivo()}
        <ol class="mr-dias-lista">${p.dias.map((dia, i) => {
          const ejercicios = ejerciciosDelDia(dia);
          const n = ejercicios.length;
          const abierto = abiertosRec.has(i);
          return `
            <li class="${abierto ? "abierto" : ""}">
              <button type="button" class="mr-dias-cabeza" data-mr-rec-dia="${i}" aria-expanded="${abierto}">
                <span class="mr-dias-nombre">${escapar(dia.nombreDia || `Día ${i + 1}`)}</span>
                <small>${n} ejercicio${n === 1 ? "" : "s"}</small>
                <span class="mr-flecha" aria-hidden="true">›</span>
              </button>
              ${abierto ? `<ul class="mr-dias-ejercicios">${ejercicios.map((e) => `
                <li><span>${escapar(e.nombre ?? "")}</span><small>${escapar(`${e.series ?? ""} × ${e.repeticiones ?? ""}`)}</small></li>`).join("")}</ul>` : ""}
            </li>`;
        }).join("")}</ol>
        <button type="button" class="boton" data-mr-usar="${escapar(p.id)}" ${esLaActual ? "disabled" : ""}>
          ${esLaActual ? "Es tu rutina actual" : "Usar esta rutina"}
        </button>
      </div>
      ${otras.length > 0 ? `
        <p class="accion-subtitulo">${vista === mejor ? "También te puede servir" : "Otras opciones"}</p>
        ${otras.map((r) => `
          <div class="tarjeta mr-alternativa">
            <span class="mr-alternativa-texto">
              <b>${escapar(r.plantilla.nombre || "Rutina")}</b>
              <small>${escapar(datosDe(r.plantilla))}</small>
            </span>
            <button type="button" class="boton secundario" data-mr-ver="${escapar(r.plantilla.id)}">Ver</button>
          </div>`).join("")}` : ""}
      <button type="button" class="boton-texto mr-otra-vez" id="mr-otra-vez">Cambiar mis respuestas</button>
    </div>
    ${hoja ? hojaUsar(d, todas.find((r) => r.plantilla.id === hoja?.plantillaId)?.plantilla ?? null) : ""}`;
}

function hojaUsar(d: DatosMiRutina, p: PlantillaVisible | null): string {
  if (!p || !hoja) return "";
  const tieneRutina = (d.cliente.rutinaAsignada?.dias.length ?? 0) > 0;
  return `
    <div class="logro-velo mr-velo mr-velo-hoja" data-mr-cerrar>
      <div class="mr-hoja" role="dialog" aria-modal="true" aria-labelledby="mr-hoja-titulo">
        <div class="hoja-asa"></div>
        <p class="cd-titulo" id="mr-hoja-titulo">¿Usar ${escapar(p.nombre || "esta rutina")}?</p>
        <ul class="mr-puntos">
          <li>Sigues en el día en el que vas.</li>
          ${tieneRutina ? "<li>Tu rutina actual queda guardada y puedes regresar a ella.</li>" : ""}
          <li>Le avisaremos a tu coach.</li>
        </ul>
        ${error ? `<p class="aviso-error">${escapar(error)}</p>` : ""}
        <div class="cd-botones">
          <button type="button" class="boton secundario" id="mr-hoja-no" ${enviando ? "disabled" : ""}>Cancelar</button>
          <button type="button" class="boton" id="mr-hoja-si" ${enviando ? "disabled" : ""}>${enviando ? "Guardando…" : "Usar esta rutina"}</button>
        </div>
      </div>
    </div>`;
}

/** Cuánto dura "Pensando tu rutina ideal" antes de la recomendación (entrenador, 2026-12-03). */
export const MS_PENSANDO = 8000;

export function ventanaMiRutina(d: DatosMiRutina): string {
  if (pantalla === "recomendacion") {
    const html = vistaRecomendacion(d);
    animarVista = false;
    return html;
  }
  if (pantalla === "pensando") return `<div class="mi-rutina">${vistaEspera("miRutina", "Pensando tu rutina ideal")}</div>`;
  if (pantalla === "armar") return vistaArmar(d);
  if (pantalla === "cuestionario") return vistaCuestionario();
  return vistaRutina(d);
}

/** El mensaje según por qué falló (`HttpsError` de la función, o sin internet). */
export function mensajeDeError(e: unknown): string {
  const motivo = (e as { message?: unknown } | null)?.message;
  if (motivo === "plantilla_no_disponible") return "Esa rutina ya no está disponible.";
  if (motivo === "sin_anterior") return "Ya no hay una rutina anterior a la cual regresar.";
  return "No se pudo guardar. Revisa tu conexión e inténtalo otra vez.";
}

export interface AccionesMiRutina {
  elegir: (plantillaId: string, reinicio: boolean) => Promise<unknown>;
  regresar: () => Promise<{ nombre: string }>;
  guardarPropia: (envio: EnvioRutinaPropia) => Promise<{ nombre: string }>;
  /** Para "Editar mi rutina": la que tiene, y el banco para ligar sus ejercicios. */
  datosArmar: () => { rutina: Rutina | null; plantillaOrigenId: string | undefined; indiceBanco: IndiceBanco; banco: readonly EjercicioBanco[] };
  /** Al entrar a la recomendación: pide las plantillas si no las tiene. */
  pedirPlantillas: () => void;
  /** Para el valor inicial de la casilla en la hoja. */
  plantilla: (id: string) => PlantillaVisible | null;
}

/** Se vuelve a colgar en cada repintado (`innerHTML` tira los anteriores). */
export function conectarMiRutina(repintar: () => void, a: AccionesMiRutina): void {
  repintarCuestionario = repintar;
  document.body.classList.toggle("mr-sin-menu", pantalla === "recomendacion" || pantalla === "pensando");
  precargarCuestionario();
  const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
  const todos = (s: string) => document.querySelectorAll<HTMLElement>(s);

  if (pantalla === "armar") {
    conectarArmar(repintar, {
      guardar: a.guardarPropia,
      banco: () => a.datosArmar().banco,
      alTerminar: (listo) => {
        pantalla = "rutina";
        abiertos = null;
        aviso = listo;
        repintar();
        window.scrollTo(0, 0);
      },
    });
    return;
  }

  const abrirArmado = (editar: boolean) => {
    const { rutina, plantillaOrigenId, indiceBanco, banco } = a.datosArmar();
    // Para editar hace falta el banco: sin él ningún ejercicio liga y la copia saldría vacía.
    if (editar && banco.length === 0) { error = "Espera un momento, estamos cargando los ejercicios."; repintar(); return; }
    // "Armar mi rutina" empieza desde cero; "Editar rutina", con la que tiene (suya o del coach).
    empezarArmado(editar ? rutina : null, indiceBanco, editar && !esPropiaDeElla(rutina, plantillaOrigenId));
    pantalla = "armar";
    aviso = null;
    error = null;
    repintar();
    window.scrollTo(0, 0);
  };
  todos("#mr-armar").forEach((x) => x.addEventListener("click", () => abrirArmado(false)));
  $("#mr-editar")?.addEventListener("click", () => abrirArmado(true));

  async function correr(accion: () => Promise<string | null>): Promise<void> {
    if (enviando) return;
    enviando = true;
    error = null;
    repintar();
    try {
      const listo = await accion();
      if (listo !== null) aviso = listo;
    } catch (e) {
      error = mensajeDeError(e);
    }
    enviando = false;
    repintar();
  }

  const carrusel = $("#mr-carrusel");
  if (carrusel) {
    // El desvanecido de abajo avisa que hay más días; al llegar al último se quita.
    const marcarFinal = () => carrusel.classList.toggle("al-final", carrusel.scrollTop + carrusel.clientHeight >= carrusel.scrollHeight - 2);
    carrusel.scrollTop = desplazamientoDias;
    marcarFinal();
    carrusel.addEventListener("scroll", () => { desplazamientoDias = carrusel.scrollTop; marcarFinal(); }, { passive: true });
  }

  todos("[data-mr-dia]").forEach((b) => b.addEventListener("click", () => {
    const i = Number(b.dataset.mrDia);
    abiertos ??= new Set();
    if (abiertos.has(i)) abiertos.delete(i); else abiertos.add(i);
    repintar();
  }));

  $("#mr-buscar")?.addEventListener("click", () => {
    respuestas = leerRespuestas(typeof localStorage === "undefined" ? null : localStorage);
    pantalla = "cuestionario";
    paso = 0;
    aviso = null;
    error = null;
    a.pedirPlantillas();
    repintar();
    window.scrollTo(0, 0);
  });

  $("#mr-regresar")?.addEventListener("click", () => { dialogoRegresar = true; error = null; repintar(); });
  $("#mr-regresar-no")?.addEventListener("click", () => { dialogoRegresar = false; repintar(); });
  $("#mr-regresar-si")?.addEventListener("click", () => {
    void correr(async () => {
      const r = await a.regresar();
      dialogoRegresar = false;
      return `Listo, ahora sigues ${r.nombre || "tu rutina anterior"}.`;
    }).then(() => { dialogoRegresar = false; repintar(); });
  });

  // Tocar el velo (fuera de la hoja o del diálogo) cierra, como en "cambiar mi día".
  todos("[data-mr-cerrar]").forEach((v) => v.addEventListener("click", (ev) => {
    if (ev.target !== v || enviando) return;
    hoja = null;
    dialogoRegresar = false;
    repintar();
  }));

  // Cuestionario.
  todos("[data-mr-opcion]").forEach((b) => b.addEventListener("click", () => {
    const p = PREGUNTAS[paso]!;
    const id = b.dataset.mrOpcion!;
    if (p.varias) {
      const antes = (respuestas.molestias as string[] | undefined) ?? [];
      respuestas.molestias = (id === "ninguna" ? [] : antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id]) as Molestia[];
      guardarRespuestas();
      repintar();
      return;
    }
    (respuestas as Record<string, unknown>)[p.id] = p.id === "dias" || p.id === "minutos" ? Number(id) : id;
    guardarRespuestas();
    // Un respiro para que se vea la palomita antes de pasar.
    repintar();
    setTimeout(() => { if (pantalla === "cuestionario" && PREGUNTAS[paso] === p) { paso += 1; repintar(); window.scrollTo(0, 0); } }, 180);
  }));
  $("#mr-siguiente")?.addEventListener("click", () => {
    if (!completas(respuestas)) return;
    pantalla = "pensando";
    viendo = null;
    a.pedirPlantillas();
    empezarEspera("miRutina", MS_PENSANDO, () => {
      if (pantalla !== "pensando") return;
      pantalla = "recomendacion";
      repintar();
      window.scrollTo(0, 0);
    });
    repintar();
    window.scrollTo(0, 0);
  });
  $("#mr-atras")?.addEventListener("click", () => {
    if (paso > 0) paso -= 1;
    else pantalla = "rutina";
    repintar();
  });
  $("#mr-cerrar")?.addEventListener("click", () => { pantalla = "rutina"; hoja = null; abiertos = null; repintar(); window.scrollTo(0, 0); });
  $("#mr-otra-vez")?.addEventListener("click", () => { pantalla = "cuestionario"; paso = 0; repintar(); window.scrollTo(0, 0); });

  // Recomendación.
  todos("[data-mr-rec-dia]").forEach((b) => b.addEventListener("click", () => {
    const i = Number(b.dataset.mrRecDia);
    if (abiertosRec.has(i)) abiertosRec.delete(i); else abiertosRec.add(i);
    repintar();
  }));
  todos("[data-mr-ver]").forEach((b) => b.addEventListener("click", () => {
    viendo = b.dataset.mrVer ?? null;
    abiertosRec = new Set();
    animarVista = true;
    repintar();
    window.scrollTo(0, 0);
  }));
  todos("[data-mr-usar]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.mrUsar!;
    hoja = { plantillaId: id, reinicio: a.plantilla(id)?.reinicioSemanal === true };
    error = null;
    repintar();
  }));
  $("#mr-hoja-no")?.addEventListener("click", () => { hoja = null; error = null; repintar(); });
  $("#mr-hoja-si")?.addEventListener("click", () => {
    const elegida = hoja;
    if (!elegida) return;
    const nombre = a.plantilla(elegida.plantillaId)?.nombre || "tu nueva rutina";
    void correr(async () => {
      await a.elegir(elegida.plantillaId, elegida.reinicio);
      hoja = null;
      pantalla = "rutina";
          abiertos = null;
      window.scrollTo(0, 0);
      return `Listo, ahora sigues ${nombre}.`;
    });
  });
}

/** Para los tests: entrar directo a una pantalla con respuestas dadas. */
export function _ponerMiRutina(p: Pantalla, r: Partial<Respuestas>, n = 0): void {
  pantalla = p;
  respuestas = r;
  paso = n;
}
