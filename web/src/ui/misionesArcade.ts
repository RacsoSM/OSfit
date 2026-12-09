/**
 * Misiones del Arcade (entrenador, 2026-12-08; reglas en `functions/src/misionesArcade.ts`): una
 * pantalla completa como Robos, con 2 misiones de hoy y 5 de la semana (3 del Arcade y 2 del
 * entrenamiento), su avance y "Reclamar".
 * Lo que cuenta y lo que paga lo decide el servidor (`misMisiones`, `reclamarMision`).
 */
import type { MisMisiones, MisionVista, PremioMision } from "../acciones";
import { escapar } from "./tarjetaDia";
import { mostrarAnimacionMonedas } from "./animacionMonedas";
import { CORAZON, MONEDA } from "../semanaArcade";

export interface ApiMisiones {
  cargar: () => Promise<MisMisiones>;
  reclamar: (id: string) => Promise<{ premio: PremioMision }>;
  /** Tras reclamar: recargar la cartera del Arcade (monedas y vidas). */
  alReclamar?: () => void;
  /** Para pintar el puntito del botón cuando cambian. */
  repintarArcade?: () => void;
}

let datos: MisMisiones | null = null;
let abierto = false;
let ahoraPrueba: Date | null = null;
let reclamando: string | null = null;
let aviso: string | null = null;
let api: ApiMisiones | null = null;
/** Cuándo llegaron y si una partida o un robo las movió desde entonces (para el puntito). */
let cargadasEn = 0;
let viejas = false;
/** Pasado esto, al volver al Arcade se vuelven a pedir (renovación de medianoche, 8 h de líder…). */
const RECARGAR_TRAS_MS = 60_000;

/** Una partida o un robo movió alguna misión: al volver al Arcade se piden otra vez. */
export function misionesDesactualizadas(): void { viejas = true; }

/** Para las pruebas: abre la pantalla con esos datos (null la cierra). */
export function _ponerMisiones(d: MisMisiones | null, ahora: Date | null = null): void {
  datos = d; abierto = !!d; ahoraPrueba = ahora; reclamando = null; aviso = null; cargadasEn = 0; viejas = false;
}

export function etiquetaPremio(p: PremioMision): string {
  if (p.vidas > 0) return p.vidas === 1 ? "1 vida extra" : `${p.vidas} vidas extra`;
  return p.monedas === 1 ? "1 moneda" : `${p.monedas} monedas`;
}

function faltaPara(iso: string): string {
  const ms = Date.parse(iso) - (ahoraPrueba ?? new Date()).getTime();
  if (!(ms > 0)) return "un momento";
  const h = Math.floor(ms / 3_600_000), min = Math.floor((ms % 3_600_000) / 60_000);
  if (h >= 24) { const d = Math.floor(h / 24); return d === 1 ? "1 día" : `${d} días`; }
  return h > 0 ? `${h} h ${min} min` : `${min} min`;
}

/** El premio con su dibujo (entrenador, 2026-12-08): la moneda o el corazón de la vida, y cuántas. */
function htmlPremio(p: PremioMision): string {
  const vida = p.vidas > 0;
  return `<span class="ms-premio" aria-label="${escapar(etiquetaPremio(p))}">${vida ? CORAZON : MONEDA}<b>${vida ? p.vidas : p.monedas}</b></span>`;
}

/** "1er lugar 8 horas": cuánto falta si vas primero (se actualiza con la pantalla abierta). */
function htmlCuenta(m: MisionVista): string {
  if (m.id !== "lider8h" || m.cumplida || m.completaEn === undefined) return "";
  return m.completaEn
    ? `<p class="ms-cuenta">Te faltan ${faltaPara(m.completaEn)} si nadie te supera</p>`
    : `<p class="ms-cuenta">Todavía no vas en 1er lugar en ningún juego esta semana</p>`;
}

/** Minutos como "1 h 35 min", "5 h" o "40 min" (las horas de entrenamiento de la semana). */
export const horasYMinutos = (min: number): string => {
  const h = Math.floor(min / 60), m = min % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
};

/** El avance como se lee: en horas la de entrenar, en número las demás. */
const cuenta = (m: MisionVista): string =>
  m.id === "horasSemana" ? `${horasYMinutos(m.avance)} / ${horasYMinutos(m.meta)}` : `${m.avance}/${m.meta}`;

function htmlMision(m: MisionVista): string {
  const pct = Math.round((Math.min(m.avance, m.meta) / Math.max(1, m.meta)) * 100);
  const estado = m.reclamada ? " reclamada" : m.cumplida ? " cumplida" : "";
  const accion = m.reclamada ? `<span class="ms-reclamada">Reclamada</span>`
    : m.cumplida ? `<button type="button" class="ar-tienda-accion comprar ms-reclamar" data-misiones="reclamar" data-id="${escapar(m.id)}"${reclamando ? " disabled" : ""}>${reclamando === m.id ? "…" : "Reclamar"}</button>`
      : "";
  return `<div class="ms-mision${estado}">
      <div class="ms-fila"><b>${escapar(m.texto)}</b>${htmlPremio(m.premio)}</div>
      ${htmlCuenta(m)}
      <div class="ms-avance"><span class="ms-barra" style="--avance:${pct}%"></span><small>${cuenta(m)}</small>${accion}</div>
    </div>`;
}

export function htmlMisiones(): string {
  if (!abierto) return "";
  const cuerpo = !datos ? `<p class="ar-tienda-nota">Cargando…</p>` : `
      <h3 class="ms-titulo">HOY <small>se renuevan en ${faltaPara(datos.renuevaDia)}</small></h3>
      ${datos.hoy.map(htmlMision).join("")}
      <h3 class="ms-titulo">ESTA SEMANA <small>se renuevan en ${faltaPara(datos.renuevaSemana)}</small></h3>
      ${datos.semana.map(htmlMision).join("")}`;
  return `
    <section class="ar-tienda quieta" role="dialog" aria-modal="true" aria-label="Misiones">
      <div class="ar-tienda-marco">
        <header class="ar-tienda-cabeza">
          <button type="button" class="jd-esquina ar-tienda-cerrar" data-misiones="cerrar" aria-label="Regresar al Arcade"><svg class="trazo" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <h2 class="ar-tienda-titulo ms-titulo-grande">Misiones</h2>
          <span></span>
        </header>
        ${aviso ? `<p class="ar-tienda-aviso">${escapar(aviso)}</p>` : ""}
        <div class="ar-tienda-lista ms-lista">${cuerpo}</div>
      </div>
    </section>`;
}

export const ICONO_MISIONES = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 15.6 6.6 18.5l1.2-6L3.3 8.3l6.1-.7z"/></svg>`;

/** El botón de la barra del Arcade, arriba de TIENDA; con puntito si hay algo por reclamar. */
export function botonMisiones(porReclamar: number): string {
  return `<button type="button" class="ar-barra-boton ar-misiones-boton${porReclamar > 0 ? " con-premio" : ""}" data-misiones-abrir aria-label="Misiones">${ICONO_MISIONES}<small>MISIONES</small></button>`;
}

/** Las últimas misiones que llegaron (para avisar a mitad de la partida, `misionesEnJuego.ts`). */
export const datosMisiones = (): MisMisiones | null => datos;

/** Lo que hay por reclamar (para el puntito), según lo último que llegó. */
export const porReclamar = (): number => datos?.porReclamar ?? 0;

function nodo(): HTMLElement {
  let n = document.querySelector<HTMLElement>("#misiones");
  if (!n) {
    n = document.createElement("div");
    n.id = "misiones";
    document.body.appendChild(n);
    n.addEventListener("click", (ev) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>("[data-misiones]");
      if (!el) return;
      if (el.dataset.misiones === "cerrar") { abierto = false; pintar(); api?.repintarArcade?.(); return; }
      if (el.dataset.misiones === "reclamar" && el.dataset.id) void reclamar(el.dataset.id);
    });
  }
  return n;
}

function pintar(): void {
  const n = nodo();
  const lista = n.querySelector<HTMLElement>(".ar-tienda-lista");
  const scroll = lista?.scrollTop ?? 0;
  n.innerHTML = htmlMisiones();
  const nueva = n.querySelector<HTMLElement>(".ar-tienda-lista");
  if (nueva) nueva.scrollTop = scroll;
}

function cargar(): void {
  viejas = false; cargadasEn = Date.now();
  api?.cargar().then((d) => { datos = d; if (abierto) pintar(); api?.repintarArcade?.(); }, () => { aviso = abierto ? "No se pudieron cargar las misiones." : null; if (abierto) pintar(); });
}

const MENSAJES: Record<string, string> = {
  ya_reclamada: "Esa ya la reclamaste.",
  no_cumplida: "Todavía no está cumplida.",
  no_vigente: "Esa misión ya se renovó.",
};

async function reclamar(id: string): Promise<void> {
  if (!api || reclamando) return;
  const m = [...(datos?.hoy ?? []), ...(datos?.semana ?? [])].find((x) => x.id === id);
  reclamando = id; aviso = null; pintar();
  try {
    const r = await api.reclamar(id);
    const vida = r.premio.vidas > 0;
    mostrarAnimacionMonedas({
      tipo: "recibiste", monedas: vida ? r.premio.vidas : r.premio.monedas, nombre: "",
      titulo: "¡Misión cumplida!", sub: `${m ? `${m.texto} · ` : ""}Ganaste ${etiquetaPremio(r.premio)}`,
    });
    api.alReclamar?.();
  } catch (e) {
    aviso = MENSAJES[(e as { message?: string })?.message ?? ""] ?? "No se pudo. Revisa tu conexión e inténtalo otra vez.";
  } finally {
    reclamando = null;
    cargar();
    pintar();
  }
}

/** Al entrar al Arcade: trae las misiones para el puntito, sin abrir la pantalla. */
export function precargarMisiones(a: ApiMisiones): void {
  api = a;
  if (!cargadasEn || viejas || Date.now() - cargadasEn > RECARGAR_TRAS_MS) cargar();
}

/** Con la pantalla abierta, la cuenta de las 8 h se pone al día cada 30 s. */
let reloj: ReturnType<typeof setInterval> | null = null;

export function abrirMisiones(a: ApiMisiones): void {
  api = a;
  abierto = true; aviso = null;
  cargar();
  pintar();
  if (!reloj) reloj = setInterval(() => {
    if (!abierto) { if (reloj) clearInterval(reloj); reloj = null; return; }
    if ([...(datos?.semana ?? [])].some((x) => x.id === "lider8h" && x.completaEn)) pintar();
  }, 30_000);
}
