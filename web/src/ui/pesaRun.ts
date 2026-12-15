import { alEmpezarPartida, alHazana, alPuntos } from "./misionesEnJuego";
import { estaEnCola } from "../colaArcade";
import {
  ALCANCE_IMAN, PUNTOS_BATIDO, RAMPA, ZONAS, accion, avanzar, choca, enAire, largoDe, metros, nivel, nuevaCarrera, puntos,
  type Accion, type Batido, type Carrera, revivir,
} from "../pesaRun";
import { fuerzaPropulsores, htmlPoderes, monedaPerdidaVolando, pintarAccesorios, pintarPoder, poderesActivos, porcentaje, puedeColocarMoneda } from "./pesaRunPoderes";
import { conPartida, htmlLista, type ApiJuego, type EnvioPartida, type TablaDiscos } from "./juegoDiscos";
import { escapar } from "./tarjetaDia";
import { crearVidas } from "./vidasJuego";
import { rendimientoPausa, ajustarMarcoJuego, pintarSeguro, prepararMarcoJuego, vigilarMarcoJuego, densidadJuego, medidaLienzo, registrarCuadro, pasoParejo, reiniciarMedicion, botonesEsquinaJuego, salirDelJuego } from "./marcoJuego";
import { marcasDe } from "./marcasRecords";
import { metaPremio, sortearPremioPartida, type TipoPremioPartida } from "../monedaPartida";
import { DURACION_ANIM_MONEDA, DURACION_AVISO_MONEDA, cobrarPremioPartida, pintarAnimacionPremio, pintarAvisoPremio, pintarPremioBrillante } from "./monedaPartida";
import { CAM_ALTO, CAM_ATRAS, CARRIL, ORILLA, caja3d, crearVista, niebla, proyectar, quadFrente, quadPiso } from "./pesaRun3d";
import { cosasDeEscena, lineasVelocidad, pintarBanca, pintarBarra, pintarBatido, pintarColchonetas, pintarCarro, pintarCunaDe, pintarFosa, DETALLE, pintarMaquina, pintarPasillo, textoEnFrente, type Cosa } from "./pesaRunEscena";
import { pintarMancuerna, type AnimMancuerna, type Gesto } from "./pesaRunMancuerna";

/**
 * La pantalla de Correle pa (lógica en `../pesaRun.ts`), del Arcade. Como los otros juegos: toda la
 * pestaña es el juego, vive en su propio contenedor (`#pesarun`) fuera del repintado, el
 * resultado y el récord salen al instante, guardar va por detrás, y tiene sus Records
 * (`guardarPartidaPesaRun` y `tablaPesaRun` en functions).
 *
 * Se corre por el pasillo del gimnasio OSFIT visto desde atrás, en perspectiva: piso de hule con
 * sus tres carriles, paredes con espejos y carteles, lámparas en el techo. Cada nivel es una
 * zona del gimnasio con su color. La protagonista es una mancuerna con ojos y patitas.
 */

type Estado = "inicio" | "jugando" | "pausa" | "fin";
type Guardado = "nada" | "error";

/** `sigue`: va con la mancuerna (los destellos del batido); si no, se queda en su lugar del piso (el polvo). */
interface Particula { x: number; y: number; z: number; vx: number; vy: number; vida: number; color: string; sigue: boolean; r: number }
interface Letrero { texto: string; vida: number }
/** Una onda que se abre en el piso (al despegar y al aterrizar del jetpack). */
interface Onda { x: number; z: number; vida: number; color: string }

let caja: HTMLElement | null = null;
let api: ApiJuego | null = null;
/** Vidas extra para seguir la partida al morir (`vidasJuego.ts`). */
const vidas = crearVidas(() => actualizar());
let estado: Estado = "inicio";
let carrera: Carrera = demo();
let inicio = 0;
let duracion = 0;
let particulas: Particula[] = [];
let letreros: Letrero[] = [];
let ondas: Onda[] = [];
let sacudida = 0;
let aterrizaje = 0;
let feliz = 0;
/** La cámara sube y baja suave con lo que pisa la mancuerna (al subirse a las colchonetas). */
let camSuelo = 0;
/** Dónde quedó cada meta de récord en esta carrera (fija desde que aparece). */
const metasFijas = new Map<string, number>();
/**
 * Hasta dónde se ve hacia adelante (entrenador, 2026-11-27: "que no se vea tan al fondo los
 * siguientes obstáculos"). Más allá los obstáculos ya existen, pero no se pintan.
 */
const VISTA_DIBUJO = 58;
let cuadro = 0;
let ultimo = 0;
let reloj = 0;
let nivelVisto = 1;
let tabla: TablaDiscos | null = null;
let errorTabla = false;
let guardado: Guardado = "nada";
let record = false;
let hoja = false;
let idPartida = 0;
let pendientes: { envio: EnvioPartida; id: number }[] = [];
let porConfirmar = 0;
/** Dónde empezó el deslizar del dedo; tras el primer movimiento queda en null hasta soltar. */
let gesto: { x: number; y: number } | null = null;
const UMBRAL_GESTO = 22;

// Solo en desarrollo (Vite lo quita del build): deja leer la partida para grabar demos.
if (import.meta.env?.DEV) (globalThis as { __pesaRun?: () => { carrera: Carrera; estado: Estado } }).__pesaRun = () => ({ carrera, estado });

const LLAVE_TABLA = "osfit:pesarun-tabla";
function tablaGuardada(): TablaDiscos | null {
  try {
    const t = JSON.parse(globalThis.localStorage?.getItem(LLAVE_TABLA) ?? "null") as TablaDiscos | null;
    return t && Array.isArray(t.filas) && typeof t.tuMejor === "number" ? t : null;
  } catch { return null; }
}
function recordarTabla(t: TablaDiscos): void {
  try { globalThis.localStorage?.setItem(LLAVE_TABLA, JSON.stringify(t)); } catch { /* sin almacenamiento */ }
}

/** En la portada corre sola por un pasillo vacío. */
function demo(): Carrera {
  const c = nuevaCarrera();
  c.obstaculos = []; c.batidos = []; c.proximaFila = Number.POSITIVE_INFINITY;
  return c;
}

// ── HTML ─────────────────────────────────────────────────────────────────────

export function htmlPesaRun(): string {
  return `
    <div class="jd-pantalla pr-pantalla" id="pr-pantalla">
      <canvas id="pr-canvas" aria-label="Correle pa"></canvas>
      ${botonesEsquinaJuego("pr")}
      <div class="jd-vineta" aria-hidden="true"></div>
      <div class="jd-hud" aria-live="polite">
        <p class="jd-hud-puntos" id="pr-puntos">0</p>
        <div class="pr-poderes" id="pr-poderes"></div>
        <p class="jd-hud-record">Récord <b id="pr-record">—</b></p>
      </div>
      <p class="jd-hud-nivel jd-nivel-abajo" id="pr-nivel"></p>
      <div class="jd-capa" id="pr-capa"></div>
      <section class="jd-hoja" id="pr-hoja" hidden aria-label="Marcador">
        <div class="jd-hoja-cabeza">
          <p class="jd-hoja-titulo">Marcador</p>
          <button type="button" class="jd-cerrar" data-pr="cerrar-hoja" aria-label="Cerrar">✕</button>
        </div>
        <p class="jd-hoja-tuyo" id="pr-tuyo"></p>
        <ol class="jd-lista" id="pr-lista"></ol>
        <button type="button" class="jd-boton" data-pr="jugar">Jugar</button>
      </section>
    </div>`;
}

export function htmlCapaPesaRun(e: Estado, total: number, m: number, batidos: number, g: Guardado, nuevoRecord: boolean, nivelAlcanzado = 1, seguir = ""): string {
  if (e === "jugando") return "";
  if (e === "pausa") {
    return `<div class="jd-capa-caja"><p class="jd-capa-titulo">Pausa</p>
      <button type="button" class="jd-boton" data-pr="seguir">Reanudar</button>
      <button type="button" class="jd-boton secundario" data-pr="salir">Salir al Arcade</button>
      ${rendimientoPausa()}</div>`;
  }
  if (e === "inicio") {
    return `
      <div class="jd-capa-caja">
        <p class="jd-capa-marca">OSFIT · Arcade</p>
        <p class="jd-capa-titulo">Correle pa</p>
        <p class="jd-capa-texto">Desliza a los lados para cambiar de carril, arriba para saltar y abajo para barrerte. A las colchonetas se sube por la rampa. Cada metro es un punto y cada batido, ${PUNTOS_BATIDO}.</p>
        <button type="button" class="jd-boton" data-pr="jugar">Jugar</button>
        <button type="button" class="jd-boton secundario" data-pr="marcador">Ver marcador</button>
      </div>`;
  }
  const nota = g === "error"
    ? `<p class="jd-capa-nota error">No se pudo guardar tu puntuación. <button type="button" class="jd-enlace" data-pr="reintentar-guardar">Intentar de nuevo</button></p>`
    : "";
  return `
    <div class="jd-capa-caja fin">
      ${nuevoRecord ? `<p class="jd-capa-record">¡Nuevo récord!</p>` : `<p class="jd-capa-marca">¡Auch!</p>`}
      <p class="jd-capa-puntos">${total}</p>
      <p class="jd-capa-texto">${m} m · ${batidos} ${batidos === 1 ? "batido" : "batidos"} · Nivel ${nivelAlcanzado}, ${escapar(ZONAS[nivelAlcanzado - 1] ?? "")}</p>
      ${nota}
      ${seguir}
      <button type="button" class="jd-boton${seguir ? " secundario" : ""}" data-pr="jugar">Reintentar</button>
      <button type="button" class="jd-boton secundario" data-pr="marcador">Ver marcador</button>
    </div>`;
}

function q<T extends HTMLElement>(s: string): T | null { return caja?.querySelector<T>(s) ?? null; }

/**
 * Lo único que cambia en cada cuadro de la carrera: los puntos. Antes se llamaba `actualizar`
 * entera 60 veces por segundo, que rehacía el letrero y el marcador en cada cuadro: en algunos
 * iPhone era justo el tirón que se veía (entrenador, 2026-12-01).
 */
function actualizarPuntos(): void {
  // Misiones (2026-12-08): el aviso sale en el momento en que llegas a los puntos.
  if (estado === "jugando") alPuntos("pesaRun", puntos(carrera), tabla ? tabla.tuMejor : undefined);
  const el = q("#pr-puntos");
  const texto = String(estado === "inicio" ? 0 : puntos(carrera));
  if (el && el.textContent !== texto) el.textContent = texto;
  actualizarPoderes();
}

/**
 * Las fichas de los poderes encendidos (entrenador, 2026-12-09). Se rehacen solo cuando cambia
 * cuáles hay; en cada cuadro solo se mueve su barrita (rehacer el HTML 60 veces por segundo da
 * tirones en iPhone).
 */
let firmaPoderes = "";
function actualizarPoderes(): void {
  const caja = q("#pr-poderes");
  if (!caja) return;
  const lista = estado === "jugando" ? poderesActivos(carrera) : [];
  const firma = lista.map((p) => p.tipo).join(",");
  if (firma !== firmaPoderes) { firmaPoderes = firma; caja.innerHTML = htmlPoderes(lista); return; }
  for (const p of lista) (caja.querySelector(`[data-poder="${p.tipo}"]`) as HTMLElement | null)?.style.setProperty("--queda", porcentaje(p.queda));
}

function actualizar(): void {
  if (!caja) return;
  const total = estado === "inicio" ? 0 : puntos(carrera);
  actualizarPuntos();
  const rec = q("#pr-record"); if (rec) rec.textContent = tabla && tabla.tuMejor > 0 ? String(tabla.tuMejor) : "—";
  const niv = q("#pr-nivel"); if (niv) niv.textContent = `Nivel ${nivelVisto} · ${ZONAS[nivelVisto - 1]}`;
  q("#pr-pantalla")?.classList.toggle("en-juego", estado === "jugando");
  const capa = q("#pr-capa");
  if (capa) {
    const html = htmlCapaPesaRun(estado, total, metros(carrera), carrera.batidosTomados, guardado, record, nivel(metros(carrera)), vidas.html("pr"));
    if (capa.dataset.html !== html) { capa.innerHTML = html; capa.dataset.html = html; }
    capa.hidden = estado === "jugando" || hoja;
  }
  const h = q("#pr-hoja"); if (h) h.hidden = !hoja;
  const lista = q("#pr-lista");
  if (lista) {
    // Solo si cambió: rehacer la lista en cada llamada costaba cuadros a media partida.
    const html = htmlLista(tabla, errorTabla);
    if (lista.dataset.html !== html) { lista.innerHTML = html; lista.dataset.html = html; }
  }
  const tuyo = q("#pr-tuyo");
  if (tuyo) {
    const mio = tabla?.filas.find((f) => f.esTuyo);
    tuyo.textContent = mio ? `Vas en el lugar #${mio.puesto} con ${mio.puntos} puntos.` : tabla ? "Juega una partida para entrar al marcador." : "";
  }
}

function pop(): void {
  const el = q("#pr-puntos");
  if (el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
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
let monedaPos: { carril: -1 | 0 | 1; z: number; y: number } | null = null;
let monedaRecogida = false;
let monedaAnim = 0;
let monedaAnimPos: { x: number; y: number; z: number } | null = null;
let monedaTiempo = 0;
let monedaPausa = 0;

function terminarPartida(): void {
  vidas.alMorir();
  idPartida++;
  const total = puntos(carrera);
  if (total === 0 || !api) return;
  const envio: EnvioPartida = {
    puntos: total,
    apilados: total,
    duracionMs: Math.round(duracion),
    revividas: vidas.estado.usadas,
    poderes: carrera.poderesTomados.length,
  };
  porConfirmar = Math.max(porConfirmar, total);
  if (tabla) {
    const local = conPartida(tabla, total, api.nombre, vidas.estado.usadas);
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
  } catch (e) {
    // Quedó guardado en el teléfono (`colaArcade.ts`): se manda solo con internet.
    if (estaEnCola(e)) { if (id === idPartida) guardado = "nada"; actualizar(); return; }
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

/** Lo de la pantalla al seguir con una vida: sin sacudida, y el récord se vuelve a medir al morir. */
function alRevivir(): void { sacudida = 0; record = false; }

function jugar(): void {
  vidas.nuevaPartida();
  carrera = nuevaCarrera();
  metasFijas.clear();
  particulas = []; letreros = []; ondas = []; sacudida = 0; aterrizaje = 0; feliz = 0; camSuelo = 0; firmaPoderes = "";
  nivelVisto = 1;
  gesto = null;
  guardado = "nada"; record = false; hoja = false;
  premioTipo = sortearPremioPartida();
  // Misiones: las de jugar partidas avisan unos segundos después de empezar.
  alEmpezarPartida("pesaRun");
  monedaMetaPuntos = premioTipo ? metaPremio("correle") : null;
  monedaPos = null;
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

function mover(a: Accion): void {
  if (estado !== "jugando") return;
  if (accion(carrera, a) && a !== "izquierda" && a !== "derecha") navigator.vibrate?.(8);
}

/** El gesto de la mancuerna: feliz un rato tras un batido, asustada si viene algo encima. */
function gestoActual(): Gesto {
  const c = carrera;
  if (c.terminada) return "mareo";
  if (feliz > 0) return "feliz";
  if (estado === "jugando") {
    const barriendo = c.barrida > 0;
    const peligro = c.obstaculos.some((o) => !(o.tipo === "colchoneta" && o.rampa) && o.z > c.z && o.z - c.z < (c.vel - (o.vz ?? 0)) * 0.42 && choca(o, c.carril, c.y, barriendo) && choca(o, c.x, c.y, barriendo));
    if (peligro) return "susto";
  }
  if (c.barrida > 0) return "barre";
  if (enAire(c)) return "salta";
  return "corre";
}

function polvo(x: number, z: number, n: number, fuerza: number, color = "rgba(220, 210, 230, 0.55)"): void {
  const y = carrera.suelo + 0.05;
  for (let k = 0; k < n; k++) {
    particulas.push({ x: x + (Math.random() - 0.5) * 0.4, y, z: z + Math.random() * 0.3, vx: (Math.random() - 0.5) * fuerza, vy: Math.random() * fuerza * 0.6, vida: 0.35 + Math.random() * 0.25, color, sigue: false, r: 0.05 + Math.random() * 0.05 });
  }
}

/** Al prender el jetpack: llamarada hacia el piso, nube de humo, onda en el piso y una sacudida. */
function despegue(): void {
  const x = carrera.x * CARRIL, z = carrera.z;
  sacudida = Math.max(sacudida, 0.45);
  navigator.vibrate?.([30, 20, 70]);
  ondas.push({ x, z, vida: 1, color: "#ff9a2e" });
  for (let k = 0; k < 26; k++) {
    const ang = Math.random() * Math.PI * 2, f = 2 + Math.random() * 4;
    particulas.push({ x: x + Math.cos(ang) * 0.2, y: carrera.y + 0.1, z: z + Math.sin(ang) * 0.2, vx: Math.cos(ang) * f, vy: 0.5 + Math.random() * 2.5, vida: 0.5 + Math.random() * 0.4, color: k % 3 === 0 ? "#fff3a8" : k % 3 === 1 ? "#ff9a2e" : "#ff5a2e", sigue: false, r: 0.08 + Math.random() * 0.08 });
  }
  polvo(x, z, 18, 5, "rgba(200, 200, 215, 0.6)");
}

/** El fuego que sueltan los termos al volar: más al despegar y al bajar frenando. */
function estela(dt: number): void {
  const fuerza = fuerzaPropulsores(carrera);
  if (fuerza <= 0) return;
  const n = Math.max(1, Math.round(fuerza * dt * 40));
  for (let k = 0; k < n; k++) {
    const lado = k % 2 ? 1 : -1;
    const humo = Math.random() < 0.3;
    particulas.push({
      x: carrera.x * CARRIL + lado * 0.22 + (Math.random() - 0.5) * 0.08, y: carrera.y + 0.35, z: carrera.z - 0.15,
      vx: (Math.random() - 0.5) * 0.8, vy: -2.5 * fuerza - Math.random() * 2,
      vida: humo ? 0.5 : 0.18 + 0.1 * fuerza, color: humo ? "rgba(210, 210, 225, 0.45)" : Math.random() < 0.5 ? "#ffd24a" : "#ff9a2e",
      sigue: false, r: humo ? 0.12 : 0.06 + 0.02 * fuerza,
    });
  }
}

function ciclo(ahora: number): void {
  registrarCuadro(ahora);
  const dt = pasoParejo(ahora, ultimo, 0.04);
  ultimo = ahora;
  reloj += dt;
  const aireAntes = enAire(carrera);
  const bajadaAntes = carrera.bajada;
  const pasoAntes = Math.floor((carrera.z * 2.2) / Math.PI);
  if (estado === "jugando" && monedaPausa > 0) {
    monedaPausa = Math.max(0, monedaPausa - dt);
    monedaAnim = Math.max(0, monedaAnim - dt);
  } else if (estado === "jugando") {
    const antes = puntos(carrera);
    const ev = avanzar(carrera, dt);
    monedaTiempo += dt;
    if (!monedaRecogida && monedaMetaPuntos !== null) {
      // Se coloca por delante, un poco antes de la meta, para alcanzarlo ahí (en los primeros 1000).
      // Si la pasó volando sin poder tomarla, se vuelve a colocar más adelante.
      if (monedaPos && monedaPerdidaVolando(carrera, monedaPos)) monedaPos = null;
      if (!monedaPos && puedeColocarMoneda(carrera) && puntos(carrera) >= monedaMetaPuntos - VISTA_DIBUJO) {
        // Colocar el premio exactamente sobre un batido seguro ya generado (nunca en fosa ni
        // obstáculo) y más allá de lo que se dibuja: entra desde el fondo con la niebla, como todo,
        // en vez de aparecer de la nada a media pista.
        const masAllaDeLaVista = carrera.z - CAM_ATRAS + VISTA_DIBUJO + 1;
        const b = carrera.batidos.find((x) => {
          if (x.tomado || x.z < masAllaDeLaVista) return false;
          const bloqueado = carrera.obstaculos.some(
            (o) => o.carril === x.carril && o.tipo !== "colchoneta" && o.tipo !== "fosa" && x.z >= o.z - 2.5 && x.z <= o.z + largoDe(o) + 2.5,
          );
          const enFosa = carrera.obstaculos.some(
            (o) => o.carril === x.carril && o.tipo === "fosa" && x.z >= o.z - 1 && x.z <= o.z + largoDe(o) + 1,
          ) && !carrera.obstaculos.some(
            (o) => o.carril === x.carril && o.tipo === "colchoneta" && x.z >= o.z && x.z <= o.z + largoDe(o),
          );
          return !bloqueado && !enFosa;
        });
        if (b) {
          b.tomado = true;
          monedaPos = { carril: b.carril, z: b.z, y: b.alto };
        }
      }
      if (monedaPos && Math.abs(carrera.z - monedaPos.z) < 2.2 && Math.abs(carrera.x - monedaPos.carril) < 0.6 && Math.abs((carrera.y + 0.85) - monedaPos.y) < 1.5 && premioTipo) {
        monedaRecogida = true;
        monedaAnim = DURACION_ANIM_MONEDA;
        monedaPausa = DURACION_ANIM_MONEDA;
        monedaAnimPos = { x: carrera.x * CARRIL, y: monedaPos.y, z: carrera.z };
        cobrarPremioPartida(premioTipo, vidas);
      }
    }
    if (monedaAnim > 0) monedaAnim = Math.max(0, monedaAnim - dt);
    if (ev === "x2" || ev === "iman" || ev === "jetpack" || ev === "resorte") {
      // Un poder: brinca de gusto, vibra y suelta chispas doradas (sin letreros).
      feliz = 0.8;
      navigator.vibrate?.([20, 30, 40]);
      for (let k = 0; k < 18; k++) {
        const ang = Math.random() * Math.PI * 2;
        particulas.push({ x: carrera.x * CARRIL, y: 0.9 + carrera.y, z: carrera.z + 0.4, vx: Math.cos(ang) * 3, vy: 1.5 + Math.random() * 3, vida: 0.7, color: k % 2 ? "#ffd24a" : "#fff6c9", sigue: true, r: 0.06 });
      }
    }
    if (ev === "x2" || ev === "iman" || ev === "jetpack" || ev === "resorte") alHazana("todosPoderes", carrera.poderesTomados.length);
    if (ev === "jetpack") despegue();
    if (ev === "batido") {
      feliz = 0.6;
      letreros.push({ texto: `+${PUNTOS_BATIDO * (carrera.x2 > 0 ? 2 : 1)}`, vida: 1 });
      for (let k = 0; k < 10; k++) {
        const ang = Math.random() * Math.PI * 2;
        particulas.push({ x: carrera.x * CARRIL, y: 0.9 + carrera.y, z: carrera.z + 0.4, vx: Math.cos(ang) * 2.2, vy: 1 + Math.random() * 2.5, vida: 0.55, color: k % 2 ? "#ff6fd8" : "#fff6c9", sigue: true, r: 0.05 });
      }
    }
    if (Math.floor(puntos(carrera) / 100) > Math.floor(antes / 100)) pop();
    const n = nivel(metros(carrera));
    if (n > nivelVisto) {
      nivelVisto = n;
      actualizar();
      const niv = q("#pr-nivel");
      if (niv) { niv.classList.remove("sube"); void niv.offsetWidth; niv.classList.add("sube"); }
      navigator.vibrate?.(25);
    }
    if (ev === "choque") {
      duracion = performance.now() - inicio;
      estado = "fin";
      sacudida = 0.9;
      polvo(carrera.x * CARRIL, carrera.z + 0.3, 14, 3);
      navigator.vibrate?.([40, 30, 60]);
      actualizar();
      terminarPartida();
    } else actualizarPuntos();
  } else if (estado === "inicio") {
    avanzar(carrera, dt);
    // La portada no acelera: corre siempre a la velocidad de salida.
    if (carrera.z > 200) carrera.z -= 200;
  }
  // Al caer de un salto se aplasta y levanta polvo; al correr, un poquito a cada paso.
  if (aireAntes && !enAire(carrera) && !carrera.terminada) { aterrizaje = 1; polvo(carrera.x * CARRIL, carrera.z, 8, 2.2); }
  const pasoAhora = Math.floor((carrera.z * 2.2) / Math.PI);
  if (pasoAhora !== pasoAntes && !enAire(carrera) && !carrera.terminada) polvo(carrera.x * CARRIL, carrera.z, carrera.barrida > 0 ? 3 : 1, 1.2);
  aterrizaje = Math.max(0, aterrizaje - dt * 5);
  // Jetpack: estela de fuego y humo mientras vuela; al tocar piso tras la bajada, onda y polvo.
  if (estado !== "fin") estela(dt);
  if (bajadaAntes > 0 && carrera.bajada === 0 && !carrera.terminada) {
    aterrizaje = 1;
    sacudida = Math.max(sacudida, 0.35);
    ondas.push({ x: carrera.x * CARRIL, z: carrera.z, vida: 1, color: "#7ef3ff" });
    polvo(carrera.x * CARRIL, carrera.z, 22, 4.5);
    navigator.vibrate?.(35);
  }
  for (const o of ondas) o.vida -= dt * 1.6;
  ondas = ondas.filter((o) => o.vida > 0);
  // Volando (jetpack o resorte), la cámara sube con ella para que se vea lo de abajo.
  const alturaCam = carrera.jetpack > 0 || carrera.bajada > 0 || carrera.resorte > 0 ? Math.max(carrera.suelo, carrera.y - 2) : carrera.suelo;
  camSuelo += (alturaCam - camSuelo) * Math.min(1, dt * 5);
  feliz = Math.max(0, feliz - dt);
  for (const p of particulas) {
    p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 9 * dt;
    if (p.sigue && estado === "jugando") p.z += carrera.vel * dt * 0.9;
  }
  particulas = particulas.filter((p) => p.vida > 0);
  if (particulas.length > 160) particulas = particulas.slice(-160);
  for (const l of letreros) l.vida -= dt * 1.4;
  letreros = letreros.filter((l) => l.vida > 0);
  sacudida = Math.max(0, sacudida - dt * 2.5);
  cuadro = requestAnimationFrame(ciclo);
  pintarSeguro(dibujar);
}

/**
 * La meta de un récord: franja a cuadros en el piso, dos postes y un letrero colgante con el
 * nombre y los puntos. Rosa los de los demás, dorado el del campeón (con corona), amarillo el tuyo.
 */
function pintarMeta(c: CanvasRenderingContext2D, v: ReturnType<typeof crearVista>, z: number, m: { texto: string; puntos: number; tuya: boolean; campeon: boolean }): void {
  const color = m.tuya ? "#ffd45c" : m.campeon ? "#ffb627" : "#ff4fd8";
  const oscuro = m.tuya ? "#5a4300" : m.campeon ? "#5a3a00" : "#4a0f3e";
  // La franja a cuadros en el piso, a lo ancho de los carriles.
  for (let k = 0; k < 12; k++) for (let f = 0; f < 2; f++) {
    const x0 = -ORILLA + (k * 2 * ORILLA) / 12;
    quadPiso(c, v, x0, x0 + (2 * ORILLA) / 12, 0.006, z + f * 0.35, z + (f + 1) * 0.35, (k + f) % 2 ? "#ffffff" : color);
  }
  // Los postes y el letrero.
  for (const lado of [-1, 1]) caja3d(c, v, lado * (ORILLA + 0.12) - 0.07, lado * (ORILLA + 0.12) + 0.07, 0, 4.05, z, z + 0.14, "#d9dde4", "#f4f6f9", "#9aa0aa");
  quadFrente(c, v, -ORILLA - 0.05, ORILLA + 0.05, 3.2, 4.0, z - 0.01, color);
  quadFrente(c, v, -ORILLA + 0.06, ORILLA - 0.06, 3.27, 3.93, z - 0.02, oscuro);
  textoEnFrente(c, v, -ORILLA + 0.1, ORILLA - 0.1, 3.3, 3.9, z - 0.03, `${m.campeon ? "👑 " : ""}${m.texto} · ${m.puntos}`, "#ffffff");
}

function arrancar(): void {
  cancelAnimationFrame(cuadro);
  reiniciarMedicion();
  ultimo = performance.now();
  cuadro = requestAnimationFrame(ciclo);
}

// ── Dibujo (el escenario en `pesaRunEscena.ts`, la mancuerna en `pesaRunMancuerna.ts`) ──

function dibujar(): void {
  const canvas = q<HTMLCanvasElement>("#pr-canvas");
  if (!canvas) return;
  const { w: W, h: H } = medidaLienzo(canvas);
  if (W === 0 || H === 0) return;
  // Un poco menos que los otros juegos (1.25): la escena llena la pantalla de detalle y en
  // teléfonos lentos costaba cuadros; a esta densidad casi no se nota.
  const dpr = densidadJuego();
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const c = canvas.getContext("2d");
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (sacudida > 0) c.translate((Math.random() - 0.5) * 12 * sacudida, (Math.random() - 0.5) * 8 * sacudida);
  const camZ = carrera.z - CAM_ATRAS;
  const v = crearVista(W, H, carrera.x * CARRIL * 0.55, CAM_ALTO + camSuelo, camZ, camZ + VISTA_DIBUJO);
  const fosas = carrera.obstaculos.filter((o) => o.tipo === "fosa" && o.carril === 0).map((o) => [o.z, o.z + largoDe(o)] as [number, number]);
  const pilas = carrera.obstaculos.filter((o) => o.tipo === "colchoneta");
  pintarPasillo(c, v, carrera.z, reloj, fosas);

  // De lo lejano a lo cercano: utilería, arcos, obstáculos, batidos y la mancuerna en su lugar.
  const cosas: Cosa[] = cosasDeEscena(c, v, reloj);
  // Dónde quedan los récords de los demás (y el tuyo): una meta a lo ancho de los carriles
  // (entrenador, 2026-11-27: "casi no se ve"). Los puntos no son solo metros (los batidos
  // suman), así que va donde se rebasaría ese récord sin tomar más batidos.
  // Se calcula una sola vez, al aparecer a la vista, y ahí se queda quieta como un obstáculo más
  // (entrenador, 2026-11-27: "se ve como que el letrero corre hacia mí"): antes se recalculaba
  // con cada batido y se acercaba 5 m de golpe.
  const falta = carrera.z - puntos(carrera);
  if (estado !== "inicio") for (const m of marcasDe(tabla)) {
    const llave = `${m.texto}|${m.puntos}`;
    let zr = metasFijas.get(llave);
    if (zr === undefined) {
      const calculada = m.puntos + falta;
      if (calculada > v.lejos) continue;
      zr = calculada;
      metasFijas.set(llave, zr);
    }
    if (zr < v.camZ + CAM_ATRAS - 1 || zr > v.lejos) continue;
    const superada = metros(carrera) + carrera.batidosTomados * PUNTOS_BATIDO > m.puntos;
    cosas.push({ z: zr, pintar: () => { c.globalAlpha = niebla(v, zr) * (superada ? 0.5 : 1); pintarMeta(c, v, zr, m); c.globalAlpha = 1; } });
  }
  for (const o of carrera.obstaculos) {
    if (o.z > v.lejos || o.z + largoDe(o) < v.camZ + 0.5) continue;
    if (o.tipo === "colchoneta") {
      // Las pilas, por tramos de 3 m: cada tramo se ordena por su orilla del fondo, así lo que
      // va encima (la mancuerna, los batidos) se pinta después, y lo que va a un lado o detrás
      // queda bien tapado por los tramos de enfrente. La cuña, aparte.
      const ini = o.z + (o.rampa ? RAMPA : 0), fin = Math.min(o.z + largoDe(o), v.lejos);
      if (o.rampa && o.z < v.lejos) cosas.push({ z: ini, pintar: () => { c.globalAlpha = niebla(v, o.z); pintarCunaDe(c, v, o); c.globalAlpha = 1; } });
      // Tramos de 4 m cerca (donde se nota el orden); de ahí al fondo, uno solo.
      const corte = v.camZ + DETALLE;
      for (let za = ini; za < fin - 0.01; za = za < corte ? za + 4 : fin) {
        const zb = za < corte ? Math.min(fin, za + 4) : fin;
        if (zb < v.camZ + 0.5) continue;
        cosas.push({ z: zb, pintar: () => { c.globalAlpha = niebla(v, za); pintarColchonetas(c, v, o, za, zb); c.globalAlpha = 1; } });
      }
      continue;
    }
    // La fosa es piso: va antes que todo.
    const orden = o.tipo === "fosa" ? Number.POSITIVE_INFINITY : o.z;
    // Lo que está encima de unas colchonetas se pinta igual, con la cámara bajada esa altura.
    const vo = o.base ? { ...v, camY: v.camY - o.base } : v;
    cosas.push({ z: orden, pintar: () => {
      c.globalAlpha = o.tipo === "fosa" ? 1 : niebla(v, o.z);
      if (o.tipo === "fosa") pintarFosa(c, v, o, pilas);
      else if (o.tipo === "banca") pintarBanca(c, vo, o);
      else if (o.tipo === "barra") pintarBarra(c, vo, o);
      else if (o.tipo === "carro") pintarCarro(c, vo, o, reloj);
      else pintarMaquina(c, vo, o);
      c.globalAlpha = 1;
    } });
  }
  for (const b of carrera.batidos) {
    // Los que jaló el imán vuelan hacia la mancuerna: de donde estaban a ella, conforme se acerca.
    if (b.jalado && b.z > carrera.z) {
      const f = Math.min(1, (b.z - carrera.z) / ALCANCE_IMAN);
      // (Entre dos carriles mientras vuela: `pintarBatido` solo multiplica el carril por su ancho.)
      const vuela = { ...b, carril: (carrera.x + (b.carril - carrera.x) * f) as Batido["carril"], alto: carrera.y + 0.6 + (b.alto - carrera.y - 0.6) * f, z: carrera.z + 0.3 + (b.z - carrera.z - 0.3) * f };
      cosas.push({ z: vuela.z, pintar: () => {
        const de = proyectar(v, vuela.carril * CARRIL, vuela.alto, vuela.z), a = proyectar(v, carrera.x * CARRIL, carrera.y + 0.6, carrera.z);
        c.strokeStyle = "rgba(255, 210, 74, 0.5)"; c.lineWidth = Math.max(1, de.s * 0.02);
        c.beginPath(); c.moveTo(de.x, de.y); c.lineTo(a.x, a.y); c.stroke();
        pintarBatido(c, v, vuela, reloj);
      } });
      continue;
    }
    if (b.tomado || b.z > v.lejos || b.z < v.camZ + 0.8) continue;
    cosas.push({ z: b.z, pintar: () => { c.globalAlpha = niebla(v, b.z); pintarBatido(c, v, b, reloj); c.globalAlpha = 1; } });
  }
  for (const p of carrera.poderes) {
    if (p.tomado || p.z > v.lejos || p.z < v.camZ + 0.8) continue;
    cosas.push({ z: p.z, pintar: () => { c.globalAlpha = niebla(v, p.z); pintarPoder(c, v, p, reloj); c.globalAlpha = 1; } });
  }
  if (!monedaRecogida && premioTipo && monedaPos && monedaPos.z <= v.lejos && monedaPos.z >= v.camZ + 0.8) {
    const mp = monedaPos;
    const pt = premioTipo;
    cosas.push({
      z: mp.z,
      pintar: () => {
        const p = proyectar(v, mp.carril * CARRIL, mp.y + 0.25, mp.z);
        c.globalAlpha = niebla(v, mp.z);
        pintarPremioBrillante(c, p.x, p.y, Math.max(10, p.s * 0.42), monedaTiempo, pt);
        c.globalAlpha = 1;
      },
    });
  }
  for (const o of ondas) {
    cosas.push({ z: o.z - 0.02, pintar: () => {
      const r = 0.4 + (1 - o.vida) * 2.6;
      const centro = proyectar(v, o.x, carrera.suelo + 0.02, o.z);
      const lado = proyectar(v, o.x + r, carrera.suelo + 0.02, o.z);
      const fondo = proyectar(v, o.x, carrera.suelo + 0.02, o.z + r);
      const rx = Math.abs(lado.x - centro.x), ry = Math.max(1, Math.abs(centro.y - fondo.y));
      c.save(); c.globalAlpha = Math.max(0, o.vida) * 0.85; c.strokeStyle = o.color;
      c.lineWidth = Math.max(2, centro.s * 0.08 * o.vida);
      c.beginPath(); c.ellipse(centro.x, centro.y, rx, ry, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    } });
  }
  const anim: AnimMancuerna = { reloj, gesto: gestoActual(), aterrizaje, suda: nivel(metros(carrera)) >= 3 };
  cosas.push({ z: carrera.z + 0.01, pintar: () => { pintarMancuerna(c, v, carrera, anim); pintarAccesorios(c, v, carrera, reloj); } });
  // Primero la utilería de las orillas (de lejos a cerca), luego lo de los carriles.
  cosas.sort((a, b) => (a.orilla === b.orilla ? b.z - a.z : a.orilla ? -1 : 1));
  for (const cosa of cosas) cosa.pintar();

  for (const p of particulas) {
    // El polvo que ya quedó atrás, junto a la cámara, se vería enorme.
    if (p.z < v.camZ + CAM_ATRAS - 0.9) continue;
    const pp = proyectar(v, p.x, p.y, p.z);
    c.globalAlpha = Math.max(0, Math.min(1, p.vida * 2));
    c.fillStyle = p.color; c.beginPath(); c.arc(pp.x, pp.y, Math.max(1, pp.s * p.r), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  if (estado === "jugando") lineasVelocidad(c, v, carrera.vel);
  const yo = proyectar(v, carrera.x * CARRIL, carrera.y + 1.4, carrera.z);
  for (const l of letreros) {
    c.save(); c.font = `900 ${Math.round(yo.s * 0.3)}px system-ui, sans-serif`; c.textAlign = "center"; c.lineJoin = "round";
    const y = yo.y - (1 - l.vida) * yo.s * 0.6;
    c.globalAlpha = Math.max(0, l.vida);
    c.strokeStyle = "#7a1a5c"; c.lineWidth = Math.max(2, yo.s * 0.05); c.strokeText(l.texto, yo.x, y);
    c.fillStyle = "#ffd45c"; c.fillText(l.texto, yo.x, y); c.restore();
  }
  if (monedaAnim > 0 && monedaAnimPos && premioTipo) {
    const pm = proyectar(v, monedaAnimPos.x, monedaAnimPos.y, Math.max(v.camZ + 1.2, monedaAnimPos.z));
    pintarAnimacionPremio(c, pm.x, pm.y, Math.max(12, pm.s * 0.44), 1 - monedaAnim / DURACION_ANIM_MONEDA, premioTipo, W, H);
  }
  if (premioTipo && estado === "jugando" && monedaTiempo < DURACION_AVISO_MONEDA) {
    pintarAvisoPremio(c, W, H, monedaTiempo, premioTipo);
  }
}

// ── Montaje ──────────────────────────────────────────────────────────────────

function ajustarMarco(): void {
  ajustarMarcoJuego(q("#pr-pantalla"));
}

/** Muestra u oculta el juego. La primera vez arma su DOM; al salir a media partida la pausa. */
export function mostrarPesaRun(contenedor: HTMLElement, visible: boolean, conexion: ApiJuego): void {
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
    contenedor.innerHTML = htmlPesaRun();
    conectar(contenedor);
    tabla = tabla ?? tablaGuardada();
  }
  prepararMarcoJuego(ajustarMarco);
  actualizar();
  arrancar();
  void cargarTabla();
}

function conectar(cont: HTMLElement): void {
  const pantalla = cont.querySelector<HTMLElement>("#pr-pantalla");
  pantalla?.addEventListener("pointerdown", (ev) => {
    if ((ev.target as HTMLElement).closest("button, .jd-hoja")) return;
    if (estado !== "jugando") return;
    ev.preventDefault();
    try { pantalla.setPointerCapture(ev.pointerId); } catch { /* sin captura también sirve */ }
    gesto = { x: ev.clientX, y: ev.clientY };
  });
  pantalla?.addEventListener("pointermove", (ev) => {
    if (!gesto || estado !== "jugando") return;
    const dx = ev.clientX - gesto.x, dy = ev.clientY - gesto.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < UMBRAL_GESTO) return;
    if (Math.abs(dx) > Math.abs(dy)) mover(dx < 0 ? "izquierda" : "derecha");
    else mover(dy < 0 ? "saltar" : "barrer");
    // Un solo movimiento por toque (entrenador, 2026-11-27: con un deslizar largo se cambiaba
    // de dos carriles): para otro, hay que levantar el dedo y volver a deslizar.
    gesto = null;
  });
  const soltar = () => { gesto = null; };
  pantalla?.addEventListener("pointerup", soltar);
  pantalla?.addEventListener("pointercancel", soltar);
  cont.addEventListener("click", (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-pr]");
    if (!b) return;
    const que = b.dataset.pr;
    if (que === "jugar" && !vidas.estado.ocupado) jugar();
    if (que === "usar-vida" || que === "comprar-vida") {
      void vidas.usar(que === "comprar-vida", () => { revivir(carrera); alRevivir(); estado = "pausa"; actualizar(); });
    }
    if (que === "seguir") { estado = "jugando"; inicio = performance.now() - duracion; actualizar(); }
    if (que === "pausar" && estado === "jugando") { estado = "pausa"; duracion = performance.now() - inicio; actualizar(); }
    if (que === "salir") salirDelJuego();
    if (que === "reintentar-guardar") reenviarPendientes();
    if (que === "marcador") { hoja = true; actualizar(); void cargarTabla(); }
    if (que === "cerrar-hoja") { hoja = false; actualizar(); }
  });
  const TECLAS: Readonly<Record<string, Accion>> = {
    ArrowLeft: "izquierda", a: "izquierda", ArrowRight: "derecha", d: "derecha",
    ArrowUp: "saltar", w: "saltar", " ": "saltar", ArrowDown: "barrer", s: "barrer",
  };
  document.addEventListener("keydown", (ev) => {
    if (cont.hidden || estado !== "jugando" || ev.repeat) return;
    const a = TECLAS[ev.key];
    if (a) { ev.preventDefault(); mover(a); }
  });
  vigilarMarcoJuego(() => { if (!cont.hidden) ajustarMarco(); });
}

/** Vista previa real en Canvas para la tienda. */
export function pintarVistaPreviaPesaRun(c: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const z = t * 14;
  const v = crearVista(W, H, 0, CAM_ALTO, z - CAM_ATRAS, z + 55);
  pintarPasillo(c, v, z, t, []);
  const car = nuevaCarrera();
  car.z = z;
  car.x = 0;
  car.carril = 0;
  car.vel = 14;
  pintarMancuerna(c, v, car, { reloj: t, gesto: "corre", aterrizaje: 0, suda: false });
}
