import { alEmpezarPartida, alPuntos } from "./misionesEnJuego";
import {
  ANCHO, ETAPAS, METROS_NEBULOSA, METROS_POR_PISO, RADIO, UNIDADES_POR_METRO, avanzar, metros, nivelMostrado, nuevoSalto, type Cajon, type Salto, revivir,
} from "../boxJump";
import { conPartida, htmlLista, type ApiJuego, type EnvioPartida, type TablaDiscos } from "./juegoDiscos";
import { ruido } from "./gimnasioFondo";
import { escapar } from "./tarjetaDia";
import { crearVidas } from "./vidasJuego";
import { ajustarMarcoJuego, pintarSeguro, prepararMarcoJuego, vigilarMarcoJuego, densidadJuego, medidaLienzo, registrarCuadro, reiniciarMedicion, botonesEsquinaJuego, salirDelJuego } from "./marcoJuego";
import { marcasDe, pintarEtiqueta, pintarLinea } from "./marcasRecords";
import { metaPremio, sortearPremioPartida, type TipoPremioPartida } from "../monedaPartida";
import { DURACION_ANIM_MONEDA, DURACION_AVISO_MONEDA, cobrarPremioPartida, pintarAnimacionPremio, pintarAvisoPremio, pintarPremioBrillante } from "./monedaPartida";
import { aspectoActual } from "./aspectosJuego";

/**
 * La pantalla de Box Jump (lógica en `../boxJump.ts`), del Arcade. Como los otros juegos: toda la
 * pestaña es el juego, vive en su propio contenedor (`#boxjump`) fuera del repintado, el
 * resultado y el récord salen al instante, guardar va por detrás, y tiene sus Records
 * (`guardarPartidaBoxJump` y `tablaBoxJump` en functions).
 *
 * Se sube el edificio OSFIT: cada piso es una zona del gimnasio (las de Kettlebell Bird), con su
 * pared, sus ventanales (la ciudad se ve cada vez más abajo) y su decoración; una losa con su
 * nombre marca cada piso. La clienta es un círculo con su inicial que rebota sobre cajones.
 */

type Estado = "inicio" | "jugando" | "pausa" | "fin";
type Guardado = "nada" | "error";

interface Particula { x: number; h: number; vx: number; vh: number; vida: number; color: string; r: number }
interface Pedazo { cajon: Cajon; lado: -1 | 1; dx: number; dh: number; vh: number; giro: number }

let caja: HTMLElement | null = null;
let api: ApiJuego | null = null;
/** Vidas extra para seguir la partida al morir (`vidasJuego.ts`). */
const vidas = crearVidas(() => actualizar());
let estado: Estado = "inicio";
let salto: Salto = nuevoSalto(180);
let inicio = 0;
let duracion = 0;
let objetivo: number | null = null;
/**
 * Se mueve con el deslizar del dedo, no hacia donde se toca (entrenador, 2026-11-25: "que
 * reaccione a los swipes que hago, no que me siga el dedo en cuanto toco un lugar"): tocar no la
 * mueve; deslizar la mueve lo mismo que el dedo (un poco más), y puede cruzar la orilla.
 */
let dedoX: number | null = null;
const SENSIBILIDAD = 1.3;
let teclas = 0;
let particulas: Particula[] = [];
let pedazos: Pedazo[] = [];
/** Aplastado al rebotar (1 = redondo). */
let aplaste = 1;
let sacudida = 0;
let destello = 0;
let cuadro = 0;
let ultimo = 0;
let reloj = 0;
let pisoVisto = 1;
let tabla: TablaDiscos | null = null;
let errorTabla = false;
let guardado: Guardado = "nada";
let record = false;
let hoja = false;
let idPartida = 0;
let pendientes: { envio: EnvioPartida; id: number }[] = [];
let porConfirmar = 0;

// Solo en desarrollo (Vite lo quita del build): deja leer la partida para grabar demos.
if (import.meta.env?.DEV) (globalThis as { __boxJump?: () => { salto: Salto; estado: Estado; apuntar: (x: number | null) => void } }).__boxJump = () => ({ salto, estado, apuntar: (x) => { objetivo = x; } });

const LLAVE_TABLA = "osfit:boxjump-tabla";
function tablaGuardada(): TablaDiscos | null {
  try {
    const t = JSON.parse(globalThis.localStorage?.getItem(LLAVE_TABLA) ?? "null") as TablaDiscos | null;
    return t && Array.isArray(t.filas) && typeof t.tuMejor === "number" ? t : null;
  } catch { return null; }
}
function recordarTabla(t: TablaDiscos): void {
  try { globalThis.localStorage?.setItem(LLAVE_TABLA, JSON.stringify(t)); } catch { /* sin almacenamiento */ }
}

// ── HTML ─────────────────────────────────────────────────────────────────────

export function htmlBoxJump(): string {
  return `
    <div class="jd-pantalla bj-pantalla" id="bj-pantalla">
      <canvas id="bj-canvas" aria-label="Jumper"></canvas>
      ${botonesEsquinaJuego("bj")}
      <div class="jd-hud" aria-live="polite">
        <p class="jd-hud-puntos" id="bj-puntos">0 m</p>
        <p class="jd-hud-record">Récord <b id="bj-record">—</b></p>
      </div>
      <p class="jd-hud-nivel jd-nivel-abajo" id="bj-piso"></p>
      <div class="jd-capa" id="bj-capa"></div>
      <section class="jd-hoja" id="bj-hoja" hidden aria-label="Marcador">
        <div class="jd-hoja-cabeza">
          <p class="jd-hoja-titulo">Marcador</p>
          <button type="button" class="jd-cerrar" data-bj="cerrar-hoja" aria-label="Cerrar">✕</button>
        </div>
        <p class="jd-hoja-tuyo" id="bj-tuyo"></p>
        <ol class="jd-lista" id="bj-lista"></ol>
        <button type="button" class="jd-boton" data-bj="jugar">Jugar</button>
      </section>
    </div>`;
}

export function htmlCapaBoxJump(e: Estado, puntos: number, g: Guardado, nuevoRecord: boolean, pisoAlcanzado = 1, seguir = ""): string {
  if (e === "jugando") return "";
  if (e === "pausa") {
    return `<div class="jd-capa-caja"><p class="jd-capa-titulo">Pausa</p>
      <button type="button" class="jd-boton" data-bj="seguir">Reanudar</button>
      <button type="button" class="jd-boton secundario" data-bj="salir">Salir al Arcade</button></div>`;
  }
  if (e === "inicio") {
    return `
      <div class="jd-capa-caja">
        <p class="jd-capa-marca">OSFIT · Arcade</p>
        <p class="jd-capa-titulo">Jumper</p>
        <p class="jd-capa-texto">Desliza a los lados para moverte y sube lo más alto que puedas. Cada metro es un punto.</p>
        <button type="button" class="jd-boton" data-bj="jugar">Jugar</button>
        <button type="button" class="jd-boton secundario" data-bj="marcador">Ver marcador</button>
      </div>`;
  }
  const nota = g === "error"
    ? `<p class="jd-capa-nota error">No se pudo guardar tu puntuación. <button type="button" class="jd-enlace" data-bj="reintentar-guardar">Intentar de nuevo</button></p>`
    : "";
  return `
    <div class="jd-capa-caja fin">
      ${nuevoRecord ? `<p class="jd-capa-record">¡Nuevo récord!</p>` : `<p class="jd-capa-marca">¡Te caíste!</p>`}
      <p class="jd-capa-puntos">${puntos} m</p>
      <p class="jd-capa-texto">${puntos === 1 ? "metro subido" : "metros subidos"} · Nivel ${pisoAlcanzado}, ${escapar(ETAPAS[pisoAlcanzado - 1] ?? "")}</p>
      ${nota}
      ${seguir}
      <button type="button" class="jd-boton${seguir ? " secundario" : ""}" data-bj="jugar">Reintentar</button>
      <button type="button" class="jd-boton secundario" data-bj="marcador">Ver marcador</button>
    </div>`;
}

function q<T extends HTMLElement>(s: string): T | null { return caja?.querySelector<T>(s) ?? null; }

/** Cambia el texto solo si es otro: escribirlo igual también cuenta como cambio para Safari. */
function ponerTexto(el: HTMLElement | null, texto: string): void {
  if (el && el.textContent !== texto) el.textContent = texto;
}

/** La lista del marcador ya pintada, para no volver a armarla mientras la tabla sea la misma. */
let listaPintada: { tabla: TablaDiscos | null; error: boolean } | null = null;

function actualizar(): void {
  if (!caja) return;
  const m = metros(salto);
  // Misiones (2026-12-08): el aviso sale en el momento en que llegas a los puntos.
  if (estado === "jugando") alPuntos("boxJump", m, tabla ? tabla.tuMejor : undefined);
  const puntos = q("#bj-puntos");
  const texto = `${m} m`;
  if (puntos && puntos.textContent !== texto) {
    puntos.textContent = texto;
    if (m % 10 === 0 && m > 0) { puntos.classList.remove("pop"); void puntos.offsetWidth; puntos.classList.add("pop"); }
  }
  // Se llama en cada cuadro de la partida (entrenador, 2026-12-10: "un leve retraso en algunos
  // iPhone"): lo demás solo se toca si cambió, y la capa (escondida mientras se juega) no se arma.
  ponerTexto(q("#bj-record"), tabla && tabla.tuMejor > 0 ? `${tabla.tuMejor} m` : "—");
  ponerTexto(q("#bj-piso"), `Nivel ${pisoVisto} · ${ETAPAS[pisoVisto - 1]}`);
  const pantalla = q("#bj-pantalla");
  if (pantalla && pantalla.classList.contains("en-juego") !== (estado === "jugando")) pantalla.classList.toggle("en-juego", estado === "jugando");
  const capa = q("#bj-capa");
  if (capa) {
    if (estado !== "jugando") {
      const html = htmlCapaBoxJump(estado, m, guardado, record, nivelMostrado(m), vidas.html("bj"));
      if (capa.dataset.html !== html) { capa.innerHTML = html; capa.dataset.html = html; }
    }
    const oculta = estado === "jugando" || hoja;
    if (capa.hidden !== oculta) capa.hidden = oculta;
  }
  const h = q("#bj-hoja"); if (h && h.hidden !== !hoja) h.hidden = !hoja;
  const lista = q("#bj-lista");
  if (lista && (!listaPintada || listaPintada.tabla !== tabla || listaPintada.error !== errorTabla || !lista.dataset.html)) {
    // Solo si cambió la tabla: rehacer la lista (ni siquiera armar su texto) en cada cuadro costaba.
    const html = htmlLista(tabla, errorTabla);
    if (lista.dataset.html !== html) { lista.innerHTML = html; lista.dataset.html = html; }
    listaPintada = { tabla, error: errorTabla };
    const mio = tabla?.filas.find((f) => f.esTuyo);
    ponerTexto(q("#bj-tuyo"), mio ? `Vas en el lugar #${mio.puesto} con ${mio.puntos} m.` : tabla ? "Juega una partida para entrar al marcador." : "");
  }
}

// ── Marcador (igual que los otros juegos: al instante, guardar por detrás) ────

async function cargarTabla(): Promise<void> {
  if (!api) return;
  try {
    const t = await api.tabla();
    tabla = porConfirmar > t.tuMejor ? conPartida(t, porConfirmar, api.nombre).tabla : t;
    recordarTabla(tabla);
    errorTabla = false;
  } catch { errorTabla = true; }
  actualizar();
}

let premioTipo: TipoPremioPartida | null = null;
let monedaMetaPuntos: number | null = null;
let monedaCajon: Cajon | null = null;

/**
 * El cajón donde va el premio: el primero firme a la altura de la meta (en los primeros 150
 * puntos) o más arriba. Al empezar puede estar ya en pantalla, y se ve desde el inicio; después
 * solo uno que todavía no se ve, para que entre por arriba y no aparezca de la nada.
 */
function cajonDelPremio(soloFueraDeVista: boolean): Cajon | null {
  if (monedaMetaPuntos === null) return null;
  const metaH = monedaMetaPuntos * UNIDADES_POR_METRO;
  const techo = salto.camara + salto.vistaAlto;
  return salto.cajones.find((cj) => !cj.roto && cj.ancho > 0 && cj.tipo !== "espuma" && cj.h >= metaH && (!soloFueraDeVista || cj.h > techo)) ?? null;
}
let monedaRecogida = false;
let monedaAnim = 0;
let monedaAnimPos: { x: number; h: number } | null = null;
let monedaTiempo = 0;
let monedaPausa = 0;

function terminarPartida(): void {
  vidas.alMorir();
  idPartida++;
  const m = metros(salto);
  if (m === 0 || !api) return;
  const envio: EnvioPartida = {
    puntos: m,
    apilados: m,
    duracionMs: Math.round(duracion),
    revividas: vidas.estado.usadas,
  };
  porConfirmar = Math.max(porConfirmar, m);
  if (tabla) {
    const local = conPartida(tabla, m, api.nombre, vidas.estado.usadas);
    tabla = local.tabla;
    record = local.record;
    recordarTabla(tabla);
  }
  actualizar();
  void enviar(envio, idPartida, 1);
}

async function enviar(envio: EnvioPartida, id: number, intento: number): Promise<void> {
  if (!api) return;
  try {
    const r = await api.guardar(envio);
    if (r.tabla.tuMejor >= porConfirmar) porConfirmar = 0;
    tabla = porConfirmar > r.tabla.tuMejor ? conPartida(r.tabla, porConfirmar, api.nombre).tabla : r.tabla;
    recordarTabla(tabla);
    errorTabla = false;
    if (id === idPartida) { record = record || r.record; guardado = "nada"; }
    if (pendientes.length > 0) reenviarPendientes();
  } catch {
    if (intento < 2) { setTimeout(() => void enviar(envio, id, intento + 1), 2500); return; }
    pendientes.push({ envio, id });
    if (id === idPartida) guardado = "error";
  }
  actualizar();
}

function reenviarPendientes(): void {
  const todas = pendientes;
  pendientes = [];
  if (todas.some((p) => p.id === idPartida)) guardado = "nada";
  for (const p of todas) void enviar(p.envio, p.id, 2);
  actualizar();
}

// ── Juego ────────────────────────────────────────────────────────────────────

function vistaAlto(): number {
  const c = q<HTMLCanvasElement>("#bj-canvas");
  return c && c.clientWidth > 0 ? (c.clientHeight / c.clientWidth) * ANCHO : 180;
}

/** Lo de la pantalla al seguir con una vida: sin sacudida, y el récord se vuelve a medir al morir. */
function alRevivir(): void { sacudida = 0; record = false; destello = 0; objetivo = null; dedoX = null; }

function jugar(): void {
  vidas.nuevaPartida();
  salto = nuevoSalto(vistaAlto());
  particulas = []; pedazos = []; sacudida = 0; destello = 0; aplaste = 1;
  pisoVisto = 1;
  objetivo = null; dedoX = null;
  guardado = "nada"; record = false; hoja = false;
  premioTipo = sortearPremioPartida();
  // Misiones: las de jugar partidas avisan unos segundos después de empezar.
  alEmpezarPartida("boxJump");
  monedaMetaPuntos = premioTipo ? metaPremio("jumper") : null;
  monedaCajon = cajonDelPremio(false);
  monedaRecogida = false;
  monedaAnim = 0;
  monedaAnimPos = null;
  monedaTiempo = 0;
  monedaPausa = 0;
  estado = "jugando";
  inicio = performance.now();
  duracion = 0;
  actualizar();
}

function polvo(x: number, h: number, color: string, n: number, fuerza: number): void {
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (0.1 + Math.random() * 0.8);
    particulas.push({ x, h, vx: Math.cos(a) * fuerza * (Math.random() < 0.5 ? -1 : 1), vh: Math.sin(a) * fuerza * 0.6, vida: 0.5 + Math.random() * 0.3, color, r: 0.8 + Math.random() * 1.2 });
  }
}

function ciclo(ahora: number): void {
  registrarCuadro(ahora);
  const dt = Math.min(0.04, (ahora - ultimo) / 1000);
  ultimo = ahora;
  reloj += dt;
  if (estado === "jugando" && monedaPausa > 0) {
    monedaPausa = Math.max(0, monedaPausa - dt);
    monedaAnim = Math.max(0, monedaAnim - dt);
  } else if (estado === "jugando") {
    const apunta = teclas !== 0 ? salto.x + teclas * 30 : objetivo;
    const xAntes = salto.x;
    const ev = avanzar(salto, dt, apunta);
    // Si cruzó la orilla, la meta del deslizar cruza con ella.
    if (objetivo !== null && Math.abs(salto.x - xAntes) > ANCHO / 2) objetivo += salto.x - xAntes;
    if (ev === "rebote" || ev === "trampolin" || ev === "dorado" || ev === "espuma") {
      const resorteo = ev === "trampolin" || ev === "dorado";
      aplaste = resorteo ? 0.55 : 0.72;
      polvo(salto.x, salto.h, "rgba(230, 220, 200, 0.7)", resorteo ? 14 : 6, resorteo ? 40 : 22);
      // El dorado (entrenador, 2026-12-08): chispas doradas y destello. Sin letreros al rebotar
      // en un resorte (entrenador, 2026-12-09: nada de "¡SÚPER SALTO!").
      if (ev === "dorado") {
        polvo(salto.x, salto.h, "rgba(255, 214, 92, 0.95)", 26, 70);
        destello = 1;
        navigator.vibrate?.([30, 40, 60]);
      }
      if (resorteo) {
        const resorte = salto.cajones.find((cj) => cj.trampolin && Math.abs(cj.h - salto.h) < 0.01);
        if (resorte) resortesUsados.set(resorte, reloj);
      }
      if (ev === "trampolin") navigator.vibrate?.(20);
      // La espuma que se acaba de romper, también si tenía resorte (ahí el evento es el del resorte).
      const c = salto.cajones.find((x) => x.roto && x.ancho > 0 && Math.abs(x.h - salto.h) < 1);
      if (c) {
        pedazos.push({ cajon: { ...c }, lado: -1, dx: 0, dh: 0, vh: 10, giro: 0 }, { cajon: { ...c }, lado: 1, dx: 0, dh: 0, vh: 10, giro: 0 });
        c.ancho = 0;
        polvo(salto.x, salto.h, "rgba(255, 120, 140, 0.8)", 10, 30);
      }
    }
    const p = nivelMostrado(metros(salto));
    monedaTiempo += dt;
    if (!monedaRecogida && monedaMetaPuntos !== null) {
      if (!monedaCajon) monedaCajon = cajonDelPremio(true);
      if (monedaCajon) {
        const mx = monedaCajon.x + monedaCajon.ancho / 2;
        const mh = monedaCajon.h + 4.5;
        if (Math.hypot(salto.x - mx, salto.h - mh) < RADIO + 4.8 && premioTipo) {
          monedaRecogida = true;
          monedaAnim = DURACION_ANIM_MONEDA;
          monedaPausa = DURACION_ANIM_MONEDA;
          monedaAnimPos = { x: mx, h: mh };
          cobrarPremioPartida(premioTipo, vidas);
        }
      }
    }
    if (monedaAnim > 0) monedaAnim = Math.max(0, monedaAnim - dt);
    if (p > pisoVisto) {
      pisoVisto = p;
      // Discreto, como en Kettlebell Bird: sin letrero en medio; brilla la línea del nivel abajo.
      actualizar();
      const pis = q("#bj-piso");
      if (pis) { pis.classList.remove("sube"); void pis.offsetWidth; pis.classList.add("sube"); }
      navigator.vibrate?.(25);
    }
    if (ev === "fin") {
      duracion = performance.now() - inicio;
      estado = "fin";
      sacudida = 0.8;
      navigator.vibrate?.([40, 30, 60]);
      actualizar();
      terminarPartida();
    } else actualizar();
  } else if (estado === "inicio") {
    // En la portada rebota sola sobre su primer cajón.
    avanzar(salto, dt, ANCHO / 2);
    salto.camara = -20;
  }
  aplaste += (1 - aplaste) * Math.min(1, dt * 9);
  for (const pt of particulas) { pt.vida -= dt; pt.x += pt.vx * dt; pt.h += pt.vh * dt; pt.vh -= 80 * dt; }
  particulas = particulas.filter((pt) => pt.vida > 0);
  for (const pz of pedazos) { pz.dx += pz.lado * 16 * dt; pz.vh -= 160 * dt; pz.dh += pz.vh * dt; pz.giro += pz.lado * 2.5 * dt; }
  pedazos = pedazos.filter((pz) => pz.cajon.h + pz.dh > salto.camara - 30);
  sacudida = Math.max(0, sacudida - dt * 2.5);
  destello = Math.max(0, destello - dt * 4);
  cuadro = requestAnimationFrame(ciclo);
  pintarSeguro(() => dibujar(dt));
}

function arrancar(): void {
  cancelAnimationFrame(cuadro);
  reiniciarMedicion();
  ultimo = performance.now();
  cuadro = requestAnimationFrame(ciclo);
}

// ── Dibujo ───────────────────────────────────────────────────────────────────

const mod = (a: number, b: number) => ((a % b) + b) % b;

function redondeado(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + rr, y); c.arcTo(x + w, y, x + w, y + h, rr); c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr); c.arcTo(x, y, x + w, y, rr); c.closePath();
}

/**
 * El viaje (entrenador, 2026-11-25): minimalista, colores planos. El cielo cambia poco a poco
 * con la altura: de la Tierra al cielo, la estratósfera, el espacio, la Luna, Marte, Júpiter y
 * la galaxia. Cada etapa tiene su color de arriba y de abajo; entre una y otra se mezclan.
 */
const CIELOS: readonly [string, string][] = [
  ["#3b2a6b", "#ff9e6b"], // Tierra: atardecer (entrenador, 2026-11-25)
  ["#24194f", "#c95f86"], // Cielo: anocheciendo
  ["#111439", "#55407f"], // Estratósfera
  ["#070b26", "#152056"], // Espacio
  ["#05061a", "#10132f"], // Luna
  ["#140812", "#341319"], // Marte
  ["#0c0915", "#2a1d14"], // Júpiter
  ["#08041a", "#2a0b3c"], // Galaxia
  ["#06202a", "#5a2a6e"], // Nebulosa (entrenador, 2026-12-09): azul petróleo arriba, morado rosado abajo
];

const GALAXIA = 7;
const NEBULOSA = 8;

function mezclarColor(a: string, b: string, f: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(((pa >> s) & 255) * (1 - f) + ((pb >> s) & 255) * f);
  return `rgb(${m(16)}, ${m(8)}, ${m(0)})`;
}

/** En qué etapa va la cámara (0…8, con fracción): cambia en los últimos metros de cada nivel. */
export function etapaDe(cam: number): number {
  const porNivel = METROS_POR_PISO * UNIDADES_POR_METRO;
  const h = Math.max(0, cam + 60);
  // La Galaxia dura hasta los 400 m; la Nebulosa entra en los últimos 14 m (el mismo 35 % de 40 m).
  const nebulosa = METROS_NEBULOSA * UNIDADES_POR_METRO, mezcla = porNivel * 0.35;
  if (h >= nebulosa) return NEBULOSA;
  if (h >= nebulosa - mezcla) return GALAXIA + (h - (nebulosa - mezcla)) / mezcla;
  const n = h / porNivel;
  const i = Math.floor(n), f = n - i;
  // El cambio de color ocurre en el último 35 % de cada nivel.
  return Math.min(GALAXIA, i + Math.max(0, (f - 0.65) / 0.35));
}

// ── Lo del fondo, pintado una vez (entrenador, 2026-12-10: "en algunos iPhone tiene un leve retraso") ──

/**
 * Lo del fondo que no cambia de forma (el suelo con su pasto y la ciudad, el sol, los astros, las
 * nubes de la Nebulosa) se pinta una sola vez en un lienzo aparte y en cada cuadro solo se copia.
 * Antes se rehacía 60 veces por segundo (cientos de briznas, degradados radiales) y era, por
 * mucho, lo que más tardaba cada cuadro. La clave lleva el tamaño y la densidad: si cambian, se
 * vuelve a pintar.
 */
const dibujosFondo = new Map<string, HTMLCanvasElement>();

function dibujoFondo(clave: string, w: number, h: number, dpr: number, pintar: (k: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const llave = `${clave}|${w.toFixed(1)}|${h.toFixed(1)}|${dpr}`;
  let lienzo = dibujosFondo.get(llave);
  if (!lienzo) {
    // Al cambiar de tamaño o de densidad quedan los viejos: no se dejan crecer.
    if (dibujosFondo.size > 40) dibujosFondo.clear();
    lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.ceil(w * dpr));
    lienzo.height = Math.max(1, Math.ceil(h * dpr));
    const k = lienzo.getContext("2d");
    if (k) { k.scale(dpr, dpr); pintar(k); }
    dibujosFondo.set(llave, lienzo);
  }
  return lienzo;
}

/** Una nube de gas de la Nebulosa: un degradado radial chico que se estira (no se nota: es difuso). */
function nubeDeGas(col: string): HTMLCanvasElement {
  return dibujoFondo(`gas${col}`, 128, 128, 1, (k) => {
    const g = k.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${col}, 1)`); g.addColorStop(1, `rgba(${col}, 0)`);
    k.fillStyle = g; k.fillRect(0, 0, 128, 128);
  });
}

/** Cuántos tonos de brillo tienen las estrellas: se pintan juntas las del mismo tono. */
const TONOS_ESTRELLA = 20;

const estrellas: { x: number; y: number; r: number; fase: number }[] = [];

/** Las estrellas fugaces del fondo: cada pocos segundos cruza una, en diagonal, con su estela. */
const fugaces: { x: number; y: number; vx: number; vy: number; vida: number }[] = [];
let proximaFugaz = 1;
let relojFugaz = 0;

function pintarFugaces(c: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const dt = Math.max(0, Math.min(0.05, t - relojFugaz));
  relojFugaz = t;
  proximaFugaz -= dt;
  if (proximaFugaz <= 0) {
    proximaFugaz = 1.4 + Math.random() * 2.6;
    const dir = Math.random() < 0.5 ? -1 : 1;
    const v = (0.9 + Math.random() * 0.6) * W;
    fugaces.push({ x: W * (0.15 + Math.random() * 0.7), y: H * (0.05 + Math.random() * 0.4), vx: dir * v, vy: v * 0.45, vida: 0.7 });
  }
  for (let k = fugaces.length - 1; k >= 0; k--) {
    const f = fugaces[k]!;
    f.x += f.vx * dt; f.y += f.vy * dt; f.vida -= dt;
    if (f.vida <= 0) { fugaces.splice(k, 1); continue; }
    const a = Math.min(1, f.vida * 3);
    const cola = 0.13;
    const g = c.createLinearGradient(f.x, f.y, f.x - f.vx * cola, f.y - f.vy * cola);
    g.addColorStop(0, `rgba(255, 255, 255, ${0.95 * a})`); g.addColorStop(1, "rgba(255, 255, 255, 0)");
    c.strokeStyle = g; c.lineWidth = 2; c.lineCap = "round";
    c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * cola, f.y - f.vy * cola); c.stroke();
    c.lineCap = "butt";
    c.fillStyle = `rgba(255, 255, 255, ${a})`; c.beginPath(); c.arc(f.x, f.y, 1.6, 0, Math.PI * 2); c.fill();
  }
}

function pintarViaje(c: CanvasRenderingContext2D, W: number, H: number, e: number, cam: number, t: number, dpr = 1): void {
  const etapa = etapaDe(cam);
  const i = Math.floor(etapa), f = etapa - i;
  const j = Math.min(CIELOS.length - 1, i + 1);
  const arriba = mezclarColor(CIELOS[i]![0], CIELOS[j]![0], f);
  const abajo = mezclarColor(CIELOS[i]![1], CIELOS[j]![1], f);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, arriba); g.addColorStop(1, abajo);
  c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);

  // La Nebulosa (entrenador, 2026-12-09): nubes de gas turquesa y rosa, grandes y difusas, que se
  // mecen despacio y pasan con la cámara. Detrás de las estrellas.
  const gas = Math.max(0, Math.min(1, etapa - GALAXIA));
  if (gas > 0) {
    const nubes = [[0.2, 0.1, 0.7, "80, 230, 220", 0.4], [0.8, 0.35, 0.6, "255, 110, 190", 0.36], [0.35, 0.62, 0.8, "255, 110, 190", 0.3], [0.75, 0.88, 0.55, "80, 230, 220", 0.36]] as const;
    nubes.forEach(([nx, ny, nr, col, al], k) => {
      const r = nr * W;
      const x = nx * W + Math.sin(t * 0.25 + k * 1.7) * 0.08 * W;
      const y = mod(ny * (H + 2 * r) + cam * 0.05 * e, H + 2 * r) - r;
      c.globalAlpha = al * gas;
      c.drawImage(nubeDeGas(col), x - r, y - r, r * 2, r * 2);
    });
    c.globalAlpha = 1;
  }

  // Estrellas: tenues desde el atardecer, cada vez más al subir.
  const brilloEstrellas = Math.min(1, 0.35 + Math.max(0, etapa - 1) * 0.4);
  if (brilloEstrellas > 0) {
    if (estrellas.length === 0) for (let k = 0; k < 90; k++) estrellas.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.4, fase: Math.random() * 6 });
    // Agrupadas por tono: unas cuantas figuras en vez de 90 (cada una con su color armado).
    const porTono: number[][] = Array.from({ length: TONOS_ESTRELLA }, () => []);
    estrellas.forEach((s, k) => {
      const y = mod(s.y * H + cam * 0.06 * e, H);
      // En la Tierra solo en lo alto del cielo: abajo todavía hay luz del sol.
      const luz = etapa < 1.5 ? Math.max(0, 1 - (y / H) * 1.4) : 1;
      if (luz <= 0) return;
      const a = luz * brilloEstrellas * (0.45 + 0.4 * Math.sin(t * 2 + s.fase));
      if (a > 0) porTono[Math.min(TONOS_ESTRELLA - 1, Math.floor(a * TONOS_ESTRELLA))]!.push(k, y);
    });
    c.fillStyle = "#fff";
    porTono.forEach((lista, tono) => {
      if (lista.length === 0) return;
      c.globalAlpha = (tono + 0.5) / TONOS_ESTRELLA;
      c.beginPath();
      for (let n = 0; n < lista.length; n += 2) {
        const s = estrellas[lista[n]!]!, y = lista[n + 1]!;
        c.moveTo(s.x * W + s.r, y); c.arc(s.x * W, y, s.r, 0, Math.PI * 2);
      }
      c.fill();
    });
    c.globalAlpha = 1;
  }
  pintarFugaces(c, W, H, t);

  const porNivel = METROS_POR_PISO * UNIDADES_POR_METRO;
  // El sol del atardecer: grande, naranja y bajo; se va quedando abajo al subir.
  if (etapa < 2.2) {
    const sy = H * 0.86 + cam * 0.09 * e, sr = 16 * e;
    if (sy - sr * 3 < H) {
      const m = sr * 3.2;
      const sol = dibujoFondo("sol", m * 2, m * 2, dpr, (k) => {
        const halo = k.createRadialGradient(m, m, sr * 0.6, m, m, m);
        halo.addColorStop(0, "rgba(255, 170, 90, 0.55)"); halo.addColorStop(1, "rgba(255, 120, 90, 0)");
        k.fillStyle = halo; k.fillRect(0, 0, m * 2, m * 2);
        const disco = k.createLinearGradient(0, m - sr, 0, m + sr);
        disco.addColorStop(0, "#ffe08a"); disco.addColorStop(1, "#ff7a45");
        k.fillStyle = disco; k.beginPath(); k.arc(m, m, sr, 0, Math.PI * 2); k.fill();
      });
      c.drawImage(sol, W * 0.3 - m, sy - m, m * 2, m * 2);
    }
  }
  if (etapa > 1.6 && etapa < 4.2) {
    const a = Math.min(1, etapa - 1.6) * Math.max(0, Math.min(1, 4.2 - etapa));
    const cy = H + W * 1.2 - (etapa - 1.6) * 40 * e * 0.2;
    c.fillStyle = `rgba(90, 170, 255, ${0.35 * a})`;
    c.beginPath(); c.arc(W / 2, cy + H * 0.2, W * 1.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = `rgba(30, 90, 170, ${0.8 * a})`;
    c.beginPath(); c.arc(W / 2, cy + H * 0.23, W * 1.4, 0, Math.PI * 2); c.fill();
  }

  // Nubes planas: en la Tierra y el cielo; se quedan abajo al llegar al espacio.
  if (etapa < 3.2) {
    const a = Math.max(0, Math.min(1, 3.2 - etapa));
    const paso = 70 * e;
    for (let k = Math.floor((-cam * 0.5 * e) / paso) - 2; ; k++) {
      const y = H - (k * paso + cam * 0.5 * e) - 30 * e;
      if (y < -paso) break;
      if (y > H + paso || k < 0) continue;
      const x = ruido(k * 3.1) * W, w = (18 + ruido(k) * 20) * e;
      c.fillStyle = `rgba(255, 190, 196, ${0.4 * a})`;
      redondeado(c, x - w / 2, y, w, 6 * e, 3 * e); c.fill();
      redondeado(c, x - w / 4, y - 3.5 * e, w / 2, 6 * e, 3 * e); c.fill();
    }
  }

  // Los astros de cada etapa: pasan despacio mientras se sube.
  // Cada astro se pinta una vez en su lienzo (con margen: la sombra de la Luna se sale del disco).
  const astro = (nivel: number, dibujar: (c: CanvasRenderingContext2D, x: number, y: number, r: number) => void, lado: number, radio: number) => {
    const centro = (nivel - 1 + 0.55) * porNivel;
    const y = H * 0.4 + (cam - centro) * e * 0.45;
    if (y < -radio * 2 || y > H + radio * 2) return;
    const m = radio * 1.5;
    c.drawImage(dibujoFondo(`astro${nivel}`, m * 2, m * 2, dpr, (k) => dibujar(k, m, m, radio)), W * lado - m, y - m, m * 2, m * 2);
  };
  astro(5, (c, x, y, r) => {
    c.fillStyle = "#e6e8ef"; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(160, 165, 180, 0.6)";
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.24], [-0.05, 0.4, 0.12], [0.35, -0.35, 0.1], [-0.45, 0.25, 0.09]] as const) { c.beginPath(); c.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = "rgba(5, 6, 26, 0.35)"; c.beginPath(); c.arc(x + r * 0.35, y - r * 0.1, r, 0, Math.PI * 2); c.fill();
  }, 0.72, 34 * e);
  astro(6, (c, x, y, r) => {
    const gm = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    gm.addColorStop(0, "#ff9a63"); gm.addColorStop(0.7, "#c8452b"); gm.addColorStop(1, "#7a2316");
    c.fillStyle = gm; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(120, 30, 20, 0.45)";
    for (const [dx, dy, rr] of [[-0.2, 0.1, 0.2], [0.3, -0.3, 0.12], [0.1, 0.45, 0.14]] as const) { c.beginPath(); c.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = "rgba(255, 245, 240, 0.7)"; c.beginPath(); c.ellipse(x, y - r * 0.88, r * 0.32, r * 0.1, 0, 0, Math.PI * 2); c.fill();
  }, 0.28, 26 * e);
  astro(7, (c, x, y, r) => {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
    const franjas = ["#d9b38c", "#b8875c", "#e8cfae", "#a5704a", "#d9b38c", "#c98f62", "#ecd8bb"];
    franjas.forEach((col, k) => { c.fillStyle = col; c.fillRect(x - r, y - r + (k * 2 * r) / franjas.length, r * 2, (2 * r) / franjas.length + 1); });
    c.fillStyle = "#b5523a"; c.beginPath(); c.ellipse(x + r * 0.3, y + r * 0.25, r * 0.2, r * 0.11, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(0, 0, 0, 0.3)"; c.beginPath(); c.arc(x + r * 0.45, y, r, 0, Math.PI * 2); c.fill();
    c.restore();
  }, 0.7, 40 * e);
  astro(8, (c, x, y, r) => {
    for (const [dx, dy, rr, col] of [[0, 0, 1, "rgba(160, 60, 220, 0.28)"], [0.3, -0.2, 0.7, "rgba(255, 79, 216, 0.22)"], [-0.35, 0.25, 0.6, "rgba(126, 243, 255, 0.18)"]] as const) {
      const gn = c.createRadialGradient(x + dx * r, y + dy * r, 0, x + dx * r, y + dy * r, rr * r);
      gn.addColorStop(0, col); gn.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = gn; c.beginPath(); c.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); c.fill();
    }
  }, 0.5, 60 * e);

  // La Tierra: pasto y la ciudad en silueta, abajo del todo al empezar.
  const suelo = H - (0 - cam) * e;
  if (suelo < H + 60 * e) {
    // Pintado una vez (con 40 de margen arriba para los edificios y las briznas, y 45 abajo) y
    // copiado a un píxel exacto, para que las briznas no se vean borrosas.
    const arriba = 40 * e, abajo = 45 * e;
    const tierra = dibujoFondo("tierra", W + 20, arriba + abajo, dpr, (c) => {
      c.translate(10, 0);
      const base = arriba;
      for (let k = 0; k < 9; k++) {
        const bw = W / 9, bh = (14 + ruido(k * 5) * 22) * e;
        c.fillStyle = "#3a2550"; c.fillRect(k * bw + 1, base - bh, bw - 2, bh);
        c.fillStyle = "rgba(255, 214, 120, 0.8)";
        for (let v = 0; v < 6; v++) if (ruido(k * 13 + v) > 0.55) c.fillRect(k * bw + 3 + (v % 2) * (bw / 2 - 2), base - bh + 3 * e + Math.floor(v / 2) * 4 * e, 1.6 * e, 1.6 * e);
      }
      // El pasto del suelo: degradado, manchas de otro tono y briznas a lo largo de la orilla.
      const prado = c.createLinearGradient(0, base, 0, base + 40 * e);
      prado.addColorStop(0, "#5cb84a"); prado.addColorStop(1, "#2f7d34");
      c.fillStyle = prado; c.fillRect(-10, base, W + 20, H);
      for (let k = 0; k < 40; k++) {
        c.fillStyle = k % 2 ? "rgba(140, 215, 100, 0.25)" : "rgba(20, 70, 25, 0.22)";
        c.beginPath(); c.ellipse(ruido(k * 4.7) * W, base + (3 + ruido(k * 2.3) * 30) * e, (2 + ruido(k) * 4) * e, (0.6 + ruido(k * 1.9)) * e, 0, 0, Math.PI * 2); c.fill();
      }
      const briznas = Math.round(W / (0.5 * e));
      for (let k = 0; k < briznas; k++) {
        const px = (k / briznas) * W + ruido(k * 0.9) * 0.5 * e;
        const largo = (1.2 + ruido(k * 1.7) * 2.2) * e, incl = (ruido(k * 2.6) - 0.5) * 1.2 * e;
        c.strokeStyle = ["#3f9e3c", "#5cbf4a", "#8ad866", "#2e7f33"][k % 4]!; c.lineWidth = Math.max(0.8, 0.3 * e);
        c.beginPath(); c.moveTo(px, base + 0.6 * e); c.quadraticCurveTo(px + incl * 0.3, base - largo * 0.5, px + incl, base - largo); c.stroke();
      }
    });
    const y = Math.round((suelo - arriba) * dpr) / dpr;
    c.drawImage(tierra, -10, y, W + 20, arriba + abajo);
    if (y + arriba + abajo < H + 20) { c.fillStyle = "#2f7d34"; c.fillRect(-10, y + arriba + abajo - 1, W + 20, H); }
  }
}

// ── Plataformas ──────────────────────────────────────────────────────────────

const GROSOR = 4.5;

/**
 * Cada plataforma se pinta según SU altura, no según dónde va la cámara (entrenador,
 * 2026-11-25: "que cuando subas ya se vean las plataformas del nivel que sigue"): las del nivel
 * de arriba ya traen su forma mientras todavía se va en el de abajo.
 */
export function nivelDePlataforma(h: number): number {
  if (h >= METROS_NEBULOSA * UNIDADES_POR_METRO) return NEBULOSA;
  return Math.min(GALAXIA, Math.max(0, Math.floor(h / (METROS_POR_PISO * UNIDADES_POR_METRO))));
}

/**
 * Nivel 9 · Nebulosa (entrenador, 2026-12-09): un cristal de hielo turquesa con facetas y brillo
 * blanco. La que se rompe (entrenador: "que se noten más") es rosa, como el gas de la nebulosa,
 * un poco transparente y cuarteada.
 */
function plataformaCristal(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number): void {
  const alto = GROSOR * e, punta = Math.min(w * 0.18, 3 * e);
  const rompe = cj.tipo === "espuma";
  const [cuerpo, luz, sombra] = rompe ? ["#ff9fd2", "#ffe3f3", "#c9569a"] : ["#9ff3f0", "#e6fffd", "#4fbfd0"];
  c.save();
  // Multiplica: los pedazos que caen ya vienen medio transparentes.
  if (rompe) c.globalAlpha *= 0.8;
  // Cuerpo: hexágono alargado.
  c.fillStyle = cuerpo;
  c.beginPath();
  c.moveTo(x, y + alto * 0.45); c.lineTo(x + punta, y); c.lineTo(x + w - punta, y); c.lineTo(x + w, y + alto * 0.45);
  c.lineTo(x + w - punta, y + alto); c.lineTo(x + punta, y + alto); c.closePath(); c.fill();
  // Faceta de arriba, clara, y la de abajo, oscura.
  c.fillStyle = luz;
  c.beginPath(); c.moveTo(x + punta, y); c.lineTo(x + w - punta, y); c.lineTo(x + w - punta * 1.6, y + alto * 0.35); c.lineTo(x + punta * 1.6, y + alto * 0.35); c.closePath(); c.fill();
  c.fillStyle = sombra;
  c.beginPath(); c.moveTo(x + punta * 1.6, y + alto * 0.7); c.lineTo(x + w - punta * 1.6, y + alto * 0.7); c.lineTo(x + w - punta, y + alto); c.lineTo(x + punta, y + alto); c.closePath(); c.fill();
  c.lineWidth = Math.max(0.8, 0.25 * e);
  if (rompe) {
    // Grietas oscuras en zigzag de arriba abajo.
    c.strokeStyle = "rgba(90, 20, 60, 0.85)";
    c.beginPath();
    c.moveTo(x + w * 0.3, y); c.lineTo(x + w * 0.36, y + alto * 0.35); c.lineTo(x + w * 0.29, y + alto * 0.6); c.lineTo(x + w * 0.35, y + alto);
    c.moveTo(x + w * 0.68, y); c.lineTo(x + w * 0.62, y + alto * 0.4); c.lineTo(x + w * 0.7, y + alto * 0.7);
    c.moveTo(x + w * 0.36, y + alto * 0.35); c.lineTo(x + w * 0.46, y + alto * 0.45);
    c.stroke();
  } else {
    // Dos destellos finos.
    c.strokeStyle = "rgba(255, 255, 255, 0.85)";
    c.beginPath();
    c.moveTo(x + w * 0.22, y + alto * 0.55); c.lineTo(x + w * 0.3, y + alto * 0.2);
    c.moveTo(x + w * 0.62, y + alto * 0.6); c.lineTo(x + w * 0.66, y + alto * 0.4);
    c.stroke();
  }
  c.restore();
}

/**
 * Nivel 1 · Tierra: un cojín de pasto con la orilla en ondas, tréboles y una flor (propuesta E,
 * elegida por el entrenador el 2026-11-25). La que se rompe va más pálida y con una grieta.
 */
function plataformaPasto(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number): void {
  pastoTreboles(c, cj, x, y, w, e);
  if (cj.tipo === "espuma") {
    c.strokeStyle = "rgba(30, 50, 20, 0.7)"; c.lineWidth = Math.max(1, 0.35 * e);
    c.beginPath(); c.moveTo(x + w * 0.5, y - 0.2 * e); c.lineTo(x + w * 0.45, y + GROSOR * e * 0.5); c.lineTo(x + w * 0.53, y + GROSOR * e * 0.9); c.stroke();
  }
}

function verdeCojin(c: CanvasRenderingContext2D, cj: Cajon, y: number, alto: number, claro: string, oscuro: string): CanvasGradient {
  const g = c.createLinearGradient(0, y, 0, y + alto);
  g.addColorStop(0, cj.tipo === "espuma" ? "#c4e6a3" : claro); g.addColorStop(1, cj.tipo === "espuma" ? "#93b877" : oscuro);
  return g;
}

function flor(c: CanvasRenderingContext2D, px: number, py: number, e: number, petalo: string, centro = "#ffcf3f", t = 1): void {
  c.fillStyle = petalo;
  for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; c.beginPath(); c.arc(px + Math.cos(a) * 0.45 * e * t, py + Math.sin(a) * 0.45 * e * t, 0.35 * e * t, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = centro; c.beginPath(); c.arc(px, py, 0.3 * e * t, 0, Math.PI * 2); c.fill();
}

/** El cojín con orilla de pasto: la pastilla con el borde de arriba en ondas, tréboles y una flor. */
function pastoTreboles(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number): void {
  const semilla = Math.round(cj.h * 7.3), alto = GROSOR * e;
  c.fillStyle = verdeCojin(c, cj, y, alto, "#4fb85a", "#25764a"); redondeado(c, x, y, w, alto, alto * 0.5); c.fill();
  // La orilla en ondas, un verde más claro que cuelga sobre el cojín.
  c.fillStyle = cj.tipo === "espuma" ? "#d6f0b8" : "#8ee06a";
  c.beginPath(); c.moveTo(x + alto * 0.3, y + 0.4 * e);
  const n = Math.max(4, Math.round(w / (1.8 * e)));
  for (let k = 0; k <= n; k++) {
    const px = x + alto * 0.3 + ((w - alto * 0.6) * k) / n;
    c.quadraticCurveTo(px - (w / n) * 0.5, y + 2.2 * e, px, y + 1.2 * e);
  }
  c.lineTo(x + w - alto * 0.3, y + 0.4 * e);
  c.closePath(); c.fill();
  redondeado(c, x + 0.2 * e, y - 0.3 * e, w - 0.4 * e, 1.6 * e, 0.8 * e); c.fill();
  // Tréboles.
  c.fillStyle = "#2f9c4a";
  for (let k = 0; k < Math.max(2, Math.round(w / (5 * e))); k++) {
    const px = x + w * (0.12 + ruido(semilla + k * 1.9) * 0.76), py = y - 0.2 * e;
    for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) { c.beginPath(); c.arc(px + Math.cos(a) * 0.38 * e, py + Math.sin(a) * 0.38 * e, 0.36 * e, 0, Math.PI * 2); c.fill(); }
  }
  flor(c, x + w * (0.2 + ruido(semilla) * 0.6), y - 0.5 * e, e, "#ffffff");
}

/** Niveles 2 y 3 · Cielo y estratósfera: una nube esponjada (la que se rompe, medio transparente). */
function plataformaNube(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number, nivel: number): void {
  const alto = GROSOR * e;
  c.fillStyle = cj.tipo === "espuma" ? "rgba(255, 255, 255, 0.5)" : nivel === 1 ? "#ffe9ee" : "#ece6ff";
  redondeado(c, x, y, w, alto, alto * 0.5); c.fill();
  c.beginPath(); c.arc(x + w * 0.35, y, alto * 0.7, 0, Math.PI * 2); c.arc(x + w * 0.62, y + 0.3 * e, alto * 0.55, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(120, 150, 200, 0.25)"; redondeado(c, x + w * 0.08, y + alto * 0.6, w * 0.84, alto * 0.4, alto * 0.2); c.fill();
}

/** Del espacio en adelante: una roca, del color de cada lugar (Luna gris, Marte roja, Júpiter ocre, galaxia violeta). */
const ROCAS: Record<number, [string, string]> = {
  3: ["#6c6a78", "#9a9aa8"], 4: ["#9a9ba6", "#c4c5ce"], 5: ["#b44a2e", "#e08a6a"], 6: ["#b5835a", "#ddb68e"], 7: ["#6b3fa0", "#b48ae0"],
};

function plataformaRoca(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number, nivel: number): void {
  const [firme, espuma] = ROCAS[Math.min(7, nivel)]!;
  c.fillStyle = cj.tipo === "espuma" ? espuma : firme;
  c.beginPath();
  c.moveTo(x, y + GROSOR * e * 0.4); c.lineTo(x + w * 0.15, y); c.lineTo(x + w * 0.85, y); c.lineTo(x + w, y + GROSOR * e * 0.5);
  c.lineTo(x + w * 0.8, y + GROSOR * e * 1.2); c.lineTo(x + w * 0.2, y + GROSOR * e * 1.1); c.closePath(); c.fill();
  c.fillStyle = "rgba(255, 255, 255, 0.18)"; c.fillRect(x + w * 0.15, y, w * 0.7, 0.6 * e);
  c.fillStyle = "rgba(0, 0, 0, 0.25)";
  c.beginPath(); c.arc(x + w * 0.35, y + GROSOR * e * 0.5, 1.2 * e, 0, Math.PI * 2); c.arc(x + w * 0.65, y + GROSOR * e * 0.7, 0.8 * e, 0, Math.PI * 2); c.fill();
  // El brillo de la galaxia, con dos trazos en vez de `shadowBlur` (caro en Safari).
  if (nivel >= 7) {
    c.strokeStyle = "rgba(255, 79, 216, 0.25)"; c.lineWidth = 5; c.stroke();
    c.strokeStyle = "rgba(255, 140, 240, 0.6)"; c.lineWidth = 1; c.stroke();
  }
}

function cuerpoPlataforma(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number): void {
  const nivel = nivelDePlataforma(cj.h);
  if (nivel === 0) plataformaPasto(c, cj, x, y, w, e);
  else if (nivel <= 2) plataformaNube(c, cj, x, y, w, e, nivel);
  else if (nivel < NEBULOSA) plataformaRoca(c, cj, x, y, w, e, nivel);
  else plataformaCristal(c, cj, x, y, w, e);
}

/**
 * El cuerpo de cada plataforma, pintado una vez mientras está en pantalla (entrenador,
 * 2026-12-10): no cambia, y rehacer sus tréboles, flores y facetas en cada cuadro era lo que más
 * tardaba después del fondo. Con margen alrededor para lo que sobresale (pasto, nubes).
 */
const cuerposPlataforma = new WeakMap<Cajon, { llave: string; lienzo: HTMLCanvasElement }>();
const MARGEN_ARRIBA = 8, MARGEN_ABAJO = GROSOR + 4, MARGEN_LADO = 4;

function pintarPlataformaGuardada(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number, dpr: number): void {
  const llave = `${w.toFixed(2)}|${e.toFixed(3)}|${dpr}|${cj.tipo}|${nivelDePlataforma(cj.h)}`;
  const mx = MARGEN_LADO * e, ma = MARGEN_ARRIBA * e, alto = (MARGEN_ARRIBA + MARGEN_ABAJO) * e;
  let hecho = cuerposPlataforma.get(cj);
  if (!hecho || hecho.llave !== llave) {
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.ceil((w + 2 * mx) * dpr));
    lienzo.height = Math.max(1, Math.ceil(alto * dpr));
    const k = lienzo.getContext("2d");
    if (k) { k.scale(dpr, dpr); cuerpoPlataforma(k, cj, mx, ma, w, e); }
    hecho = { llave, lienzo };
    cuerposPlataforma.set(cj, hecho);
  }
  // A un píxel exacto del lienzo: así se ve tan nítida como pintada en su lugar.
  const px = Math.round((x - mx) * dpr) / dpr, py = Math.round((y - ma) * dpr) / dpr;
  c.drawImage(hecho.lienzo, px, py, w + 2 * mx, alto);
  extrasPlataforma(c, cj, x, y, w, e);
}

function pintarPlataforma(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number): void {
  cuerpoPlataforma(c, cj, x, y, w, e);
  extrasPlataforma(c, cj, x, y, w, e);
}

/** Lo que se mueve o anima encima: la rayita de las móviles y el resorte. */
function extrasPlataforma(c: CanvasRenderingContext2D, cj: Cajon, x: number, y: number, w: number, e: number): void {
  if (cj.tipo === "movil") { c.fillStyle = "rgba(126, 243, 255, 0.9)"; c.fillRect(x + w * 0.2, y + GROSOR * e + 1, w * 0.6, 1.2); }
  if (cj.trampolin) pintarResorte(c, cj, x + w / 2, y, e);
}

/** Cuándo se usó cada resorte, para que se estire y rebote al pisarlo. */
const resortesUsados = new WeakMap<Cajon, number>();

/**
 * El súper salto es un resorte (entrenador, 2026-11-25): una espiral de acero con su tapa roja.
 * Al pisarlo se estira de golpe y vibra un momento antes de volver a su lugar.
 */
function pintarResorte(c: CanvasRenderingContext2D, cj: Cajon, cx: number, y: number, e: number): void {
  const usado = resortesUsados.get(cj);
  const t = usado === undefined ? 99 : reloj - usado;
  const estirado = t < 1.2 ? 1 + 0.9 * Math.exp(-t * 4) * Math.cos(t * 22) : 1;
  const ancho = 3.6 * e, alto = 4.2 * e * Math.max(0.4, estirado), vueltas = 4;
  const base = y, tope = y - alto;
  const oro = !!cj.dorado;
  // El dorado (entrenador, 2026-12-08): un aura que late y unos destellos que giran.
  if (oro) {
    const pulso = 1 + Math.sin(reloj * 5) * 0.15, rAura = 9 * e * pulso, cy = base - alto * 0.5;
    const aura = c.createRadialGradient(cx, cy, 0.5 * e, cx, cy, rAura);
    aura.addColorStop(0, "rgba(255, 240, 160, 0.85)"); aura.addColorStop(0.45, "rgba(255, 200, 40, 0.38)"); aura.addColorStop(1, "rgba(255, 180, 0, 0)");
    c.fillStyle = aura; c.beginPath(); c.arc(cx, cy, rAura, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff8d6";
    for (let k = 0; k < 4; k++) {
      const a = reloj * 2.2 + (k * Math.PI) / 2, d = 6.2 * e, s = (0.7 + 0.35 * Math.sin(reloj * 7 + k)) * e;
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.6;
      c.beginPath(); c.moveTo(px, py - s); c.lineTo(px + s * 0.3, py); c.lineTo(px, py + s); c.lineTo(px - s * 0.3, py); c.closePath(); c.fill();
    }
  }
  // La base atornillada a la plataforma.
  c.fillStyle = "#3a3d44"; redondeado(c, cx - ancho * 0.7, base - 0.7 * e, ancho * 1.4, 0.9 * e, 0.3 * e); c.fill();
  // La espiral: cada vuelta es media elipse atrás (oscura) y media adelante (brillante).
  const paso = (alto - 1.1 * e) / vueltas, ry = 0.75 * e;
  c.lineCap = "round";
  for (let k = 0; k < vueltas; k++) {
    const cy = base - 0.7 * e - paso * (k + 0.5);
    c.strokeStyle = oro ? "#9c6b00" : "#5b616b"; c.lineWidth = Math.max(1.4, 0.55 * e);
    c.beginPath(); c.ellipse(cx, cy, ancho * 0.5, ry, -0.12, Math.PI, Math.PI * 2); c.stroke();
    c.strokeStyle = oro ? "#ffe27a" : "#eef1f5"; c.lineWidth = Math.max(1.6, 0.65 * e);
    c.beginPath(); c.ellipse(cx, cy, ancho * 0.5, ry, -0.12, 0, Math.PI); c.stroke();
    c.strokeStyle = "rgba(0, 0, 0, 0.25)"; c.lineWidth = Math.max(0.6, 0.2 * e);
    c.beginPath(); c.ellipse(cx, cy + 0.25 * e, ancho * 0.5, ry, -0.12, 0.3, Math.PI - 0.3); c.stroke();
  }
  c.lineCap = "butt";
  // La tapa donde se pisa: roja, o dorada en el dorado.
  const tapa = c.createLinearGradient(0, tope - 1.2 * e, 0, tope);
  tapa.addColorStop(0, oro ? "#fff3a8" : "#ff6b5c"); tapa.addColorStop(1, oro ? "#d39b00" : "#b8261a");
  c.fillStyle = tapa; redondeado(c, cx - ancho * 0.75, tope - 1.1 * e, ancho * 1.5, 1.3 * e, 0.5 * e); c.fill();
  c.fillStyle = "rgba(255, 255, 255, 0.45)"; c.fillRect(cx - ancho * 0.55, tope - 0.95 * e, ancho * 1.1, 0.3 * e);
}

// ── Avatar ───────────────────────────────────────────────────────────────────

/** La kettlebell del Arcade, con piernitas y tenis (entrenador, 2026-11-25: "que el avatar sea una kettlebell"). */
function pintarAvatar(c: CanvasRenderingContext2D, x: number, y: number, r: number, subiendo: boolean): void {
  const asp = aspectoActual("jumper");
  c.save();
  c.translate(x, y);
  c.scale(1 / Math.sqrt(aplaste), aplaste);
  const pies = subiendo ? r * 0.05 : r * 0.35;
  c.strokeStyle = asp === "jp-astro" ? "#cbd5e1" : asp === "jp-rana" ? "#16a34a" : "#2a2c31";
  c.lineWidth = r * 0.14;
  for (const lado of [-1, 1]) { c.beginPath(); c.moveTo(lado * r * 0.35, r * 0.7); c.lineTo(lado * r * 0.4, r * 0.95 + pies); c.stroke(); }
  for (const lado of [-1, 1]) {
    c.fillStyle = asp === "jp-robot" ? "#00e5ff" : asp === "jp-ninja" ? "#111827" : asp === "jp-rana" ? "#4ade80" : "#f2f2f2";
    redondeado(c, lado * r * 0.4 - r * 0.2 + lado * r * 0.08, r * 0.92 + pies, r * 0.44, r * 0.24, r * 0.1);
    c.fill();
  }
  if (asp === "jp-robot") {
    c.strokeStyle = "#00e5ff"; c.lineWidth = r * 0.1;
    c.beginPath(); c.moveTo(0, -r * 0.85); c.lineTo(0, -r * 1.2); c.stroke();
    c.fillStyle = "#ff3bd4"; c.beginPath(); c.arc(0, -r * 1.25, r * 0.14, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#334155"; c.strokeStyle = "#00e5ff"; c.lineWidth = r * 0.1;
    redondeado(c, -r * 0.85, -r * 0.85, r * 1.7, r * 1.65, r * 0.35); c.fill(); c.stroke();
    c.fillStyle = "#00e5ff"; redondeado(c, -r * 0.55, -r * 0.35, r * 1.1, r * 0.38, r * 0.15); c.fill();
  } else if (asp === "jp-ninja") {
    c.fillStyle = "#ef4444"; c.beginPath(); c.moveTo(-r * 0.8, -r * 0.45); c.lineTo(-r * 1.55, -r * 0.65); c.lineTo(-r * 1.4, -r * 0.2); c.closePath(); c.fill();
    c.fillStyle = "#111827"; c.beginPath(); c.arc(0, 0, r * 0.86, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ef4444"; c.fillRect(-r * 0.85, -r * 0.48, r * 1.7, r * 0.26);
    c.fillStyle = "#fde68a"; redondeado(c, -r * 0.56, -r * 0.22, r * 1.12, r * 0.36, r * 0.14); c.fill();
    c.fillStyle = "#111"; for (const lado of [-1, 1]) { c.beginPath(); c.arc(lado * r * 0.25, -r * 0.04, r * 0.08, 0, Math.PI * 2); c.fill(); }
  } else if (asp === "jp-astro") {
    c.fillStyle = "#cbd5e1"; redondeado(c, -r * 1.05, -r * 0.35, r * 2.1, r * 0.95, r * 0.28); c.fill();
    c.fillStyle = "#f8fafc"; c.strokeStyle = "#94a3b8"; c.lineWidth = r * 0.1;
    c.beginPath(); c.arc(0, -r * 0.05, r * 0.9, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#0284c7"; c.beginPath(); c.ellipse(0, -r * 0.05, r * 0.62, r * 0.45, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#bae6fd"; c.beginPath(); c.ellipse(-r * 0.22, -r * 0.22, r * 0.22, r * 0.1, -0.3, 0, Math.PI * 2); c.fill();
  } else if (asp === "jp-rana") {
    for (const lado of [-1, 1]) {
      c.fillStyle = "#4ade80"; c.beginPath(); c.arc(lado * r * 0.48, -r * 0.72, r * 0.32, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#111"; c.beginPath(); c.arc(lado * r * 0.48, -r * 0.72, r * 0.14, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = "#22c55e"; c.beginPath(); c.arc(0, 0, r * 0.85, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ff3bd4"; c.fillRect(-r * 0.82, -r * 0.44, r * 1.64, r * 0.22);
    c.fillStyle = "#bbf7d0"; c.beginPath(); c.ellipse(0, r * 0.28, r * 0.52, r * 0.4, 0, 0, Math.PI * 2); c.fill();
  } else if (asp === "jp-calavera") {
    c.fillStyle = "#7c3aed"; c.beginPath(); c.arc(0, r * 0.1, r * 0.92, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(0, -r * 0.12, r * 0.76, 0, Math.PI * 2); c.fill();
    redondeado(c, -r * 0.42, r * 0.26, r * 0.84, r * 0.42, r * 0.14); c.fill();
    for (const lado of [-1, 1]) {
      c.fillStyle = "#0f172a"; c.beginPath(); c.arc(lado * r * 0.28, -r * 0.14, r * 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ff3bd4"; c.beginPath(); c.arc(lado * r * 0.28, -r * 0.14, r * 0.08, 0, Math.PI * 2); c.fill();
    }
  } else {
    c.strokeStyle = "#2a2c31"; c.lineWidth = r * 0.28;
    c.beginPath(); c.arc(0, -r * 0.7, r * 0.55, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    const g = c.createRadialGradient(-r * 0.35, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
    g.addColorStop(0, "#6b6f78"); g.addColorStop(0.55, "#2a2c31"); g.addColorStop(1, "#0f1013");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.85, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff"; for (const lado of [-1, 1]) { c.beginPath(); c.arc(lado * r * 0.25, -r * 0.1, r * 0.14, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = "#111"; for (const lado of [-1, 1]) { c.beginPath(); c.arc(lado * r * 0.25 + r * 0.03, -r * 0.07, r * 0.07, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}

function dibujar(_dt: number): void {
  const canvas = q<HTMLCanvasElement>("#bj-canvas");
  if (!canvas) return;
  const { w: W, h: H } = medidaLienzo(canvas);
  if (W === 0 || H === 0) return;
  const dpr = densidadJuego();
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  // Opaco (entrenador, 2026-12-10, fluidez en iPhone): el cielo lo cubre entero en cada cuadro,
  // así el navegador no tiene que mezclarlo con lo de atrás.
  const c = canvas.getContext("2d", { alpha: false });
  if (!c) return;
  const e = W / ANCHO;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (sacudida > 0) c.translate((Math.random() - 0.5) * 10 * sacudida, (Math.random() - 0.5) * 8 * sacudida);
  const cam = salto.camara;
  const sy = (h: number) => H - (h - cam) * e;
  pintarViaje(c, W, H, e, cam, reloj, dpr);

  // Marcas de metros, discretas.
  for (let m = Math.ceil(cam / UNIDADES_POR_METRO / 10) * 10; m * UNIDADES_POR_METRO < cam + H / e + 20; m += 10) {
    if (m <= 0) continue;
    const y = sy(m * UNIDADES_POR_METRO);
    c.fillStyle = "rgba(255, 255, 255, 0.4)";
    c.font = "700 11px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText(`${m} m`, 6, y - 4);
    c.fillRect(0, y, 10, 1);
  }
  // Dónde quedaron los records: una línea a esa altura, con su banderita y su nombre.
  for (const m of marcasDe(tabla)) {
    const y = sy(m.puntos * UNIDADES_POR_METRO);
    if (y < -20 || y > H + 20) continue;
    const superada = metros(salto) > m.puntos;
    pintarLinea(c, m, 0, W, y, superada);
    c.strokeStyle = "#c9cdd3"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W - 10, y); c.lineTo(W - 10, y - 26); c.stroke();
    c.fillStyle = m.tuya ? "#ffd45c" : "#ff4fd8";
    c.beginPath(); c.moveTo(W - 10, y - 26); c.lineTo(W - 24, y - 21); c.lineTo(W - 10, y - 16); c.fill();
    pintarEtiqueta(c, m, " m", W - 28, y - 12, "der", superada);
  }

  for (const cj of salto.cajones) {
    if (cj.ancho <= 0) continue;
    const y = sy(cj.h);
    if (y < -40 || y > H + 40) continue;
    pintarPlataformaGuardada(c, cj, cj.x * e, y, cj.ancho * e, e, dpr);
  }
  if (!monedaRecogida && premioTipo && monedaCajon && monedaCajon.ancho > 0) {
    const my = sy(monedaCajon.h + 4.5);
    if (my > -50 && my < H + 50) {
      pintarPremioBrillante(c, (monedaCajon.x + monedaCajon.ancho / 2) * e, my, Math.max(12, 3.6 * e), monedaTiempo, premioTipo);
    }
  }
  if (monedaAnim > 0 && monedaAnimPos && premioTipo) {
    pintarAnimacionPremio(c, monedaAnimPos.x * e, sy(monedaAnimPos.h), Math.max(13, 3.8 * e), 1 - monedaAnim / DURACION_ANIM_MONEDA, premioTipo, W, H);
  }
  for (const pz of pedazos) {
    const w = (pz.cajon.ancho / 2) * e;
    const x = (pz.cajon.x + (pz.lado > 0 ? pz.cajon.ancho / 2 : 0) + pz.dx) * e;
    const y = sy(pz.cajon.h + pz.dh);
    c.save(); c.translate(x + w / 2, y); c.rotate(pz.giro); c.globalAlpha = 0.85;
    pintarPlataforma(c, { ...pz.cajon, ancho: pz.cajon.ancho / 2, trampolin: false }, -w / 2, 0, w, e);
    c.restore();
  }
  for (const pt of particulas) {
    c.fillStyle = pt.color; c.globalAlpha = Math.max(0, Math.min(1, pt.vida * 2));
    c.beginPath(); c.arc(pt.x * e, sy(pt.h), pt.r * e * 0.5, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  // La clienta (y su copia del otro lado cuando cruza la orilla).
  const r = RADIO * e;
  const y = sy(salto.h) - r * 0.9;
  for (const dx of [0, -ANCHO, ANCHO]) {
    const x = (salto.x + dx) * e;
    if (x < -r * 2 || x > W + r * 2) continue;
    pintarAvatar(c, x, y, r, salto.vh > 0);
  }
  c.textAlign = "center";
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (premioTipo && estado === "jugando" && monedaTiempo < DURACION_AVISO_MONEDA) {
    pintarAvisoPremio(c, W, H, monedaTiempo, premioTipo);
  }
  if (destello > 0) { c.fillStyle = `rgba(255, 255, 255, ${destello * 0.5})`; c.fillRect(0, 0, W, H); }
}

// ── Montaje ──────────────────────────────────────────────────────────────────

function ajustarMarco(): void {
  ajustarMarcoJuego(q("#bj-pantalla"));
}

/** Muestra u oculta el juego. La primera vez arma su DOM; al salir a media partida la pausa. */
export function mostrarBoxJump(contenedor: HTMLElement, visible: boolean, conexion: ApiJuego): void {
  vidas.conectar(conexion.vidas);
  const estaba = !contenedor.hidden;
  if (estaba === visible && caja) return;
  contenedor.hidden = !visible;
  if (!visible) {
    if (estado === "jugando") { estado = "pausa"; duracion = performance.now() - inicio; }
    cancelAnimationFrame(cuadro);
    actualizar();
    return;
  }
  if (caja !== contenedor) {
    caja = contenedor;
    api = conexion;
    contenedor.innerHTML = htmlBoxJump();
    conectar(contenedor);
    tabla = tabla ?? tablaGuardada();
  }
  prepararMarcoJuego(ajustarMarco);
  requestAnimationFrame(() => {
    if (estado === "inicio") salto = nuevoSalto(vistaAlto());
  });
  actualizar();
  arrancar();
  void cargarTabla();
}

function conectar(c: HTMLElement): void {
  const pantalla = c.querySelector<HTMLElement>("#bj-pantalla");
  const aX = (ev: PointerEvent) => {
    const rect = pantalla!.getBoundingClientRect();
    return ((ev.clientX - rect.left) / rect.width) * ANCHO;
  };
  pantalla?.addEventListener("pointerdown", (ev) => {
    if ((ev.target as HTMLElement).closest("button, .jd-hoja")) return;
    if (estado !== "jugando") return;
    ev.preventDefault();
    try { pantalla.setPointerCapture(ev.pointerId); } catch { /* sin captura también sirve */ }
    dedoX = aX(ev);
    objetivo = salto.x;
  });
  pantalla?.addEventListener("pointermove", (ev) => {
    if (dedoX === null || estado !== "jugando") return;
    const x = aX(ev);
    objetivo = (objetivo ?? salto.x) + (x - dedoX) * SENSIBILIDAD;
    dedoX = x;
  });
  const soltar = () => { objetivo = null; dedoX = null; };
  pantalla?.addEventListener("pointerup", soltar);
  pantalla?.addEventListener("pointercancel", soltar);
  c.addEventListener("click", (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-bj]");
    if (!b) return;
    const que = b.dataset.bj;
    if (que === "jugar" && !vidas.estado.ocupado) jugar();
    if (que === "usar-vida" || que === "comprar-vida") {
      void vidas.usar(que === "comprar-vida", () => { revivir(salto); alRevivir(); estado = "pausa"; actualizar(); });
    }
    if (que === "seguir") { estado = "jugando"; inicio = performance.now() - duracion; actualizar(); }
    if (que === "pausar" && estado === "jugando") { estado = "pausa"; duracion = performance.now() - inicio; actualizar(); }
    if (que === "salir") salirDelJuego();
    if (que === "reintentar-guardar") reenviarPendientes();
    if (que === "marcador") { hoja = true; actualizar(); void cargarTabla(); }
    if (que === "cerrar-hoja") { hoja = false; actualizar(); }
  });
  document.addEventListener("keydown", (ev) => {
    if (c.hidden || estado !== "jugando") return;
    if (ev.key === "ArrowLeft") { teclas = -1; ev.preventDefault(); }
    if (ev.key === "ArrowRight") { teclas = 1; ev.preventDefault(); }
  });
  document.addEventListener("keyup", (ev) => { if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") teclas = 0; });
  vigilarMarcoJuego(() => { if (!c.hidden) ajustarMarco(); });
}

/** Vista previa real en Canvas para la tienda. */
export function pintarVistaPreviaBoxJump(c: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0b1b1e");
  g.addColorStop(1, "#122932");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const e = W / ANCHO;
  pintarPlataforma(c, { x: 25, h: 10, ancho: 45, tipo: "firme", trampolin: false, roto: false, vx: 0 }, W * 0.28, H * 0.78, W * 0.44, e);
  pintarPlataforma(c, { x: 10, h: 40, ancho: 30, tipo: "firme", trampolin: false, roto: false, vx: 0 }, W * 0.08, H * 0.46, W * 0.26, e);
  pintarPlataforma(c, { x: 60, h: 55, ancho: 30, tipo: "firme", trampolin: false, roto: false, vx: 0 }, W * 0.66, H * 0.34, W * 0.26, e);
  const fase = Math.abs(Math.sin(t * 3.1));
  const y = H * 0.78 - 16 - fase * 56;
  pintarAvatar(c, W * 0.5, y, 16, Math.cos(t * 3.1) > 0);
}
