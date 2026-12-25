/**
 * Ambiente navideño de Inicio (entrenador, 2026-12-25): paisaje nocturno con nieve detrás de
 * Inicio y una ventana de "¡Feliz Navidad!" que sale una sola vez a cada clienta. Es aparte del
 * estilo "Navidad" de Ajustes: este se pone solo, para todas, sin importar su estilo, y se apaga
 * solo después del 31 de diciembre.
 */

export const PRIMER_DIA_NAVIDAD = "2026-12-24";
export const ULTIMO_DIA_NAVIDAD = "2026-12-31";

/** Si hoy (AAAA-MM-DD, hora de Mazatlán) cae en la temporada. */
export function navidadActiva(hoy: string): boolean {
  return hoy >= PRIMER_DIA_NAVIDAD && hoy <= ULTIMO_DIA_NAVIDAD;
}

/** La ventana de Inicio: una sola vez, hasta que la cierra (la llave la guarda `main.ts`). */
let yaEntro = false;
export function avisoFelizNavidad(hoy: string, visto: boolean): string {
  if (visto || !navidadActiva(hoy)) return "";
  const entrada = yaEntro ? "" : " entrando";
  yaEntro = true;
  return `
    <div class="logro-velo nvi-velo${entrada}">
      <div class="logro-aviso tarjeta nvi-aviso${entrada}" role="dialog" aria-modal="true" aria-labelledby="nvi-titulo">
        <svg class="nvi-arbol" width="150" height="130" viewBox="0 0 150 130" aria-hidden="true">
          <path d="M75 4l10 22-22 0z" fill="#ffd45c"/>
          <path d="M75 12l36 44h-72z" fill="#15803d"/><path d="M75 36l46 54h-92z" fill="#16a34a"/><path d="M75 62l56 56h-112z" fill="#22c55e"/>
          <rect x="68" y="116" width="14" height="12" fill="#7c2d12"/>
          <path d="M42 56q33 14 66 0M30 88q45 18 90 0" stroke="#ffd45c" stroke-width="2" fill="none" stroke-dasharray="1 5" stroke-linecap="round"/>
          <circle cx="62" cy="48" r="4" fill="#ef4444"/><circle cx="90" cy="66" r="4" fill="#3b82f6"/><circle cx="56" cy="86" r="4.5" fill="#ffd45c"/>
          <circle cx="96" cy="100" r="4.5" fill="#ef4444"/><circle cx="70" cy="108" r="4" fill="#3b82f6"/><circle cx="76" cy="30" r="3.5" fill="#ef4444"/>
        </svg>
        <p class="logro-titulo nvi-titulo" id="nvi-titulo">¡Feliz Navidad!</p>
        <p class="logro-texto">Gracias por entrenar este año con nosotros. Que la pases increíble con los tuyos.</p>
        <button class="boton nvi-boton" id="navidad-visto">¡Gracias, igualmente!</button>
      </div>
    </div>`;
}

/** Se vuelve a colgar en cada repintado, como el resto de `conectar*`. */
export function conectarAvisoNavidad(alCerrar: () => void): void {
  document.querySelector("#navidad-visto")?.addEventListener("click", alCerrar);
}

const COLORES_LUCES = ["#ef4444", "#ffd45c", "#22c55e", "#3b82f6"];

function pino(x: number, y: number, s: number, adornos: boolean): string {
  const c = ["#ef4444", "#ffd45c", "#3b82f6"];
  const bolas = adornos
    ? `<circle cx="-5" cy="24" r="2.2" fill="${c[0]}"/><circle cx="6" cy="34" r="2.2" fill="${c[1]}"/><circle cx="-8" cy="40" r="2.2" fill="${c[2]}"/><circle cx="2" cy="10" r="2" fill="${c[0]}"/><circle cx="0" cy="-8" r="2.5" fill="#ffd45c"/>`
    : "";
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="46" width="6" height="8" fill="#4a2410"/><path d="M0-6l16 26h-32z" fill="#0d3b26"/><path d="M0 8l20 28h-40z" fill="#0f4a2f"/><path d="M0 22l24 28h-48z" fill="#135c3a"/><path d="M0-6l7 11q-7-3-14 0zM0 8l9 12q-9-4-18 0zM0 22l11 12q-11-4-22 0z" fill="#f4f8ff"/>${bolas}</g>`;
}

/** El paisaje: cielo, luna, trineo, luces, colinas, cabaña, pinos y muñeco de nieve. */
export function ambienteNavidadHtml(): string {
  const estrellas = Array.from({ length: 34 }, (_, i) => {
    const x = (i * 47 + 11) % 290;
    const y = (i * 29 + 5) % 300;
    const r = 0.8 + (i % 3) * 0.5;
    return `<circle cx="${x}" cy="${y}" r="${r}" opacity=".8"><animate attributeName="opacity" values=".2;.95;.2" dur="${2 + (i % 4) * 0.7}s" begin="${(i % 5) * 0.4}s" repeatCount="indefinite"/></circle>`;
  }).join("");
  const luces = Array.from({ length: 9 }, (_, i) => {
    const x = 18 + i * 32;
    const y = (i % 2 ? 14 : 22) + 4;
    const col = COLORES_LUCES[i % 4];
    return `<circle cx="${x}" cy="${y}" r="4.2" fill="${col}"><animate attributeName="opacity" values="1;.35;1" dur="${1.4 + (i % 3) * 0.5}s" repeatCount="indefinite"/></circle><circle cx="${x}" cy="${y}" r="9" fill="${col}" opacity=".18"/>`;
  }).join("");
  return `
    <div class="nvi-ambiente" id="ambiente-navidad" aria-hidden="true">
      <svg class="nvi-cielo" viewBox="0 0 290 340" preserveAspectRatio="xMidYMin slice">
        <defs><radialGradient id="nvi-lu"><stop offset="0" stop-color="#fffbe0"/><stop offset=".55" stop-color="#fff3b0" stop-opacity=".35"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>
        <circle cx="228" cy="92" r="46" fill="url(#nvi-lu)"/><circle cx="228" cy="92" r="19" fill="#fff8d6"/>
        <circle cx="222" cy="87" r="3.5" fill="#f1e6a8"/><circle cx="234" cy="98" r="2.5" fill="#f1e6a8"/>
        <g fill="#fef9c3">${estrellas}</g>
        <g transform="translate(120 62) rotate(-8) scale(1.1)"><path d="M0 12h36q6 0 5-6M4 12v-8h26v8" fill="none" stroke="#f87171" stroke-width="2.4" stroke-linecap="round"/><path d="M4 4h26v8H4z" fill="#dc2626"/><circle cx="12" cy="0" r="5" fill="#ffd45c"/><path d="M-30 6l30 6" stroke="#ffd45c" stroke-width="1" opacity=".6"/><ellipse cx="-34" cy="4" rx="5" ry="3" fill="#92400e"/><path d="M-40 1l-3-4M-38 0l1-5" stroke="#92400e" stroke-width="1.5"/><path d="M-52 10q8-6 16-4" stroke="#ffd45c88" stroke-width="1.5" fill="none" stroke-dasharray="2 3"/></g>
      </svg>
      <svg class="nvi-luces" viewBox="0 0 290 60" preserveAspectRatio="xMidYMin slice"><path d="M-5 6q36 30 72 0t72 0t72 0t72 0" fill="none" stroke="#0b3d2a" stroke-width="2.2"/>${luces}</svg>
      <svg class="nvi-suelo" viewBox="0 0 290 210" preserveAspectRatio="xMidYMax slice">
        <path d="M0 110l40-50 30 34 46-62 54 74 40-40 80 62v82H0z" fill="#16305c"/>
        <path d="M0 112q70-22 140-6t150-10v114H0z" fill="#dbe7f7" opacity=".9"/>
        <path d="M0 140q80-18 150-4t140-8v82H0z" fill="#f4f8ff"/>
        <g transform="translate(176 96)"><rect x="0" y="22" width="50" height="34" fill="#6b3a1c"/><path d="M-6 24l31-26 31 26z" fill="#f4f8ff"/><path d="M-6 24l31-26 31 26" fill="none" stroke="#b6c8e8" stroke-width="1.5"/><rect x="8" y="32" width="12" height="12" fill="#ffd45c"><animate attributeName="opacity" values="1;.7;1" dur="3s" repeatCount="indefinite"/></rect><rect x="30" y="38" width="12" height="18" fill="#3b1f0d"/><rect x="38" y="4" width="7" height="14" fill="#7c2d12"/><path d="M41 0q6-8 0-14q8-4 4-12" stroke="#cbd5e1" stroke-width="2.5" fill="none" opacity=".55"/></g>
        ${pino(92, 70, 1.1, true)}${pino(128, 86, 0.8, true)}${pino(258, 84, 1, true)}${pino(12, 92, 0.8, false)}${pino(150, 100, 0.6, false)}
        <g transform="translate(34 104)"><circle cx="14" cy="34" r="14" fill="#fff"/><circle cx="14" cy="14" r="10" fill="#fff"/><circle cx="11" cy="12" r="1.4" fill="#111"/><circle cx="17" cy="12" r="1.4" fill="#111"/><path d="M14 15l9 2-9 2z" fill="#f97316"/><rect x="5" y="0" width="18" height="6" fill="#111"/><rect x="9" y="-8" width="10" height="9" fill="#111"/><rect x="9" y="-2" width="10" height="2" fill="#dc2626"/><path d="M6 24q8 5 16 0" stroke="#dc2626" stroke-width="3" fill="none"/><circle cx="14" cy="32" r="1.5" fill="#111"/><circle cx="14" cy="38" r="1.5" fill="#111"/><path d="M0 28l-10-8M28 28l10-8" stroke="#6b3a1c" stroke-width="2"/></g>
      </svg>
      <canvas class="nvi-nieve" id="nieve-inicio"></canvas>
    </div>`;
}

let raf = 0;
interface Copo { x: number; y: number; r: number; v: number; d: number }

/** Copos en dos capas (chicos y lentos, grandes y rápidos). Se detiene sola con movimiento reducido. */
function iniciarNieveInicio(canvas: HTMLCanvasElement | null): void {
  detenerNieveInicio();
  if (!canvas || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  let w = 0, h = 0;
  const copos: Copo[] = Array.from({ length: 56 }, (_, i) => ({
    x: Math.random(), y: Math.random(),
    r: 1 + (i % 4) * 0.7, v: 14 + (i % 5) * 8, d: (i % 2 ? 1 : -1) * (6 + (i % 4) * 3),
  }));
  let ultimo = performance.now();
  const cuadro = (ahora: number) => {
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    const cw = globalThis.innerWidth || 360;
    const ch = globalThis.innerHeight || 640;
    if (cw !== w || ch !== h) { w = cw; h = ch; canvas.width = w; canvas.height = h; }
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#ffffff";
    for (const k of copos) {
      k.y += (k.v * dt) / h;
      k.x += (Math.sin(ahora / 1000 + k.y * 8) * k.d * dt) / w;
      if (k.y > 1.02) { k.y = -0.02; k.x = Math.random(); }
      if (k.x > 1.02) k.x = -0.02;
      if (k.x < -0.02) k.x = 1.02;
      c.globalAlpha = 0.45 + k.r / 6;
      c.beginPath();
      c.arc(k.x * w, k.y * h, k.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    raf = requestAnimationFrame(cuadro);
  };
  raf = requestAnimationFrame(cuadro);
}

export function detenerNieveInicio(): void {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

/**
 * Pone o quita el ambiente. Vive en `<body>`, fuera de `#contenido`, para que los repintados de
 * Inicio no lo rehagan; la clase `navidad-inicio` del body cambia los colores de las tarjetas.
 * Llamarlo en cada repintado es barato: si ya está como se pide, no hace nada.
 */
export function ponerAmbienteNavidad(visible: boolean): void {
  const hay = document.getElementById("ambiente-navidad") !== null;
  document.body.classList.toggle("navidad-inicio", visible);
  if (visible && !hay) {
    document.body.insertAdjacentHTML("afterbegin", ambienteNavidadHtml());
    iniciarNieveInicio(document.querySelector<HTMLCanvasElement>("#nieve-inicio"));
  } else if (!visible && hay) {
    detenerNieveInicio();
    document.getElementById("ambiente-navidad")?.remove();
  }
}
