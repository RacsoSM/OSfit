import type { ConfigGrupos, EjercicioBanco, Rutina } from "../datos";
import { claveBanco, urlGif, type IndiceBanco } from "../banco";
import { seccionesRegistro } from "../grupos";
import { coincide, gruposPorEjercicio, textoBusqueda } from "../buscarEjercicio";
import { escapar } from "./tarjetaDia";

/**
 * "Armar la mía" de Mi rutina (diseño B del canvas "Mi rutina — diseños", 2026-12-02): todos
 * los días a la vista, cada ejercicio en pequeño con su GIF (como en el resumen al terminar una
 * sesión), la hoja del banco para agregar y la hoja "Editar día" para series, reps, orden y
 * quitar. "Armar la mía" empieza vacía; "Editar rutina" empieza con la que tiene (suya o del
 * coach), y ahí también se mueven los días.
 *
 * El borrador vive en el módulo: un snapshot que repinta no debe borrarle lo que lleva armado.
 * Se guarda con `guardarRutinaPropia`; el servidor pone el nombre de cada ejercicio desde el
 * banco, así que aquí cada uno va con su `ejercicioId`.
 */

export const MAX_DIAS = 7;
export const MAX_EJERCICIOS_DIA = 20;
/** Más de esto en un día se avisa, sin impedirlo. */
export const MUCHOS_EJERCICIOS = 12;
const SERIES_DEFECTO = 4;
/** El lápiz de editar, como en las apps de hoy: sin texto, con su `aria-label`. */
export const LAPIZ = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
const REPS_DEFECTO = "10";

export interface EjercicioBorrador {
  ejercicioId: string; nombre: string; series: number; repeticiones: string;
  /** Los dos de una biserie llevan la misma marca ("b1") y van seguidos. */
  biserie?: string;
}
export interface DiaBorrador { nombreDia: string; ejercicios: EjercicioBorrador[] }
export interface Borrador {
  nombre: string; reinicio: boolean; dias: DiaBorrador[]; editando: boolean;
  /** Ejercicios de la rutina que no ligan con el banco y no se pudieron copiar. */
  omitidos: number;
  /** Edita la del coach: al guardar será una propia y la del coach queda para regresar. */
  delCoach: boolean;
}

export interface DatosArmar {
  banco: readonly EjercicioBanco[];
  indiceBanco: IndiceBanco;
  configGrupos: ConfigGrupos | null;
}

/** Lo que se manda a `guardarRutinaPropia`. */
export interface EnvioRutinaPropia {
  rutina: {
    nombre: string;
    reinicioSemanal: boolean;
    dias: { nombreDia: string; ejercicios: { ejercicioId: string; nombre: string; series: number; repeticiones: string; biserie?: string }[] }[];
  };
  editar: boolean;
}

let borrador: Borrador | null = null;
/** La hoja del banco abierta para un día, con lo marcado en el orden en que lo marcó. */
let hojaBanco: { dia: number; grupo: string | null; busqueda: string; marcados: string[]; cambiar?: number; biserie?: boolean } | null = null;
/** El día abierto en "Editar día". */
let editandoDia: number | null = null;
let confirmarSalir = false;
let guardando = false;
let error: string | null = null;

export function borradorActual(): Borrador | null { return borrador; }

/** Las rutinas que armó ella llevan este prefijo (`PREFIJO_PROPIA` en functions). */
export function esPropiaDeElla(rutina: Rutina | null, plantillaOrigenId: string | undefined): boolean {
  return rutina !== null && (plantillaOrigenId ?? "") === "" && rutina.id.startsWith("propia-");
}

/** Empieza a armar: vacía, o con la que tiene si la está editando. */
export function empezarArmado(rutina: Rutina | null, indice: IndiceBanco, delCoach = false): void {
  hojaBanco = null;
  editandoDia = null;
  confirmarSalir = false;
  error = null;
  borrador = rutina
    ? { ...borradorDe(rutina, indice), delCoach }
    : { nombre: "", reinicio: false, dias: [{ nombreDia: "Día 1", ejercicios: [] }], editando: false, omitidos: 0, delCoach: false };
}

/**
 * La que tiene, para editarla. Cada ejercicio conserva el nombre con que viene en la rutina
 * (el historial de pesos se guarda por nombre). Lo que no esté en el banco no se puede
 * guardar, así que no entra y se cuenta en `omitidos`.
 */
export function borradorDe(rutina: Rutina, indice: IndiceBanco): Borrador {
  let omitidos = 0;
  const dias = rutina.dias.slice(0, MAX_DIAS).map((d) => ({
    nombreDia: d.nombreDia ?? "",
    ejercicios: (d.ejercicios ?? []).slice(0, MAX_EJERCICIOS_DIA).flatMap((e) => {
      const b = indice.get(claveBanco(e.nombre ?? ""));
      if (!b) { omitidos++; return []; }
      const nombre = (e.nombre ?? "").trim().replace(/\s+/g, " ") || b.nombre;
      return [{ ejercicioId: b.id, nombre, series: Math.min(10, Math.max(1, Math.round(e.series) || SERIES_DEFECTO)), repeticiones: e.repeticiones || REPS_DEFECTO, ...(e.biserie ? { biserie: e.biserie } : {}) }];
    }),
  })).map((d) => ({ ...d, ejercicios: normalizarBiseries(d.ejercicios) }));
  return { nombre: rutina.nombre ?? "", reinicio: rutina.reinicioSemanal === true, editando: true, dias, omitidos, delCoach: false };
}

/** Cambia de lugar dos días (subir o bajar uno). */
export function moverDia(b: Borrador, i: number, j: number): void {
  if (i === j || i < 0 || j < 0 || i >= b.dias.length || j >= b.dias.length) return;
  [b.dias[i], b.dias[j]] = [b.dias[j]!, b.dias[i]!];
}

/**
 * Una biserie solo vale con sus dos ejercicios seguidos y con la misma marca; si falta uno o ya
 * no están juntos, el que queda va suelto.
 */
export function normalizarBiseries(lista: EjercicioBorrador[]): EjercicioBorrador[] {
  return lista.map((e, i) => {
    if (!e.biserie) return e;
    const junto = (lista[i - 1]?.biserie === e.biserie ? 1 : 0) + (lista[i + 1]?.biserie === e.biserie ? 1 : 0);
    const cuantos = lista.filter((x) => x.biserie === e.biserie).length;
    if (cuantos === 2 && junto === 1) return e;
    const { biserie: _quitada, ...suelto } = e;
    return suelto;
  });
}

/** Los ejercicios de un día como unidades: cada suelto, o cada biserie con sus dos. */
export function unidadesDelDia(lista: readonly EjercicioBorrador[]): number[][] {
  const salida: number[][] = [];
  for (let i = 0; i < lista.length; i++) {
    if (lista[i]!.biserie && lista[i + 1]?.biserie === lista[i]!.biserie) { salida.push([i, i + 1]); i++; } else salida.push([i]);
  }
  return salida;
}

/** Si el ejercicio j puede subir (-1) o bajar (+1): una biserie se mueve entera. */
export function puedeMover(lista: readonly EjercicioBorrador[], j: number, sentido: -1 | 1): boolean {
  const u = unidadesDelDia(lista);
  const k = u.findIndex((x) => x.includes(j));
  return k >= 0 && k + sentido >= 0 && k + sentido < u.length;
}

/** Sube (k = j - 1) o baja (k = j + 1) un ejercicio; si es de una biserie, se mueven los dos. */
export function moverEjercicio(b: Borrador, dia: number, j: number, k: number): void {
  const lista = b.dias[dia]?.ejercicios;
  if (!lista || j === k || j < 0 || k < 0 || j >= lista.length || k >= lista.length) return;
  const u = unidadesDelDia(lista);
  const n = u.findIndex((x) => x.includes(j));
  const m = n + (k > j ? 1 : -1);
  if (n < 0 || m < 0 || m >= u.length) return;
  [u[n], u[m]] = [u[m]!, u[n]!];
  b.dias[dia]!.ejercicios = u.flat().map((i) => lista[i]!);
}

/** Quita un ejercicio; si era de una biserie, el otro queda suelto. */
export function quitarEjercicio(b: Borrador, dia: number, j: number): void {
  const d = b.dias[dia];
  if (!d || j < 0 || j >= d.ejercicios.length) return;
  d.ejercicios.splice(j, 1);
  d.ejercicios = normalizarBiseries(d.ejercicios);
}

/** Cambia un ejercicio por otro del banco, en el mismo lugar y con las mismas series y reps. */
export function cambiarEjercicio(b: Borrador, dia: number, j: number, nuevoId: string, banco: readonly EjercicioBanco[]): boolean {
  const lista = b.dias[dia]?.ejercicios;
  const actual = lista?.[j];
  const nuevo = banco.find((e) => e.id === nuevoId);
  if (!lista || !actual || !nuevo || lista.some((x) => x.ejercicioId === nuevoId)) return false;
  lista[j] = { ejercicioId: nuevo.id, nombre: nuevo.nombre, series: actual.series, repeticiones: actual.repeticiones, ...(actual.biserie ? { biserie: actual.biserie } : {}) };
  return true;
}

/** Agrega dos ejercicios como biserie, seguidos y con la misma marca; falla si alguno ya está o no caben. */
export function agregarBiserieAlDia(b: Borrador, dia: number, idA: string, idB: string, banco: readonly EjercicioBanco[]): boolean {
  const d = b.dias[dia];
  const a = banco.find((e) => e.id === idA);
  const c = banco.find((e) => e.id === idB);
  if (!d || !a || !c || idA === idB || d.ejercicios.length > MAX_EJERCICIOS_DIA - 2) return false;
  if (d.ejercicios.some((x) => x.ejercicioId === idA || x.ejercicioId === idB)) return false;
  const usadas = new Set(d.ejercicios.map((x) => x.biserie));
  let n = 1;
  while (usadas.has(`b${n}`)) n++;
  const marca = `b${n}`;
  d.ejercicios.push(
    { ejercicioId: a.id, nombre: a.nombre, series: SERIES_DEFECTO, repeticiones: REPS_DEFECTO, biserie: marca },
    { ejercicioId: c.id, nombre: c.nombre, series: SERIES_DEFECTO, repeticiones: REPS_DEFECTO, biserie: marca },
  );
  return true;
}

export function cerrarArmado(): void {
  borrador = null;
  hojaBanco = null;
  editandoDia = null;
  confirmarSalir = false;
  error = null;
}

export function envioDe(b: Borrador): EnvioRutinaPropia {
  return {
    editar: b.editando,
    rutina: {
      nombre: b.nombre.trim(),
      reinicioSemanal: b.reinicio,
      dias: b.dias.map((d) => ({
        nombreDia: d.nombreDia.trim(),
        ejercicios: normalizarBiseries(d.ejercicios).map((e) => ({ ejercicioId: e.ejercicioId, nombre: e.nombre, series: e.series, repeticiones: e.repeticiones.trim() || REPS_DEFECTO, ...(e.biserie ? { biserie: e.biserie } : {}) })),
      })),
    },
  };
}

/** Agrega los ejercicios marcados al día, con 4 × 10, sin repetir y sin pasarse del tope. */
export function agregarAlDia(b: Borrador, dia: number, ids: readonly string[], banco: readonly EjercicioBanco[]): void {
  const d = b.dias[dia];
  if (!d) return;
  const porId = new Map(banco.map((e) => [e.id, e]));
  for (const id of ids) {
    const e = porId.get(id);
    if (!e || d.ejercicios.some((x) => x.ejercicioId === id) || d.ejercicios.length >= MAX_EJERCICIOS_DIA) continue;
    d.ejercicios.push({ ejercicioId: id, nombre: e.nombre, series: SERIES_DEFECTO, repeticiones: REPS_DEFECTO });
  }
}

function gif(ruta: string | null | undefined, clase: string, lado: number): string {
  const url = urlGif(ruta);
  return url
    ? `<img class="${clase}" src="${escapar(url)}" alt="" width="${lado}" height="${lado}" loading="lazy" decoding="async">`
    : `<span class="${clase} registro-sin-gif" aria-hidden="true"></span>`;
}

function gifDe(id: string, banco: readonly EjercicioBanco[]): string | null | undefined {
  return banco.find((e) => e.id === id)?.gifRuta;
}

/** Subir, bajar, cambiar por otro y quitar, junto a cada ejercicio. */
function botonesEjercicio(dia: number, j: number, lista: readonly EjercicioBorrador[], nombre: string): string {
  const n_ = escapar(nombre);
  return `<span class="arm-mover arm-mover-ej">
    <button type="button" data-arm-ex="subir:${dia}:${j}" aria-label="Subir ${n_}" ${puedeMover(lista, j, -1) ? "" : "disabled"}>↑</button>
    <button type="button" data-arm-ex="bajar:${dia}:${j}" aria-label="Bajar ${n_}" ${puedeMover(lista, j, 1) ? "" : "disabled"}>↓</button>
    <button type="button" data-arm-ex="cambiar:${dia}:${j}" aria-label="Cambiar ${n_} por otro" title="Cambiar por otro">⇄</button>
    <button type="button" data-arm-ex="quitar:${dia}:${j}" aria-label="Quitar ${n_}">✕</button>
  </span>`;
}

function tarjetaDia(d: DiaBorrador, i: number, total: number, banco: readonly EjercicioBanco[]): string {
  const vacio = d.ejercicios.length === 0;
  const lleno = d.ejercicios.length >= MAX_EJERCICIOS_DIA;
  return `
    <div class="tarjeta arm-dia${vacio ? " vacio-dia" : ""}">
      <div class="arm-dia-cabeza">
        <span class="mr-dia-numero">${i + 1}</span>
        <span class="mr-dia-texto">
          <span class="mr-dia-nombre">${escapar(d.nombreDia.trim() || `Día ${i + 1}`)}</span>
          <span class="mr-dia-cuantos">${d.ejercicios.length} ejercicio${d.ejercicios.length === 1 ? "" : "s"}</span>
        </span>
        ${total > 1 ? `<span class="arm-mover arm-mover-dia">
          <button type="button" data-arm-dia-subir="${i}" aria-label="Subir día ${i + 1}" ${i === 0 ? "disabled" : ""}>↑</button>
          <button type="button" data-arm-dia-bajar="${i}" aria-label="Bajar día ${i + 1}" ${i === total - 1 ? "disabled" : ""}>↓</button>
        </span>` : ""}
        <button type="button" class="boton-lapiz" data-arm-editar="${i}" aria-label="Editar día ${i + 1}" title="Editar día">${LAPIZ}</button>
      </div>
      ${vacio
        ? `<p class="arm-aviso">Este día todavía no tiene ejercicios.</p>`
        : `<ul class="resumen-lista">${d.ejercicios.map((e, j) => `
            <li class="resumen-ej${e.biserie ? " arm-biserie" : ""}">
              ${gif(gifDe(e.ejercicioId, banco), "resumen-ej-gif", 46)}
              <span class="resumen-ej-texto">
                <span class="resumen-ej-nombre">${escapar(e.nombre)}</span>
                <span class="resumen-ej-series">${e.biserie ? `<b class="arm-biserie-tag">Biserie ${d.ejercicios[j - 1]?.biserie === e.biserie ? "B" : "A"}</b> ` : ""}${escapar(`${e.series} series × ${e.repeticiones || REPS_DEFECTO} reps`)}</span>
              </span>
              ${botonesEjercicio(i, j, d.ejercicios, e.nombre)}
            </li>`).join("")}</ul>`}
      ${d.ejercicios.length > MUCHOS_EJERCICIOS ? `<p class="arm-aviso suave">Son muchos ejercicios para un día.</p>` : ""}
      ${lleno ? "" : `<div class="arm-agregar-fila">
        <button type="button" class="arm-agregar" data-arm-agregar="${i}">+ Agregar ejercicio</button>
        ${d.ejercicios.length <= MAX_EJERCICIOS_DIA - 2 ? `<button type="button" class="arm-agregar" data-arm-biserie="${i}">+ Agregar biserie</button>` : ""}
      </div>`}
    </div>`;
}

export function vistaArmar(d: DatosArmar): string {
  const b = borrador;
  if (!b) return "";
  return `
    <div class="mi-rutina armar">
      <div class="mr-avance">
        <button type="button" class="mr-icono" id="arm-cerrar" aria-label="Salir">✕</button>
        <div class="mr-avance-texto"><small>${b.editando ? "Editar rutina" : "Armar la mía"}</small></div>
      </div>
      <input type="text" id="arm-nombre" class="arm-nombre" maxlength="60" value="${escapar(b.nombre)}"
             placeholder="Mi rutina de ${b.dias.length} día${b.dias.length === 1 ? "" : "s"}" aria-label="Nombre de tu rutina">
      ${b.omitidos > 0 ? `<p class="arm-aviso">${b.omitidos === 1 ? "Un ejercicio de tu rutina no está en el banco y no se pudo copiar." : `${b.omitidos} ejercicios de tu rutina no están en el banco y no se pudieron copiar.`}</p>` : ""}
      ${b.dias.map((dia, i) => tarjetaDia(dia, i, b.dias.length, d.banco)).join("")}
      ${b.dias.length < MAX_DIAS ? `<button type="button" class="boton secundario" id="arm-otro-dia">+ Agregar otro día</button>` : ""}
      <label class="mr-casilla">
        <input type="checkbox" id="arm-reinicio" ${b.reinicio ? "checked" : ""}>
        <span>Reiniciar los lunes al Día 1 <small>(no recomendado)</small></span>
      </label>
      ${error ? `<p class="aviso-error">${escapar(error)}</p>` : ""}
      <button type="button" class="boton" id="arm-guardar" ${guardando ? "disabled" : ""}>${guardando ? "Guardando…" : "Guardar rutina"}</button>
      <p class="mr-nota arm-pie">Sigues en el día en el que vas. Le avisaremos a tu coach.${b.delCoach ? " La rutina del coach queda guardada por si quieres regresar a ella." : ""}</p>
    </div>
    ${hojaBanco ? vistaHojaBanco(d) : ""}
    ${editandoDia !== null ? vistaEditarDia(d) : ""}
    ${confirmarSalir ? `
      <div class="logro-velo mr-velo" data-arm-velo>
        <div class="logro-aviso tarjeta" role="dialog" aria-modal="true" aria-labelledby="arm-salir-titulo">
          <p class="cd-titulo" id="arm-salir-titulo">¿Salir sin guardar?</p>
          <p class="mr-nota">Se pierde lo que llevas armado.</p>
          <div class="cd-botones">
            <button type="button" class="boton secundario" id="arm-salir-no">Seguir armando</button>
            <button type="button" class="boton" id="arm-salir-si">Salir</button>
          </div>
        </div>
      </div>` : ""}`;
}

function vistaHojaBanco(d: DatosArmar): string {
  const h = hojaBanco!;
  const dia = borrador!.dias[h.dia]!;
  const secciones = seccionesRegistro(dia.nombreDia, d.banco, d.configGrupos);
  const grupos = gruposPorEjercicio(secciones);
  const ya = new Set(dia.ejercicios.map((e) => e.ejercicioId));
  const lugar = MAX_EJERCICIOS_DIA - dia.ejercicios.length;
  const visibles = h.grupo === null ? secciones : secciones.filter((s) => (s.grupo ?? "otros") === h.grupo);
  const chip = (id: string | null, texto: string) =>
    `<button type="button" class="arm-chip${h.grupo === id ? " elegido" : ""}" data-arm-grupo="${id ?? ""}" aria-pressed="${h.grupo === id}">${escapar(texto)}</button>`;
  return `
    <div class="logro-velo mr-velo mr-velo-hoja" data-arm-velo>
      <div class="mr-hoja arm-hoja-banco" role="dialog" aria-modal="true" aria-labelledby="arm-banco-titulo">
        <div class="arm-hoja-cabeza">
          <p class="cd-titulo" id="arm-banco-titulo">${h.cambiar !== undefined ? `Cambiar ${escapar(dia.ejercicios[h.cambiar]?.nombre ?? "ejercicio")}` : h.biserie ? `Biserie en ${escapar(dia.nombreDia.trim() || `Día ${h.dia + 1}`)}` : `Agregar a ${escapar(dia.nombreDia.trim() || `Día ${h.dia + 1}`)}`}</p>
          <button type="button" class="hoja-cerrar" id="arm-banco-cerrar" aria-label="Cerrar">✕</button>
        </div>
        <input type="search" id="arm-buscar" class="arm-buscar" placeholder="Buscar ejercicio" value="${escapar(h.busqueda)}" autocomplete="off">
        <div class="arm-chips">${chip(null, "Todos")}${secciones.map((s) => chip(s.grupo ?? "otros", s.titulo)).join("")}</div>
        <div class="arm-banco-lista">
          ${d.banco.length === 0 ? `<p class="mr-nota">Cargando ejercicios…</p>` : ""}
          ${visibles.map((s) => `
            <section class="arm-seccion">
              <p class="accion-subtitulo">${escapar(s.titulo)}</p>
              <div class="registro-grid">${s.ejercicios.map((e) => {
                const esta = ya.has(e.id);
                const marcado = h.marcados.includes(e.id);
                const texto = textoBusqueda(e, grupos.get(e.id) ?? []);
                return `
                  <button type="button" class="registro-opcion${esta ? " agregado" : ""}${marcado ? " marcada" : ""}" data-arm-elegir="${escapar(e.id)}"
                          aria-pressed="${marcado}" ${esta ? "disabled" : ""}
                          data-buscar="${escapar(texto)}"${coincide(texto, h.busqueda) ? "" : " hidden"}>
                    ${gif(e.gifRuta, "registro-opcion-gif", 160)}
                    <span class="registro-opcion-nombre">${escapar(e.nombre)}</span>
                    ${esta ? `<span class="registro-opcion-ya">✓ Ya en el día</span>` : ""}
                  </button>`;
              }).join("")}</div>
            </section>`).join("")}
        </div>
        <button type="button" class="boton" id="arm-banco-agregar" data-lugar="${h.cambiar !== undefined ? 1 : h.biserie ? 2 : lugar}" ${habilitado(h) ? "" : "disabled"}>${textoAgregar(h.marcados.length, h.cambiar !== undefined, h.biserie === true)}</button>
      </div>
    </div>`;
}

function habilitado(h: { marcados: string[]; biserie?: boolean }): boolean {
  return h.biserie ? h.marcados.length === 2 : h.marcados.length > 0;
}

function textoAgregar(n: number, cambiar = false, biserie = false): string {
  if (biserie) return n === 0 ? "Elige 2 ejercicios (primero A, luego B)" : n === 1 ? "Elige uno más" : "Agregar biserie";
  if (cambiar) return n === 0 ? "Elige el nuevo ejercicio" : "Cambiar por este";
  return n === 0 ? "Marca los que quieras" : `Agregar ${n} ejercicio${n === 1 ? "" : "s"}`;
}

function vistaEditarDia(d: DatosArmar): string {
  const i = editandoDia!;
  const dia = borrador!.dias[i]!;
  const n = dia.ejercicios.length;
  return `
    <div class="logro-velo mr-velo mr-velo-hoja" data-arm-velo>
      <div class="mr-hoja arm-hoja-dia" role="dialog" aria-modal="true" aria-labelledby="arm-dia-titulo">
        <div class="arm-hoja-cabeza">
          <p class="cd-titulo" id="arm-dia-titulo">Día ${i + 1}</p>
          <button type="button" class="hoja-cerrar" id="arm-dia-listo" aria-label="Listo">✕</button>
        </div>
        <input type="text" id="arm-dia-nombre" class="arm-nombre chico" maxlength="60" value="${escapar(dia.nombreDia)}" placeholder="Ej. Pierna y glúteo" aria-label="Nombre del día">
        <div class="arm-dia-ejercicios">
          ${n === 0 ? `<p class="mr-nota">Este día todavía no tiene ejercicios.</p>` : ""}
          ${dia.ejercicios.map((e, j) => `
            <div class="arm-fila">
              ${gif(gifDe(e.ejercicioId, d.banco), "resumen-ej-gif", 46)}
              <div class="arm-fila-cuerpo">
                <span class="resumen-ej-nombre">${escapar(e.nombre)}</span>
                <span class="arm-campos">
                  <label>Series <input type="number" inputmode="numeric" min="1" max="10" value="${e.series}" data-arm-series="${j}"></label>
                  <label>Reps <input type="text" maxlength="20" value="${escapar(e.repeticiones)}" data-arm-reps="${j}"></label>
                </span>
              </div>
              <span class="arm-mover">
                <button type="button" data-arm-ex="subir:${i}:${j}" aria-label="Subir" ${puedeMover(dia.ejercicios, j, -1) ? "" : "disabled"}>↑</button>
                <button type="button" data-arm-ex="bajar:${i}:${j}" aria-label="Bajar" ${puedeMover(dia.ejercicios, j, 1) ? "" : "disabled"}>↓</button>
                <button type="button" data-arm-ex="cambiar:${i}:${j}" aria-label="Cambiar ${escapar(e.nombre)} por otro" title="Cambiar por otro">⇄</button>
                <button type="button" data-arm-ex="quitar:${i}:${j}" aria-label="Quitar ${escapar(e.nombre)}">✕</button>
              </span>
            </div>`).join("")}
        </div>
        ${borrador!.dias.length > 1 ? `<button type="button" class="boton-texto arm-quitar-dia" id="arm-quitar-dia">Quitar este día</button>` : ""}
        <button type="button" class="boton" id="arm-dia-ok">Listo</button>
      </div>
    </div>`;
}

/** El mensaje según por qué falló (`HttpsError` de la función, o sin internet). */
export function mensajeDeErrorArmar(e: unknown): string {
  const motivo = (e as { message?: unknown } | null)?.message;
  if (motivo === "rutina_vacia") return "Agrega al menos un ejercicio.";
  if (motivo === "ejercicio_fuera_del_banco") return "Uno de los ejercicios ya no está en el banco. Quítalo y vuelve a intentar.";
  if (motivo === "series_invalidas") return "Las series van de 1 a 10.";
  if (motivo === "repeticiones_invalidas") return "Escribe las repeticiones de cada ejercicio.";
  if (motivo === "nombre_invalido" || motivo === "nombre_dia_invalido") return "Los nombres pueden tener hasta 60 letras.";
  return "No se pudo guardar. Revisa tu conexión e inténtalo otra vez.";
}

export interface AccionesArmar {
  guardar: (envio: EnvioRutinaPropia) => Promise<{ nombre: string }>;
  /** Terminó (guardó o salió): Mi rutina vuelve a su vista, con el aviso si guardó. */
  alTerminar: (aviso: string | null) => void;
  banco: () => readonly EjercicioBanco[];
}

/** Se vuelve a colgar en cada repintado (`innerHTML` tira los anteriores). */
export function conectarArmar(repintar: () => void, a: AccionesArmar): void {
  const b = borrador;
  if (!b) return;
  const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
  const todos = (s: string) => document.querySelectorAll<HTMLElement>(s);

  // Los textos se guardan sin repintar: repintar a cada letra tiraría el teclado.
  $<HTMLInputElement>("#arm-nombre")?.addEventListener("input", (ev) => { b.nombre = (ev.target as HTMLInputElement).value; });
  $<HTMLInputElement>("#arm-reinicio")?.addEventListener("change", (ev) => { b.reinicio = (ev.target as HTMLInputElement).checked; });
  $("#arm-otro-dia")?.addEventListener("click", () => {
    if (b.dias.length >= MAX_DIAS) return;
    b.dias.push({ nombreDia: `Día ${b.dias.length + 1}`, ejercicios: [] });
    repintar();
  });
  todos("[data-arm-agregar]").forEach((x) => x.addEventListener("click", () => {
    hojaBanco = { dia: Number(x.dataset.armAgregar), grupo: null, busqueda: "", marcados: [] };
    repintar();
  }));
  todos("[data-arm-dia-subir]").forEach((x) => x.addEventListener("click", () => { const i = Number(x.dataset.armDiaSubir); moverDia(b, i, i - 1); repintar(); }));
  todos("[data-arm-dia-bajar]").forEach((x) => x.addEventListener("click", () => { const i = Number(x.dataset.armDiaBajar); moverDia(b, i, i + 1); repintar(); }));
  todos("[data-arm-ex]").forEach((x) => x.addEventListener("click", () => {
    const [accion, d, j] = (x.dataset.armEx ?? "").split(":");
    const dia = Number(d), idx = Number(j);
    if (accion === "subir") moverEjercicio(b, dia, idx, idx - 1);
    else if (accion === "bajar") moverEjercicio(b, dia, idx, idx + 1);
    else if (accion === "quitar") quitarEjercicio(b, dia, idx);
    else if (accion === "cambiar") hojaBanco = { dia, grupo: null, busqueda: "", marcados: [], cambiar: idx };
    repintar();
  }));
  todos("[data-arm-biserie]").forEach((x) => x.addEventListener("click", () => {
    hojaBanco = { dia: Number(x.dataset.armBiserie), grupo: null, busqueda: "", marcados: [], biserie: true };
    repintar();
  }));
  todos("[data-arm-editar]").forEach((x) => x.addEventListener("click", () => { editandoDia = Number(x.dataset.armEditar); repintar(); }));

  $("#arm-cerrar")?.addEventListener("click", () => {
    const vacio = b.dias.every((d) => d.ejercicios.length === 0);
    if (vacio && !b.editando) { cerrarArmado(); a.alTerminar(null); return; }
    confirmarSalir = true;
    repintar();
  });
  $("#arm-salir-no")?.addEventListener("click", () => { confirmarSalir = false; repintar(); });
  $("#arm-salir-si")?.addEventListener("click", () => { cerrarArmado(); a.alTerminar(null); });

  $("#arm-guardar")?.addEventListener("click", async () => {
    if (guardando) return;
    if (b.dias.every((d) => d.ejercicios.length === 0)) { error = "Agrega al menos un ejercicio."; repintar(); return; }
    guardando = true;
    error = null;
    repintar();
    try {
      const r = await a.guardar(envioDe(b));
      guardando = false;
      const editaba = b.editando;
      cerrarArmado();
      a.alTerminar(editaba ? "Listo, tu rutina quedó guardada." : `Listo, ahora sigues ${r.nombre || "tu rutina"}.`);
    } catch (e) {
      guardando = false;
      error = mensajeDeErrorArmar(e);
      repintar();
    }
  });

  // Tocar el velo fuera de una hoja la cierra.
  todos("[data-arm-velo]").forEach((v) => v.addEventListener("click", (ev) => {
    if (ev.target !== v) return;
    hojaBanco = null;
    editandoDia = null;
    confirmarSalir = false;
    repintar();
  }));

  // Hoja del banco. Buscar y marcar se hacen en el lugar, sin repintar: así no se pierde el
  // teclado ni lo que bajó en la lista.
  const h = hojaBanco;
  if (h) {
    $("#arm-banco-cerrar")?.addEventListener("click", () => { hojaBanco = null; repintar(); });
    $<HTMLInputElement>("#arm-buscar")?.addEventListener("input", (ev) => {
      h.busqueda = (ev.target as HTMLInputElement).value;
      for (const s of document.querySelectorAll<HTMLElement>(".arm-seccion")) {
        let alguno = false;
        for (const op of s.querySelectorAll<HTMLElement>("[data-buscar]")) {
          const si = coincide(op.dataset.buscar ?? "", h.busqueda);
          op.hidden = !si;
          alguno ||= si;
        }
        s.hidden = !alguno;
      }
    });
    todos("[data-arm-grupo]").forEach((x) => x.addEventListener("click", () => {
      h.grupo = x.dataset.armGrupo || null;
      repintar();
    }));
    const boton = $<HTMLButtonElement>("#arm-banco-agregar");
    const lugar = Number(boton?.dataset.lugar ?? MAX_EJERCICIOS_DIA);
    todos("[data-arm-elegir]").forEach((x) => x.addEventListener("click", () => {
      const id = x.dataset.armElegir!;
      if (h.cambiar !== undefined) {
        // Cambiar es de uno: elegir otro reemplaza la marca.
        h.marcados = h.marcados.includes(id) ? [] : [id];
        todos("[data-arm-elegir]").forEach((o) => { const m = h.marcados.includes(o.dataset.armElegir!); o.classList.toggle("marcada", m); o.setAttribute("aria-pressed", String(m)); });
        if (boton) { boton.disabled = h.marcados.length === 0; boton.textContent = textoAgregar(h.marcados.length, true); }
        return;
      }
      if (h.marcados.includes(id)) h.marcados = h.marcados.filter((m) => m !== id);
      else if (h.biserie && h.marcados.length >= 2) h.marcados = [h.marcados[0]!, id];
      else if (h.marcados.length < lugar) h.marcados.push(id);
      else return;
      const marcado = h.marcados.includes(id);
      x.classList.toggle("marcada", marcado);
      x.setAttribute("aria-pressed", String(marcado));
      if (boton) { boton.disabled = !habilitado(h); boton.textContent = textoAgregar(h.marcados.length, false, h.biserie === true); }
    }));
    boton?.addEventListener("click", () => {
      if (h.biserie) agregarBiserieAlDia(b, h.dia, h.marcados[0] ?? "", h.marcados[1] ?? "", a.banco());
      else if (h.cambiar !== undefined) cambiarEjercicio(b, h.dia, h.cambiar, h.marcados[0] ?? "", a.banco());
      else agregarAlDia(b, h.dia, h.marcados, a.banco());
      hojaBanco = null;
      repintar();
    });
  }

  // Editar día.
  const i = editandoDia;
  const dia = i === null ? null : b.dias[i];
  if (i !== null && dia) {
    const cerrar = () => { editandoDia = null; repintar(); };
    $("#arm-dia-listo")?.addEventListener("click", cerrar);
    $("#arm-dia-ok")?.addEventListener("click", cerrar);
    $<HTMLInputElement>("#arm-dia-nombre")?.addEventListener("input", (ev) => { dia.nombreDia = (ev.target as HTMLInputElement).value; });
    todos("[data-arm-series]").forEach((x) => x.addEventListener("input", () => {
      const n = Number((x as HTMLInputElement).value);
      const e = dia.ejercicios[Number(x.dataset.armSeries)];
      if (e && Number.isInteger(n) && n >= 1 && n <= 10) e.series = n;
    }));
    todos("[data-arm-reps]").forEach((x) => x.addEventListener("input", () => {
      const e = dia.ejercicios[Number(x.dataset.armReps)];
      if (e) e.repeticiones = (x as HTMLInputElement).value;
    }));
    $("#arm-quitar-dia")?.addEventListener("click", () => {
      if (b.dias.length <= 1) return;
      b.dias.splice(i, 1);
      editandoDia = null;
      repintar();
    });
  }
}
