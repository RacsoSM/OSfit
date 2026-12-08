/**
 * Mi espacio (entrenador, 2026-11-25; backlog 2, punto 29, fase 2): el lugar propio de cada
 * quien, un gimnasio en un cuarto visto un poco desde arriba (isométrico). Más adelante se
 * mejora con lo que se compre con Monedas y los demás lo pueden visitar.
 *
 * Por ahora solo lo ve quien tiene `pruebasEspacio` en su perfil (ver `puedeVer` en
 * `ventanas.ts`). Todo se dibuja a mano en un canvas, como los juegos.
 *
 * INACTIVO (entrenador, 2026-12-08): idea en pausa que probablemente no se publique. Se queda
 * apagado para las clientas y sin mantenimiento; ver el estado en `docs/backlog-2.md`, punto 29.
 */
import { escapar } from "./tarjetaDia";
import { caja, p, poligono, type Vista } from "./iso";
import { cajaDeLaPradera, vistaPradera, type Lugar, type LugarSecundario, type ObraVilla, type Zona } from "./pradera";
import { avanzarCamara, camara, camaraEnMovimiento, centrarCamara, conectarCamara, fijarLimites, ultimoFueArrastre, type Camara } from "./camaraPradera";
import { escenaRealista } from "./praderaEstilos";
import { mueblesCasaAcogedora, pintarCasaAcogedora } from "./casaAcogedora";
import { avanzarHabitante, nuevoHabitante, pintarHabitante, type Habitante } from "./habitante";
import type { Sexo } from "../datos";
import { ajustarMarcoJuego, vigilarMarcoJuego } from "./marcoJuego";
import { abrirDialogoLugar, abrirMejoras, actualizarHud, arrastrandoObjeto, cargarTienda, claveDeco, conectarTienda, decoParaPintar, elegirMascota, enAcomodo, htmlTienda, lugarDesbloqueado, mascotaElegida, mascotasActivas, nombreDeMascota, pintarAcomodo, poniendoBaldosas, soltarSeleccion, tocarMoneda, tocarPradera } from "./espacioTienda";
import { pastoDe } from "./espacioCatalogo";
import { TAMANO, alturaDeVuelo, avanzarMascota, nuevasMascotas, pintarMascota, type Mascota } from "./mascotas";

/** TEMPORAL: propuestas de estilo del cuarto (`osfit:espacio-estilo`: a, b, c). */
export type EstiloEspacio = "a" | "b" | "c";
function estiloGuardado(): EstiloEspacio {
  try { const v = globalThis.localStorage?.getItem("osfit:espacio-estilo"); return v === "b" || v === "c" ? v : "a"; } catch { return "a"; }
}
/** TEMPORAL: para las capturas, el cuarto con objetos de ejemplo (lo que se podrá comprar). */
function conEjemplos(): boolean {
  try { return globalThis.localStorage?.getItem("osfit:espacio-ejemplos") === "1"; } catch { return false; }
}

/**
 * Dónde está la persona dentro de Mi espacio: la pradera (la pantalla principal) o dentro de su
 * casa o su gimnasio. Vive aquí y no en la navegación: un repintado de la página no la regresa.
 */
let lugar: "pradera" | Lugar = "pradera";
let zonas: Zona[] = [];
let nombreDe = "";

const TITULOS: Record<"pradera" | Lugar, (q: string) => string> = {
  pradera: (q) => `El espacio de ${q}`,
  casa: (q) => `La casa de ${q}`,
  gimnasio: (q) => `El gimnasio de ${q}`,
  mansion: (q) => `La mansión de ${q}`,
  zoologico: (q) => `El zoológico de ${q}`,
  muelle: (q) => `El muelle de ${q}`,
  spa: (q) => `El spa de ${q}`,
};

/**
 * A toda la pantalla, como los juegos (`ajustarMarcoJuego`): de arriba hasta la barra de abajo,
 * sin recuadro. El ☰ queda encima; los letreros van sobre el dibujo.
 */
export function ventanaEspacio(nombre: string, sexoDelPerfil?: Sexo | null): string {
  nombreDe = nombre.trim().split(/\s+/)[0] ?? "";
  // Sin sexo en el perfil, el habitante es mujer (la mayoría de las clientas).
  sexo = sexoDelPerfil === "H" ? "H" : "M";
  return `
    <section class="espacio" id="espacio-pantalla" aria-label="Mi espacio">
      <canvas id="espacio-canvas" aria-label="${escapar(TITULOS[lugar](nombreDe))}"></canvas>
      <p class="espacio-aviso">Vista de pruebas · solo tú la ves</p>
      <button type="button" class="espacio-volver" data-espacio-volver ${lugar === "pradera" ? "hidden" : ""}>← Pradera</button>
      <button type="button" class="espacio-centrar" data-espacio-centrar aria-label="Regresar la vista" ${lugar === "pradera" ? "" : "hidden"}>🏠</button>
      <div class="espacio-pie">
        <p class="espacio-nombre" id="espacio-nombre">${escapar(TITULOS[lugar](nombreDe))}</p>
        <p class="espacio-pista" id="espacio-pista" ${lugar === "pradera" ? "" : "hidden"}>Arrastra para moverte, pellizca para acercar y toca para entrar.</p>
      </div>
      ${htmlTienda()}
    </section>`;
}

/** Pone la pantalla entre arriba y la barra, y vuelve a dibujar (al abrir y al cambiar el tamaño). */
export function acomodarEspacio(): void {
  const pantalla = document.querySelector<HTMLElement>("#espacio-pantalla");
  if (!pantalla) return;
  ajustarMarcoJuego(pantalla);
  cargarTienda(() => dibujarEspacio());
  dibujarEspacio();
  actualizarHud(lugar === "pradera");
}

function ir(a: "pradera" | Lugar): void {
  lugar = a;
  soltarSeleccion();
  const volver = document.querySelector<HTMLElement>("[data-espacio-volver]");
  if (volver) volver.hidden = a === "pradera";
  const nombre = document.querySelector<HTMLElement>("#espacio-nombre");
  if (nombre) nombre.textContent = TITULOS[a](nombreDe);
  const pista = document.querySelector<HTMLElement>("#espacio-pista");
  if (pista) pista.hidden = a !== "pradera";
  const centrar = document.querySelector<HTMLElement>("[data-espacio-centrar]");
  if (centrar) centrar.hidden = a !== "pradera";
  actualizarHud(a === "pradera");
  dibujarEspacio();
}

let conectado = false;
/** Una sola vez: los toques se escuchan en el documento, así sobreviven a los repintados. */
export function conectarEspacio(): void {
  if (conectado) return;
  conectado = true;
  vigilarMarcoJuego(acomodarEspacio);
  conectarTienda();
  // La cámara de la pradera: arrastrar, pellizcar y doble toque (no mientras se arrastra un objeto).
  conectarCamara(() => lugar === "pradera", arrastrandoObjeto, poniendoBaldosas);
  document.addEventListener("click", (ev) => {
    const el = ev.target as HTMLElement;
    if (el.closest("[data-espacio-volver]")) { ir("pradera"); return; }
    if (el.closest("[data-espacio-centrar]")) { centrarCamara(); return; }
    const canvas = el.closest<HTMLCanvasElement>("#espacio-canvas");
    if (!canvas) return;
    // Si el dedo arrastró la vista, no fue un toque.
    if (lugar === "pradera" && ultimoFueArrastre()) return;
    const r = canvas.getBoundingClientRect();
    const x = ev.clientX - r.left, y = ev.clientY - r.top;
    // Las mascotas se tocan en cualquier lugar (para acariciarlas).
    let mascota: string | null = null, dist = Infinity;
    for (const m of dondeMascotas) { const d = Math.hypot(x - m.x, y - m.y); if (d < m.r && d < dist) { dist = d; mascota = m.id; } }
    if (mascota) { elegirMascota(mascota); return; }
    if (lugar !== "pradera") return;
    // Una moneda suelta gana a todo lo demás: está encima.
    if (tocarMoneda(ev.clientX, ev.clientY)) return;
    // (Con algo elegido o en "Acomodar", no se entra a los edificios.)
    if (enAcomodo()) { tocarPradera(ev.clientX, ev.clientY); return; }
    // Las zonas de los edificios se calcularon con la cámara de cuando se pintó el fondo.
    const xb = (x - trans.tx) / trans.a, yb = (y - trans.ty) / trans.a;
    const tocada = zonas.find((z) => xb >= z.x && xb <= z.x + z.w && yb >= z.y && yb <= z.y + z.h);
    if (tocada) {
      if (tocada.lugar === "casa" && !lugarDesbloqueado("casaArreglada")) { abrirDialogoLugar("casaArreglada"); return; }
      if (!lugarDesbloqueado(tocada.lugar)) { abrirDialogoLugar(tocada.lugar as LugarSecundario | ObraVilla); return; }
      // A la casa y al gimnasio se entra; los lugares secundarios se mejoran desde fuera.
      if (tocada.lugar === "casa" || tocada.lugar === "gimnasio") { ir(tocada.lugar); return; }
      if (tocada.lugar === "mansion" || tocada.lugar === "zoologico" || tocada.lugar === "muelle" || tocada.lugar === "spa") abrirMejoras(tocada.lugar);
      return;
    }
    // Fuera de los edificios: un árbol o maleza se elige para quitarlo.
    tocarPradera(ev.clientX, ev.clientY);
  });
}

// ── Isométrico ──────────────────────────────────────────────────────────────

/** Cuántos cuadros tiene el piso por lado. */
const N = 6;

/** Un rectángulo pegado a la pared de atrás-izquierda (j = 0), de i0 a i1 y de z0 a z1. */
function enParedIzq(v: Vista, i0: number, i1: number, z0: number, z1: number, relleno: string | CanvasGradient, borde?: string): void {
  poligono(v, [p(v, i0, 0, z0), p(v, i1, 0, z0), p(v, i1, 0, z1), p(v, i0, 0, z1)], relleno, borde);
}
/** Igual, en la pared de atrás-derecha (i = 0), de j0 a j1. */
function enParedDer(v: Vista, j0: number, j1: number, z0: number, z1: number, relleno: string | CanvasGradient, borde?: string): void {
  poligono(v, [p(v, 0, j0, z0), p(v, 0, j1, z0), p(v, 0, j1, z1), p(v, 0, j0, z1)], relleno, borde);
}

interface Paleta {
  fondo: [string, string];
  piso: [string, string];
  lineaPiso: string;
  paredIzq: string;
  paredDer: string;
  zoclo: string;
  tapete: [string, string, string];
}

const PALETAS: Record<EstiloEspacio, Paleta> = {
  // A · Neón nocturno: el Arcade hecho cuarto.
  a: { fondo: ["#0d0b16", "#1d1033"], piso: ["#1a1430", "#120e22"], lineaPiso: "rgba(126, 243, 255, 0.35)", paredIzq: "#2a1d4d", paredDer: "#22183f", zoclo: "#ff3bd4", tapete: ["#ff3bd4", "#b0218f", "#8d1a73"] },
  // B · Loft cálido: madera, ladrillo y la luz del atardecer.
  b: { fondo: ["#2b1a14", "#4a2c1f"], piso: ["#b07a4a", "#8f5f36"], lineaPiso: "rgba(70, 40, 15, 0.35)", paredIzq: "#e9dcc8", paredDer: "#dccdb6", zoclo: "#6b4428", tapete: ["#3f9e7a", "#2e7a5d", "#245f48"] },
  // C · Pixel 8 bits: colores planos de consola vieja.
  c: { fondo: ["#1b1b3a", "#2d2d5a"], piso: ["#5b7bd6", "#4a66b8"], lineaPiso: "rgba(20, 30, 80, 0.5)", paredIzq: "#f2a65a", paredDer: "#d98a42", zoclo: "#3a2a6b", tapete: ["#ff5c8a", "#d13a6a", "#a82a54"] },
};

function vistaPara(c: CanvasRenderingContext2D, W: number, H: number): Vista {
  // Que quepa todo: a lo ancho mide N cuadros; a lo alto, el piso (N medios cuadros) más la pared.
  const alto = 3;
  const tw = Math.min((W * 0.92) / N, (2 * H * 0.9) / (N + alto));
  const th = tw / 2;
  const total = (N + alto) * th;
  return { c, tw, th, alto, ox: W / 2, oy: (H - total) / 2 + alto * th };
}

/** El fondo ya dibujado (lo pesado: pasto, árboles, edificios), para no repintarlo en cada cuadro. */
/** Un recorte ya dibujado (un árbol, un edificio) y su profundidad. */
interface Recorte {
  orden: number; lienzo: HTMLCanvasElement; x: number; y: number; w: number; h: number;
  /** Para los muebles: la caja de piso que ocupan (ver `tapa`). */
  base?: { i0: number; i1: number; j0: number; j1: number };
}

/**
 * Si el recorte queda delante del personaje (y lo tapa). Un árbol (un punto) tapa si su base está
 * más abajo en pantalla (i + j mayor). Un mueble (una caja) solo tapa si el personaje está en la
 * zona de atrás de la caja: así, de pie junto al sillón o sentado en él, no queda tapado.
 */
export function tapa(r: Pick<Recorte, "orden" | "base">, i: number, j: number): boolean {
  if (!r.base) return r.orden > i + j;
  const b = r.base;
  return i <= b.i1 && j <= b.j1 && (i < b.i0 || j < b.j0);
}
/**
 * Lo ya dibujado del lugar, para no repintarlo en cada cuadro. En la pradera va por capas: el
 * suelo, un recorte por cada cosa parada en ella (ordenados por profundidad) y la viñeta; en
 * cada cuadro el personaje se mete entre los recortes según dónde va. Los cuartos van completos.
 */
let fondo: { clave: string; lienzo: HTMLCanvasElement; pixel: boolean; recortes: Recorte[]; encima: HTMLCanvasElement | null; cam: Camara; margen: number } | null = null;
/**
 * La pradera se pinta con un margen alrededor de la pantalla (la mitad de cada lado), con la
 * cámara de ese momento; al mover la cámara se corre y se escala ese fondo, y al soltar (o si se
 * sale del margen) se vuelve a pintar nítido. `trans`: cómo se dibuja ahora (fondo → pantalla).
 */
const MARGEN = 0.5;
let trans = { a: 1, tx: 0, ty: 0 };
let camHorneo = "";
let ultimoHorneo = 0;
let habitante: Habitante | null = null;
/** Las mascotas que andan contigo en el lugar donde estás (y de qué lista salieron). */
let mascotas: Mascota[] = [];
let claveMascotas = "";
/** Dónde quedó dibujada cada mascota en el último cuadro (para tocarlas). */
let dondeMascotas: { id: string; x: number; y: number; r: number }[] = [];
let sexo: Sexo = "M";
let ciclo = 0;
let ultimo = 0;

/**
 * Dibuja lo que toca (la pradera, la casa o el gimnasio) en `#espacio-canvas` y arranca la
 * animación del habitante. El fondo se dibuja una vez por lugar y tamaño; cada cuadro solo lo
 * copia y pinta al habitante encima. La animación se detiene sola al salir de Mi espacio.
 */
export function dibujarEspacio(estilo: EstiloEspacio = estiloGuardado(), ejemplos = conEjemplos()): void {
  const canvas = document.querySelector<HTMLCanvasElement>("#espacio-canvas");
  if (!canvas) return;
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (W === 0 || H === 0) return;
  const pixel = lugar !== "pradera" && estilo === "c";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (lugar === "pradera") { const c = canvas.getContext("2d"); if (c) fijarLimites(W, H, cajaDeLaPradera(c, W, H)); }
  const clave = `${lugar}|${W}|${H}|${dpr}|${estilo}|${ejemplos}|${lugar === "pradera" ? claveDeco() + camHorneo : ""}`;
  if (!fondo || fondo.clave !== clave) {
    const sinCamara = { cam: { z: 1, dx: 0, dy: 0 }, margen: 0 };
    fondo = lugar === "pradera" ? { clave, pixel: false, cam: { ...camara }, margen: MARGEN, ...pintarPraderaEnCapas(W, H, dpr) }
      : pixel ? { clave, lienzo: pintarFondo(W, H, dpr, estilo, ejemplos, pixel), pixel, recortes: [], encima: null, ...sinCamara }
      : { clave, pixel: false, encima: null, ...sinCamara, ...pintarCuartoEnCapas(W, H, dpr, estilo, ejemplos, lugar) };
    ultimoHorneo = performance.now();
  }
  const lugarActor = lugar === "pradera" || lugar === "casa" || lugar === "gimnasio" ? lugar : "casa";
  if (!habitante || habitante.lugar !== lugarActor) habitante = nuevoHabitante(lugarActor, performance.now() / 1000);
  // Que el navegador no suavice los cuadritos al agrandar el canvas.
  canvas.style.imageRendering = pixel ? "pixelated" : "";
  if (!ciclo) { ultimo = performance.now(); ciclo = requestAnimationFrame(cuadro); }
}

/** El fondo de un cuarto (la casa o el gimnasio), en un lienzo aparte del tamaño del canvas. */
function pintarFondo(W: number, H: number, dpr: number, estilo: EstiloEspacio, ejemplos: boolean, pixel: boolean): HTMLCanvasElement {
  // En 8 bits se dibuja chiquito y se agranda sin suavizar: así salen los cuadritos.
  const escala = pixel ? 3 : 1;
  const final = document.createElement("canvas");
  final.width = Math.round(W * dpr); final.height = Math.round(H * dpr);
  const lienzo = pixel ? document.createElement("canvas") : final;
  if (pixel) { lienzo.width = Math.round(W / escala); lienzo.height = Math.round(H / escala); }
  const c = lienzo.getContext("2d");
  if (!c) return final;
  if (!pixel) c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cw = pixel ? lienzo.width : W, ch = pixel ? lienzo.height : H;
  // (La pradera va por capas: `pintarPraderaEnCapas`.)
  zonas = [];
  if (lugar !== "pradera") {
    const v = pintarCuarto(c, cw, ch, estilo, ejemplos, lugar);
    for (const m of mueblesDelCuarto(v, estilo, ejemplos, lugar).sort((a, b) => ordenDe(a) - ordenDe(b))) m.pinta();
  }
  if (pixel) {
    const d = final.getContext("2d");
    if (d) { d.imageSmoothingEnabled = false; d.drawImage(lienzo, 0, 0, final.width, final.height); }
  }
  return final;
}

function lienzoDe(w: number, h: number, dpr: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const l = document.createElement("canvas");
  l.width = Math.max(1, Math.round(w * dpr)); l.height = Math.max(1, Math.round(h * dpr));
  return [l, l.getContext("2d")];
}

/** La pradera por capas: el suelo, un recorte por cosa y la viñeta. Calcula las zonas tocables. */
function pintarPraderaEnCapas(W: number, H: number, dpr: number): { lienzo: HTMLCanvasElement; recortes: Recorte[]; encima: HTMLCanvasElement } {
  const [lienzo, c] = lienzoDe(W * (1 + 2 * MARGEN), H * (1 + 2 * MARGEN), dpr);
  const [encima, ce] = lienzoDe(W, H, dpr);
  if (!c || !ce) return { lienzo, recortes: [], encima };
  c.setTransform(dpr, 0, 0, dpr, W * MARGEN * dpr, H * MARGEN * dpr);
  const escena = escenaRealista(c, W, H, decoParaPintar());
  escena.suelo();
  zonas = [];
  const recortes: Recorte[] = [];
  for (const cosa of escena.cosas) {
    const { x, y, w, h } = cosa.caja;
    const [l, cc] = lienzoDe(w, h, dpr);
    if (!cc) continue;
    cc.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
    escena.v.c = cc;
    const z = cosa.pinta();
    if (z) zonas.push(z);
    recortes.push({ orden: cosa.orden, lienzo: l, x, y, w, h });
  }
  ce.setTransform(dpr, 0, 0, dpr, 0, 0);
  escena.v.c = ce;
  escena.encima();
  return { lienzo, recortes, encima };
}

/** El cuarto por capas: lo fijo y un recorte por mueble (el personaje pasa detrás de ellos). */
function pintarCuartoEnCapas(W: number, H: number, dpr: number, estilo: EstiloEspacio, ejemplos: boolean, tipo: Lugar): { lienzo: HTMLCanvasElement; recortes: Recorte[] } {
  const [lienzo, c] = lienzoDe(W, H, dpr);
  zonas = [];
  if (!c) return { lienzo, recortes: [] };
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const v = pintarCuarto(c, W, H, estilo, ejemplos, tipo);
  const recortes: Recorte[] = [];
  for (const m of mueblesDelCuarto(v, estilo, ejemplos, tipo)) {
    const { x, y, w, h } = cajaDeMueble(v, m);
    const [l, cc] = lienzoDe(w, h, dpr);
    if (!cc) continue;
    cc.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
    v.c = cc;
    m.pinta();
    recortes.push({ orden: ordenDe(m), lienzo: l, x, y, w, h, base: { i0: m.i0, i1: m.i1, j0: m.j0, j1: m.j1 } });
  }
  return { lienzo, recortes: recortes.sort((a, b) => a.orden - b.orden) };
}

/** La vista isométrica del lugar (en px del canvas), para poner al habitante en su cuadro. */
function vistaDelLugar(c: CanvasRenderingContext2D, W: number, H: number): Vista {
  return lugar === "pradera" ? vistaPradera(c, W, H) : vistaPara(c, W, H);
}

/** Cómo pasar del fondo pintado (con la cámara de entonces) a la pantalla (con la cámara de ahora). */
function transformacion(f: { cam: Camara; margen: number }, W: number, H: number): { a: number; tx: number; ty: number } {
  if (f.margen === 0) return { a: 1, tx: 0, ty: 0 };
  const a = camara.z / f.cam.z;
  return { a, tx: (W / 2) * (1 - a) - f.cam.dx * a + camara.dx, ty: (H / 2) * (1 - a) - f.cam.dy * a + camara.dy };
}

function cuadro(ahoraMs: number): void {
  const canvas = document.querySelector<HTMLCanvasElement>("#espacio-canvas");
  if (!canvas || !fondo || !canvas.isConnected) { ciclo = 0; return; }
  ciclo = requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, (ahoraMs - ultimo) / 1000);
  ultimo = ahoraMs;
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (W === 0 || H === 0) return;
  // (El fondo de la pradera es más grande que la pantalla: el canvas va del tamaño de la pantalla.)
  const anchoPx = Math.round(fondo.lienzo.width / (1 + 2 * fondo.margen)), altoPx = Math.round(fondo.lienzo.height / (1 + 2 * fondo.margen));
  if (canvas.width !== anchoPx || canvas.height !== altoPx) { canvas.width = anchoPx; canvas.height = altoPx; }
  const c = canvas.getContext("2d");
  if (!c) return;
  const dpr = canvas.width / W;
  // La cámara: si cambió el zoom o se acercó a la orilla del margen (o se salió), se vuelve a hornear el fondo.
  if (lugar === "pradera") {
    avanzarCamara(dt);
    const t0 = transformacion(fondo, W, H), m = fondo.margen;
    const fuera = -t0.tx / t0.a < -m * W + 1 || (W - t0.tx) / t0.a > W * (1 + m) - 1 || -t0.ty / t0.a < -m * H + 1 || (H - t0.ty) / t0.a > H * (1 + m) - 1;
    const cercaDelBorde = -t0.tx / t0.a < -m * W * 0.7 || (W - t0.tx) / t0.a > W * (1 + m * 0.7) || -t0.ty / t0.a < -m * H * 0.7 || (H - t0.ty) / t0.a > H * (1 + m * 0.7);
    const zoomCambiado = Math.abs(t0.a - 1) > 0.002;
    const quieta = !camaraEnMovimiento();
    if ((quieta && (zoomCambiado || cercaDelBorde)) || (fuera && ahoraMs - ultimoHorneo > 220)) {
      camHorneo = `|${camara.z.toFixed(4)},${camara.dx.toFixed(1)},${camara.dy.toFixed(1)}`;
      dibujarEspacio();
    }
  }
  trans = transformacion(fondo, W, H);
  const T = () => c.setTransform(dpr * trans.a, 0, 0, dpr * trans.a, dpr * trans.tx, dpr * trans.ty);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = !fondo.pixel;
  if (fondo.margen > 0) { c.fillStyle = pastoDe(decoParaPintar().suelo)?.base[1] ?? "#4f9a3c"; c.fillRect(0, 0, canvas.width, canvas.height); }
  T();
  const mW = W * fondo.margen, mH = H * fondo.margen;
  c.drawImage(fondo.lienzo, -mW, -mH, W + 2 * mW, H + 2 * mH);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.imageSmoothingEnabled = true;
  const v = vistaDelLugar(c, W, H);
  const t = ahoraMs / 1000;
  const h = habitante;
  if (h) avanzarHabitante(h, t, dt, (i, j) => p(v, i, j)[0]);
  // Las mascotas: las de la lista, en el lugar donde estás.
  const ids = mascotasActivas();
  const lugarMasc = lugar === "pradera" || lugar === "casa" || lugar === "gimnasio" ? lugar : "casa";
  const claveM = `${lugarMasc}|${ids.join(",")}`;
  if (claveM !== claveMascotas) { claveMascotas = claveM; mascotas = nuevasMascotas(ids, lugarMasc, t); }
  for (const m of mascotas) avanzarMascota(m, t, dt, (i, j) => p(v, i, j)[0]);
  const u = v.tw * (lugar === "pradera" ? 0.2 : 0.3);
  // Quiénes se mueven (el habitante y las mascotas), de atrás hacia adelante.
  const actores: { i: number; j: number; pinta: () => void }[] = [];
  if (h) actores.push({ i: h.i, j: h.j, pinta: () => { const [x, y] = p(v, h.i, h.j); pintarHabitante(c, x, y, u, sexo, h, t); } });
  const uM = u * (lugar === "pradera" ? 1.7 : 1.15);
  const elegida = mascotaElegida();
  dondeMascotas = [];
  for (const m of mascotas) {
    const [mx, my] = p(v, m.i, m.j);
    const tam = uM * TAMANO[m.id], vuelo = alturaDeVuelo(m);
    dondeMascotas.push({ id: m.id, x: mx, y: my - tam * (0.5 + vuelo), r: Math.max(26, tam * 1.1) });
    actores.push({ i: m.i, j: m.j, pinta: () => {
      if (m.id === elegida) { c.strokeStyle = "#7ef3ff"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(mx, my, tam * 0.75, tam * 0.3, 0, 0, Math.PI * 2); c.stroke(); }
      pintarMascota(c, mx, my, uM, m, t, vuelo);
    } });
  }
  actores.sort((a, b) => a.i + a.j - (b.i + b.j));
  // Cada recorte va justo después del último actor al que tapa (o antes de todos si no tapa a ninguno).
  const tras: Recorte[][] = actores.map(() => []);
  const antes: Recorte[] = [];
  for (const r of fondo.recortes) {
    let k = -1;
    actores.forEach((a, n) => { if (tapa(r, a.i, a.j)) k = n; });
    (k < 0 ? antes : tras[k]!).push(r);
  }
  const recorte = (r: Recorte) => { T(); c.drawImage(r.lienzo, r.x, r.y, r.w, r.h); c.setTransform(dpr, 0, 0, dpr, 0, 0); };
  for (const r of antes) recorte(r);
  actores.forEach((a, n) => { a.pinta(); for (const r of tras[n]!) recorte(r); });
  if (fondo.encima) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fondo.encima, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  // El nombre de cada mascota, encima de todo.
  for (const m of mascotas) {
    const nombre = nombreDeMascota(m.id);
    if (!nombre) continue;
    const [mx, my] = p(v, m.i, m.j);
    const tam = uM * TAMANO[m.id];
    etiqueta(c, nombre, mx, my - tam * (1.25 + alturaDeVuelo(m)) - 6);
  }
  if (lugar === "pradera") { c.setTransform(dpr, 0, 0, dpr, 0, 0); pintarAcomodo(c, v); }
}

/** Un letrerito con el nombre de una mascota. */
function etiqueta(c: CanvasRenderingContext2D, texto: string, x: number, y: number): void {
  c.save();
  c.font = "800 11px system-ui, sans-serif";
  const w = c.measureText(texto).width + 12, h = 17;
  c.fillStyle = "rgba(20, 16, 30, 0.78)";
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill();
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(texto, x, y + 0.5);
  c.restore();
}

/**
 * Lo fijo del cuarto: paredes, ventana, letrero, piso y lo plano sobre él (tapete o alfombra).
 * Los muebles van aparte (`mueblesDelCuarto`), para que el personaje pueda pasar detrás de ellos.
 */
function pintarCuarto(c: CanvasRenderingContext2D, W: number, H: number, estilo: EstiloEspacio, ejemplos: boolean, tipo: Lugar): Vista {
  // La casa va acogedora y realista, como la pradera (`casaAcogedora.ts`).
  if (tipo === "casa") { const v = vistaPara(c, W, H); pintarCasaAcogedora(v, W, H); return v; }
  if (tipo !== "gimnasio") { return pintarLugarSecundario(c, W, H, tipo); }
  const pal = PALETAS[estilo];
  const fondo = c.createLinearGradient(0, 0, 0, H);
  fondo.addColorStop(0, pal.fondo[0]); fondo.addColorStop(1, pal.fondo[1]);
  c.fillStyle = fondo; c.fillRect(0, 0, W, H);
  const v = vistaPara(c, W, H);
  const A = v.alto;

  // Paredes de atrás.
  enParedIzq(v, 0, N, 0, A, pal.paredIzq);
  enParedDer(v, 0, N, 0, A, pal.paredDer);
  if (estilo === "b") ladrillos(v);
  if (estilo === "a") {
    // Rejilla tenue en las paredes y una tira de luz arriba.
    c.strokeStyle = "rgba(126, 243, 255, 0.06)"; c.lineWidth = 1;
    for (let k = 1; k < N; k++) { const [x0, y0] = p(v, k, 0, 0), [x1, y1] = p(v, k, 0, A); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    for (let k = 1; k < N; k++) { const [x0, y0] = p(v, 0, k, 0), [x1, y1] = p(v, 0, k, A); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  }

  // La ventana (pared derecha) y la puerta o el letrero (pared izquierda).
  ventana(v, estilo);
  if (tipo === "gimnasio") letrero(v, estilo);

  // El piso.
  const piso = c.createLinearGradient(...p(v, 0, 0), ...p(v, N, N));
  piso.addColorStop(0, pal.piso[0]); piso.addColorStop(1, pal.piso[1]);
  poligono(v, [p(v, 0, 0), p(v, N, 0), p(v, N, N), p(v, 0, N)], piso);
  c.strokeStyle = pal.lineaPiso; c.lineWidth = estilo === "a" ? 1.2 : 1;
  if (estilo === "b") {
    // Duelas de madera: solo en un sentido, con juntas escalonadas.
    for (let k = 1; k < N * 2; k++) { const [x0, y0] = p(v, k / 2, 0), [x1, y1] = p(v, k / 2, N); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    for (let k = 0; k < N * 2; k++) for (let m = 0; m < N; m++) {
      const jj = m + ((k % 2) ? 0.5 : 0);
      if (jj <= 0 || jj >= N) continue;
      const [x0, y0] = p(v, k / 2, jj), [x1, y1] = p(v, (k + 1) / 2, jj); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
  } else {
    for (let k = 0; k <= N; k++) {
      let [x0, y0] = p(v, k, 0), [x1, y1] = p(v, k, N); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      [x0, y0] = p(v, 0, k); [x1, y1] = p(v, N, k); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
  }
  // Zoclo: la orilla de abajo de las paredes.
  c.strokeStyle = pal.zoclo; c.lineWidth = estilo === "a" ? 2.5 : 3;
  if (estilo === "a") { c.shadowColor = pal.zoclo; c.shadowBlur = 10; }
  c.beginPath(); c.moveTo(...p(v, 0, N)); c.lineTo(...p(v, 0, 0)); c.lineTo(...p(v, N, 0)); c.stroke();
  c.shadowBlur = 0;

  // Lo que trae de base: un tapete (en la casa, una alfombra y un sillón).
  caja(v, 2, 2.4, 2.2, 1.2, 0.06, pal.tapete);
  if (ejemplos && tipo === "gimnasio") posterDeEjemplo(v, estilo);
  return v;
}

function ladrillos(v: Vista): void {
  const c = v.c;
  c.strokeStyle = "rgba(150, 110, 80, 0.35)"; c.lineWidth = 1;
  for (let z = 0.25; z < v.alto; z += 0.25) {
    let [x0, y0] = p(v, 0, 0, z), [x1, y1] = p(v, N, 0, z); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    [x0, y0] = p(v, 0, 0, z); [x1, y1] = p(v, 0, N, z); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
}

function ventana(v: Vista, estilo: EstiloEspacio): void {
  const c = v.c;
  const j0 = 1.4, j1 = 4.2, z0 = 1.1, z1 = 2.6;
  const [ax, ay] = p(v, 0, j0, z1), [bx, by] = p(v, 0, j0, z0);
  const cielo = c.createLinearGradient(ax, ay, bx, by);
  if (estilo === "a") { cielo.addColorStop(0, "#070b26"); cielo.addColorStop(1, "#2a1d4d"); }
  else if (estilo === "b") { cielo.addColorStop(0, "#3b2a6b"); cielo.addColorStop(1, "#ff9e6b"); }
  else { cielo.addColorStop(0, "#5ec8ff"); cielo.addColorStop(1, "#bff0ff"); }
  enParedDer(v, j0, j1, z0, z1, cielo);
  // La ciudad o el paisaje por la ventana.
  c.save();
  c.beginPath(); [p(v, 0, j0, z0), p(v, 0, j1, z0), p(v, 0, j1, z1), p(v, 0, j0, z1)].forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
  const edificios = [[0.1, 0.55], [0.5, 0.8], [0.85, 0.45], [1.25, 0.7], [1.65, 0.95], [2.05, 0.5], [2.4, 0.75]];
  for (const [dj, alto] of edificios) {
    const color = estilo === "a" ? "#120e22" : estilo === "b" ? "#3a2550" : "#3a2a6b";
    enParedDer(v, j0 + dj, j0 + dj + 0.35, z0, z0 + alto!, color);
    if (estilo !== "c") {
      c.fillStyle = estilo === "a" ? "rgba(255, 212, 92, 0.85)" : "rgba(255, 214, 120, 0.8)";
      for (let k = 0; k < 3; k++) { const [x, y] = p(v, 0, j0 + dj + 0.12, z0 + 0.12 + k * 0.18); if (k * 0.18 + 0.2 < alto!) c.fillRect(x, y - 3, 2, 2); }
    }
  }
  if (estilo === "b") { c.fillStyle = "rgba(255, 200, 120, 0.9)"; const [x, y] = p(v, 0, j0 + 2.1, z0 + 0.35); c.beginPath(); c.arc(x, y, v.th * 0.35, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // Marco y parteluz.
  const marco = estilo === "a" ? "#7ef3ff" : estilo === "b" ? "#5a3a22" : "#ffffff";
  c.strokeStyle = marco; c.lineWidth = estilo === "c" ? 2 : 3;
  if (estilo === "a") { c.shadowColor = marco; c.shadowBlur = 8; }
  c.beginPath(); [p(v, 0, j0, z0), p(v, 0, j1, z0), p(v, 0, j1, z1), p(v, 0, j0, z1)].forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
  c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(...p(v, 0, (j0 + j1) / 2, z0)); c.lineTo(...p(v, 0, (j0 + j1) / 2, z1)); c.stroke();
  c.shadowBlur = 0;
}

function letrero(v: Vista, estilo: EstiloEspacio): void {
  const c = v.c;
  // Un letrero "OSFIT" sobre la pared izquierda, inclinado como ella.
  const [x0, y0] = p(v, 1.2, 0, 2.15), [x1, y1] = p(v, 4.6, 0, 2.15);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  c.save();
  c.translate(x0, y0); c.rotate(ang);
  const largo = Math.hypot(x1 - x0, y1 - y0);
  c.font = `900 ${Math.round(v.th * 0.95)}px ${estilo === "c" ? "ui-monospace, monospace" : "system-ui, sans-serif"}`;
  c.textBaseline = "middle"; c.textAlign = "center";
  if (estilo === "a") {
    c.shadowColor = "#ff3bd4"; c.shadowBlur = 14; c.fillStyle = "#ffd1f4"; c.fillText("OSFIT", largo / 2, 0);
    c.shadowBlur = 0;
  } else if (estilo === "b") {
    c.fillStyle = "#2b1a14"; c.fillRect(largo * 0.18, -v.th * 0.7, largo * 0.64, v.th * 1.4);
    c.fillStyle = "#f2e3c8"; c.fillText("OSFIT", largo / 2, 0);
  } else {
    c.fillStyle = "#3a2a6b"; c.fillText("OSFIT", largo / 2 + 2, 2);
    c.fillStyle = "#ffffff"; c.fillText("OSFIT", largo / 2, 0);
  }
  c.restore();
}

/** Un mueble del cuarto: la caja de piso que ocupa, su alto y cómo se dibuja (con `v.c`). */
interface Mueble { i0: number; i1: number; j0: number; j1: number; alto: number; margen?: number; pinta: () => void; }

/** La profundidad de un mueble: el centro de su base (lo de más abajo en pantalla tapa). */
function ordenDe(m: Mueble): number { return (m.i0 + m.i1) / 2 + (m.j0 + m.j1) / 2; }

/** El rectángulo de pantalla que ocupa un mueble, con un margen (px) para brillos y sombras. */
function cajaDeMueble(v: Vista, m: Mueble): { x: number; y: number; w: number; h: number } {
  const pts: [number, number][] = [];
  for (const i of [m.i0, m.i1]) for (const j of [m.j0, m.j1]) for (const z of [0, m.alto]) pts.push(p(v, i, j, z));
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), mg = m.margen ?? 4;
  const x = Math.min(...xs) - mg, y = Math.min(...ys) - mg;
  return { x, y, w: Math.max(...xs) + mg - x, h: Math.max(...ys) + mg - y };
}

/** Para las capturas: un póster en la pared (va con lo fijo). */
function posterDeEjemplo(v: Vista, estilo: EstiloEspacio): void {
  enParedIzq(v, 4.9, 5.7, 1.0, 2.0, estilo === "a" ? "#ff3bd4" : estilo === "b" ? "#2b1a14" : "#ff5c8a");
  enParedIzq(v, 5.0, 5.6, 1.12, 1.88, estilo === "a" ? "#1d1033" : estilo === "b" ? "#e8c37a" : "#ffffff");
}

/**
 * Los muebles de cada cuarto. La casa trae los suyos (`casaAcogedora.ts`); el gimnasio, nada (los objetos de ejemplo son solo para las capturas: lo que se podrá comprar).
 */
function mueblesDelCuarto(v: Vista, estilo: EstiloEspacio, ejemplos: boolean, tipo: Lugar): Mueble[] {
  if (tipo === "casa") return mueblesCasaAcogedora(v);
  if (tipo !== "gimnasio" || !ejemplos) return [];
  const metal: [string, string, string] = estilo === "c" ? ["#c8d0e0", "#7d86a0", "#5d6680"] : ["#d6dae2", "#8d939e", "#666c77"];
  const negro: [string, string, string] = ["#3a3d44", "#22242a", "#16171b"];
  const acento: [string, string, string] = estilo === "a" ? ["#7ef3ff", "#2fb7c8", "#1d8a99"] : estilo === "b" ? ["#c0392b", "#962d22", "#73221a"] : ["#ffd45c", "#e0a82e", "#b88520"];
  return [
    // Rack de mancuernas contra la pared.
    { i0: 0.2, i1: 2.8, j0: 0.25, j1: 0.85, alto: 0.95, pinta: () => {
      caja(v, 0.3, 0.25, 2.4, 0.6, 0.12, negro, 0.6);
      for (const di of [0.1, 2.5]) caja(v, 0.3 + di - 0.1, 0.3, 0.12, 0.5, 0.6, negro);
      for (let k = 0; k < 5; k++) caja(v, 0.45 + k * 0.45, 0.4, 0.3, 0.3, 0.18, k % 2 ? acento : metal, 0.72);
    } },
    // Banca plana.
    { i0: 3.3, i1: 3.8, j0: 2.4, j1: 4.6, alto: 0.5, pinta: () => {
      caja(v, 3.4, 2.5, 0.3, 0.3, 0.35, metal); caja(v, 3.4, 4.1, 0.3, 0.3, 0.35, metal); caja(v, 3.3, 2.4, 0.5, 2.2, 0.15, acento, 0.35);
    } },
    // Kettlebell.
    { i0: 1.0, i1: 1.4, j0: 4.1, j1: 4.5, alto: 0.9, pinta: () => {
      const [kx, ky] = p(v, 1.2, 4.3, 0.25);
      v.c.fillStyle = "#2a2c31"; v.c.beginPath(); v.c.arc(kx, ky, v.th * 0.42, 0, Math.PI * 2); v.c.fill();
      v.c.strokeStyle = "#2a2c31"; v.c.lineWidth = v.th * 0.14; v.c.beginPath(); v.c.arc(kx, ky - v.th * 0.42, v.th * 0.28, Math.PI, 0); v.c.stroke();
    } },
    // Planta en su maceta.
    { i0: 5.1, i1: 5.6, j0: 0.3, j1: 0.8, alto: 1.7, margen: 8, pinta: () => {
      caja(v, 5.1, 0.3, 0.5, 0.5, 0.5, estilo === "b" ? ["#d9b27a", "#b08a5a", "#8d6a43"] : ["#eeeeee", "#bbbbbb", "#999999"]);
      const [px, py] = p(v, 5.35, 0.55, 1.05);
      v.c.fillStyle = "#3f9e3c";
      for (const [dx, dy, r] of [[0, 0, 0.55], [-0.35, 0.15, 0.4], [0.35, 0.15, 0.4], [0, -0.35, 0.4]] as const) { v.c.beginPath(); v.c.arc(px + dx * v.th, py + dy * v.th, r * v.th, 0, Math.PI * 2); v.c.fill(); }
    } },
  ];
}

/** Escenas isométricas para los 4 lugares secundarios desbloqueables. */
function pintarLugarSecundario(c: CanvasRenderingContext2D, W: number, H: number, tipo: LugarSecundario): Vista {
  const fondos: Record<LugarSecundario, [string, string]> = {
    mansion: ["#221a2e", "#3d2a4d"],
    zoologico: ["#2b4a26", "#4f8a3c"],
    muelle: ["#0f2c47", "#1e5d88"],
    spa: ["#122e36", "#1f4e59"],
  };
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, fondos[tipo][0]); g.addColorStop(1, fondos[tipo][1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const v = vistaPara(c, W, H);
  const A = v.alto;
  if (tipo === "mansion") {
    enParedIzq(v, 0, N, 0, A, "#f3ebd9"); enParedDer(v, 0, N, 0, A, "#e2d6bc");
    poligono(v, [p(v, 0, 0), p(v, N, 0), p(v, N, N), p(v, 0, N)], "#efe7d6");
    poligono(v, [p(v, 2.0, 0.2), p(v, 4.0, 0.2), p(v, 4.0, N - 0.3), p(v, 2.0, N - 0.3)], "#9e2a3b");
    caja(v, 0.6, 0.4, 1.0, 0.8, 1.2, ["#ffd45c", "#d6a438", "#a87e22"]);
    caja(v, 4.4, 0.4, 1.0, 0.8, 1.2, ["#ffd45c", "#d6a438", "#a87e22"]);
  } else if (tipo === "zoologico") {
    poligono(v, [p(v, 0, 0), p(v, N, 0), p(v, N, N), p(v, 0, N)], "#d9b978");
    const [wx, wy] = p(v, 3.6, 2.2);
    c.fillStyle = "#52b6d9"; c.beginPath(); c.ellipse(wx, wy, v.tw * 1.1, v.th * 1.1, 0, 0, Math.PI * 2); c.fill();
    caja(v, 0.4, 0.4, 0.6, 0.6, 1.6, ["#8a5a2b", "#6b4423", "#523218"]);
    const [tx, ty] = p(v, 0.7, 0.7, 1.9);
    c.fillStyle = "#489e3c"; c.beginPath(); c.arc(tx, ty, v.tw * 0.8, 0, Math.PI * 2); c.fill();
  } else if (tipo === "muelle") {
    poligono(v, [p(v, 0, 0), p(v, N, 0), p(v, N, N), p(v, 0, N)], "#2b85b3");
    caja(v, 0.5, 1.5, 4.5, 2.2, 0.28, ["#c99153", "#a67138", "#855726"]);
    for (const [pi, pj] of [[0.6, 1.6], [0.6, 3.6], [4.8, 1.6], [4.8, 3.6]] as const) caja(v, pi, pj, 0.2, 0.2, 0.9, ["#7a4d24", "#5c3818", "#452910"]);
    const [bx, by] = p(v, 4.2, 4.8, 0.1);
    c.fillStyle = "#f2e3c8"; c.beginPath(); c.ellipse(bx, by, v.tw * 0.7, v.th * 0.45, -0.35, 0, Math.PI * 2); c.fill();
  } else {
    enParedIzq(v, 0, N, 0, A, "#d8e6e8"); enParedDer(v, 0, N, 0, A, "#bfd4d8");
    poligono(v, [p(v, 0, 0), p(v, N, 0), p(v, N, N), p(v, 0, N)], "#c79b65");
    poligono(v, [p(v, 1.2, 1.0), p(v, 5.2, 1.0), p(v, 5.2, 4.2), p(v, 1.2, 4.2)], "#39d0c8");
    caja(v, 1.6, 4.6, 1.4, 0.7, 0.25, ["#ffffff", "#e0e0e0", "#c4c4c4"]);
    caja(v, 3.6, 4.6, 1.4, 0.7, 0.25, ["#ffffff", "#e0e0e0", "#c4c4c4"]);
  }
  return v;
}
