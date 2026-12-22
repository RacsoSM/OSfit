import { alEmpezarPartida, alPuntos } from "./misionesEnJuego";
import { estaEnCola } from "../colaArcade";
import { aspectoDe } from "../aspectosArcade";
import { mejoraAlgo, NIVEL_MAXIMO, VUELO, ponerPremio, avanzar, nivelDeCuchillos, revivir, esJefe, lanzar, nuevaPartida, avisoCambio, type Partida } from "../hitIt";
import { BANCOS_JEFES, bancoDeNivel, jefeDe } from "../hitItJefes";
import { svgCuchillo } from "../hitItCuchillos";
import { TINTE_CHISPA, familiaDeBlanco, ponerSonido, prepararAudio, sonarChoque, sonarImpacto, sonarLanzamiento, sonarAparicion, sonarMundoNuevo, sonarRotura, sonidoActivo } from "../hitItSonido";
import { ALTO, ANCHO, BLANCOS, DURACION_AVISO_JEFE, DURACION_CARTEL_MUNDO, fondoDeNivel, pintarHitIt, puntoDeImpacto, type Chispa, type FondoNivel, type MarcaNivel } from "./hitItEscena";
import { crearVidas } from "./vidasJuego";
import { metaPremio, sortearPremioPartida, type TipoPremioPartida } from "../monedaPartida";
import { DURACION_ANIM_MONEDA, cobrarPremioPartida, pintarAnimacionPremio, pintarAvisoPremio } from "./monedaPartida";
import { abrirColeccion } from "./hitItColeccion";
import { mostrarPremiosCofre } from "./hitItPremios";
import { dibujoCofre, renglonesCofre, totalCofre } from "./tiendaArcade";
import type { PremioCofre } from "../acciones";
import { conPartida, htmlLista, type ApiJuego, type EnvioPartida, type RespuestaPartida, type TablaDiscos } from "./juegoDiscos";
import { rendimientoPausa, ajustarMarcoJuego, botonesEsquinaJuego, densidadJuego, medidaLienzo, pasoParejo, pintarSeguro, prepararMarcoJuego, registrarCuadro, reiniciarMedicion, salirDelJuego, vigilarMarcoJuego } from "./marcoJuego";

/**
 * La pantalla de Hit It (lógica en `../hitIt.ts`, dibujo en `hitItEscena.ts`), del Arcade. Como
 * los otros juegos: toda la pestaña es el juego, vive en su propio contenedor (`#hitit`) fuera
 * del repintado, y el nivel que se pasa se guarda por detrás (`guardarPartidaHitIt` y
 * `tablaHitIt` en functions). La puntuación es el nivel más alto: cada quien sigue desde el suyo.
 */

type Fase = "inicio" | "jugando" | "pausa" | "superado" | "choque";
type Guardado = "nada" | "error";

/** Cuánto se queda el aviso de nivel superado antes de pasar al siguiente (segundos). */
const PAUSA_SUPERADO = 1.25;
/** Si el jefe suelta un cofre, la pausa dura más para verlo. */
const PAUSA_COFRE = 2.1;
/** Lo más que espera el cofre a que el servidor diga si el cuchillo del jefe es nuevo. */
const ESPERA_COFRE = 1.8;
/** Lo que dura la pantalla de jefe descubierto (entrenador, 2026-12-11), si no la omite. */
const DURACION_DESCUBRE = 4;
/** Lo que dura la animación del cuchillo que suelta el jefe. */
const DURACION_CAIDA = 2.4;

let caja: HTMLElement | null = null;
let api: ApiJuego | null = null;
let fase: Fase = "inicio";
let partida: Partida = nuevaPartida(1);
let nivelActual = 1;
let inicioNivel = 0;
let duracionNivel = 0;
let desdeFase = 0;
let temblor = 0;
let reloj = 0;
let tNivel = 0;
/** Los cuchillos clavados en este intento: es la puntuación (se ve en la esquina). */
let aciertos = 0;
/** Los niveles que pasó en este intento y lo que tardó en ellos (sin las pausas). */
let nivelesPasados = 0;
let duracionIntento = 0;
/** Lo último que se mandó en este intento (cuchillos y niveles): no se repite. */
let enviado = { cuchillos: 0, nivel: 0 };
/** Se venció a un jefe con premio y su cofre sale en pantalla (segundos de pausa extra). */
let cofreEnPantalla = false;
/** El momento (`reloj`) en que arranca la animación del cofre: a la vez que cae el cuchillo del jefe. */
let cofreInicio: number | null = null;
/** Lo que traían los cofres que se abrieron al perder, o null si no se han abierto. */
let cofreAbierto: PremioCofre[] | null = null;
let abriendoCofre = false;
let errorCofre = false;
/** El cuchillo que suelta el jefe recién vencido (solo si es nuevo) y el momento en que empieza a caer. */
let cuchilloCae: { id: string; desde: number } | null = null;
/** La pantalla de jefe descubierto que está a la vista (al vencer por primera vez a un jefe). */
let descubierto: { desde: number } | null = null;
/** La pantalla de jefe descubierto que sale en cuanto termina la animación del cofre y del cuchillo. */
let descubrirPendiente: { jefe: string; nivel: number; vencidos?: string[]; desde: number; conCuchillo: boolean } | null = null;

/** Los cofres de jefe que tiene sin abrir (los manda el servidor con la tabla). */
function cofresPorAbrir(): PremioCofre[] { return tabla?.cofres ?? []; }
/** Su mejor marca antes de empezar este intento: para decir si la superó. */
let marcaPrevia = 0;
/** El momento (`reloj`) en que superó esa marca en este intento, o -1: el aviso de récord sale una sola vez. */
let recordRotoEn = -1;
/** Vidas extra para seguir al chocar (con la tienda del Arcade). */
const vidas = crearVidas(() => actualizar());
/** Las chispas leves de los impactos (se apagan solas en unos 0.4 s). */
let chispas: Chispa[] = [];
/** Moneda o vida extra del intento (si salió el sorteo): en qué nivel sale y la animación al llevársela. */
let premioTipo: TipoPremioPartida | null = null;
let premioNivel = 0;
let premioAnim: { x: number; y: number; desde: number } | null = null;
let premioListo = false;
let premioAvisoDesde = 0;
const COLORES_CHISPA = ["#fff3c4", "#ffe08a", "#ffffff"];

/** Al clavarse un cuchillo: unas pocas chispas pequeñas que salen del punto de choque. */
function sacarChispas(blanco: string): void {
  const { x, y } = puntoDeImpacto(partida.nivel.radio);
  const tinte = TINTE_CHISPA[familiaDeBlanco(blanco)];
  for (let i = 0; i < 8; i++) {
    const lado = i % 2 ? 1 : -1;
    chispas.push({ x: x + lado * (2 + Math.random() * 4), y: y - 1, vx: lado * (30 + Math.random() * 60), vy: -35 + Math.random() * 55, t: 0, vida: 0.3 + Math.random() * 0.22, r: 1.3 + Math.random() * 1.2, color: tinte && i % 3 === 0 ? tinte : COLORES_CHISPA[i % 3]! });
  }
  if (chispas.length > 60) chispas = chispas.slice(-60);
}
/** El fondo del mundo anterior, mientras dura el cambio al mundo nuevo (cada 10 niveles). */
let fondoAnterior: FondoNivel | null = null;
/** Un toque que llegó mientras el cuchillo nuevo aún no estaba listo. */
let pendiente = false;
/** Jefes vencidos que faltan por avisar al servidor (da su cuchillo la primera vez). */
const reclamos: { jefe: string; nivel: number }[] = [];
/** Los cuchillos que ganó en este intento, para decírselo al perder. */
let ganados: string[] = [];
/** De los ganados, los que ya se resolvieron (equipar o cancelar) en su pop-up. */
let resueltos: string[] = [];
let cuadro = 0;
let ultimo = 0;
let tabla: TablaDiscos | null = null;
let errorTabla = false;
/** La puntuación (cuchillos) más alta que el servidor ya confirmó: solo se manda lo que la supera. */
let mejorConfirmado = 0;
/** El nivel más alto que el servidor ya confirmó (los jefes se reclaman con él). */
let nivelConfirmado = 0;
/** La mejor marca de esta semana que el servidor ya confirmó: la tabla semanal cuenta aunque no supere el récord. */
let semanaConfirmada = 0;
let guardado: Guardado = "nada";
let hoja = false;
let nota = "";
let pendientes: EnvioPartida[] = [];
let enviando: Promise<void> = Promise.resolve();

const LLAVE_TABLA = "osfit:hitit-tabla";
function tablaGuardada(): TablaDiscos | null {
  try {
    const t = JSON.parse(globalThis.localStorage?.getItem(LLAVE_TABLA) ?? "null") as TablaDiscos | null;
    return t && Array.isArray(t.filas) && typeof t.tuMejor === "number" ? t : null;
  } catch { return null; }
}
function recordarTabla(t: TablaDiscos): void {
  try { globalThis.localStorage?.setItem(LLAVE_TABLA, JSON.stringify(t)); } catch { /* sin almacenamiento */ }
}

/** Los cuchillos de su mejor intento que se saben: los de la tabla (la del teléfono o la del servidor). */
function mejorMarca(): number { return Math.max(0, tabla?.tuMejor ?? 0); }

// ── HTML ─────────────────────────────────────────────────────────────────────

export function htmlHitIt(): string {
  return `
    <div class="jd-pantalla hi-pantalla" id="hi-pantalla">
      <canvas id="hi-canvas" aria-label="Hit It"></canvas>
      ${botonesEsquinaJuego("hi")}
      <button type="button" class="jd-esquina hi-sonido" id="hi-sonido" data-hi="sonido"></button>
      <div class="jd-capa" id="hi-capa"></div>
      <div class="jd-capa hi-popup" id="hi-popup" hidden></div>
      <div class="hi-descubre" id="hi-descubre" hidden></div>
      <div class="hi-coleccion" id="hi-coleccion" hidden></div>
      <section class="jd-hoja" id="hi-hoja" hidden aria-label="Marcador">
        <div class="jd-hoja-cabeza">
          <p class="jd-hoja-titulo">Marcador</p>
          <button type="button" class="jd-cerrar" data-hi="cerrar-hoja" aria-label="Cerrar">✕</button>
        </div>
        <p class="jd-hoja-tuyo" id="hi-tuyo"></p>
        <ol class="jd-lista" id="hi-lista"></ol>
        <button type="button" class="jd-boton" data-hi="jugar">Jugar</button>
      </section>
    </div>`;
}

/** "1 cuchillo" o "N cuchillos". */
function textoCuchillos(n: number): string { return n === 1 ? "1 cuchillo" : `${n} cuchillos`; }

export function htmlCapaHitIt(f: Fase, nivel: number, cuchillos: number, mejor: number, g: Guardado, vidasHtml = "", cofres = 0, abriendo = false, errorAbrir = false, conColeccion = false): string {
  if (f === "jugando" || f === "superado") return "";
  if (f === "pausa") {
    return `<div class="jd-capa-caja"><p class="jd-capa-titulo">Pausa</p>
      <button type="button" class="jd-boton" data-hi="seguir">Reanudar</button>
      <button type="button" class="jd-boton secundario" data-hi="salir">Salir al Arcade</button>
      ${rendimientoPausa()}</div>`;
  }
  if (f === "inicio") {
    return `
      <div class="jd-capa-caja">
        <p class="jd-capa-marca">OSFIT · Arcade</p>
        <p class="jd-capa-titulo">Hit It</p>
        <p class="jd-capa-texto">Toca para lanzar un cuchillo al blanco que gira. No toques los que ya están clavados. Cada 5 niveles hay un jefe con premio.</p>
        <p class="jd-capa-texto">${mejor > 0 ? `Tu mejor marca: ${textoCuchillos(mejor)}. Cada intento empieza en el nivel 1.` : "Cada cuchillo que claves suma un punto. Empiezas en el nivel 1."}</p>
        <button type="button" class="jd-boton" data-hi="jugar">${mejor > 0 ? "Jugar" : "Jugar"}</button>
        <button type="button" class="jd-boton secundario" data-hi="marcador">Ver marcador</button>
        ${conColeccion ? `<button type="button" class="jd-boton coleccion" data-hi="coleccion">Colección</button>` : ""}
      </div>`;
  }
  const nueva = g === "error"
    ? `<p class="jd-capa-nota error">No se pudo guardar tu avance. <button type="button" class="jd-enlace" data-hi="reintentar-guardar">Intentar de nuevo</button></p>`
    : "";
  return `
    <div class="jd-capa-caja fin">
      <p class="jd-capa-marca">¡Chocaron!</p>
      <p class="jd-capa-puntos">${cuchillos}</p>
      <p class="jd-capa-texto">${cuchillos === 1 ? "cuchillo clavado" : "cuchillos clavados"}, hasta el nivel ${nivel}. ${cuchillos > 0 && cuchillos > mejor ? "¡Nueva mejor marca!" : `Tu mejor marca: ${textoCuchillos(mejor)}.`}</p>
      ${nueva}
      ${cofres > 0 ? htmlCofresPorAbrir(cofres, abriendo, errorAbrir) : ""}
      ${vidasHtml}
      <button type="button" class="jd-boton" data-hi="jugar">Intentar otra vez</button>
      <button type="button" class="jd-boton secundario" data-hi="marcador">Ver marcador</button>
      ${conColeccion ? `<button type="button" class="jd-boton coleccion" data-hi="coleccion">Colección</button>` : ""}
    </div>`;
}

/** Los cofres de jefe que se ganaron: se abren aquí, al perder. */
export function htmlCofresPorAbrir(n: number, abriendo = false, error = false): string {
  return `<div class="hi-cofre-aviso">
    <span class="hi-cofre-mini">${dibujoCofre(false)}</span>
    <p class="jd-capa-texto">${n === 1 ? "Ganaste un cofre de jefe" : `Ganaste ${n} cofres de jefe`}.</p>
    ${error ? `<p class="jd-capa-nota error">No se pudo abrir. Intenta otra vez.</p>` : ""}
    <button type="button" class="jd-boton" data-hi="abrir-cofre"${abriendo ? " disabled" : ""}>${abriendo ? "Abriendo..." : n === 1 ? "Abrir cofre" : "Abrir cofres"}</button>
  </div>`;
}

/** Lo que salió del cofre: cada premio y el total, con el cofre abierto. */
export function htmlCofreAbierto(premios: readonly PremioCofre[]): string {
  const lista = renglonesCofre(premios).map((r) =>
    `<li><span>${escaparHtml(r.texto)}</span><b>${[r.monedas ? `+${r.monedas}` : "", r.vidas ? `+${r.vidas} ${r.vidas === 1 ? "vida" : "vidas"}` : "", r.extra ? escaparHtml(r.extra) : ""].filter(Boolean).join(" ")}</b></li>`).join("");
  const monedas = Array.from({ length: 12 }, (_, i) => `<i class="ar-cofre-moneda" style="--i:${i}"></i>`).join("");
  return `<div class="ar-cofre-fondo abierto" role="dialog" aria-modal="true" aria-label="Cofre de jefe">
    <div class="ar-cofre">
      <div class="ar-cofre-rayos" aria-hidden="true"></div>
      ${dibujoCofre(true)}${monedas}
      <h3>¡Cofre abierto!</h3>
      <ul class="ar-cofre-lista">${lista}</ul>
      <p class="ar-cofre-total">Total ${totalCofre(premios)}</p>
      <button type="button" class="jd-boton" data-hi="cofre-listo">¡Listo!</button>
    </div>
  </div>`;
}

/** El pop-up de un cuchillo ganado al vencer a un jefe por primera vez: se equipa o se deja para después. */
export function htmlPopupCuchillo(id: string, puedeEquipar = true, equipando = false): string {
  const f = aspectoDe(id);
  const nombre = escaparHtml(f?.nombre ?? "un cuchillo");
  return `<div class="hi-popup-caja">
    <div class="hi-ganado">
      <span class="hi-ganado-rayos" aria-hidden="true"></span>
      <p class="hi-ganado-titulo">¡Ganaste el cuchillo!</p>
      <span class="hi-ganado-cuchillo">${svgCuchillo(id)}</span>
      <p class="hi-ganado-texto">${nombre}</p>
      ${puedeEquipar
        ? `<button type="button" class="jd-boton hi-ganado-boton" data-hi="equipar" data-id="${escaparHtml(id)}"${equipando ? " disabled" : ""}>${equipando ? "Equipando..." : "Equipar"}</button>
      <button type="button" class="jd-boton secundario hi-ganado-boton" data-hi="cancelar-cuchillo" data-id="${escaparHtml(id)}"${equipando ? " disabled" : ""}>Cancelar</button>`
        : `<p class="hi-ganado-texto">Equípalo en la tienda.</p>
      <button type="button" class="jd-boton hi-ganado-boton" data-hi="cancelar-cuchillo" data-id="${escaparHtml(id)}">Entendido</button>`}
    </div>
  </div>`;
}

const escaparHtml = (t: string): string => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const ICONO_SONIDO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><path class="ond" d="M15.5 8.6a4.8 4.8 0 0 1 0 6.8M18 6a8.3 8.3 0 0 1 0 12"/></svg>`;
const ICONO_MUDO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><path class="ond" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;

function q<T extends HTMLElement>(s: string): T | null { return caja?.querySelector<T>(s) ?? null; }

function actualizar(): void {
  if (!caja) return;
  const capa = q("#hi-capa");
  if (capa) {
    const html = htmlCapaHitIt(fase, nivelActual, aciertos, marcaPrevia, guardado, vidas.html("hi"), cofresPorAbrir().length, abriendoCofre, errorCofre, !!api?.coleccion);
    if (capa.dataset.html !== html) { capa.innerHTML = html; capa.dataset.html = html; }
    capa.hidden = fase === "jugando" || fase === "superado" || hoja;
  }
  // Un pop-up por cuchillo ganado, uno tras otro, cuando ya terminó la partida.
  const pop = q("#hi-popup");
  if (pop) {
    const id = fase === "choque" && !hoja ? ganados.find((x) => !resueltos.includes(x)) : undefined;
    const verCofre = fase === "choque" && !hoja && cofreAbierto !== null;
    const html = verCofre ? htmlCofreAbierto(cofreAbierto!) : id ? htmlPopupCuchillo(id, !!api?.ponerCuchillo, equipando === id) : "";
    if (pop.dataset.html !== html) { pop.innerHTML = html; pop.dataset.html = html; }
    pop.hidden = !id && !verCofre;
  }
  const bs = q("#hi-sonido");
  if (bs) {
    const con = sonidoActivo();
    const html = con ? ICONO_SONIDO : ICONO_MUDO;
    if (bs.dataset.html !== html) { bs.innerHTML = html; bs.dataset.html = html; }
    bs.setAttribute("aria-label", con ? "Silenciar el sonido" : "Activar el sonido");
    bs.setAttribute("aria-pressed", String(!con));
  }
  q("#hi-pantalla")?.classList.toggle("en-juego", fase === "jugando" || fase === "superado");
  const h = q("#hi-hoja"); if (h) h.hidden = !hoja;
  const lista = q("#hi-lista");
  if (lista) {
    const html = htmlLista(tabla, errorTabla);
    if (lista.dataset.html !== html) { lista.innerHTML = html; lista.dataset.html = html; }
  }
  const tuyo = q("#hi-tuyo");
  if (tuyo) {
    const mio = tabla?.filas.find((f) => f.esTuyo);
    tuyo.textContent = mio ? `Vas en el lugar #${mio.puesto} con ${textoCuchillos(mio.puntos)}.` : tabla ? "Clava un cuchillo para entrar al marcador." : "";
  }
}

// ── Marcador y guardado ──────────────────────────────────────────────────────

async function cargarTabla(): Promise<void> {
  if (!api) return;
  try {
    const t = await api.tabla();
    tabla = t;
    mejorConfirmado = Math.max(mejorConfirmado, t.tuMejor);
    nivelConfirmado = Math.max(nivelConfirmado, t.tuNivel ?? 0);
    semanaConfirmada = Math.max(semanaConfirmada, t.semana?.tuMejor ?? 0);
    recordarTabla(tabla);
    errorTabla = false;
    if (fase === "inicio") nivelActual = 1;
  } catch { errorTabla = true; }
  actualizar();
}

/** Lo que dio el jefe, en una frase corta para la pantalla. */
export function textoPremioJefe(p: NonNullable<RespuestaPartida["premiosJefe"]>): string {
  const partes: string[] = [];
  if (p.vidas > 0) partes.push(p.vidas === 1 ? "1 vida extra" : `${p.vidas} vidas extra`);
  if (p.monedas > 0) partes.push(p.monedas === 1 ? "1 moneda" : `${p.monedas} monedas`);
  if (p.comodines > 0) partes.push(p.comodines === 1 ? "1 comodín" : `${p.comodines} comodines`);
  const cuchillos = p.cuchillos ?? [];
  if (cuchillos.length > 0) partes.push(cuchillos.length === 1 ? `el cuchillo ${aspectoDe(cuchillos[0])?.nombre ?? ""}`.trim() : `${cuchillos.length} cuchillos nuevos`);
  if (p.banners > 0) partes.push(p.banners === 1 ? "un banner" : `${p.banners} banners`);
  return partes.length ? `Premio en tu cofre: ${partes.join(" y ")}` : "";
}

/** Manda lo pendiente de uno en uno y en orden: cada nivel parte del que el servidor ya tiene. */
function enviar(envio: EnvioPartida): void {
  pendientes.push(envio);
  procesar();
}

function procesar(): void {
  enviando = enviando.then(async () => {
    while (pendientes.length > 0 && api) {
      const envio = pendientes[0]!;
      try {
        const r = await api.guardar(envio);
        pendientes.shift();
        mejorConfirmado = Math.max(mejorConfirmado, r.tabla.tuMejor);
        nivelConfirmado = Math.max(nivelConfirmado, r.tabla.tuNivel ?? 0);
        semanaConfirmada = Math.max(semanaConfirmada, r.tabla.semana?.tuMejor ?? 0);
        tabla = r.tabla;
        recordarTabla(tabla);
        errorTabla = false;
        guardado = "nada";
      } catch (e) {
        // Quedó guardada en el teléfono (`colaArcade.ts`): se manda sola con internet.
        if (estaEnCola(e)) { pendientes.shift(); guardado = "nada"; continue; }
        // Si el servidor dice que la partida no es válida, reintentarla no sirve: se descarta.
        if (String((e as { code?: unknown }).code ?? "").includes("invalid-argument")) { pendientes.shift(); continue; }
        guardado = "error";
        break;
      }
    }
    // Los jefes vencidos se avisan cuando ya quedó guardado el nivel.
    while (pendientes.length === 0 && reclamos.length > 0 && api?.jefeVencido) {
      const r0 = reclamos[0]!;
      try {
        const r = await api.jefeVencido(r0.jefe, r0.nivel);
        reclamos.shift();
        const nuevoCuchillo = r.nuevo && r.cuchillo && !ganados.includes(r.cuchillo) ? r.cuchillo : null;
        if (nuevoCuchillo) ganados.push(nuevoCuchillo);
        // El cuchillo cae junto con el cofre; la pantalla de jefe descubierto sale cuando termina esa animación.
        if (fase === "superado" && cofreEnPantalla && cofreInicio === null) cofreInicio = reloj;
        if (nuevoCuchillo && fase === "superado") cuchilloCae = { id: nuevoCuchillo, desde: reloj };
        if (r.nuevo && fase === "superado" && !descubierto) descubrirPendiente = { jefe: r0.jefe, nivel: r0.nivel, vencidos: r.vencidos, desde: reloj, conCuchillo: !!nuevoCuchillo };
      } catch (e) {
        // El reclamo quedó guardado en el teléfono: se manda solo con internet.
        if (estaEnCola(e)) { reclamos.shift(); continue; }
        break;
      }
    }
    actualizar();
  });
}

/** Pantalla de jefe descubierto: el jefe nuevo a color, y los demás de su banco en negro hasta que los venza. */
function mostrarDescubierto(jefeId: string, nivel: number, vencidos?: string[]): boolean {
  const cont = q("#hi-descubre");
  const jefe = jefeDe(jefeId);
  if (!cont || !jefe) return false;
  const banco = BANCOS_JEFES[bancoDeNivel(nivel)]!;
  const conocidos = new Set([...(vencidos ?? []), jefeId]);
  const total = banco.length, hechos = banco.filter((x) => conocidos.has(x.id)).length;
  // Los colores del mundo en que se está: el mismo fondo que tiene ese mundo en los niveles normales.
  const fondo = fondoDeNivel(nivel);
  cont.style.setProperty("--hd-a", fondo.fondo[0]); cont.style.setProperty("--hd-b", fondo.fondo[1]); cont.style.setProperty("--hd-acento", fondo.acento);
  cont.innerHTML = `
    <div class="hi-desc-rayos"></div>
    <p class="hi-desc-titulo">JEFE DESCUBIERTO</p>
    <p class="hi-desc-mundo">Jefes del mundo ${bancoDeNivel(nivel) + 1} <span class="hi-desc-chip">${hechos} / ${total}</span></p>
    <canvas class="hi-desc-grande" width="380" height="380"></canvas>
    <p class="hi-desc-nombre">${jefe.nombre}</p>
    <p class="hi-desc-nivel">Nivel ${nivel}</p>
    <div class="hi-desc-fila"></div>
    <button type="button" class="jd-boton hi-desc-omitir" data-hi="omitir-descubre">Omitir</button>`;
  const dibujar = (c: HTMLCanvasElement, id: string, radio: number): void => {
    const x = c.getContext("2d"); const f = BLANCOS[id];
    if (!x || !f) return;
    x.translate(c.width / 2, c.height / 2); f(x, radio, 0.5);
  };
  dibujar(cont.querySelector<HTMLCanvasElement>(".hi-desc-grande")!, jefeId, 140);
  const fila = cont.querySelector<HTMLElement>(".hi-desc-fila")!;
  banco.forEach((x, i) => {
    const c = document.createElement("canvas"); c.width = 80; c.height = 80;
    c.className = "hi-desc-mini" + (x.id === jefeId ? " nuevo" : conocidos.has(x.id) ? "" : " oculto");
    c.style.animationDelay = `${0.5 + i * 0.07}s`;
    dibujar(c, x.id, 34);
    fila.appendChild(c);
  });
  cont.hidden = false;
  descubierto = { desde: reloj };
  navigator.vibrate?.([30, 40, 30]);
  sonarMundoNuevo();
  return true;
}

function cerrarDescubierto(): void {
  descubierto = null;
  const cont = q("#hi-descubre"); if (cont) { cont.hidden = true; cont.innerHTML = ""; }
}

/** El cuchillo que se está equipando (el botón dice "Equipando..." mientras el servidor responde). */
let equipando = "";

async function abrirCofres(): Promise<void> {
  if (!api?.abrirCofreJefe || abriendoCofre) return;
  abriendoCofre = true; errorCofre = false;
  actualizar();
  try {
    cofreAbierto = await api.abrirCofreJefe();
    if (tabla) { tabla = { ...tabla, cofres: [] }; recordarTabla(tabla); }
    navigator.vibrate?.([20, 40, 20]);
    // Al abrirse el cofre, enseguida va cada premio con su celebración (monedas, vida, comodín, banner).
    const abierto = cofreAbierto;
    setTimeout(() => mostrarPremiosCofre(abierto, api?.nombre ?? ""), 1100);
  } catch { errorCofre = true; }
  abriendoCofre = false;
  actualizar();
}

async function equipar(id: string): Promise<void> {
  if (!api?.ponerCuchillo || resueltos.includes(id) || equipando) return;
  equipando = id;
  actualizar();
  try {
    await api.ponerCuchillo(id);
    navigator.vibrate?.(20);
  } catch { nota = "No se pudo equipar. Inténtalo en la tienda."; }
  equipando = "";
  resueltos.push(id);
  actualizar();
}

/**
 * Manda el intento hasta ahora (cuchillos clavados y niveles pasados) si mejora lo que el servidor
 * tiene. Cada envío trae todo el intento: el servidor se queda con lo mejor.
 */
function guardarIntento(): void {
  if (!api) return;
  const mejora = mejoraAlgo({ cuchillos: aciertos, nivel: nivelesPasados }, { mejor: mejorConfirmado, nivel: nivelConfirmado, semana: semanaConfirmada });
  if (!mejora || (aciertos === enviado.cuchillos && nivelesPasados === enviado.nivel)) return;
  enviado = { cuchillos: aciertos, nivel: nivelesPasados };
  if (tabla) {
    const local = conPartida(tabla, aciertos, api.nombre, vidas.estado.usadas);
    tabla = { ...local.tabla, tuNivel: Math.max(tabla.tuNivel ?? 0, nivelesPasados), ...(tabla.cofres ? { cofres: tabla.cofres } : {}) };
    recordarTabla(tabla);
  }
  const duracionMs = Math.round(duracionIntento + duracionNivel);
  enviar({ puntos: aciertos, apilados: aciertos, nivel: nivelesPasados, duracionMs, revividas: vidas.estado.usadas });
}

function terminarNivel(): void {
  const nivel = partida.nivel.n;
  duracionNivel = performance.now() - inicioNivel;
  nivelesPasados = nivel;
  guardarIntento();
  duracionIntento += duracionNivel;
  // Un jefe vencido se avisa siempre (también si el nivel ya estaba pasado): su cuchillo se gana la primera vez.
  if (partida.nivel.jefeId && api) { reclamos.push({ jefe: partida.nivel.jefeId, nivel }); procesar(); }
  alPuntos("hitIt", aciertos, mejorConfirmado > 0 ? mejorConfirmado : undefined);
}

/** Al chocar acaba el intento: también cuentan los cuchillos que sí se clavaron en el nivel donde chocó. */
function terminarIntento(): void {
  duracionNivel = performance.now() - inicioNivel;
  guardarIntento();
  alPuntos("hitIt", aciertos, mejorConfirmado > 0 ? mejorConfirmado : undefined);
}

// ── Juego ────────────────────────────────────────────────────────────────────

/** Los jefes que ya salieron en este intento: no se repiten (el 5 y el 10 comparten banco). */
let jefesVistos: string[] = [];

/** Un jefe al azar del banco del nivel, sin repetir los que ya salieron en este intento. */
function elegirJefe(n: number): number {
  const banco = BANCOS_JEFES[bancoDeNivel(n)]!;
  const libres = banco.map((j, i) => i).filter((i) => !jefesVistos.includes(banco[i]!.id));
  const opciones = libres.length > 0 ? libres : banco.map((_, i) => i);
  return opciones[Math.floor(Math.random() * opciones.length)]!;
}

function empezarNivel(n: number): void {
  nivelActual = n;
  descubierto = null; descubrirPendiente = null; const dd = q("#hi-descubre"); if (dd) dd.hidden = true;
  cofreEnPantalla = false; cofreInicio = null;
  cuchilloCae = null;
  // En un nivel de jefe sale uno al azar del banco.
  partida = nuevaPartida(n, esJefe(n) ? elegirJefe(n) : undefined);
  if (partida.nivel.jefeId) jefesVistos.push(partida.nivel.jefeId);
  if (premioTipo && !premioListo && n === premioNivel) ponerPremio(partida, premioTipo);
  fase = "jugando";
  desdeFase = 0;
  temblor = 0;
  tNivel = 0;
  pendiente = false;
  nota = "";
  inicioNivel = performance.now();
  if (partida.nivel.jefe) navigator.vibrate?.([30, 50, 30]);
  sonarAparicion(!!partida.nivel.jefe);
  // Cada 10 niveles cambia el mundo: barrido del fondo nuevo y cartel con su nombre.
  fondoAnterior = n > 1 && fondoDeNivel(n) !== fondoDeNivel(n - 1) ? fondoDeNivel(n - 1) : null;
  if (fondoAnterior) sonarMundoNuevo();
  duracionNivel = 0;
}

function jugar(): void {
  hoja = false;
  guardado = pendientes.length > 0 ? "error" : "nada";
  // Si aún quedan niveles sin confirmar, se reintentan antes de seguir.
  if (pendientes.length > 0) procesar();
  alEmpezarPartida("hitIt");
  vidas.nuevaPartida();
  aciertos = 0; nivelesPasados = 0; duracionIntento = 0; enviado = { cuchillos: 0, nivel: 0 }; marcaPrevia = mejorMarca(); recordRotoEn = -1; cofreAbierto = null; cofreEnPantalla = false; cofreInicio = null; errorCofre = false; cuchilloCae = null; descubierto = null; descubrirPendiente = null;
  ganados = [];
  chispas = [];
  resueltos = [];
  jefesVistos = [];
  // Moneda o vida extra del arcade (mismas probabilidades y topes por día que los demás juegos):
  // sale pegada al borde del blanco en uno de los primeros 20 niveles que no sea de jefe.
  premioTipo = sortearPremioPartida();
  premioNivel = 0; premioAnim = null; premioListo = false; premioAvisoDesde = reloj;
  if (premioTipo) { premioNivel = metaPremio("discos"); if (esJefe(premioNivel)) premioNivel -= 1; }
  empezarNivel(1);
  actualizar();
}

function tocar(): void {
  if (fase !== "jugando") return;
  if (partida.nivel.jefe && tNivel < DURACION_AVISO_JEFE) return;
  // Si el cuchillo aún no vuelve a la mano, el toque se guarda y sale en cuanto esté listo.
  if (lanzar(partida)) sonarLanzamiento(VUELO);
  else pendiente = partida.estado === "jugando" && partida.porLanzar > 0;
}

/**
 * Tras vencer a un jefe se espera (unos segundos como mucho) a que el servidor diga si su cuchillo
 * es nuevo, y mientras cae no se pasa al siguiente nivel.
 */
function esperaCuchillo(): boolean {
  if (descubierto || descubrirPendiente) return true;
  if (cuchilloCae) return reloj - cuchilloCae.desde < DURACION_CAIDA;
  return !!api && !!partida.nivel.jefeId && (reclamos.length > 0 || pendientes.length > 0) && desdeFase < 4;
}

function ciclo(ahora: number): void {
  registrarCuadro(ahora);
  const dt = pasoParejo(ahora, ultimo, 0.04);
  ultimo = ahora;
  reloj += dt;
  desdeFase += dt;
  tNivel += dt;
  if (fase === "jugando") {
    if (pendiente && lanzar(partida)) { pendiente = false; sonarLanzamiento(VUELO); }
    const ev = avanzar(partida, dt);
    if (ev === "clavado" || ev === "superado") { aciertos++; if (marcaPrevia > 0 && aciertos > marcaPrevia && recordRotoEn < 0) recordRotoEn = reloj; temblor = 0.2; navigator.vibrate?.(15); sonarImpacto(partida.nivel.blanco); sacarChispas(partida.nivel.blanco); }
    if (partida.premio?.recogido && !premioListo && premioTipo) {
      premioListo = true;
      const ang = partida.premio.ang + partida.rot, rr = partida.nivel.radio + 11;
      premioAnim = { x: 90 + Math.cos(ang) * rr, y: 188 + Math.sin(ang) * rr, desde: reloj };
      cobrarPremioPartida(premioTipo, vidas);
      navigator.vibrate?.([20, 40, 20]);
    }
    if (ev === "choque") {
      sonarChoque();
      vidas.alMorir();
      fase = "choque"; desdeFase = 0; temblor = 0.35;
      terminarIntento();
      navigator.vibrate?.(45);
      actualizar();
    }
    if (ev === "superado") {
      sonarRotura(partida.nivel.blanco);
      fase = "superado"; desdeFase = 0;
      navigator.vibrate?.(30);
      // Un jefe que da premio por primera vez suelta su cofre (se abre al perder).
      cofreEnPantalla = !!api && !!partida.nivel.jefe && partida.nivel.n > nivelConfirmado;
      // El cofre y el cuchillo del jefe salen en el mismo instante: el cofre espera a que el servidor conteste (o un tope corto).
      cofreInicio = cofreEnPantalla && api?.jefeVencido ? null : reloj;
      terminarNivel();
      actualizar();
    }
  } else if (fase === "superado" && descubrirPendiente && reloj - descubrirPendiente.desde >= (descubrirPendiente.conCuchillo ? DURACION_CAIDA : 1.2)) {
    const d = descubrirPendiente; descubrirPendiente = null;
    mostrarDescubierto(d.jefe, d.nivel, d.vencidos);
  } else if (fase === "superado" && descubierto && reloj - descubierto.desde >= DURACION_DESCUBRE) {
    cerrarDescubierto();
  } else if (fase === "superado" && cofreEnPantalla && cofreInicio === null && desdeFase >= ESPERA_COFRE) {
    cofreInicio = reloj;
  } else if (fase === "superado" && (cofreEnPantalla ? cofreInicio !== null && reloj - cofreInicio >= PAUSA_COFRE : desdeFase >= PAUSA_SUPERADO) && !esperaCuchillo()) {
    empezarNivel(Math.min(NIVEL_MAXIMO, partida.nivel.n + (partida.nivel.n >= NIVEL_MAXIMO ? 0 : 1)));
    actualizar();
  } else if (fase === "inicio") {
    // En la portada el blanco gira solo, sin lanzar.
    partida.rot += 0.8 * dt;
  }
  temblor = Math.max(0, temblor - dt);
  for (const q of chispas) q.t += dt;
  if (chispas.length > 0 && chispas.every((q) => q.t >= q.vida)) chispas = [];
  cuadro = requestAnimationFrame(ciclo);
  pintarSeguro(dibujar);
}

function arrancar(): void {
  cancelAnimationFrame(cuadro);
  reiniciarMedicion();
  ultimo = performance.now();
  cuadro = requestAnimationFrame(ciclo);
}

/** En qué nivel se quedaron las demás personas del marcador (por sus cuchillos), y tú con tu mejor marca. */
function marcasDelMarcador(): MarcaNivel[] {
  const lista: MarcaNivel[] = (tabla?.filas ?? []).filter((f) => !f.esTuyo && f.puntos > 0).map((f) => ({ nivel: nivelDeCuchillos(f.puntos), nombre: f.nombre }));
  // Tu marca es la de antes de este intento: no se mueve contigo mientras la superas.
  const mio = marcaPrevia > 0 || fase === "inicio" ? marcaPrevia : 0;
  if (mio > 0 && aciertos <= mio) lista.push({ nivel: nivelDeCuchillos(mio), nombre: "", tuyo: true });
  return lista;
}

function dibujar(): void {
  const canvas = q<HTMLCanvasElement>("#hi-canvas");
  if (!canvas) return;
  const { w: W, h: H } = medidaLienzo(canvas);
  if (W === 0 || H === 0) return;
  const dpr = densidadJuego();
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const c = canvas.getContext("2d");
  if (!c) return;
  const e = Math.min(W / ANCHO, H / ALTO);
  c.setTransform(dpr * e, 0, 0, dpr * e, dpr * (W - ANCHO * e) / 2, dpr * (H - ALTO * e) / 2);
  pintarHitIt(c, partida, {
    k: fase === "superado" || fase === "choque" ? desdeFase : 0,
    temblor,
    mejor: mejorMarca(),
    aviso: partida.nivel.jefe ? tNivel : 99,
    reloj,
    nota,
    chispas,
    aciertos,
    marcas: marcasDelMarcador(),
    tNivel,
    cofre: cofreEnPantalla && cofreInicio !== null,
    kCofre: cofreInicio !== null ? reloj - cofreInicio : 0,
    cuchilloCae: cuchilloCae ? { id: cuchilloCae.id, t: reloj - cuchilloCae.desde } : undefined,
    recordRoto: recordRotoEn >= 0 ? reloj - recordRotoEn : undefined,
    alerta: fase === "jugando" && partida.porLanzar > 0 ? avisoCambio(partida.nivel, partida.t) : 0,
    tPremio: reloj,
    transicion: fondoAnterior && fase !== "inicio" && tNivel < DURACION_CARTEL_MUNDO ? { desde: fondoAnterior, k: tNivel, mundo: bancoDeNivel(nivelActual) + 1 } : undefined,
  });
  pintarPremioEncima(c);
}

/** Aviso al empezar el intento (como en los demás juegos) y animación al llevárselo, encima de la escena. */
function pintarPremioEncima(c: CanvasRenderingContext2D): void {
  // Esos dibujos están pensados para pantallas más anchas: se achican para que los textos quepan.
  const z = 0.6;
  c.save(); c.scale(z, z);
  if (premioTipo && !premioListo && fase !== "inicio") pintarAvisoPremio(c, ANCHO / z, ALTO / z, reloj - premioAvisoDesde, premioTipo, 60 / z);
  if (premioAnim && premioTipo) {
    const k = (reloj - premioAnim.desde) / DURACION_ANIM_MONEDA;
    if (k < 1) pintarAnimacionPremio(c, premioAnim.x / z, premioAnim.y / z, 11, k, premioTipo, ANCHO / z, ALTO / z);
  }
  c.restore();
}

function ajustarMarco(): void { ajustarMarcoJuego(q("#hi-pantalla")); }

/** Muestra u oculta el juego. La primera vez arma su DOM; al salir a media partida la pausa. */
export function mostrarHitIt(contenedor: HTMLElement, visible: boolean, conexion: ApiJuego): void {
  const estaba = !contenedor.hidden;
  if (estaba === visible && caja) return;
  contenedor.hidden = !visible;
  if (!visible) {
    if (fase === "jugando") { fase = "pausa"; duracionNivel = performance.now() - inicioNivel; }
    cancelAnimationFrame(cuadro);
    actualizar();
    return;
  }
  vidas.conectar(conexion.vidas);
  if (caja !== contenedor) {
    caja = contenedor;
    api = conexion;
    contenedor.innerHTML = htmlHitIt();
    conectar(contenedor);
    tabla = tabla ?? tablaGuardada();
    nivelActual = 1;
    partida = nuevaPartida(1);
  }
  prepararMarcoJuego(ajustarMarco);
  actualizar();
  arrancar();
  void cargarTabla();
}

/** El récord de cada quien que guarda el teléfono: el Arcade lo usa para su tarjeta. */
export function tablaHitItGuardada(): TablaDiscos | null { return tabla ?? tablaGuardada(); }

function conectar(c: HTMLElement): void {
  prepararAudio();
  const pantalla = c.querySelector<HTMLElement>("#hi-pantalla");
  pantalla?.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("button, .jd-hoja")) return;
    if (fase !== "jugando") return;
    e.preventDefault();
    tocar();
  });
  c.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-hi]");
    if (!b) return;
    const que = b.dataset.hi;
    if (que === "jugar" && !vidas.estado.ocupado) jugar();
    if (que === "usar-vida" || que === "comprar-vida") {
      void vidas.usar(que === "comprar-vida", () => {
        if (fase !== "choque") return;
        revivir(partida);
        duracionNivel = performance.now() - inicioNivel;
        fase = "pausa"; actualizar();
      });
    }
    if (que === "seguir") { fase = "jugando"; inicioNivel = performance.now() - duracionNivel; actualizar(); }
    if (que === "pausar" && fase === "jugando") { fase = "pausa"; duracionNivel = performance.now() - inicioNivel; actualizar(); }
    if (que === "coleccion") {
      const cont = q("#hi-coleccion");
      if (cont && api?.coleccion && api.ponerCuchillo) abrirColeccion(cont, api.coleccion, api.ponerCuchillo, () => actualizar());
      return;
    }
    if (que === "omitir-descubre") { cerrarDescubierto(); actualizar(); return; }
    if (que === "sonido") { ponerSonido(!sonidoActivo()); actualizar(); }
    if (que === "salir") salirDelJuego();
    if (que === "equipar" && b.dataset.id) void equipar(b.dataset.id);
    if (que === "cancelar-cuchillo" && b.dataset.id) { resueltos.push(b.dataset.id); actualizar(); }
    if (que === "abrir-cofre") void abrirCofres();
    if (que === "cofre-listo") { cofreAbierto = null; actualizar(); }
    if (que === "reintentar-guardar") { guardado = "nada"; procesar(); actualizar(); }
    if (que === "marcador") { hoja = true; actualizar(); void cargarTabla(); }
    if (que === "cerrar-hoja") { hoja = false; actualizar(); }
  });
  document.addEventListener("keydown", (e) => {
    if (c.hidden || fase !== "jugando" || (e.key !== " " && e.key !== "Enter" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    tocar();
  });
  vigilarMarcoJuego(() => { if (!c.hidden) ajustarMarco(); });
}

export { pintarVistaPreviaHitIt } from "./hitItEscena";
