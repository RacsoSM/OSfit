/**
 * La cámara de la pradera de Mi espacio (entrenador, 2026-11-29: "poder mover la cámara [...] y
 * poder hacer zoom en algunos pedazos"; prototipo de la cámara antes de agrandar el mapa).
 *
 * - Arrastrar con un dedo mueve la vista (con inercia al soltar).
 * - Pellizcar con dos dedos (o la rueda del ratón) acerca y aleja, alrededor de los dedos.
 * - Doble toque acerca a ese punto (o regresa, si ya está muy cerca).
 * - `centrarCamara()` regresa a la vista de siempre, animada.
 *
 * La cámara es zoom `z` y corrimiento (`dx`, `dy`, en px de pantalla) sobre la vista de siempre:
 * un punto que en la vista de siempre está en `s0` queda en `C + (s0 - C)·z + d`, con `C` el centro
 * de la pantalla. `vistaPradera` (pradera.ts) la aplica, así todo lo que dibuja o toca la pradera
 * usa la misma cámara.
 */

export interface Camara { z: number; dx: number; dy: number }

export const camara: Camara = { z: 1, dx: 0, dy: 0 };
export const ZOOM = { min: 0.55, max: 2.6 } as const;

/** Hasta dónde se puede mover: la caja (en px de la vista de siempre) de lo que hay que ver. */
let caja = { x0: -Infinity, x1: Infinity, y0: -Infinity, y1: Infinity };
let pantalla = { W: 0, H: 0 };
export function fijarLimites(W: number, H: number, c: { x0: number; x1: number; y0: number; y1: number }): void {
  pantalla = { W, H }; caja = c;
  limitar(camara);
}

/** Que la pantalla no se salga de la pradera (si la pradera cabe, queda centrada). */
export function limitar(k: Camara): void {
  const { W, H } = pantalla;
  if (!W || !H) return;
  k.z = Math.max(ZOOM.min, Math.min(ZOOM.max, k.z));
  const eje = (d: number, C: number, a: number, b: number, L: number) => {
    const lo = C + (a - C) * k.z, hi = C + (b - C) * k.z; // la caja en pantalla sin corrimiento
    if (hi - lo <= L) return (L - (lo + hi)) / 2; // cabe: centrada
    return Math.max(L - hi, Math.min(-lo, d));
  };
  k.dx = eje(k.dx, W / 2, caja.x0, caja.x1, W);
  k.dy = eje(k.dy, H / 2, caja.y0, caja.y1, H);
}

/** Acercar o alejar dejando fijo el punto (px, py) de la pantalla. */
function zoomEn(k: Camara, z2: number, px: number, py: number): void {
  const { W, H } = pantalla;
  const z = Math.max(ZOOM.min, Math.min(ZOOM.max, z2));
  k.dx = px - W / 2 - (px - W / 2 - k.dx) * (z / k.z);
  k.dy = py - H / 2 - (py - H / 2 - k.dy) * (z / k.z);
  k.z = z;
}

// ── Animación e inercia ─────────────────────────────────────────────────────

let anim: { de: Camara; a: Camara; t0: number; dur: number } | null = null;
let vel = { x: 0, y: 0 };
const dedos = new Map<number, { x: number; y: number }>();

function animarA(a: Camara): void {
  limitar(a);
  anim = { de: { ...camara }, a, t0: performance.now(), dur: 280 };
  vel = { x: 0, y: 0 };
}

export function centrarCamara(): void { animarA({ z: 1, dx: 0, dy: 0 }); }

/** Si la cámara se está moviendo (dedos, animación o inercia): mientras, no se repinta el fondo. */
export function camaraEnMovimiento(): boolean { return dedos.size > 0 || !!anim || Math.hypot(vel.x, vel.y) > 5; }

/** Un paso de la animación y la inercia (cada cuadro). */
export function avanzarCamara(dt: number): void {
  if (anim) {
    const f = Math.min(1, (performance.now() - anim.t0) / anim.dur), e = 1 - (1 - f) ** 3;
    camara.z = anim.de.z + (anim.a.z - anim.de.z) * e;
    camara.dx = anim.de.dx + (anim.a.dx - anim.de.dx) * e;
    camara.dy = anim.de.dy + (anim.a.dy - anim.de.dy) * e;
    if (f >= 1) anim = null;
    return;
  }
  if (dedos.size === 0 && Math.hypot(vel.x, vel.y) > 5) {
    camara.dx += vel.x * dt; camara.dy += vel.y * dt;
    const freno = Math.exp(-dt * 5);
    vel.x *= freno; vel.y *= freno;
    const antes = { ...camara };
    limitar(camara);
    if (antes.dx !== camara.dx) vel.x = 0;
    if (antes.dy !== camara.dy) vel.y = 0;
  }
}

// ── Los gestos ──────────────────────────────────────────────────────────────

/** Si el último toque fue un arrastre o un pellizco (y no un toque): ese "click" no cuenta. */
let fueArrastre = false;
export function ultimoFueArrastre(): boolean { return fueArrastre; }

const UMBRAL = 8;

/**
 * Escucha los dedos sobre `#espacio-canvas`. `activa`: si se está en la pradera. `ocupada`: si el
 * dedo está arrastrando un objeto (en "Acomodar"), y entonces la cámara no se mueve.
 */
/** `sinDobleToque`: mientras se tocan cosas una tras otra (poner baldosas), sin acercar con doble toque. */
export function conectarCamara(activa: () => boolean, ocupada: () => boolean, sinDobleToque: () => boolean = () => false): void {
  let inicio: { x: number; y: number; cam: Camara; t: number } | null = null;
  let pellizco: { d: number; mx: number; my: number; cam: Camara } | null = null;
  let ultimo: { x: number; y: number; t: number } | null = null;
  let toqueAnterior: { x: number; y: number; t: number } | null = null;
  const local = (ev: PointerEvent | WheelEvent) => {
    const r = document.querySelector("#espacio-canvas")?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };
  const enCanvas = (ev: Event) => !!(ev.target as HTMLElement).closest?.("#espacio-canvas");
  const empezarPellizco = () => {
    const [a, b] = [...dedos.values()];
    if (!a || !b) return;
    pellizco = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cam: { ...camara } };
  };

  document.addEventListener("pointerdown", (ev) => {
    if (!enCanvas(ev) || !activa()) return;
    if (dedos.size === 0) { fueArrastre = false; if (ocupada()) return; }
    else if (ocupada()) return;
    const q = local(ev);
    dedos.set(ev.pointerId, q);
    anim = null; vel = { x: 0, y: 0 };
    if (dedos.size === 1) { inicio = { ...q, cam: { ...camara }, t: performance.now() }; ultimo = { ...q, t: performance.now() }; }
    if (dedos.size === 2) { empezarPellizco(); fueArrastre = true; }
  });
  document.addEventListener("pointermove", (ev) => {
    if (!dedos.has(ev.pointerId)) return;
    if (ocupada()) { dedos.clear(); return; }
    const q = local(ev);
    dedos.set(ev.pointerId, q);
    if (dedos.size >= 2 && pellizco) {
      const [a, b] = [...dedos.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y), mx = (a!.x + b!.x) / 2, my = (a!.y + b!.y) / 2;
      const k = { ...pellizco.cam };
      zoomEn(k, pellizco.cam.z * (d / pellizco.d), pellizco.mx, pellizco.my);
      k.dx += mx - pellizco.mx; k.dy += my - pellizco.my;
      limitar(k);
      Object.assign(camara, k);
      return;
    }
    if (!inicio) return;
    const mx = q.x - inicio.x, my = q.y - inicio.y;
    if (!fueArrastre && Math.hypot(mx, my) < UMBRAL) return;
    fueArrastre = true;
    const k = { ...inicio.cam, dx: inicio.cam.dx + mx, dy: inicio.cam.dy + my };
    limitar(k);
    Object.assign(camara, k);
    const ahora = performance.now();
    if (ultimo && ahora > ultimo.t) {
      const f = Math.min(1, (ahora - ultimo.t) / 60);
      vel = { x: vel.x * (1 - f) + ((q.x - ultimo.x) / (ahora - ultimo.t)) * 1000 * f, y: vel.y * (1 - f) + ((q.y - ultimo.y) / (ahora - ultimo.t)) * 1000 * f };
    }
    ultimo = { ...q, t: ahora };
  });
  const soltar = (ev: PointerEvent) => {
    if (!dedos.has(ev.pointerId)) return;
    const q = local(ev);
    dedos.delete(ev.pointerId);
    if (dedos.size === 1) {
      // Queda un dedo: sigue arrastrando desde donde está.
      const [r] = [...dedos.values()];
      inicio = { ...r!, cam: { ...camara }, t: performance.now() }; pellizco = null; vel = { x: 0, y: 0 };
      return;
    }
    if (dedos.size > 0) return;
    pellizco = null; inicio = null;
    // Si el dedo se detuvo antes de soltar, sin inercia.
    if (!ultimo || performance.now() - ultimo.t > 90) vel = { x: 0, y: 0 };
    if (!fueArrastre) {
      vel = { x: 0, y: 0 };
      // Doble toque: acercar ahí (o regresar si ya está muy cerca).
      const ahora = performance.now();
      if (!sinDobleToque() && toqueAnterior && ahora - toqueAnterior.t < 320 && Math.hypot(q.x - toqueAnterior.x, q.y - toqueAnterior.y) < 30) {
        toqueAnterior = null;
        if (camara.z > 1.9) { centrarCamara(); return; }
        const k = { ...camara };
        zoomEn(k, camara.z * 1.8, q.x, q.y);
        animarA(k);
        return;
      }
      toqueAnterior = { ...q, t: ahora };
    }
  };
  document.addEventListener("pointerup", soltar);
  document.addEventListener("pointercancel", soltar);
  document.addEventListener("wheel", (ev) => {
    if (!enCanvas(ev) || !activa()) return;
    ev.preventDefault();
    const q = local(ev);
    anim = null;
    zoomEn(camara, camara.z * Math.exp(-ev.deltaY * 0.0015), q.x, q.y);
    limitar(camara);
  }, { passive: false });
}
