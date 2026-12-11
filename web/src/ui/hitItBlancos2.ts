/**
 * Los 20 jefes de los bancos 6 a 10 de Hit It (niveles 51 a 100): objetos redondos en estilo plano.
 * Se suman a `BLANCOS` en `hitItEscena.ts`.
 */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function circ(c: Ctx, x: number, y: number, r: number, fill: string): void {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill();
}
function elipse(c: Ctx, x: number, y: number, rx: number, ry: number, rot: number, fill: string): void {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill();
}
function estrella(c: Ctx, puntas: number, re: number, ri: number, fill: string): void {
  c.beginPath();
  for (let i = 0; i < puntas * 2; i++) { const t = -Math.PI / 2 + (i * Math.PI) / puntas, q = i % 2 ? ri : re; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); }
  c.closePath(); c.fillStyle = fill; c.fill();
}

type Dibujo = (c: Ctx, r: number, a: number) => void;

export const BLANCOS_BANCOS_ALTOS: Record<string, Dibujo> = {
  // Banco 6
  hamburguesa(c, r, a) {
    c.save(); c.rotate(a); circ(c, 0, 0, r, "#c9822e"); circ(c, 0, 0, r - 4, "#f2a640");
    circ(c, 0, 0, r * 0.74, "#7a3b12"); circ(c, 0, 0, r * 0.62, "#a0522d");
    c.fillStyle = "#ffd166"; c.beginPath(); for (let i = 0; i < 4; i++) { const t = (i * TAU) / 4 + 0.4; c.lineTo(Math.cos(t) * r * 0.7, Math.sin(t) * r * 0.7); c.lineTo(Math.cos(t + 0.5) * r * 0.5, Math.sin(t + 0.5) * r * 0.5); } c.closePath(); c.fill();
    c.fillStyle = "#fff3c4"; for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * TAU) / 12); c.beginPath(); c.ellipse(r * 0.86, 0, 3, 1.6, 0.4, 0, TAU); c.fill(); c.restore(); }
    circ(c, 0, 0, r * 0.12, "#e8284f"); c.restore();
  },
  brujula(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#b8860b"); circ(c, 0, 0, r - 5, "#f6f1e0"); c.strokeStyle = "#2a2f3a"; c.lineWidth = 2;
    for (let i = 0; i < 16; i++) { c.save(); c.rotate((i * TAU) / 16); c.beginPath(); c.moveTo(0, -r + 6); c.lineTo(0, -r + (i % 4 ? 11 : 16)); c.stroke(); c.restore(); }
    c.rotate(a); c.fillStyle = "#e8284f"; c.beginPath(); c.moveTo(0, -r * 0.7); c.lineTo(r * 0.14, 0); c.lineTo(-r * 0.14, 0); c.closePath(); c.fill();
    c.fillStyle = "#2a2f3a"; c.beginPath(); c.moveTo(0, r * 0.7); c.lineTo(r * 0.14, 0); c.lineTo(-r * 0.14, 0); c.closePath(); c.fill();
    circ(c, 0, 0, 5, "#ffd166"); c.restore();
  },
  galaxia(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#120a2e"); circ(c, 0, 0, r - 4, "#241450"); c.rotate(a * 0.6);
    for (let k = 0; k < 2; k++) {
      c.strokeStyle = k ? "#5ee6ff" : "#ff7fd0"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath();
      for (let t = 0; t <= 3.6; t += 0.1) { const d = 6 + t * (r - 16) / 3.6, x = Math.cos(t * 1.4 + k * Math.PI) * d, y = Math.sin(t * 1.4 + k * Math.PI) * d; if (t === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }
    c.fillStyle = "#fff"; for (let i = 0; i < 14; i++) { const t = i * 2.3, d = 8 + ((i * 31) % (r - 14)); circ(c, Math.cos(t) * d, Math.sin(t) * d, 1.3, "#ffffff"); }
    circ(c, 0, 0, 7, "#ffe9a0"); c.restore();
  },
  panda(c, r, a) {
    void a; c.save(); circ(c, 0, 0, r, "#14151c"); circ(c, 0, 0, r - 4, "#f6f6f6");
    for (const s of [-1, 1]) { circ(c, s * r * 0.62, -r * 0.62, r * 0.24, "#14151c"); }
    circ(c, 0, 0, r - 4, "#f6f6f6");
    for (const s of [-1, 1]) { elipse(c, s * r * 0.34, -r * 0.1, r * 0.2, r * 0.27, s * 0.5, "#14151c"); circ(c, s * r * 0.34 - s * 1, -r * 0.14, r * 0.07, "#ffffff"); }
    elipse(c, 0, r * 0.22, r * 0.14, r * 0.1, 0, "#14151c"); c.strokeStyle = "#14151c"; c.lineWidth = 3; c.beginPath(); c.arc(0, r * 0.3, r * 0.16, 0.2, Math.PI - 0.2); c.stroke(); c.restore();
  },
  // Banco 7
  carita(c, r, a) {
    c.save(); c.rotate(a * 0.2); circ(c, 0, 0, r, "#e0a000"); circ(c, 0, 0, r - 4, "#ffd23f");
    for (const s of [-1, 1]) { elipse(c, s * r * 0.32, -r * 0.2, r * 0.09, r * 0.15, 0, "#2a1a08"); circ(c, s * r * 0.3, -r * 0.27, r * 0.03, "#fff"); }
    c.strokeStyle = "#2a1a08"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.arc(0, r * 0.05, r * 0.5, 0.35, Math.PI - 0.35); c.stroke();
    circ(c, -r * 0.55, r * 0.15, r * 0.1, "rgba(255,120,90,0.55)"); circ(c, r * 0.55, r * 0.15, r * 0.1, "rgba(255,120,90,0.55)"); c.restore();
  },
  burbuja(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#6fb7ff"); circ(c, 0, 0, r - 4, "#bfe6ff"); circ(c, 0, 0, r - 14, "#e6f6ff");
    c.rotate(a * 0.3); c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, r * 0.62, -2.6, -1.6); c.stroke();
    circ(c, r * 0.4, r * 0.4, r * 0.07, "rgba(255,255,255,0.8)");
    c.strokeStyle = "rgba(255,120,200,0.5)"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r * 0.82, 0.4, 1.4); c.stroke(); c.restore();
  },
  aguacate(c, r, a) {
    c.save(); c.rotate(a * 0.3); circ(c, 0, 0, r, "#2e5a1c"); circ(c, 0, 0, r - 4, "#7fbf3a"); circ(c, 0, 0, r - 12, "#d9ee8a");
    circ(c, 0, r * 0.12, r * 0.36, "#8a5a2a"); circ(c, -r * 0.1, r * 0.04, r * 0.1, "rgba(255,255,255,0.35)"); c.restore();
  },
  copo(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#2e6bff"); circ(c, 0, 0, r - 4, "#a8d8ff"); c.rotate(a * 0.4); c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.lineCap = "round";
    for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -(r - 9)); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.2, -r * 0.72); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.2, -r * 0.72); c.stroke(); }
    circ(c, 0, 0, 6, "#ffffff"); c.restore();
  },
  // Banco 8
  diamante(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#3a6ea8"); circ(c, 0, 0, r - 4, "#cfeeff"); c.rotate(a * 0.3);
    c.fillStyle = "#5ee6ff"; c.beginPath(); c.moveTo(0, -r * 0.7); c.lineTo(r * 0.65, -r * 0.15); c.lineTo(0, r * 0.7); c.lineTo(-r * 0.65, -r * 0.15); c.closePath(); c.fill();
    c.fillStyle = "#a8f4ff"; c.beginPath(); c.moveTo(0, -r * 0.7); c.lineTo(r * 0.22, -r * 0.15); c.lineTo(-r * 0.22, -r * 0.15); c.closePath(); c.fill();
    c.fillStyle = "#2fb8d6"; c.beginPath(); c.moveTo(r * 0.22, -r * 0.15); c.lineTo(r * 0.65, -r * 0.15); c.lineTo(0, r * 0.7); c.closePath(); c.fill(); c.restore();
  },
  calavera(c, r, a) {
    c.save(); c.rotate(a * 0.15); circ(c, 0, 0, r, "#3a3550"); circ(c, 0, 0, r - 4, "#f4f1e6");
    for (const s of [-1, 1]) { circ(c, s * r * 0.32, -r * 0.1, r * 0.2, "#14151c"); circ(c, s * r * 0.32, -r * 0.1, r * 0.06, "#ff3d7f"); }
    c.fillStyle = "#14151c"; c.beginPath(); c.moveTo(0, r * 0.1); c.lineTo(r * 0.1, r * 0.3); c.lineTo(-r * 0.1, r * 0.3); c.closePath(); c.fill();
    c.fillStyle = "#14151c"; c.fillRect(-r * 0.4, r * 0.5, r * 0.8, r * 0.07); for (let i = -2; i <= 2; i++) c.fillRect(i * r * 0.16 - 1, r * 0.4, 2, r * 0.25); c.restore();
  },
  mariquita(c, r, a) {
    c.save(); c.rotate(a * 0.2); circ(c, 0, 0, r, "#14151c"); circ(c, 0, 0, r - 4, "#e8284f");
    c.strokeStyle = "#14151c"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -r + 4); c.lineTo(0, r - 4); c.stroke();
    for (const [x, y] of [[-0.45, -0.3], [0.45, -0.3], [-0.5, 0.15], [0.5, 0.15], [-0.25, 0.55], [0.25, 0.55]] as const) circ(c, x * r, y * r, r * 0.11, "#14151c");
    c.beginPath(); c.arc(0, -r * 0.82, r * 0.28, Math.PI, 0); c.fillStyle = "#14151c"; c.fill(); c.restore();
  },
  trebol(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#14572e"); circ(c, 0, 0, r - 4, "#9be585"); c.rotate(a * 0.3); c.fillStyle = "#1f9d55";
    for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); circ(c, r * 0.3, 0, r * 0.28, "#1f9d55"); }
    c.strokeStyle = "#14572e"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.55, r * 0.55); c.stroke(); circ(c, 0, 0, 4, "#14572e"); c.restore();
  },
  // Banco 9
  rayo(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#2a1a6a"); circ(c, 0, 0, r - 4, "#ffe066"); c.rotate(a * 0.2);
    c.fillStyle = "#6a3cff"; c.beginPath(); c.moveTo(r * 0.15, -r * 0.8); c.lineTo(-r * 0.4, r * 0.1); c.lineTo(-r * 0.02, r * 0.1); c.lineTo(-r * 0.2, r * 0.8); c.lineTo(r * 0.45, -r * 0.2); c.lineTo(r * 0.06, -r * 0.2); c.closePath(); c.fill(); c.restore();
  },
  bomba(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#14151c"); circ(c, 0, 0, r - 5, "#2a2f3a"); c.rotate(a * 0.2);
    elipse(c, -r * 0.3, -r * 0.3, r * 0.2, r * 0.1, -0.8, "rgba(255,255,255,0.35)");
    c.fillStyle = "#555d6e"; c.fillRect(-r * 0.12, -r - 1, r * 0.24, r * 0.2);
    c.strokeStyle = "#ffd166"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.3, -r * 1.1, r * 0.45, -r * 0.9); c.stroke();
    estrella(c, 8, r * 0.2, r * 0.08, "#ff8a00"); c.restore();
  },
  ovni(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#3a3550"); circ(c, 0, 0, r - 4, "#7a6a9a"); c.rotate(a * 0.4);
    elipse(c, 0, -r * 0.15, r * 0.34, r * 0.3, 0, "#9bf0ff"); elipse(c, 0, r * 0.1, r * 0.85, r * 0.3, 0, "#b8b8cc");
    for (let i = 0; i < 6; i++) circ(c, Math.cos((i * TAU) / 6) * r * 0.55, r * 0.1 + Math.sin((i * TAU) / 6) * r * 0.16, 3.4, i % 2 ? "#ffd166" : "#ff3d7f");
    circ(c, -r * 0.1, -r * 0.22, r * 0.08, "rgba(255,255,255,0.6)"); c.restore();
  },
  medalla(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#b8860b"); circ(c, 0, 0, r - 4, "#ffd166"); circ(c, 0, 0, r - 12, "#e0a526"); c.rotate(a * 0.2);
    estrella(c, 5, r * 0.55, r * 0.24, "#fff3c4");
    c.fillStyle = "#b8860b"; for (let i = 0; i < 20; i++) circ(c, Math.cos((i * TAU) / 20) * (r - 8), Math.sin((i * TAU) / 20) * (r - 8), 1.4, "#b8860b"); c.restore();
  },
  // Banco 10
  corona(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#7a1030"); circ(c, 0, 0, r - 4, "#b3203f"); c.rotate(a * 0.15);
    c.fillStyle = "#ffd166"; c.beginPath(); c.moveTo(-r * 0.6, r * 0.35); c.lineTo(-r * 0.65, -r * 0.35); c.lineTo(-r * 0.3, -r * 0.05); c.lineTo(0, -r * 0.5); c.lineTo(r * 0.3, -r * 0.05); c.lineTo(r * 0.65, -r * 0.35); c.lineTo(r * 0.6, r * 0.35); c.closePath(); c.fill();
    c.fillStyle = "#e0a526"; c.fillRect(-r * 0.6, r * 0.2, r * 1.2, r * 0.15);
    circ(c, 0, -r * 0.1, r * 0.09, "#5ee6ff"); circ(c, -r * 0.35, r * 0.1, r * 0.06, "#ff3d7f"); circ(c, r * 0.35, r * 0.1, r * 0.06, "#7cf29a"); c.restore();
  },
  dragon(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#14572e"); circ(c, 0, 0, r - 4, "#2fa876"); c.rotate(a * 0.2);
    c.fillStyle = "#1f7a56"; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = (j - 1.5) * r * 0.34 + (i % 2) * r * 0.17, y = (i - 2) * r * 0.28; if (x * x + y * y < (r - 10) * (r - 10)) { c.beginPath(); c.arc(x, y, r * 0.15, 0, Math.PI); c.fill(); } }
    elipse(c, 0, 0, r * 0.2, r * 0.5, 0, "#ffd166"); elipse(c, 0, 0, r * 0.07, r * 0.4, 0, "#14151c"); c.restore();
  },
  reactor(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#2a2f3a"); circ(c, 0, 0, r - 4, "#14151c"); c.rotate(a);
    for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.fillStyle = "#ffd166"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.7, -0.45 - Math.PI / 2, 0.45 - Math.PI / 2); c.closePath(); c.fill(); }
    circ(c, 0, 0, r * 0.2, "#14151c"); circ(c, 0, 0, r * 0.1, "#ff3d3d"); c.strokeStyle = "#ffd166"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r * 0.82, 0, TAU); c.stroke(); c.restore();
  },
  tornado(c, r, a) {
    c.save(); circ(c, 0, 0, r, "#3a4150"); circ(c, 0, 0, r - 4, "#9aa4b5"); c.rotate(a);
    c.strokeStyle = "#ffffff"; c.lineWidth = 5; c.lineCap = "round";
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let t = 0; t <= 3.2; t += 0.1) { const d = 4 + t * (r - 12) / 3.2, x = Math.cos(t * 1.5 + k * 2.1) * d, y = Math.sin(t * 1.5 + k * 2.1) * d; if (t === 0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
    circ(c, 0, 0, 6, "#3a4150"); c.restore();
  },
};
