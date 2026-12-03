import type { Cliente, ConfigGrupos, DiaRutina, EjercicioBanco, Ejercicio, Rutina } from "../datos";
import { claveBanco, urlGif, type IndiceBanco } from "../banco";
import {
  TEXTO_NIVEL, TEXTO_OBJETIVO, TEXTO_ZONA, recomendarRutina,
  type Molestia, type PlantillaVisible, type Recomendada, type Respuestas,
} from "../recomendarRutina";
import { escapar } from "./tarjetaDia";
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
  /** Para "Armar la mía". */
  banco: readonly EjercicioBanco[];
  configGrupos: ConfigGrupos | null;
}

type IdPregunta = keyof Respuestas;
interface Opcion { id: string; texto: string; color: string }
interface Pregunta { id: IdPregunta; titulo: string; varias?: boolean; opciones: Opcion[] }

/**
 * Las 6 preguntas. Cada respuesta tiene su color: es lo que se ve mientras no estén las
 * imágenes (`public/cuestionario/<pregunta>-<respuesta>.webp`), y se queda debajo de la imagen
 * para que la tarjeta no salga vacía mientras carga.
 */
export const PREGUNTAS: readonly Pregunta[] = [
  { id: "objetivo", titulo: "¿Cuál es tu objetivo?", opciones: [
    { id: "grasa", texto: "Bajar grasa", color: "#c2410c" },
    { id: "musculo", texto: "Ganar músculo", color: "#7c3aed" },
    { id: "fuerza", texto: "Fuerza", color: "#b91c1c" },
    { id: "tonificar", texto: "Tonificar", color: "#db2777" },
    { id: "salud", texto: "Salud general", color: "#15803d" },
  ] },
  { id: "experiencia", titulo: "¿Cuánto llevas entrenando?", opciones: [
    { id: "empiezo", texto: "Apenas empiezo", color: "#0e7490" },
    { id: "menos6", texto: "Menos de 6 meses", color: "#1d4ed8" },
    { id: "6a24", texto: "6 a 24 meses", color: "#6d28d9" },
    { id: "mas2", texto: "Más de 2 años", color: "#9d174d" },
  ] },
  { id: "dias", titulo: "¿Cuántos días a la semana vienes?", opciones: [
    { id: "2", texto: "2 días", color: "#0f766e" },
    { id: "3", texto: "3 días", color: "#1e40af" },
    { id: "4", texto: "4 días", color: "#6b21a8" },
    { id: "5", texto: "5 días", color: "#a21caf" },
    { id: "6", texto: "6 días", color: "#be123c" },
  ] },
  { id: "minutos", titulo: "¿Cuánto tiempo tienes por sesión?", opciones: [
    { id: "45", texto: "45 min", color: "#0369a1" },
    { id: "60", texto: "60 min", color: "#4338ca" },
    { id: "90", texto: "90 min", color: "#7e22ce" },
    { id: "120", texto: "2 h o más", color: "#9d174d" },
  ] },
  { id: "zona", titulo: "¿Qué zona te interesa más?", opciones: [
    { id: "pierna", texto: "Pierna y glúteo", color: "#be185d" },
    { id: "superior", texto: "Tren superior", color: "#1d4ed8" },
    { id: "parejo", texto: "Todo parejo", color: "#047857" },
  ] },
  { id: "molestias", titulo: "¿Alguna molestia?", varias: true, opciones: [
    { id: "rodilla", texto: "Rodilla", color: "#b45309" },
    { id: "hombro", texto: "Hombro", color: "#a16207" },
    { id: "espalda", texto: "Espalda baja", color: "#9a3412" },
    { id: "ninguna", texto: "Ninguna", color: "#166534" },
  ] },
];

/** Solo en su navegador: el entrenador no ve las respuestas (decisión del 2026-12-02). */
const LLAVE_RESPUESTAS = "osfit:miRutina:respuestas";

type Pantalla = "rutina" | "cuestionario" | "recomendacion" | "armar" | "catalogo";

let pantalla: Pantalla = "rutina";
let paso = 0;
let respuestas: Partial<Respuestas> = {};
/** Los días abiertos; null = todavía no toca nada (todos cerrados). */
let abiertos: Set<number> | null = null;
/** La plantilla que se está viendo en la recomendación; null = la recomendada. */
let viendo: string | null = null;
/** En "Todas las rutinas": la que tiene abierta; null = la lista. */
let delCatalogo: string | null = null;
/** La hoja "¿Usar esta rutina?" abierta, con su casilla. */
let hoja: { plantillaId: string; reinicio: boolean } | null = null;
let dialogoRegresar = false;
let enviando = false;
let error: string | null = null;
let aviso: string | null = null;
/** La casilla del lunes mientras el servidor la guarda: así no parpadea al valor viejo. */
let reinicioPendiente: boolean | null = null;

/** Al salir de la ventana: la próxima vez abre en su rutina. */
export function reiniciarMiRutina(): void {
  pantalla = "rutina";
  paso = 0;
  abiertos = null;
  cerrarArmado();
  viendo = null;
  delCatalogo = null;
  hoja = null;
  dialogoRegresar = false;
  error = null;
  aviso = null;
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
    : `<span class="resumen-ej-gif registro-sin-gif" aria-hidden="true">🏋️</span>`;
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

function diasPlegables(rutina: Rutina, indiceHoy: number | null, indice: IndiceBanco): string {
  // Todos empiezan cerrados; se abren los que ella toque.
  abiertos ??= new Set();
  const abiertosAhora = abiertos;
  return rutina.dias.map((dia, i) => {
    const abierto = abiertosAhora.has(i);
    const ejercicios = ejerciciosDelDia(dia);
    return `
      <div class="tarjeta mr-dia${abierto ? " abierto" : ""}">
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
  }).join("");
}

function casilla(id: string, marcada: boolean, deshabilitada = false): string {
  return `
    <label class="mr-casilla">
      <input type="checkbox" id="${id}" ${marcada ? "checked" : ""} ${deshabilitada ? "disabled" : ""}>
      <span>Reiniciar los lunes al Día 1 <small>(no recomendado)</small></span>
    </label>`;
}

function vistaRutina(d: DatosMiRutina): string {
  const { cliente } = d;
  const rutina = cliente.rutinaAsignada;
  const anterior = cliente.rutinaAnterior?.rutina ?? null;
  const delCoach = (cliente.plantillaOrigenId ?? "") !== "";
  const reinicio = reinicioPendiente ?? rutina?.reinicioSemanal === true;
  const cabeza = rutina && rutina.dias.length > 0
    ? `
      <div class="tarjeta mr-actual">
        <button type="button" class="boton-lapiz mr-lapiz" id="mr-editar" aria-label="Editar rutina" title="Editar rutina">${LAPIZ}</button>
        <p class="mr-etiqueta">${delCoach ? "Rutina del coach" : "Rutina propia"} · ${rutina.dias.length} día${rutina.dias.length === 1 ? "" : "s"}</p>
        <p class="mr-nombre">${escapar(rutina.nombre || "Mi rutina")}</p>
        ${casilla("mr-reinicio", reinicio, enviando)}
      </div>
      ${diasPlegables(rutina, d.indiceHoy, d.indiceBanco)}`
    : `
      <div class="tarjeta vacio">
        <div class="vacio-emoji">📋</div>
        <p>Todavía no tienes una rutina.</p>
        <p class="mr-nota">Contesta unas preguntas y te recomendamos una.</p>
      </div>`;
  // La invitación al cuestionario va siempre arriba y llamativa (entrenador, 2026-12-03). La
  // etiqueta "Nuevo" se queda un tiempo; se quita cuando el entrenador lo pida.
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
      ${aviso ? `<p class="aviso-ok">${escapar(aviso)}</p>` : ""}
      ${invitacion}
      ${cabeza}
      ${error ? `<p class="aviso-error">${escapar(error)}</p>` : ""}
      <div class="mr-acciones">
        <button type="button" class="boton secundario" id="mr-armar">Armar la mía</button>
        ${cliente.pruebasMiRutina ? `<button type="button" class="boton secundario" id="mr-catalogo">Ver todas las rutinas</button>` : ""}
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
    <button type="button" class="mr-opcion${marcada(o.id) ? " elegida" : ""}" data-mr-opcion="${o.id}"
            aria-pressed="${marcada(o.id)}"
            style="background-color: ${o.color}; background-image: url('/cuestionario/${p.id}-${o.id}.webp')">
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

function vistaRecomendacion(d: DatosMiRutina): string {
  if (!completas(respuestas)) { pantalla = "cuestionario"; return vistaCuestionario(); }
  if (d.plantillas === null) return `<div class="tarjeta vacio"><p>Buscando rutinas…</p></div>`;
  const { mejor, alternativas } = recomendarRutina(d.plantillas, respuestas);
  const cabeza = `
    <div class="mr-avance">
      <button type="button" class="mr-icono" id="mr-atras" aria-label="Atrás">‹</button>
      <div class="mr-avance-texto"><small>Tu recomendación</small></div>
      <button type="button" class="mr-icono" id="mr-cerrar" aria-label="Cerrar">✕</button>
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
        <button type="button" class="boton" id="mr-armar">Armar la mía</button>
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
      <div class="tarjeta mr-recomendada">
        <p class="mr-etiqueta">${vista === mejor ? "Te recomendamos" : "También te puede servir"}</p>
        <p class="mr-nombre">${escapar(p.nombre || "Rutina")}</p>
        ${p.descripcion ? `<p class="mr-descripcion">${escapar(p.descripcion)}</p>` : ""}
        <p class="mr-datos">${escapar(datosDe(p))}</p>
        ${vista.razones.length > 0 ? `<ul class="mr-razones">${vista.razones.slice(0, 3).map((r) => `<li>${escapar(r)}</li>`).join("")}</ul>` : ""}
        <ol class="mr-dias-lista">${p.dias.map((dia, i) => {
          const n = ejerciciosDelDia(dia).length;
          return `<li><span>${escapar(dia.nombreDia || `Día ${i + 1}`)}</span><small>${n} ejercicio${n === 1 ? "" : "s"}</small></li>`;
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
        ${casilla("mr-hoja-reinicio", hoja.reinicio, enviando)}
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

const ORDEN_NIVEL = ["principiante", "intermedio", "avanzado"];
const MOLESTIA_TEXTO: Record<string, string> = { rodilla: "rodilla", hombro: "hombro", espalda: "espalda baja" };

/**
 * "Todas las rutinas" (entrenador, 2026-12-03): para revisar las plantillas de Mi rutina tal
 * como las verá la clienta. Solo con `pruebasMiRutina`; abre cualquiera con sus días.
 */
function vistaCatalogo(d: DatosMiRutina): string {
  const cabeza = (titulo: string) => `
    <div class="mr-avance">
      <button type="button" class="mr-icono" id="mr-cat-atras" aria-label="Atrás">‹</button>
      <div class="mr-avance-texto"><small>${escapar(titulo)}</small></div>
      <button type="button" class="mr-icono" id="mr-cerrar" aria-label="Cerrar">✕</button>
    </div>`;
  if (d.plantillas === null) return `<div class="mi-rutina">${cabeza("Todas las rutinas")}<div class="tarjeta vacio"><p>Buscando rutinas…</p></div></div>`;
  const p = delCatalogo ? d.plantillas.find((x) => x.id === delCatalogo) ?? null : null;
  if (p) {
    const e = p.etiquetas ?? {};
    const objetivos = (e.objetivos ?? []).map((o) => TEXTO_OBJETIVO[o as keyof typeof TEXTO_OBJETIVO]).filter(Boolean);
    const esLaActual = d.cliente.plantillaOrigenId === p.id;
    return `
      <div class="mi-rutina">
        ${cabeza("Todas las rutinas")}
        <div class="tarjeta mr-recomendada">
          <p class="mr-etiqueta">${escapar(objetivos.join(" · ") || "Rutina")}</p>
          <p class="mr-nombre">${escapar(p.nombre || "Rutina")}</p>
          ${p.descripcion ? `<p class="mr-descripcion">${escapar(p.descripcion)}</p>` : ""}
          <p class="mr-datos">${escapar([datosDe(p), TEXTO_ZONA[e.zona as keyof typeof TEXTO_ZONA]].filter(Boolean).join(" · "))}</p>
          <p class="mr-datos">${(e.evita ?? []).length > 0 ? `No se recomienda con molestia de: ${escapar((e.evita ?? []).map((m) => MOLESTIA_TEXTO[m] ?? m).join(", "))}` : "Apta para cualquier molestia"}</p>
          <button type="button" class="boton" data-mr-usar="${escapar(p.id)}" ${esLaActual ? "disabled" : ""}>
            ${esLaActual ? "Es tu rutina actual" : "Usar esta rutina"}
          </button>
        </div>
        ${diasPlegables(p, null, d.indiceBanco)}
      </div>
      ${hoja ? hojaUsar(d, d.plantillas.find((x) => x.id === hoja?.plantillaId) ?? null) : ""}`;
  }
  const ordenadas = [...d.plantillas].sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }));
  const grupos = [...ORDEN_NIVEL, ""].map((n) => ({
    titulo: n ? TEXTO_NIVEL[n as keyof typeof TEXTO_NIVEL] : "Sin nivel",
    lista: ordenadas.filter((x) => (ORDEN_NIVEL.includes(x.etiquetas?.nivel ?? "") ? x.etiquetas?.nivel : "") === n),
  })).filter((g) => g.lista.length > 0);
  return `
    <div class="mi-rutina">
      ${cabeza(`Todas las rutinas · ${d.plantillas.length}`)}
      ${grupos.length === 0 ? `<div class="tarjeta vacio"><p>Todavía no hay rutinas en Mi rutina.</p></div>` : ""}
      ${grupos.map((g) => `
        <p class="accion-subtitulo">${escapar(g.titulo)}</p>
        ${g.lista.map((x) => `
          <div class="tarjeta mr-alternativa">
            <span class="mr-alternativa-texto">
              <b>${escapar(x.nombre || "Rutina")}</b>
              <small>${escapar(datosDe(x))}</small>
            </span>
            <button type="button" class="boton secundario" data-mr-cat="${escapar(x.id)}">Ver</button>
          </div>`).join("")}`).join("")}
    </div>`;
}

export function ventanaMiRutina(d: DatosMiRutina): string {
  if (pantalla === "catalogo") return vistaCatalogo(d);
  if (pantalla === "armar") return vistaArmar(d);
  if (pantalla === "cuestionario") return vistaCuestionario();
  if (pantalla === "recomendacion") return vistaRecomendacion(d);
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
  cambiarReinicio: (valor: boolean) => Promise<unknown>;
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
    // "Armar la mía" empieza desde cero; "Editar rutina", con la que tiene (suya o del coach).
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

  todos("[data-mr-dia]").forEach((b) => b.addEventListener("click", () => {
    const i = Number(b.dataset.mrDia);
    abiertos ??= new Set();
    if (abiertos.has(i)) abiertos.delete(i); else abiertos.add(i);
    repintar();
  }));

  $<HTMLInputElement>("#mr-reinicio")?.addEventListener("change", (ev) => {
    const valor = (ev.target as HTMLInputElement).checked;
    reinicioPendiente = valor;
    aviso = null;
    void correr(async () => {
      try { await a.cambiarReinicio(valor); } finally { reinicioPendiente = null; }
      return valor ? "Listo: cada lunes empiezas en el Día 1." : "Listo: tu rutina ya no se reinicia los lunes.";
    });
  });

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

  // Todas las rutinas.
  $("#mr-catalogo")?.addEventListener("click", () => {
    pantalla = "catalogo";
    delCatalogo = null;
    aviso = null;
    error = null;
    a.pedirPlantillas();
    repintar();
    window.scrollTo(0, 0);
  });
  todos("[data-mr-cat]").forEach((b) => b.addEventListener("click", () => {
    delCatalogo = b.dataset.mrCat ?? null;
    abiertos = new Set();
    repintar();
    window.scrollTo(0, 0);
  }));
  $("#mr-cat-atras")?.addEventListener("click", () => {
    if (delCatalogo) delCatalogo = null; else pantalla = "rutina";
    abiertos = null;
    hoja = null;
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
    pantalla = "recomendacion";
    viendo = null;
    repintar();
    window.scrollTo(0, 0);
  });
  $("#mr-atras")?.addEventListener("click", () => {
    if (pantalla === "recomendacion") { pantalla = "cuestionario"; paso = PREGUNTAS.length - 1; }
    else if (paso > 0) paso -= 1;
    else pantalla = "rutina";
    repintar();
  });
  $("#mr-cerrar")?.addEventListener("click", () => { pantalla = "rutina"; hoja = null; delCatalogo = null; abiertos = null; repintar(); window.scrollTo(0, 0); });
  $("#mr-otra-vez")?.addEventListener("click", () => { pantalla = "cuestionario"; paso = 0; repintar(); window.scrollTo(0, 0); });

  // Recomendación.
  todos("[data-mr-ver]").forEach((b) => b.addEventListener("click", () => {
    viendo = b.dataset.mrVer ?? null;
    repintar();
    window.scrollTo(0, 0);
  }));
  todos("[data-mr-usar]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.mrUsar!;
    hoja = { plantillaId: id, reinicio: a.plantilla(id)?.reinicioSemanal === true };
    error = null;
    repintar();
  }));
  $<HTMLInputElement>("#mr-hoja-reinicio")?.addEventListener("change", (ev) => {
    if (hoja) hoja.reinicio = (ev.target as HTMLInputElement).checked;
  });
  $("#mr-hoja-no")?.addEventListener("click", () => { hoja = null; error = null; repintar(); });
  $("#mr-hoja-si")?.addEventListener("click", () => {
    const elegida = hoja;
    if (!elegida) return;
    const nombre = a.plantilla(elegida.plantillaId)?.nombre || "tu nueva rutina";
    void correr(async () => {
      await a.elegir(elegida.plantillaId, elegida.reinicio);
      hoja = null;
      pantalla = "rutina";
      delCatalogo = null;
      abiertos = null;
      window.scrollTo(0, 0);
      return `Listo, ahora sigues ${nombre}.`;
    });
  });
}

/** Para los tests: entrar directo a una pantalla con respuestas dadas. */
export function _ponerMiRutina(p: Pantalla, r: Partial<Respuestas>, n = 0, catalogo: string | null = null): void {
  pantalla = p;
  delCatalogo = catalogo;
  respuestas = r;
  paso = n;
}
