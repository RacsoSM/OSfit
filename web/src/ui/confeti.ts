/**
 * El confeti que cae sin parar detrás de las historias del resumen mensual (entrenador,
 * 2026-11-24). Un `<canvas>` por debajo del contenido (`.rh-confeti` en `estilos.css`): no
 * recibe toques y las tarjetas lo tapan.
 *
 * Las piezas viven en el módulo y no en el canvas: `pintar()` rehace el visor en cada snapshot
 * de Firestore y, sin esto, el confeti volvería a empezar desde arriba a cada rato. Hay un solo
 * ciclo de animación a la vez; se detiene solo cuando el canvas sale de la página.
 *
 * Con "reducir movimiento" del teléfono no se anima: se dibuja una vez, quieto.
 */

/** Los colores de la paleta fija del resumen: el azul y sus tonos, los de estado y blanco. */
const COLORES = ["#3987e5", "#86b6ef", "#1c5cab", "#0ca30c", "#fab219", "#d03b3b", "#f0efec"];
const PIEZAS = 36;

interface Pieza {
  x: number; y: number; ancho: number; alto: number; color: string;
  vy: number; giro: number; vgiro: number; fase: number; vaiven: number; redonda: boolean;
  /** De una ráfaga: sale disparada, cae con gravedad y al salir de la pantalla ya no vuelve. */
  rafaga?: { vx: number };
}

let piezas: Pieza[] = [];
let ciclo = 0;
let lienzo: HTMLCanvasElement | null = null;
/** El tamaño del canvas en uso, para que una ráfaga sepa desde dónde salir. */
let medida = { ancho: 0, alto: 0 };

/**
 * Una ráfaga de confeti disparada desde (`x`, `y`), en fracciones del canvas: el remate del
 * espectáculo de la historia final. Sin efecto si no hay canvas o con "reducir movimiento".
 */
export function rafagaDeConfeti(cuantas = 90, x = 0.5, y = 0.55): void {
  if (!lienzo || medida.ancho === 0) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < cuantas; i++) {
    const p = nueva(medida.ancho, medida.alto, false);
    const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const fuerza = 260 + Math.random() * 380;
    p.x = medida.ancho * x;
    p.y = medida.alto * y;
    p.vy = Math.sin(angulo) * fuerza;
    p.rafaga = { vx: Math.cos(angulo) * fuerza };
    p.vgiro *= 2.5;
    piezas.push(p);
  }
}

function nueva(ancho: number, alto: number, arriba: boolean): Pieza {
  return {
    x: Math.random() * ancho,
    y: arriba ? -20 - Math.random() * alto * 0.3 : Math.random() * alto,
    ancho: 5 + Math.random() * 5,
    alto: 8 + Math.random() * 6,
    color: COLORES[Math.floor(Math.random() * COLORES.length)],
    vy: 35 + Math.random() * 45,
    giro: Math.random() * Math.PI * 2,
    vgiro: (Math.random() - 0.5) * 5,
    fase: Math.random() * Math.PI * 2,
    vaiven: 12 + Math.random() * 18,
    redonda: Math.random() < 0.25,
  };
}

function dibujar(ctx: CanvasRenderingContext2D, ancho: number, alto: number, lista: readonly Pieza[] = piezas, alfa = 0.4): void {
  ctx.clearRect(0, 0, ancho, alto);
  for (const p of lista) {
    ctx.save();
    ctx.translate(p.x + Math.sin(p.fase) * p.vaiven, p.y);
    ctx.rotate(p.giro);
    // El "voltearse" del papel: se achica de un lado según gira.
    ctx.scale(Math.abs(Math.cos(p.giro * 0.7)) * 0.8 + 0.2, 1);
    ctx.globalAlpha = alfa;
    ctx.fillStyle = p.color;
    if (p.redonda) {
      ctx.beginPath();
      ctx.arc(0, 0, p.ancho / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
    }
    ctx.restore();
  }
}

/** Pone a llover el confeti en el canvas del visor (o deja de hacerlo si ya no está). */
export function lluviaDeConfeti(canvas: HTMLCanvasElement | null): void {
  cancelAnimationFrame(ciclo);
  lienzo = canvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ajustar = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    medida = { ancho: width, alto: height };
    return { ancho: width, alto: height };
  };
  let { ancho, alto } = ajustar();
  if (piezas.length === 0) piezas = Array.from({ length: PIEZAS }, () => nueva(ancho, alto, false));

  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    dibujar(ctx, ancho, alto);
    return;
  }
  let antes = performance.now();
  const paso = (ahora: number) => {
    if (lienzo !== canvas || !canvas.isConnected) return;
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    if (canvas.width !== Math.round(canvas.getBoundingClientRect().width * Math.min(window.devicePixelRatio || 1, 2))) {
      ({ ancho, alto } = ajustar());
    }
    for (let i = 0; i < piezas.length; i++) {
      const p = piezas[i];
      if (p.rafaga) {
        // Gravedad y aire: suben, se frenan y caen meciéndose como las demás.
        p.rafaga.vx *= Math.pow(0.35, dt);
        p.x += p.rafaga.vx * dt;
        p.vy = Math.min(p.vy + 520 * dt, 160);
      }
      p.y += p.vy * dt;
      p.fase += dt * 1.6;
      p.giro += p.vgiro * dt;
      if (p.y > alto + 20) piezas[i] = p.rafaga ? (null as unknown as Pieza) : nueva(ancho, alto, true);
    }
    piezas = piezas.filter((p) => p !== null);
    dibujar(ctx, ancho, alto);
    ciclo = requestAnimationFrame(paso);
  };
  ciclo = requestAnimationFrame(paso);
}

/**
 * Una sola ráfaga de festejo sobre toda la pantalla, desde (`x`, `y`) en píxeles de la ventana:
 * el resumen de un entrenamiento recién terminado (entrenador, 2026-12-03). Su propio canvas
 * fijo, que no recibe toques y se quita solo cuando cae la última pieza. Independiente de la
 * lluvia del resumen mensual. Nada con "reducir movimiento".
 */
export function festejoDeConfeti(x: number, y: number, colores: readonly string[], cuantas = 120): void {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confeti-festejo";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  canvas.width = Math.round(ancho * dpr);
  canvas.height = Math.round(alto * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let lista: Pieza[] = Array.from({ length: cuantas }, () => {
    const p = nueva(ancho, alto, false);
    const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const fuerza = 300 + Math.random() * 420;
    p.color = colores[Math.floor(Math.random() * colores.length)] ?? p.color;
    p.x = x;
    p.y = y;
    p.vy = Math.sin(angulo) * fuerza;
    p.rafaga = { vx: Math.cos(angulo) * fuerza };
    p.vgiro *= 2.5;
    return p;
  });
  let antes = performance.now();
  const paso = (ahora: number) => {
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    for (const p of lista) {
      p.rafaga!.vx *= Math.pow(0.35, dt);
      p.x += p.rafaga!.vx * dt;
      p.vy = Math.min(p.vy + 520 * dt, 160);
      p.y += p.vy * dt;
      p.fase += dt * 1.6;
      p.giro += p.vgiro * dt;
    }
    lista = lista.filter((p) => p.y < alto + 20);
    dibujar(ctx, ancho, alto, lista, 0.95);
    if (lista.length > 0 && canvas.isConnected) requestAnimationFrame(paso);
    else canvas.remove();
  };
  requestAnimationFrame(paso);
}
