import { alEmpezarPartida, alHazana, alPuntos } from "./misionesEnJuego";
import { estaEnCola } from "../colaArcade";
import {
  ALTO_PASILLO,
  ANCHO_VISTA,
  PUNTOS_SCOOP,
  RADIO_JUGADOR,
  avanzar,
  metros,
  nivelDe,
  nuevoJuego,
  puntos,
  revivir,
  type JuegoTurboShake,
  zonaDe,
} from "../turboShake";
import { metaPremio, sortearPremioPartida, type TipoPremioPartida } from "../monedaPartida";
import { DURACION_ANIM_MONEDA, DURACION_AVISO_MONEDA, cobrarPremioPartida, pintarAnimacionPremio, pintarAvisoPremio, pintarPremioBrillante } from "./monedaPartida";
import { conPartida, htmlLista, type ApiJuego, type EnvioPartida, type TablaDiscos } from "./juegoDiscos";
import {
  ajustarMarcoJuego,
  botonesEsquinaJuego,
  densidadJuego,
  pintarSeguro,
  prepararMarcoJuego,
  registrarCuadro,
  rendimientoPausa,
  pasoParejo,
  reiniciarMedicion,
  salirDelJuego,
  vigilarMarcoJuego,
} from "./marcoJuego";
import { marcasDe } from "./marcasRecords";
import { escapar } from "./tarjetaDia";
import { pintarEscena } from "./turboShakeEscena";
import { crearVidas } from "./vidasJuego";

/**
 * Pantalla de Turbo Shake (lógica en `../turboShake.ts`, dibujo por zonas en `turboShakeEscena.ts`).
 * Vive en su propio contenedor (`#turboshake`) fuera del repintado de `main.ts`.
 */

type Estado = "inicio" | "jugando" | "pausa" | "fin";
type Guardado = "nada" | "guardando" | "listo" | "error";

const LLAVE_TABLA = "osfit:turboshake-tabla";

let caja: HTMLElement | null = null;
let api: ApiJuego | null = null;
let juego: JuegoTurboShake = nuevoJuego();
let estado: Estado = "inicio";
let guardado: Guardado = "nada";
let record = false;
let hoja = false;
let tabla: TablaDiscos | null = null;
let errorTabla = false;
let idPartida = 0;
let porConfirmar = 0;
let pendientes: { envio: EnvioPartida; id: number }[] = [];
let inicio = 0;
let duracion = 0;
let ultimo = 0;
let cuadro = 0;
let propulsando = false;
let anchoCss = 0;
let altoCss = 0;
let nivelVisto = 1;

const vidas = crearVidas(() => actualizar());

function tablaGuardada(): TablaDiscos | null {
  try {
    const t = JSON.parse(localStorage.getItem(LLAVE_TABLA) ?? "null") as TablaDiscos | null;
    return t && Array.isArray(t.filas) && typeof t.tuMejor === "number" ? t : null;
  } catch {
    return null;
  }
}

function guardarTablaLocal(t: TablaDiscos): void {
  try { localStorage.setItem(LLAVE_TABLA, JSON.stringify(t)); } catch { /* modo privado */ }
}

export function htmlTurboShake(): string {
  return `
    <div class="jd-pantalla ts-pantalla" id="ts-pantalla">
      <canvas id="ts-canvas" aria-label="Turbo Shake"></canvas>
      ${botonesEsquinaJuego("ts")}
      <div class="jd-vineta" aria-hidden="true"></div>
      <div class="jd-hud" aria-live="polite">
        <p class="jd-hud-puntos" id="ts-puntos">0</p>
        <p class="jd-hud-record">Récord <b id="ts-record">—</b></p>
      </div>
      <p class="jd-hud-nivel jd-nivel-abajo" id="ts-nivel"></p>
      <div class="jd-capa" id="ts-capa"></div>
      <section class="jd-hoja" id="ts-hoja" hidden aria-label="Marcador">
        <div class="jd-hoja-cabeza">
          <p class="jd-hoja-titulo">Marcador</p>
          <button type="button" class="jd-cerrar" data-ts="cerrar-hoja" aria-label="Cerrar">✕</button>
        </div>
        <p class="jd-hoja-tuyo" id="ts-tuyo"></p>
        <ol class="jd-lista" id="ts-lista"></ol>
        <button type="button" class="jd-boton" data-ts="jugar">Jugar</button>
      </section>
    </div>`;
}

export function htmlCapaTurboShake(
  e: Estado,
  total: number,
  m: number,
  scoops: number,
  g: Guardado,
  nuevoRecord: boolean,
  nivelAlcanzado = 1,
  seguir = "",
): string {
  if (e === "jugando") return "";
  if (e === "pausa") {
    return `<div class="jd-capa-caja"><p class="jd-capa-titulo">Pausa</p>
      <button type="button" class="jd-boton" data-ts="seguir">Reanudar</button>
      <button type="button" class="jd-boton secundario" data-ts="salir">Salir al Arcade</button>
      ${rendimientoPausa()}</div>`;
  }
  if (e === "inicio") {
    return `
      <div class="jd-capa-caja">
        <p class="jd-capa-marca">OSFIT · Arcade</p>
        <p class="jd-capa-titulo">Turbo Shake</p>
        <p class="jd-capa-texto">Mantén presionado para encender el termo propulsor y suelta para bajar. Esquiva rayos, láseres y cohetes. Cada metro vale 1 punto y cada scoop, ${PUNTOS_SCOOP}. ¡Atrapa vehículos e imanes!</p>
        <button type="button" class="jd-boton" data-ts="jugar">Jugar</button>
        <button type="button" class="jd-boton secundario" data-ts="marcador">Ver marcador</button>
      </div>`;
  }
  const nota = g === "error"
    ? `<p class="jd-capa-nota error">No se pudo guardar tu puntuación. <button type="button" class="jd-enlace" data-ts="reintentar-guardar">Intentar de nuevo</button></p>`
    : "";
  return `
    <div class="jd-capa-caja fin">
      ${nuevoRecord ? `<p class="jd-capa-record">¡Nuevo récord!</p>` : `<p class="jd-capa-marca">¡Chispas!</p>`}
      <p class="jd-capa-puntos">${total}</p>
      <p class="jd-capa-texto">${m} m · ${scoops} ${scoops === 1 ? "scoop" : "scoops"} · Nivel ${nivelAlcanzado}, ${escapar(zonaDe(nivelAlcanzado))}</p>
      ${nota}
      ${seguir}
      <button type="button" class="jd-boton${seguir ? " secundario" : ""}" data-ts="jugar">Reintentar</button>
      <button type="button" class="jd-boton secundario" data-ts="marcador">Ver marcador</button>
    </div>`;
}

function q<T extends HTMLElement>(s: string): T | null {
  return caja?.querySelector<T>(s) ?? null;
}

function actualizarPuntosYNivel(): void {
  const total = estado === "inicio" ? 0 : puntos(juego);
  // Misiones (2026-12-08): el aviso sale en el momento en que llegas a los puntos.
  if (estado === "jugando") alPuntos("turboShake", total, tabla ? tabla.tuMejor : undefined);
  const el = q("#ts-puntos");
  const texto = String(total);
  if (el && el.textContent !== texto) el.textContent = texto;

  const niv = nivelDe(total);
  if (niv !== nivelVisto || estado === "inicio") {
    nivelVisto = niv;
    const elNiv = q("#ts-nivel");
    const txtNiv = `Nivel ${nivelVisto} · ${zonaDe(nivelVisto)}`;
    if (elNiv && elNiv.textContent !== txtNiv) elNiv.textContent = txtNiv;
  }
}

function actualizar(): void {
  if (!caja) return;
  const total = estado === "inicio" ? 0 : puntos(juego);
  actualizarPuntosYNivel();
  const rec = q("#ts-record");
  if (rec) rec.textContent = tabla && tabla.tuMejor > 0 ? String(tabla.tuMejor) : "—";
  q("#ts-pantalla")?.classList.toggle("en-juego", estado === "jugando");

  const capa = q("#ts-capa");
  if (capa) {
    const html = htmlCapaTurboShake(
      estado,
      total,
      metros(juego),
      juego.scoopsTomados,
      guardado,
      record,
      nivelDe(total),
      vidas.html("ts"),
    );
    if (capa.dataset.html !== html) { capa.innerHTML = html; capa.dataset.html = html; }
    capa.hidden = estado === "jugando" || hoja;
  }

  const h = q("#ts-hoja");
  if (h) h.hidden = !hoja;

  const lista = q("#ts-lista");
  if (lista) {
    const html = htmlLista(tabla, errorTabla);
    if (lista.dataset.html !== html) { lista.innerHTML = html; lista.dataset.html = html; }
  }

  const tuyo = q("#ts-tuyo");
  if (tuyo) {
    const mio = tabla?.filas.find((f) => f.esTuyo);
    tuyo.textContent = mio ? `Vas en el lugar #${mio.puesto} con ${mio.puntos} puntos.` : tabla ? "Juega una partida para entrar al marcador." : "";
  }
}

async function cargarTabla(): Promise<void> {
  if (!api) return;
  try {
    const t = await api.tabla();
    if (t.tuMejor >= porConfirmar) porConfirmar = 0;
    tabla = porConfirmar > t.tuMejor ? conPartida(t, porConfirmar, api.nombre).tabla : t;
    errorTabla = false;
    guardarTablaLocal(tabla);
  } catch {
    errorTabla = !tabla;
  }
  actualizar();
}

async function enviar(envio: EnvioPartida, id = ++idPartida, intento = 0): Promise<void> {
  if (!api) return;
  if (intento === 0) {
    guardado = "guardando";
    if (tabla) {
      const local = conPartida(tabla, envio.apilados, api.nombre, envio.revividas);
      tabla = local.tabla;
      if (local.record) record = true;
    }
    if (envio.apilados > porConfirmar) porConfirmar = envio.apilados;
    actualizar();
  }
  try {
    const r = await api.guardar(envio);
    if (r.tabla.tuMejor >= porConfirmar) porConfirmar = 0;
    tabla = porConfirmar > r.tabla.tuMejor ? conPartida(r.tabla, porConfirmar, api.nombre).tabla : r.tabla;
    guardarTablaLocal(tabla);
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

function alRevivir(): void {
  record = false;
}

let premioTipo: TipoPremioPartida | null = null;
let monedaMetaPuntos: number | null = null;
let monedaPos: { x: number; y: number } | null = null;
let monedaRecogida = false;
let monedaAnim = 0;
let monedaAnimPos: { x: number; y: number } | null = null;
let monedaTiempo = 0;
let monedaPausa = 0;

function jugar(): void {
  juego = nuevoJuego();
  estado = "jugando";
  propulsando = false;
  guardado = "nada";
  record = false;
  hoja = false;
  nivelVisto = 1;
  premioTipo = sortearPremioPartida();
  // Misiones: las de jugar partidas avisan unos segundos después de empezar.
  alEmpezarPartida("turboShake");
  monedaMetaPuntos = premioTipo ? metaPremio("turbo") : null;
  monedaPos = null;
  monedaRecogida = false;
  monedaAnim = 0;
  monedaAnimPos = null;
  monedaTiempo = 0;
  monedaPausa = 0;
  vidas.nuevaPartida();
  inicio = performance.now();
  duracion = 0;
  ultimo = 0;
  reiniciarMedicion();
  actualizar();
}

function terminar(): void {
  estado = "fin";
  propulsando = false;
  duracion = Math.round(performance.now() - inicio);
  vidas.alMorir();
  const total = puntos(juego);
  record = total > 0 && (!tabla || total > tabla.tuMejor);
  actualizar();
  if (total > 0) {
    void enviar({
      apilados: total,
      puntos: total,
      duracionMs: duracion,
      revividas: vidas.estado.usadas,
      vehiculos: juego.vehiculosTomados.length,
    });
  }
}

function ajustarMarco(): void {
  const pantalla = q("#ts-pantalla");
  const cv = q<HTMLCanvasElement>("#ts-canvas");
  if (!pantalla || !cv) return;

  const vv = window.visualViewport;
  const vw = Math.round(vv?.width ?? window.innerWidth);
  const vh = Math.round(vv?.height ?? window.innerHeight);
  const rotar = vh > vw;

  pantalla.classList.toggle("ts-horizontal", rotar);
  if (rotar) {
    // En vertical se rota 90° para jugar en formato panorámico usando el 100% de la pantalla.
    pantalla.style.top = "50%";
    pantalla.style.bottom = "auto";
    pantalla.style.width = `${vh}px`;
    pantalla.style.height = `${vw}px`;
    anchoCss = vh;
    altoCss = vw;
  } else {
    pantalla.style.width = "100vw";
    pantalla.style.height = "";
    ajustarMarcoJuego(pantalla);
    const r = pantalla.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    anchoCss = r.width;
    altoCss = r.height;
  }

  const dpr = densidadJuego();
  const w = Math.max(1, Math.round(anchoCss * dpr));
  const h = Math.max(1, Math.round(altoCss * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}

function ciclo(ahora: number): void {
  cuadro = requestAnimationFrame(ciclo);
  if (estado === "jugando" && monedaPausa > 0) {
    registrarCuadro(ahora);
    const dt = ultimo > 0 ? pasoParejo(ahora, ultimo, 0.05) : 0.016;
    ultimo = ahora;
    monedaPausa = Math.max(0, monedaPausa - dt);
    monedaAnim = Math.max(0, monedaAnim - dt);
  } else if (estado === "jugando") {
    registrarCuadro(ahora);
    const dt = ultimo > 0 ? pasoParejo(ahora, ultimo, 0.05) : 0.016;
    ultimo = ahora;
    const vehiculosAntes = juego.vehiculosTomados.length;
    avanzar(juego, dt, juego.muriendo ? false : propulsando);
    if (juego.vehiculosTomados.length > vehiculosAntes) alHazana("todosVehiculos", juego.vehiculosTomados.length);
    monedaTiempo += dt;
    if (!juego.muriendo && !monedaRecogida && monedaMetaPuntos !== null) {
      // Sale fuera de la vista, a la derecha, un poco antes de la meta para alcanzarlo ahí (en los
      // primeros 300): entra a la pantalla con su aviso en la orilla.
      if (!monedaPos && puntos(juego) >= monedaMetaPuntos - (ANCHO_VISTA + 10) && juego.laseres.length === 0) {
        const mx = juego.x + ANCHO_VISTA + 10;
        const my = 1.5 + Math.random() * (ALTO_PASILLO - 3.0);
        const cercaRayo = juego.rayos.some((r) => Math.abs((r.x1 + r.x2) / 2 - mx) < 3.0 && Math.abs((r.y1 + r.y2) / 2 - my) < 2.2);
        if (!cercaRayo) monedaPos = { x: mx, y: my };
      }
      if (monedaPos) {
        // Si se generó un rayo encima después de colocar el premio, moverlo a la altura más despejada.
        const chocaRayo = (y: number) => juego.rayos.some(
          (r) => Math.min(r.x1, r.x2) - 1.4 <= monedaPos!.x && Math.max(r.x1, r.x2) + 1.4 >= monedaPos!.x
            && Math.min(r.y1, r.y2) - 1.1 <= y && Math.max(r.y1, r.y2) + 1.1 >= y,
        );
        if (chocaRayo(monedaPos.y)) {
          const segura = [1.2, ALTO_PASILLO / 2, ALTO_PASILLO - 1.2].find((y) => !chocaRayo(y));
          if (segura !== undefined) monedaPos.y = segura;
        }
      }
      if (monedaPos && Math.hypot(juego.x - monedaPos.x, (juego.y + RADIO_JUGADOR) - monedaPos.y) < RADIO_JUGADOR + 0.55 && premioTipo) {
        monedaRecogida = true;
        monedaAnim = DURACION_ANIM_MONEDA;
        monedaPausa = DURACION_ANIM_MONEDA;
        monedaAnimPos = { ...monedaPos };
        cobrarPremioPartida(premioTipo, vidas);
      }
    }
    if (monedaAnim > 0) monedaAnim = Math.max(0, monedaAnim - dt);
    if (juego.muriendo) propulsando = false;
    if (juego.muerto) terminar();
    else if (!juego.muriendo) actualizarPuntosYNivel();
  } else {
    ultimo = ahora;
  }

  const cv = q<HTMLCanvasElement>("#ts-canvas");
  const ctx = cv?.getContext("2d");
  if (!cv || !ctx || anchoCss <= 0 || altoCss <= 0) return;
  const { w, h } = { w: anchoCss, h: altoCss };
  const dpr = cv.width / w;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pintarSeguro(() => {
    pintarEscena(ctx, w, h, juego);
    if (!monedaRecogida && premioTipo && monedaPos) {
      const escala = h / (ALTO_PASILLO + 0.85);
      const pisoY = (h - ALTO_PASILLO * escala) * 0.44 + ALTO_PASILLO * escala;
      const mx = (monedaPos.x - juego.x + 3.0) * escala;
      const my = pisoY - monedaPos.y * escala;
      const esVida = premioTipo === "vida";
      if (mx > w) {
        // Alerta brillante en el borde derecho mientras se aproxima el premio (como la de misiles)
        ctx.save();
        ctx.strokeStyle = esVida ? "#ff4d7d" : "#ffd43b";
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(0, my);
        ctx.lineTo(w, my);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        if (Math.sin(monedaTiempo * 18) > -0.25) {
          const tam = escala * 0.78;
          const ax = w - escala * 0.96;
          const cx = ax + tam / 2;
          const grad = ctx.createRadialGradient(cx, my, tam * 0.15, cx, my, tam * 1.15);
          grad.addColorStop(0, esVida ? "rgba(255, 210, 225, 0.85)" : "rgba(255, 243, 160, 0.85)");
          grad.addColorStop(1, "rgba(255, 212, 59, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, my, tam * 1.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = esVida ? "#be123c" : "#f59f00";
          ctx.strokeStyle = esVida ? "#fff0f5" : "#fff9db";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(ax, my - tam / 2, tam, tam, 8);
          ctx.fill();
          ctx.stroke();

          pintarPremioBrillante(ctx, cx, my, tam * 0.24, monedaTiempo, premioTipo);
        }
        ctx.restore();
      } else if (mx > -50) {
        pintarPremioBrillante(ctx, mx, my, Math.max(12, escala * 0.36), monedaTiempo, premioTipo);
      }
    }
    if (monedaAnim > 0 && monedaAnimPos && premioTipo) {
      const escala = h / (ALTO_PASILLO + 0.85);
      const pisoY = (h - ALTO_PASILLO * escala) * 0.44 + ALTO_PASILLO * escala;
      const mx = (monedaAnimPos.x - juego.x + 3.0) * escala;
      const my = pisoY - monedaAnimPos.y * escala;
      pintarAnimacionPremio(ctx, mx, my, Math.max(13, escala * 0.38), 1 - monedaAnim / DURACION_ANIM_MONEDA, premioTipo, w, h);
    }
    if (premioTipo && estado === "jugando" && monedaTiempo < DURACION_AVISO_MONEDA) {
      pintarAvisoPremio(ctx, w, h, monedaTiempo, premioTipo);
    }
  });
}

function arrancar(): void {
  cancelAnimationFrame(cuadro);
  ultimo = 0;
  reiniciarMedicion();
  cuadro = requestAnimationFrame(ciclo);
}

/** Muestra u oculta el juego. La primera vez arma su DOM; al salir a media partida la pausa. */
export function mostrarTurboShake(contenedor: HTMLElement, visible: boolean, conexion: ApiJuego): void {
  vidas.conectar(conexion.vidas);
  const estaba = !contenedor.hidden;
  if (estaba === visible && caja) return;
  contenedor.hidden = !visible;
  if (!visible) {
    propulsando = false;
    if (estado === "jugando") { estado = "pausa"; duracion = performance.now() - inicio; }
    cancelAnimationFrame(cuadro);
    actualizar();
    return;
  }
  if (caja !== contenedor) {
    caja = contenedor;
    api = conexion;
    contenedor.innerHTML = htmlTurboShake();
    conectar(contenedor);
    tabla = tabla ?? tablaGuardada();
  }
  prepararMarcoJuego(ajustarMarco);
  actualizar();
  arrancar();
  void cargarTabla();
}

function conectar(cont: HTMLElement): void {
  const pantalla = cont.querySelector<HTMLElement>("#ts-pantalla");
  pantalla?.addEventListener("pointerdown", (ev) => {
    if ((ev.target as HTMLElement).closest("button, .jd-hoja")) return;
    if (estado !== "jugando" || juego.muriendo) return;
    ev.preventDefault();
    propulsando = true;
    try { pantalla.setPointerCapture(ev.pointerId); } catch { /* sin captura también sirve */ }
  });
  const soltar = () => { propulsando = false; };
  pantalla?.addEventListener("pointerup", soltar);
  pantalla?.addEventListener("pointercancel", soltar);

  cont.addEventListener("click", (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-ts]");
    if (!b) return;
    const que = b.dataset.ts;
    if (que === "jugar" && !vidas.estado.ocupado) jugar();
    if (que === "usar-vida" || que === "comprar-vida") {
      void vidas.usar(que === "comprar-vida", () => {
        revivir(juego);
        alRevivir();
        estado = "pausa";
        actualizar();
      });
    }
    if (que === "seguir") { estado = "jugando"; inicio = performance.now() - duracion; ultimo = 0; actualizar(); }
    if (que === "pausar" && estado === "jugando") { estado = "pausa"; propulsando = false; duracion = performance.now() - inicio; actualizar(); }
    if (que === "salir") salirDelJuego();
    if (que === "reintentar-guardar") reenviarPendientes();
    if (que === "marcador") { hoja = true; actualizar(); void cargarTabla(); }
    if (que === "cerrar-hoja") { hoja = false; actualizar(); }
  });

  document.addEventListener("keydown", (ev) => {
    if (cont.hidden || estado !== "jugando" || juego.muriendo) return;
    if (ev.key === " " || ev.key === "ArrowUp" || ev.key === "w") {
      ev.preventDefault();
      propulsando = true;
    }
  });
  document.addEventListener("keyup", (ev) => {
    if (ev.key === " " || ev.key === "ArrowUp" || ev.key === "w") propulsando = false;
  });

  vigilarMarcoJuego(() => { if (!cont.hidden) ajustarMarco(); });
}

void marcasDe;
