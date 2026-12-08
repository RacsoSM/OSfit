/**
 * Paisaje invernal y nieve cayendo para el estilo Navidad de la app.
 */

export function fondoNavidad(): string {
  const estrellas = Array.from({ length: 24 }, (_, i) => {
    const x = (i * 41 + 13) % 100;
    const y = (i * 23 + 7) % 58;
    const d = (i % 4) * 0.7;
    return `<circle cx="${x}%" cy="${y}%" r="${i % 3 === 0 ? 1.8 : 1.1}" fill="#fef9c3" opacity="0.8"><animate attributeName="opacity" values="0.25;0.95;0.25" dur="${2.4 + (i % 3)}s" begin="${d}s" repeatCount="indefinite"/></circle>`;
  }).join("");
  return `
    <div class="fondo-navidad" id="fondo-navidad" aria-hidden="true">
      <svg class="nv-cielo" viewBox="0 0 400 220" preserveAspectRatio="none">${estrellas}</svg>
      <svg class="nv-pinos" viewBox="0 0 400 110" preserveAspectRatio="none">
        <path d="M0 110V92q60-14 130-4t140-6t130 8v20z" fill="#e2e8f0" opacity="0.14"/>
        <path d="M18 110l16-44 16 44zM42 110l22-62 22 62zM78 110l15-38 15 38zM290 110l18-50 18 50zM320 110l24-68 24 68zM358 110l18-46 18 46z" fill="#06221c"/>
        <path d="M56 66l8-18 8 18q-4-3-8 0q-4-3-8 0zM336 62l8-20 8 20q-4-3-8 0q-4-3-8 0z" fill="#f8fafc" opacity="0.72"/>
      </svg>
      <canvas class="nv-nieve" id="nieve-fondo"></canvas>
    </div>`;
}

let rafNieve = 0;
interface Copo { x: number; y: number; r: number; v: number; d: number; a: number }

export function iniciarNieve(canvas: HTMLCanvasElement | null): void {
  detenerNieve();
  if (!canvas || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  let w = 0, h = 0;
  const copos: Copo[] = Array.from({ length: 42 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.4 + (i % 4) * 0.75,
    v: 18 + (i % 5) * 8,
    d: (i % 2 ? 1 : -1) * (6 + (i % 4) * 3),
    a: 0.35 + (i % 4) * 0.14,
  }));
  let ultimo = performance.now();
  const cuadro = (ahora: number) => {
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    const cw = globalThis.innerWidth || 360;
    const ch = globalThis.innerHeight || 640;
    if (cw !== w || ch !== h) {
      w = cw; h = ch;
      canvas.width = w; canvas.height = h;
    }
    c.clearRect(0, 0, w, h);
    for (const k of copos) {
      k.y += (k.v * dt) / h;
      k.x += (Math.sin(ahora / 1000 + k.y * 8) * k.d * dt) / w;
      if (k.y > 1.02) { k.y = -0.02; k.x = Math.random(); }
      if (k.x > 1.02) k.x = -0.02;
      if (k.x < -0.02) k.x = 1.02;
      c.globalAlpha = k.a;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(k.x * w, k.y * h, k.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    rafNieve = requestAnimationFrame(cuadro);
  };
  rafNieve = requestAnimationFrame(cuadro);
}

export function detenerNieve(): void {
  if (rafNieve) cancelAnimationFrame(rafNieve);
  rafNieve = 0;
}
