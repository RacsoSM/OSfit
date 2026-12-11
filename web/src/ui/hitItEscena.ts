import type { Partida } from "../hitIt";
import { ENFRIAMIENTO, ENTRADA, VUELO, bancoDeNivel } from "../hitIt";
import { pintarCuchillo } from "../hitItCuchillos";
import { aspectoActual } from "./aspectosJuego";
import { pintarPremioBrillante } from "./monedaPartida";
import { BLANCOS_BANCOS_ALTOS } from "./hitItBlancos2";
import { BLANCOS_REALISTAS } from "./hitItBlancos3";

/**
 * El dibujo de Hit It (estilo plano, sin contorno oscuro; pantalla "Brasa": carbón con rayas). Los
 * blancos son frutas y objetos redondos; los cuchillos son propios. Todo se pinta en un tablero de
 * `ANCHO` por `ALTO` unidades que se escala al lienzo.
 */
type Ctx = CanvasRenderingContext2D;
export const ANCHO = 180;
export const ALTO = 400;
export const CX = 90;
export const CY = 188;
const TAU = Math.PI * 2;
/** Sin contorno: el trazo es transparente. */
const TINTA = "rgba(0,0,0,0)";
/** Dónde está la punta del cuchillo listo para lanzar. */
const PUNTA_LISTO = 304;

function circ(ctx: Ctx, x: number, y: number, r: number, fill?: string | null, stroke?: string | null, lw?: number): void {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw ?? 3; ctx.strokeStyle = stroke; ctx.stroke(); }
}

const cit = (fruta: string, pulpa: string, claro: string, oscuro: string) => (ctx: Ctx, r: number, a: number): void => {
  circ(ctx, 0, 0, r, oscuro, TINTA, 4); circ(ctx, 0, 0, r - 7, pulpa);
  ctx.save(); ctx.rotate(a); ctx.strokeStyle = claro; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(r - 12, 0); ctx.stroke(); }
  circ(ctx, 0, 0, 7, claro); ctx.restore();
  void fruta;
};

export const BLANCOS: Record<string, (ctx: Ctx, r: number, a: number) => void> = {
  naranja(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#e86a00', TINTA, 4); circ(ctx, 0, 0, r - 7, '#ff8a00'); ctx.save(); ctx.rotate(a); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(r - 12, 0); ctx.stroke(); } circ(ctx, 0, 0, 7, '#ffd166'); ctx.restore(); },
  manzana(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#e8284f', TINTA, 4); circ(ctx, 0, 0, r - 8, '#ff4d6d'); ctx.save(); ctx.rotate(a); circ(ctx, -r * 0.4, -r * 0.4, r * 0.16, 'rgba(255,255,255,.7)'); ctx.fillStyle = '#7a3b12'; ctx.fillRect(-2, -r + 2, 5, r * 0.34); ctx.fillStyle = '#2ee6a8'; ctx.beginPath(); ctx.ellipse(r * 0.18, -r * 0.8, r * 0.2, r * 0.1, -0.5, 0, TAU); ctx.fill(); ctx.restore(); },
  tomate(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#d62828', TINTA, 4); circ(ctx, 0, 0, r - 8, '#f04646'); ctx.save(); ctx.rotate(a); ctx.fillStyle = '#2ee6a8'; for (let i = 0; i < 5; i++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.ellipse(0, -r * 0.18, r * 0.07, r * 0.22, 0, 0, TAU); ctx.fill(); } circ(ctx, 0, 0, r * 0.08, '#1f7a56'); ctx.restore(); },
  diana(ctx: Ctx, r: number, a: number): void { const cols = ['#ff3d7f', '#f4f7fb', '#ff3d7f', '#f4f7fb', '#ffd166']; circ(ctx, 0, 0, r, null, TINTA, 4); for (let i = 0; i < 5; i++) circ(ctx, 0, 0, r - 3 - i * (r - 8) / 5, cols[i]); circ(ctx, 0, 0, r, null, TINTA, 4); },
  sandia(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#1f9d55', TINTA, 4); circ(ctx, 0, 0, r - 8, '#c7f0a8'); circ(ctx, 0, 0, r - 16, '#ff4d6d'); ctx.save(); ctx.rotate(a); ctx.fillStyle = '#1a0f3d'; for (let i = 0; i < 7; i++) { ctx.rotate(TAU / 7); ctx.beginPath(); ctx.ellipse(r * 0.5, 0, 3, 5.5, 0, 0, TAU); ctx.fill(); } ctx.restore(); },
  zombie(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#7bd36b', TINTA, 4); circ(ctx, 0, 0, r - 8, '#9be585'); [-1, 1].forEach(s => { circ(ctx, s * r * 0.3, -r * 0.18, r * 0.2, '#fff', TINTA, 3); circ(ctx, s * r * 0.3 + 2, -r * 0.14, r * 0.08, '#c21f5b'); }); ctx.fillStyle = '#5a1030'; ctx.fillRect(-r * 0.4, r * 0.25, r * 0.8, r * 0.28); ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) ctx.fillRect(-r * 0.4 + i * r * 0.2 + 2, r * 0.25, r * 0.12, r * 0.1); ctx.strokeStyle = '#2a6a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 0.45, -r * 0.7); ctx.lineTo(r * 0.7, -r * 0.35); ctx.stroke(); },
  pizza(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#e0a040', TINTA, 4); circ(ctx, 0, 0, r - 8, '#ffd166'); circ(ctx, 0, 0, r - 13, '#ff9a3c'); ctx.save(); ctx.rotate(a); ctx.fillStyle = '#d62828'; [[0.45, 0], [0.45, 2.1], [0.45, 4.2], [0.18, 1], [0.18, 3.2], [0.18, 5.3]].forEach(([d, an]) => { ctx.beginPath(); ctx.arc(Math.cos(an) * r * d * 1.25, Math.sin(an) * r * d * 1.25, r * 0.15, 0, TAU); ctx.fill(); }); ctx.restore(); },
  galleta(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#c98b4a', TINTA, 4); circ(ctx, 0, 0, r - 8, '#e2a860'); ctx.save(); ctx.rotate(a); ctx.fillStyle = '#4a2c18'; [[0.5, 0.3], [0.55, 1.6], [0.5, 2.8], [0.55, 4.0], [0.5, 5.2], [0.12, 0]].forEach(([d, an]) => { ctx.beginPath(); ctx.ellipse(Math.cos(an) * r * d, Math.sin(an) * r * d, r * 0.09, r * 0.07, an, 0, TAU); ctx.fill(); }); ctx.restore(); },
  reloj(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#ffd166', TINTA, 4); circ(ctx, 0, 0, r - 9, '#f4f7fb'); ctx.save(); ctx.strokeStyle = '#1a0f3d'; ctx.lineCap = 'round'; for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * TAU / 12); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -r + 13); ctx.lineTo(0, -r + 20); ctx.stroke(); ctx.restore(); } ctx.rotate(a * 2); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.6); ctx.stroke(); ctx.rotate(a * 0.4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.42); ctx.stroke(); ctx.restore(); circ(ctx, 0, 0, 4, '#ff3d7f'); },
  calabaza(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#e86a00', TINTA, 4); circ(ctx, 0, 0, r - 8, '#ff8a00'); ctx.strokeStyle = '#e86a00'; ctx.lineWidth = 3; [-0.55, 0.55].forEach(x => { ctx.beginPath(); ctx.ellipse(x * r * 0.5, 0, r * 0.28, r * 0.85, 0, 0, TAU); ctx.stroke(); }); ctx.fillStyle = '#1a0f3d'; ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.1); ctx.lineTo(-r * 0.2, -r * 0.42); ctx.lineTo(-r * 0.08, -r * 0.1); ctx.fill(); ctx.beginPath(); ctx.moveTo(r * 0.45, -r * 0.1); ctx.lineTo(r * 0.2, -r * 0.42); ctx.lineTo(r * 0.08, -r * 0.1); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.2); ctx.lineTo(-r * 0.25, r * 0.5); ctx.lineTo(0, r * 0.28); ctx.lineTo(r * 0.25, r * 0.5); ctx.lineTo(r * 0.5, r * 0.2); ctx.lineTo(0, r * 0.1); ctx.fill(); },
  planeta(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#7b4fe0', TINTA, 4); circ(ctx, 0, 0, r - 8, '#9b7bff'); ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.arc(0, 0, r - 8, 0, TAU); ctx.clip(); ctx.fillStyle = '#ff6fb1'; ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.22); ctx.fillStyle = '#ffd166'; ctx.fillRect(-r, r * 0.1, r * 2, r * 0.16); ctx.fillStyle = 'rgba(26,15,61,.35)'; circ(ctx, r * 0.4, -r * 0.5, r * 0.12); circ(ctx, -r * 0.45, r * 0.5, r * 0.15); ctx.restore(); },
  ojo(ctx: Ctx, r: number, a: number): void { circ(ctx, 0, 0, r, '#ffd166', TINTA, 4); circ(ctx, 0, 0, r - 9, '#f4f7fb'); ctx.save(); ctx.rotate(a * 0.3); ctx.strokeStyle = '#ff7a8a'; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(r - 11, 0); ctx.lineTo(r * 0.55, Math.sin(i) * 6); ctx.stroke(); } ctx.restore(); circ(ctx, 0, 0, r * 0.45, '#2e6bff', TINTA, 3); circ(ctx, 0, 0, r * 0.2, '#1a0f3d'); circ(ctx, -r * 0.12, -r * 0.12, r * 0.07, '#fff'); },
  tronco(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#6b4423"); circ(ctx, 0, 0, r - 5, "#d9a066");
    ctx.strokeStyle = "#b97a3d"; ctx.lineWidth = 2; for (const k of [0.78, 0.56, 0.36]) { ctx.beginPath(); ctx.arc(0, 0, (r - 5) * k, 0, TAU); ctx.stroke(); }
    circ(ctx, 0, 0, 5, "#a8672b"); ctx.strokeStyle = "#8a5420"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r - 8, -6); ctx.moveTo(0, 0); ctx.lineTo(-(r - 12), 9); ctx.stroke();
    ctx.strokeStyle = "#4e2f14"; ctx.lineWidth = 2.2; for (let i = 0; i < 12; i++) { const t = (i * TAU) / 12; ctx.beginPath(); ctx.moveTo(Math.cos(t) * (r - 3), Math.sin(t) * (r - 3)); ctx.lineTo(Math.cos(t) * (r - 0.5), Math.sin(t) * (r - 0.5)); ctx.stroke(); }
    ctx.restore();
  },
  dona(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#d9953f"); circ(ctx, 0, 0, r - 5, "#ff9cc4");
    const col = ["#ffffff", "#5ee6ff", "#ffd166", "#7cf29a", "#b58cff"];
    for (let i = 0; i < 22; i++) { const t = i * 2.4, d = 14 + ((i * 37) % (r - 22)); ctx.save(); ctx.translate(Math.cos(t) * d, Math.sin(t) * d); ctx.rotate(t * 3); ctx.fillStyle = col[i % 5]!; ctx.fillRect(-3, -1, 6, 2); ctx.restore(); }
    circ(ctx, 0, 0, 13, "#1a0f0c"); ctx.restore();
  },
  balon(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#e8651a"); circ(ctx, 0, 0, r - 3, "#f47b2b");
    ctx.strokeStyle = "#2a1208"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-r + 2, 0); ctx.lineTo(r - 2, 0); ctx.moveTo(0, -r + 2); ctx.lineTo(0, r - 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 1.18, 0, r * 0.95, -0.78, 0.78); ctx.stroke(); ctx.beginPath(); ctx.arc(r * 1.18, 0, r * 0.95, Math.PI - 0.78, Math.PI + 0.78); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r - 1.5, 0, TAU); ctx.stroke(); ctx.restore();
  },
  queso(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#e0a526"); circ(ctx, 0, 0, r - 4, "#ffd34d"); circ(ctx, 0, 0, r - 9, "#ffdf70");
    for (const [x, y, q] of [[-14, -16, 6], [16, -10, 5], [2, 14, 7], [-20, 10, 4.5], [22, 16, 3.5], [-3, -30, 3.5], [5, -2, 3], [-28, -4, 3]] as const) {
      if (Math.hypot(x, y) < r - 10) { circ(ctx, x, y, q, "#e8aa1f"); circ(ctx, x + 0.8, y + 0.8, q * 0.7, "#cf8f10"); }
    }
    ctx.restore();
  },
  futbol(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#e9eef4"); circ(ctx, 0, 0, r - 3, "#ffffff");
    const pent = (x: number, y: number, q: number, rot: number): void => { ctx.fillStyle = "#1c2230"; ctx.beginPath(); for (let i = 0; i < 5; i++) { const t = rot + (i * TAU) / 5; ctx.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } ctx.closePath(); ctx.fill(); };
    pent(0, 0, r * 0.3, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + (i * TAU) / 5; pent(Math.cos(t) * r * 0.8, Math.sin(t) * r * 0.8, r * 0.2, t + Math.PI); ctx.strokeStyle = "#c3ccd8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(t) * r * 0.28, Math.sin(t) * r * 0.28); ctx.lineTo(Math.cos(t) * r * 0.62, Math.sin(t) * r * 0.62); ctx.stroke(); }
    ctx.restore();
  },
  vinilo(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#14151c"); ctx.strokeStyle = "#2b2e3b"; ctx.lineWidth = 1.5;
    for (const k of [0.9, 0.78, 0.66, 0.54]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 3, -0.9, -0.3); ctx.closePath(); ctx.fill();
    circ(ctx, 0, 0, r * 0.32, "#ff3d7f"); circ(ctx, 0, 0, r * 0.1, "#12090c"); ctx.restore();
  },
  sol(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); ctx.fillStyle = "#ff9f1c";
    for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate((i * TAU) / 12); ctx.beginPath(); ctx.moveTo(r - 12, -5); ctx.lineTo(r + 1, 0); ctx.lineTo(r - 12, 5); ctx.closePath(); ctx.fill(); ctx.restore(); }
    circ(ctx, 0, 0, r - 9, "#ffc233"); circ(ctx, 0, 0, r - 16, "#ffe066"); circ(ctx, -r * 0.2, -r * 0.2, r * 0.12, "rgba(255,255,255,0.7)"); ctx.restore();
  },
  kiwi(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#7a5a2e"); circ(ctx, 0, 0, r - 5, "#a6d94a"); circ(ctx, 0, 0, r - 14, "#c4ea6a");
    ctx.fillStyle = "#f4f7d2"; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.22, r * 0.16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#1a1a12"; for (let i = 0; i < 20; i++) { ctx.save(); ctx.rotate((i * TAU) / 20); ctx.beginPath(); ctx.ellipse(r * 0.42, 0, 3, 1.5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.restore();
  },
  huevo(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#eeeeee"); circ(ctx, 0, 0, r - 3, "#ffffff");
    circ(ctx, r * 0.08, r * 0.05, r * 0.38, "#ffb703"); circ(ctx, r * 0.08, r * 0.05, r * 0.3, "#ffc933"); circ(ctx, -r * 0.05, -r * 0.08, r * 0.09, "rgba(255,255,255,0.75)");
    ctx.restore();
  },
  tenis(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#b6d82a"); circ(ctx, 0, 0, r - 3, "#d7ef3a");
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-r * 1.15, 0, r * 0.95, -0.85, 0.85); ctx.stroke(); ctx.beginPath(); ctx.arc(r * 1.15, 0, r * 0.95, Math.PI - 0.85, Math.PI + 0.85); ctx.stroke();
    ctx.restore();
  },
  moneda(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#c98f12"); circ(ctx, 0, 0, r - 4, "#ffd166"); circ(ctx, 0, 0, r - 11, "#e0a526");
    ctx.fillStyle = "#ffe9a0"; ctx.beginPath(); for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + (i * TAU) / 10, q = i % 2 ? r * 0.22 : r * 0.5; ctx.lineTo(Math.cos(t) * q, Math.sin(t) * q); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c98f12"; for (let i = 0; i < 16; i++) circ(ctx, Math.cos((i * TAU) / 16) * (r - 7), Math.sin((i * TAU) / 16) * (r - 7), 1.2, "#c98f12");
    ctx.restore();
  },
  sushi(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#1a2a22"); circ(ctx, 0, 0, r - 7, "#f4f1e6");
    for (let i = 0; i < 26; i++) { const t = i * 2.4, d = r * 0.38 + ((i * 29) % (r * 0.45)); ctx.fillStyle = "#e3dfcf"; ctx.beginPath(); ctx.ellipse(Math.cos(t) * d, Math.sin(t) * d, 3, 1.5, t, 0, TAU); ctx.fill(); }
    circ(ctx, 0, 0, r * 0.4, "#ff8a6a"); circ(ctx, 0, 0, r * 0.3, "#ffa58a"); circ(ctx, 0, 0, r * 0.12, "#7cf29a");
    ctx.restore();
  },
  pastel(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#7a3b12"); circ(ctx, 0, 0, r - 5, "#fff3f8");
    for (let i = 0; i < 14; i++) circ(ctx, Math.cos((i * TAU) / 14) * (r - 11), Math.sin((i * TAU) / 14) * (r - 11), 5, "#ff9cc4");
    ctx.fillStyle = "#5ee6ff"; for (let i = 0; i < 16; i++) { const t = i * 1.9, d = r * 0.25 + ((i * 23) % (r * 0.4)); ctx.save(); ctx.translate(Math.cos(t) * d, Math.sin(t) * d); ctx.rotate(t * 2); ctx.fillRect(-3, -1, 6, 2); ctx.restore(); }
    circ(ctx, 0, 0, r * 0.2, "#e8284f"); circ(ctx, -r * 0.06, -r * 0.06, r * 0.05, "rgba(255,255,255,0.8)");
    ctx.restore();
  },
  escudo(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#2e4a78"); circ(ctx, 0, 0, r - 6, "#3a6ea8");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-4, -r + 9, 8, 2 * (r - 9)); ctx.fillRect(-r + 9, -4, 2 * (r - 9), 8);
    circ(ctx, 0, 0, r * 0.26, "#ffd166"); circ(ctx, 0, 0, r * 0.14, "#e0a526");
    ctx.restore();
  },
  luna(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#2a2f4a"); circ(ctx, 0, 0, r - 6, "#f3f1e0");
    for (const [x, y, q] of [[-0.3, -0.25, 0.2], [0.3, 0.1, 0.15], [-0.05, 0.4, 0.12], [0.35, -0.4, 0.09], [-0.45, 0.2, 0.08]] as const) { circ(ctx, x * r, y * r, q * r, "#d6d3b8"); circ(ctx, x * r + 1, y * r + 1, q * r * 0.7, "#c4c0a0"); }
    ctx.restore();
  },
  bola8(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#14151c"); circ(ctx, 0, 0, r * 0.46, "#ffffff");
    ctx.fillStyle = "#14151c"; ctx.font = "900 26px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("8", 0, 1); ctx.textBaseline = "alphabetic";
    circ(ctx, -r * 0.5, -r * 0.5, r * 0.1, "rgba(255,255,255,0.35)");
    ctx.restore();
  },
  tierra(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#7ec8ff"); circ(ctx, 0, 0, r - 4, "#2e6bff");
    ctx.fillStyle = "#3fbf5a"; for (const [x, y, w, h, t] of [[-0.3, -0.2, 0.34, 0.22, 0.4], [0.35, 0.25, 0.28, 0.2, -0.3], [0.05, 0.55, 0.2, 0.1, 0], [0.4, -0.45, 0.14, 0.1, 0.5]] as const) { ctx.beginPath(); ctx.ellipse(x * r, y * r, w * r, h * r, t, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  ruleta(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#ffd166");
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? "#14151c" : "#c21f2b"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 6, (i * TAU) / 12, ((i + 1) * TAU) / 12); ctx.closePath(); ctx.fill(); }
    circ(ctx, 0, 0, r * 0.3, "#ffd166"); circ(ctx, 0, 0, r * 0.18, "#e0a526");
    ctx.restore();
  },
  radar(ctx: Ctx, r: number, a: number): void {
    ctx.save(); circ(ctx, 0, 0, r, "#0f2a1a"); ctx.strokeStyle = "#1f5f3a"; ctx.lineWidth = 1.6;
    for (const k of [0.8, 0.55, 0.3]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-r + 4, 0); ctx.lineTo(r - 4, 0); ctx.moveTo(0, -r + 4); ctx.lineTo(0, r - 4); ctx.stroke();
    ctx.rotate(a * 1.5); ctx.fillStyle = "rgba(93,255,138,0.45)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 3, -0.7, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5dff8a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r - 3, 0); ctx.stroke();
    ctx.restore(); circ(ctx, r * 0.3, -r * 0.25, 2.5, "#5dff8a"); circ(ctx, -r * 0.4, r * 0.35, 2.5, "#5dff8a");
  },
  golf(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#dfe5ea"); circ(ctx, 0, 0, r - 3, "#ffffff");
    for (let y = -r + 8; y < r - 4; y += 10) for (let x = -r + 8 + ((Math.round(y / 10) % 2) * 5); x < r - 4; x += 10) if (Math.hypot(x, y) < r - 7) circ(ctx, x, y, 2.6, "#e3e8ee");
    ctx.restore();
  },
  espejos(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#6a3fc4"); circ(ctx, 0, 0, r - 3, "#8d5cf0");
    ctx.strokeStyle = "#d7c4ff"; ctx.lineWidth = 1.4;
    for (const k of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * k, 0, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate((i * Math.PI) / 6); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.25 + (i % 3) * r * 0.2, r * 0.92, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 8; i++) { const t = i * 2.2, d = r * 0.6 * ((i % 3) + 1) / 3; circ(ctx, Math.cos(t) * d, Math.sin(t) * d, 2.4, i % 2 ? "#35d0ff" : "#ffffff"); }
    ctx.restore();
  },
  boton(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#1d4fb3"); circ(ctx, 0, 0, r - 4, "#2f7dff"); circ(ctx, 0, 0, r - 11, "#3d8bff");
    ctx.strokeStyle = "#5ee6ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r - 8, 0, TAU); ctx.stroke();
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) circ(ctx, x * r * 0.22, y * r * 0.22, 5, "#0e1c3d");
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-r * 0.22, -r * 0.22); ctx.lineTo(r * 0.22, r * 0.22); ctx.moveTo(r * 0.22, -r * 0.22); ctx.lineTo(-r * 0.22, r * 0.22); ctx.stroke();
    ctx.restore();
  },
  engranaje(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); ctx.fillStyle = "#3a4150";
    for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate((i * TAU) / 12); ctx.fillRect(-5, -r, 10, 14); ctx.restore(); }
    circ(ctx, 0, 0, r - 8, "#555d6e"); circ(ctx, 0, 0, r - 14, "#6b7488");
    circ(ctx, 0, 0, r * 0.28, "#12090c"); circ(ctx, 0, 0, r * 0.18, "#2a2f3a");
    ctx.fillStyle = "#12090c"; for (let i = 0; i < 6; i++) circ(ctx, Math.cos((i * TAU) / 6) * r * 0.55, Math.sin((i * TAU) / 6) * r * 0.55, 4.5, "#12090c");
    ctx.restore();
  },
  neumatico(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#14151c"); ctx.fillStyle = "#2a2f3a";
    for (let i = 0; i < 24; i++) { ctx.save(); ctx.rotate((i * TAU) / 24); ctx.fillRect(r - 9, -2.5, 7, 5); ctx.restore(); }
    circ(ctx, 0, 0, r * 0.6, "#cfd6de"); circ(ctx, 0, 0, r * 0.5, "#8a97a6"); circ(ctx, 0, 0, r * 0.14, "#555d6e");
    for (let i = 0; i < 5; i++) circ(ctx, Math.cos((i * TAU) / 5) * r * 0.32, Math.sin((i * TAU) / 5) * r * 0.32, 3, "#3a4150");
    ctx.restore();
  },
  playa(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); const cols = ["#ff3d7f", "#ffffff", "#35d0ff", "#ffd166", "#ffffff", "#7cf29a"];
    for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i]!; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, (i * TAU) / 6, ((i + 1) * TAU) / 6); ctx.closePath(); ctx.fill(); }
    circ(ctx, 0, 0, r * 0.14, "#ffffff"); circ(ctx, 0, 0, r * 0.08, "#e3e8ee");
    ctx.restore();
  },
  piruleta(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#ffd0e8");
    for (const [fase, col] of [[0, "#ff3d7f"], [Math.PI, "#b58cff"]] as const) {
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath();
      for (let t = 0; t <= 4.2 * TAU; t += 0.12) { const d = 5 + (t / (4.2 * TAU)) * (r - 11); const x = Math.cos(t + fase) * d, y = Math.sin(t + fase) * d; if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.restore();
  },
  mandala(ctx: Ctx, r: number, a: number): void {
    ctx.save(); ctx.rotate(a); circ(ctx, 0, 0, r, "#5a2a8a");
    const caps: [number, string, number][] = [[0.9, "#b58cff", 12], [0.66, "#ff7fb0", 12], [0.42, "#ffd166", 8]];
    for (const [k, col, n] of caps) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate((i * TAU) / n + k); ctx.beginPath(); ctx.ellipse(0, -r * k * 0.62, r * 0.1, r * k * 0.34, 0, 0, TAU); ctx.fill(); ctx.restore(); } }
    circ(ctx, 0, 0, r * 0.14, "#ffd166"); circ(ctx, 0, 0, r * 0.07, "#e0a526");
    ctx.restore();
  },
  ...BLANCOS_BANCOS_ALTOS,
  ...BLANCOS_REALISTAS,
  limon: cit("limon", "#f2e14a", "#fff6a8", "#c9b400"),
  pomelo: cit("pomelo", "#ff7a8a", "#ffc2c9", "#d94a5c"),
};

// ── El cuchillo ──────────────────────────────────────────────────────────────

const TEMA = {
  fondo: ["#3a1417", "#12090c"], raya: "rgba(255, 120, 90, 0.07)",
  hoja: "#eef2f6", hojaSombra: "#a9b7c6", mango: "#2f7dff", mangoOscuro: "#1a4fb3", raya2: "#7fb2ff",
  obstaculo: "#ffd166", texto: "#ffffff", acento: "#ff6b4a", barra: "rgba(255, 255, 255, 0.14)", pipOff: "rgba(255, 255, 255, 0.22)", jefe: "#ffb03a",
};

/** Un cuchillo con la punta en (tx, ty), mirando hacia adentro; `ang` es hacia donde sale el mango. */
export function cuchillo(c: Ctx, tx: number, ty: number, ang: number, s = 1): void {
  c.save(); c.translate(tx, ty); c.rotate(ang); c.scale(s, s);
  pintarCuchillo(c, aspectoActual("cuchillo"));
  c.restore();
}


// ── La escena ────────────────────────────────────────────────────────────────

export interface OpcionesEscena {
  /** Segundos desde que se pasó el nivel o chocó (para los pedazos y el cuchillo que rebota). */
  k: number;
  /** Cuánto queda del temblor del último clavado (segundos). */
  temblor: number;
  /** El nivel más alto que ha pasado. */
  mejor: number;
  /** Segundos desde que empezó el nivel (para el aviso del jefe). */
  aviso: number;
  /** Segundos en total, para el temblor. */
  reloj: number;
  /** Un renglón debajo del aviso de nivel superado (el premio del jefe), o "". */
  nota?: string;
  /** Al pasar a un mundo nuevo (cada 10 niveles): el fondo de antes y los segundos desde que empezó el nivel. */
  transicion?: { desde: FondoNivel; k: number; mundo: number };
  /** Las chispas leves del último impacto, en coordenadas del tablero. */
  chispas?: readonly Chispa[];
  /** Los cuchillos clavados en este intento (sale grande al centro). */
  aciertos?: number;
  /** Las marcas de otras personas (y la tuya): hasta qué nivel llegaron. */
  marcas?: readonly MarcaNivel[];
  /** Segundos desde que empezó el nivel (para el aviso de la marca). */
  tNivel?: number;
  /** Segundos desde que superó su récord en este intento (sale un aviso de 3 s, una sola vez). */
  recordRoto?: number;
  /** Al vencer a un jefe con premio: el cofre que aparece (se abre al perder la partida). */
  cofre?: boolean;
  /** Segundos desde que arrancó la animación del cofre. */
  kCofre?: number;
  /** Un jefe vencido por primera vez suelta su cuchillo: su id y los segundos desde que cae. */
  cuchilloCae?: { id: string; t: number };
  /** De 0 a 1: se acerca un cambio brusco de giro (destello ámbar en el borde y aro en el blanco). */
  alerta?: number;
  /** Segundos desde que arrancó el nivel con premio, para el brillo del premio pegado al borde. */
  tPremio?: number;
}

/** Una marca en el juego: aquí llegó (o murió) alguien. `tuyo` es tu propio mejor nivel. */
export interface MarcaNivel { nivel: number; nombre: string; tuyo?: boolean }

/** Una chispa del impacto de un cuchillo: sale del punto de choque y se apaga rápido. */
export interface Chispa { x: number; y: number; vx: number; vy: number; t: number; vida: number; r: number; color: string }
/** Dónde se clava el cuchillo: abajo del blanco, de donde viene. */
export const puntoDeImpacto = (radio: number): { x: number; y: number } => ({ x: CX, y: CY + radio - 2 });

function pintarChispas(c: Ctx, lista: readonly Chispa[]): void {
  c.save();
  for (const q of lista) {
    const f = q.t / q.vida; if (f >= 1) continue;
    c.globalAlpha = (1 - f) * 0.9; c.fillStyle = q.color;
    c.beginPath(); c.arc(q.x + q.vx * q.t, q.y + q.vy * q.t + 60 * q.t * q.t, q.r * (1 - f * 0.5), 0, TAU); c.fill();
  }
  c.restore();
}

/** Lo que dura el barrido del fondo nuevo y el cartel con el nombre del mundo. */
export const DURACION_BARRIDO = 1.1;
export const DURACION_CARTEL_MUNDO = 2.3;

/** Cada 10 niveles cambia el fondo: un paisaje (o el océano y el espacio) con su color y el acento de la pantalla. */
export type DibujoFondo = "atardecer" | "ciudad" | "pinos" | "desierto" | "aurora" | "ondas" | "nubes" | "retro" | "cristales" | "campo";
export interface FondoNivel { nombre: string; fondo: [string, string]; raya: string; dibujo: DibujoFondo; acento: string }
export const FONDOS: readonly FondoNivel[] = [
  { nombre: "Atardecer", fondo: ["#3b1f5e", "#f08a4b"], raya: "#2a1442", dibujo: "atardecer", acento: "#ffd166" },
  { nombre: "Ciudad", fondo: ["#0b1330", "#2a3a78"], raya: "#070b1c", dibujo: "ciudad", acento: "#ffd166" },
  { nombre: "Pinos", fondo: ["#0f3a3a", "#6fbf8a"], raya: "#0a2a22", dibujo: "pinos", acento: "#bff7c8" },
  { nombre: "Desierto", fondo: ["#e3774a", "#ffd9a0"], raya: "#a84b2c", dibujo: "desierto", acento: "#ffffff" },
  { nombre: "Aurora", fondo: ["#06142a", "#0e3b4a"], raya: "#dff3ff", dibujo: "aurora", acento: "#7cf2b0" },
  { nombre: "Océano", fondo: ["#0e5468", "#04181f"], raya: "rgba(120, 240, 255, 0.10)", dibujo: "ondas", acento: "#5ee6ff" },
  { nombre: "Cielo", fondo: ["#1f5fc9", "#8fd0ff"], raya: "#ffffff", dibujo: "nubes", acento: "#ffd166" },
  { nombre: "Retro", fondo: ["#1a0b3d", "#a3277a"], raya: "#ff6fd0", dibujo: "retro", acento: "#ffe066" },
  { nombre: "Cristales", fondo: ["#0b1f2e", "#123e55"], raya: "#5ee6ff", dibujo: "cristales", acento: "#9ff3ff" },
  { nombre: "Espacio", fondo: ["#12122a", "#010104"], raya: "rgba(255, 255, 255, 0.55)", dibujo: "campo", acento: "#ff3d7f" },
];
/** El fondo que toca a un nivel (uno por cada 10). */
export const fondoDeNivel = (n: number): FondoNivel => FONDOS[bancoDeNivel(n)]!;
let fondoActual: FondoNivel = FONDOS[0]!;

const azar = (i: number): number => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Una cadena de montañas o dunas: silueta suave en la parte de abajo. */
function cresta(c: Ctx, base: number, alto: number, paso: number, semilla: number, color: string, pico = true): void {
  c.fillStyle = color; c.beginPath(); c.moveTo(-140, ALTO + 100);
  for (let x = -140; x <= ANCHO + 140; x += paso) { const k = azar(Math.floor((x + 140) / paso) + semilla); c.lineTo(x, base - (pico ? k : Math.sin(x * 0.02 + semilla)) * alto - (pico ? 0 : alto * 0.5)); }
  c.lineTo(ANCHO + 140, ALTO + 100); c.closePath(); c.fill();
}
function pino(c: Ctx, x: number, y: number, h: number, color: string): void {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 3; i++) { const yy = y - h * (i * 0.28), w = h * (0.34 - i * 0.07); c.moveTo(x - w, yy); c.lineTo(x, yy - h * 0.42); c.lineTo(x + w, yy); c.closePath(); }
  c.fill(); c.fillRect(x - 1.5, y, 3, h * 0.12);
}
function nube(c: Ctx, x: number, y: number, e: number, a: number): void {
  c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath();
  c.arc(x, y, 14 * e, 0, TAU); c.arc(x + 16 * e, y - 6 * e, 18 * e, 0, TAU); c.arc(x + 34 * e, y, 14 * e, 0, TAU); c.rect(x, y, 34 * e, 14 * e); c.fill();
}

function paisaje(c: Ctx, f: FondoNivel): void {
  c.save();
  const X0 = -140, X1 = ANCHO + 140;
  switch (f.dibujo) {
    case "atardecer": {
      const sol = c.createRadialGradient(CX, 330, 4, CX, 330, 150); sol.addColorStop(0, "rgba(255,235,160,0.95)"); sol.addColorStop(0.18, "rgba(255,200,110,0.55)"); sol.addColorStop(1, "rgba(255,140,80,0)");
      c.fillStyle = sol; c.fillRect(X0, 120, X1 - X0, 400);
      c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(CX, 338, 34, 0, TAU); c.fill();
      cresta(c, 382, 70, 26, 3, "#7a2f5a"); cresta(c, 404, 54, 22, 9, "#4a1c4a"); cresta(c, 428, 40, 20, 21, f.raya);
      c.fillStyle = "rgba(255,255,255,0.75)"; for (let i = 0; i < 18; i++) { c.globalAlpha = 0.3 + azar(i) * 0.5; c.beginPath(); c.arc(azar(i + 5) * ANCHO, azar(i + 9) * 120, 1.1, 0, TAU); c.fill(); }
      break;
    }
    case "ciudad": {
      c.fillStyle = "#fff5cf"; c.beginPath(); c.arc(146, 118, 15, 0, TAU); c.fill(); c.fillStyle = "#0e1a45"; c.beginPath(); c.arc(152, 114, 13, 0, TAU); c.fill();
      c.fillStyle = "#ffffff"; for (let i = 0; i < 30; i++) { c.globalAlpha = 0.25 + azar(i) * 0.6; c.beginPath(); c.arc(azar(i + 3) * ANCHO, azar(i + 7) * 200, 0.9, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
      for (let k = 0; k < 2; k++) {
        let x = X0 + k * 17;
        while (x < X1) { const w = 22 + azar(x + k) * 22, h = (k ? 46 : 72) + azar(x * 3 + k) * (k ? 40 : 70); c.fillStyle = k ? "#101c4a" : f.raya; c.fillRect(x, ALTO + 6 - h, w, h + 20);
          if (!k) { c.fillStyle = "#ffd166"; for (let yy = ALTO + 6 - h + 7; yy < ALTO - 4; yy += 12) for (let xx = x + 5; xx < x + w - 5; xx += 9) if (azar(xx * 7 + yy) > 0.55) c.fillRect(xx, yy, 4, 5); }
          x += w + 2; }
      }
      break;
    }
    case "pinos": {
      const luz = c.createLinearGradient(0, 200, 0, 400); luz.addColorStop(0, "rgba(255,255,255,0)"); luz.addColorStop(1, "rgba(255,255,255,0.22)"); c.fillStyle = luz; c.fillRect(X0, 200, X1 - X0, 260);
      cresta(c, 330, 60, 30, 4, "#2c7a62");
      for (let x = X0; x < X1; x += 22) pino(c, x + azar(x) * 10, 372 + azar(x + 4) * 8, 44 + azar(x + 2) * 18, "#1b5a49");
      for (let x = X0 + 9; x < X1; x += 20) pino(c, x + azar(x + 7) * 8, 416 + azar(x + 1) * 6, 58 + azar(x + 5) * 24, f.raya);
      break;
    }
    case "desierto": {
      c.fillStyle = "#fff2c4"; c.beginPath(); c.arc(130, 92, 28, 0, TAU); c.fill();
      c.fillStyle = "rgba(255,242,196,0.28)"; c.beginPath(); c.arc(130, 92, 46, 0, TAU); c.fill();
      cresta(c, 350, 26, 12, 11, "#d9683f", false); cresta(c, 388, 30, 12, 17, "#b9502e", false); cresta(c, 426, 30, 12, 23, f.raya, false);
      c.fillStyle = "#6b2d18";
      for (const [x, y, h] of [[34, 384, 34], [150, 410, 44]] as const) { c.fillRect(x - 3, y - h, 6, h); c.fillRect(x - 12, y - h * 0.62, 5, h * 0.36); c.fillRect(x - 12, y - h * 0.62, 12, 4); c.fillRect(x + 7, y - h * 0.8, 5, h * 0.4); c.fillRect(x, y - h * 0.8, 12, 4); }
      break;
    }
    case "aurora": {
      c.fillStyle = "#ffffff"; for (let i = 0; i < 46; i++) { c.globalAlpha = 0.25 + azar(i) * 0.6; c.beginPath(); c.arc(azar(i + 3) * ANCHO, azar(i + 7) * 320, 0.8 + azar(i + 2) * 0.7, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
      for (const [y, col, ph] of [[90, "rgba(80,255,170,0.30)", 0], [130, "rgba(160,110,255,0.26)", 2], [170, "rgba(80,230,255,0.20)", 4]] as const) {
        const g = c.createLinearGradient(0, y - 60, 0, y + 70); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, col); g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g; c.beginPath(); c.moveTo(X0, y + 80);
        for (let x = X0; x <= X1; x += 8) c.lineTo(x, y + Math.sin(x * 0.035 + ph) * 26 + Math.sin(x * 0.011 + ph) * 18 - 40);
        c.lineTo(X1, y + 80); c.closePath(); c.fill();
      }
      cresta(c, 372, 38, 34, 6, "#dbefff", true); cresta(c, 404, 30, 28, 14, "#a8cbe6", true); cresta(c, 432, 22, 26, 30, "#0a1b30", true);
      break;
    }
    case "ondas": {
      c.strokeStyle = f.raya; c.lineWidth = 4;
      for (let y = -100; y < ALTO + 100; y += 24) { c.beginPath(); for (let x = X0; x <= X1; x += 6) { const yy = y + Math.sin(x * 0.09 + (y / 24) * 1.7) * 6; if (x === X0) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke(); }
      break;
    }
    case "nubes": {
      for (const [x, y, e, a] of [[-4, 104, 1.1, 0.7], [104, 132, 0.8, 0.6], [30, 300, 1.3, 0.8], [112, 350, 1.0, 0.85], [-30, 160, 0.8, 0.5], [130, 235, 0.8, 0.55]] as const) nube(c, x, y, e, a);
      c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.arc(150, 112, 14, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,0.22)"; c.beginPath(); c.arc(150, 112, 26, 0, TAU); c.fill();
      break;
    }
    case "retro": {
      const sol = c.createLinearGradient(0, 270, 0, 350); sol.addColorStop(0, "#ffe066"); sol.addColorStop(1, "#ff4fa3");
      c.save(); c.beginPath(); c.arc(CX, 318, 62, Math.PI, TAU); c.closePath(); c.clip(); c.fillStyle = sol; c.fillRect(CX - 70, 250, 140, 100);
      c.fillStyle = "#3a0e58"; for (let i = 0; i < 5; i++) c.fillRect(CX - 70, 300 + i * 9, 140, 1.5 + i * 0.9);
      c.restore();
      c.fillStyle = "#16062e"; c.fillRect(X0, 330, X1 - X0, 140);
      c.strokeStyle = f.raya; c.lineWidth = 1.6; c.globalAlpha = 0.85;
      for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(CX + i * 8, 330); c.lineTo(CX + i * 60, 470); c.stroke(); }
      for (let i = 0; i < 7; i++) { const y = 330 + Math.pow(i / 6, 2) * 130 + 4; c.beginPath(); c.moveTo(X0, y); c.lineTo(X1, y); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = "#ffffff"; for (let i = 0; i < 24; i++) { c.globalAlpha = 0.3 + azar(i) * 0.6; c.beginPath(); c.arc(azar(i + 3) * ANCHO, azar(i + 7) * 230, 0.9, 0, TAU); c.fill(); }
      break;
    }
    case "cristales": {
      const cris = (x: number, y: number, h: number, w: number, col: string): void => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.5, y - h * 0.8); c.lineTo(x, y - h); c.lineTo(x + w * 0.5, y - h * 0.8); c.lineTo(x + w, y); c.closePath(); c.fill(); c.fillStyle = "rgba(255,255,255,0.16)"; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w * 0.5, y - h * 0.8); c.lineTo(x + w, y); c.lineTo(x, y); c.closePath(); c.fill(); };
      const resp = c.createRadialGradient(CX, 440, 10, CX, 440, 240); resp.addColorStop(0, "rgba(95,230,255,0.35)"); resp.addColorStop(1, "rgba(95,230,255,0)"); c.fillStyle = resp; c.fillRect(X0, 200, X1 - X0, 300);
      for (let x = X0; x < X1; x += 26) cris(x + azar(x) * 10, ALTO + 8, 34 + azar(x + 3) * 70, 9 + azar(x + 1) * 8, azar(x + 9) > 0.5 ? "#2fa9c9" : "#7a5cff");
      for (let x = X0 + 10; x < X1; x += 54) { c.fillStyle = "#06121c"; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + 9 + azar(x) * 8, 30 + azar(x + 2) * 44); c.lineTo(x + 18, -10); c.closePath(); c.fill(); }
      c.fillStyle = "#ffffff"; for (let i = 0; i < 14; i++) { c.globalAlpha = 0.3 + azar(i) * 0.6; c.beginPath(); c.arc(azar(i + 3) * ANCHO, 60 + azar(i + 7) * 280, 1, 0, TAU); c.fill(); }
      break;
    }
    case "campo": {
      c.fillStyle = f.raya;
      for (let i = 0; i < 90; i++) { const x = -140 + ((i * 97) % 460), y = -100 + ((i * 53 + (i * i) % 41) % 600), q = 0.7 + ((i * 7) % 5) * 0.35; c.globalAlpha = 0.25 + ((i * 13) % 6) * 0.12; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }
      break;
    }
  }
  c.restore();
}

function fondo(c: Ctx, f: FondoNivel = fondoActual): void {
  const g = c.createLinearGradient(0, 0, 0, ALTO);
  g.addColorStop(0, f.fondo[0]); g.addColorStop(1, f.fondo[1]);
  c.fillStyle = g; c.fillRect(-ANCHO * 3, -ALTO, ANCHO * 7, ALTO * 3);
  paisaje(c, f);
}

function calavera(c: Ctx, x: number, y: number, e: number, color: string, ojos = "#12090c"): void {
  c.save(); c.translate(x, y); c.scale(e, e);
  c.fillStyle = color; c.beginPath(); c.arc(0, -1, 6, Math.PI, 0); c.lineTo(5, 3); c.lineTo(3, 3); c.lineTo(3, 6); c.lineTo(-3, 6); c.lineTo(-3, 3); c.lineTo(-5, 3); c.closePath(); c.fill();
  c.fillStyle = ojos; c.beginPath(); c.arc(-2.4, -1.2, 1.7, 0, TAU); c.arc(2.4, -1.2, 1.7, 0, TAU); c.fill();
  c.fillRect(-0.6, 2, 1.2, 2);
  c.restore();
}
/** La copa de "tu récord": dibujo plano de dos tonos, centrado en (x, y), de unos 16 de alto. */
function copaChica(c: Ctx, x: number, y: number, e = 0.46): void {
  c.save(); c.translate(x - 17 * e, y - 17 * e); c.scale(e, e);
  c.strokeStyle = "#f29a00"; c.lineWidth = 3; c.lineCap = "round";
  c.beginPath(); c.moveTo(8.5, 8); c.bezierCurveTo(1, 7, 1, 17, 10, 17); c.stroke();
  c.beginPath(); c.moveTo(25.5, 8); c.bezierCurveTo(33, 7, 33, 17, 24, 17); c.stroke();
  const vaso = (): void => { c.moveTo(26, 4); c.lineTo(26, 12); c.bezierCurveTo(26, 19, 21, 22, 17, 22); };
  c.fillStyle = "#ffc233"; c.beginPath(); c.moveTo(8, 4); c.lineTo(26, 4); c.lineTo(26, 12); c.bezierCurveTo(26, 19, 21, 22, 17, 22); c.bezierCurveTo(13, 22, 8, 19, 8, 12); c.closePath(); c.fill();
  c.fillStyle = "#f29a00"; c.beginPath(); c.moveTo(17, 4); vaso(); c.closePath(); c.fill();
  c.fillStyle = "#ffe27a"; c.beginPath(); c.roundRect(10.5, 6, 2.6, 9, 1.3); c.fill();
  c.fillStyle = "#f29a00"; c.fillRect(15, 22, 4, 5);
  c.fillStyle = "#ff7a2f"; c.beginPath(); c.roundRect(9, 27, 16, 4.5, 2); c.fill();
  c.fillStyle = "#ffc233"; c.beginPath(); c.roundRect(9, 27, 16, 2.2, 1.1); c.fill();
  c.restore();
}
/** Los colores del banderín de cada persona (según su nombre): vivos y de dos tonos. */
const BANDERINES: readonly (readonly [string, string])[] = [["#ff4757", "#d6293a"], ["#3aa6ff", "#1f6fd1"], ["#2ed573", "#1b9d52"], ["#a66bff", "#7442d6"], ["#ff7ac8", "#d94a9d"], ["#ff9f1a", "#d9780a"]];
export const colorBanderin = (nombre: string): readonly [string, string] => {
  let h = 0;
  for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return BANDERINES[h % BANDERINES.length]!;
};
/** El banderín de "aquí llegó alguien": mástil blanco, bandera de dos tonos y una bolita dorada. */
function banderaChica(c: Ctx, x: number, y: number, nombre: string, e = 0.46): void {
  const [c1, c2] = colorBanderin(nombre);
  c.save(); c.translate(x - 17 * e, y - 17 * e); c.scale(e, e);
  c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(8, 3, 3, 29, 1.5); c.fill();
  c.fillStyle = c1; c.beginPath(); c.moveTo(11, 4); c.lineTo(30, 10); c.lineTo(11, 17); c.closePath(); c.fill();
  c.fillStyle = c2; c.beginPath(); c.moveTo(11, 10.5); c.lineTo(30, 10); c.lineTo(11, 17); c.closePath(); c.fill();
  c.fillStyle = "#ffd166"; c.beginPath(); c.arc(9.5, 3.5, 3, 0, TAU); c.fill();
  c.restore();
}
const recortar = (t: string, n: number): string => (t.length > n ? t.slice(0, n - 1) + "." : t);

let ultimaCuenta = 0, tCuenta = -9;

/** La barra de arriba: el nivel, el avance en cinco casillas (la quinta es la calavera del jefe), los cuchillos clavados y las marcas de otras personas. */
function pintarBarra(c: Ctx, p: Partida, o: OpcionesEscena, superado: boolean): void {
  const nv = p.nivel;
  c.textAlign = "center";
  c.fillStyle = nv.jefe ? TEMA.jefe : "rgba(255, 255, 255, 0.7)"; c.font = "800 11px system-ui, sans-serif"; c.fillText(`${nv.jefe ? "JEFE" : "NIVEL"} ${nv.n}`, CX, 22);
  const pos = (nv.n - 1) % 5;
  for (let i = 0; i < 5; i++) {
    const lleno = i < pos + (superado ? 1 : 0) || (nv.jefe && i <= pos);
    const x = CX - 45 + i * 19;
    if (i === 4) { calavera(c, x + 8, 35.5, 0.95, lleno ? TEMA.jefe : TEMA.pipOff); continue; }
    c.fillStyle = lleno ? fondoActual.acento : TEMA.pipOff;
    c.beginPath(); c.roundRect(x, 34, 16, 5, 2.5); c.fill();
  }
  const marcas = o.marcas ?? [];
  // Los cuchillos clavados, grandes y al centro: dan un saltito cada vez que sube la cuenta.
  const cuenta = o.aciertos ?? 0;
  if (cuenta !== ultimaCuenta) { if (cuenta > ultimaCuenta) tCuenta = o.reloj; ultimaCuenta = cuenta; }
  const salto = Math.max(0, 1 - (o.reloj - tCuenta) / 0.22);
  const e = 1 + 0.25 * salto * salto;
  c.save(); c.translate(CX, 108); c.scale(e, e); c.textAlign = "center";
  c.font = "900 24px system-ui, sans-serif"; c.fillStyle = "rgba(0,0,0,0.28)"; c.fillText(String(cuenta), 1, 1.5);
  c.fillStyle = "#ffffff"; c.fillText(String(cuenta), 0, 0);
  c.restore();
  // Si alguien llegó hasta este nivel (o es tu propio récord), un aviso breve debajo de las casillas.
  const aqui = marcas.filter((m) => m.nivel === nv.n);
  const otros = aqui.filter((m) => !m.tuyo), tuyo = aqui.some((m) => m.tuyo);
  const t = o.tNivel ?? 99;
  const rr = o.recordRoto ?? 99;
  if (rr < 3) {
    const al = Math.min(1, rr / 0.25) * Math.min(1, (3 - rr) / 0.4), txt = "¡Superaste tu récord!";
    c.save(); c.globalAlpha = al; c.font = "800 11px system-ui, sans-serif"; const w = c.measureText(txt).width + 34;
    c.fillStyle = "rgba(0,0,0,0.45)"; c.beginPath(); c.roundRect(CX - w / 2, 46, w, 22, 11); c.fill();
    copaChica(c, CX - w / 2 + 13, 57);
    c.fillStyle = "#ffffff"; c.textAlign = "left"; c.fillText(txt, CX - w / 2 + 24, 61); c.restore();
  } else if (aqui.length > 0 && t < 3) {
    const al = Math.min(1, t / 0.25) * Math.min(1, (3 - t) / 0.4);
    const txt = otros.length === 0 ? "Tu récord está aquí"
      : otros.length === 1 ? `${recortar(otros[0]!.nombre, 12)} llegó hasta aquí`
        : `${recortar(otros[0]!.nombre, 10)} y ${otros.length - 1} más llegaron hasta aquí`;
    c.save(); c.globalAlpha = al; c.font = "800 11px system-ui, sans-serif"; const w = c.measureText(txt).width + 34;
    c.fillStyle = "rgba(0,0,0,0.45)"; c.beginPath(); c.roundRect(CX - w / 2, 46, w, 22, 11); c.fill();
    if (otros.length === 0 && tuyo) copaChica(c, CX - w / 2 + 13, 57); else banderaChica(c, CX - w / 2 + 13, 57, otros[0]?.nombre ?? "");
    c.fillStyle = "#ffffff"; c.textAlign = "left"; c.fillText(txt, CX - w / 2 + 24, 61); c.restore();
  }
  c.textAlign = "center";
}

/** Pinta toda la pantalla de Hit It en el tablero de `ANCHO` x `ALTO` (el lienzo ya viene escalado). */
export function pintarHitIt(c: Ctx, p: Partida, o: OpcionesEscena): void {
  const nv = p.nivel;
  const R = nv.radio;
  fondoActual = fondoDeNivel(nv.n);
  const tr = o.transicion;
  if (tr && tr.k < DURACION_BARRIDO) {
    // El fondo nuevo entra como un círculo que se abre desde el centro, con un aro brillante en el borde.
    const f = tr.k / DURACION_BARRIDO, radio = f * f * (3 - 2 * f) * 340;
    fondo(c, tr.desde);
    c.save(); c.beginPath(); c.arc(CX, CY, radio, 0, TAU); c.clip(); fondo(c); c.restore();
    c.save(); c.globalAlpha = 1 - f; c.strokeStyle = "#ffffff"; c.lineWidth = 7 * (1 - f) + 2; c.beginPath(); c.arc(CX, CY, radio, 0, TAU); c.stroke();
    c.globalAlpha = (1 - f) * 0.5; c.strokeStyle = fondoActual.acento; c.lineWidth = 18 * (1 - f) + 3; c.beginPath(); c.arc(CX, CY, Math.max(0, radio - 8), 0, TAU); c.stroke(); c.restore();
  } else fondo(c);
  const superado = p.estado === "superado";
  const choque = p.estado === "choque";

  if (!superado) {
    for (const a of nv.obstaculos) {
      const ang = a + p.rot;
      cuchillo(c, CX + Math.cos(ang) * (R - 6), CY + Math.sin(ang) * (R - 6), ang);
    }
    const sh = o.temblor > 0 ? Math.sin(o.reloj * 90) * 1.6 : 0;
    const zoom = nv.jefe && o.aviso < 0.4 ? 0.55 + 0.45 * (1 - Math.pow(1 - o.aviso / 0.4, 3)) : 1;
    c.save(); c.translate(CX, CY + sh); c.scale(zoom, zoom); BLANCOS[nv.blanco]!(c, R, p.rot); c.restore();
    if (p.premio && !p.premio.recogido) {
      const ang = p.premio.ang + p.rot, rr = R + 11;
      pintarPremioBrillante(c, CX + Math.cos(ang) * rr, CY + Math.sin(ang) * rr, 6.5, o.tPremio ?? o.reloj, p.premio.tipo);
    }
    for (const a of p.clavados) { const ang = a + p.rot; cuchillo(c, CX + Math.cos(ang) * (R - 6), CY + Math.sin(ang) * (R - 6), ang); }
    if (choque && p.choqueEn !== null) {
      // El cuchillo que chocó rebota y cae.
      const ang = p.choqueEn + p.rot;
      const x = CX + Math.cos(ang) * (R - 6 + o.k * 60), y = CY + Math.sin(ang) * (R - 6 + o.k * 60) + 220 * o.k * o.k;
      c.save(); c.globalAlpha = Math.max(0, 1 - o.k / 1.2); cuchillo(c, x, y, ang + o.k * 5); c.restore();
      // Destello en el punto del choque.
      if (o.k < 0.3) {
        const f = o.k / 0.3, ix = CX + Math.cos(ang) * (R + 2), iy = CY + Math.sin(ang) * (R + 2);
        c.save(); c.globalAlpha = 1 - f;
        circ(c, ix, iy, 8 + 26 * f, "rgba(255, 255, 255, 0.85)");
        c.strokeStyle = "#ffd23f"; c.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8, r0 = 10 + 10 * f, r1 = r0 + 12;
          c.beginPath(); c.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); c.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1); c.stroke();
        }
        c.restore();
      }
    }
    for (const v of p.vuelos) {
      const f = Math.min(1, v / VUELO), e = f * (0.45 + 0.55 * f);
      cuchillo(c, CX, PUNTA_LISTO - (PUNTA_LISTO - (CY + R - 6)) * e, ENTRADA, 1 + 0.3 * (1 - e));
    }
    // El cuchillo listo: tras lanzar, el lugar queda vacío un instante y el nuevo sube y aparece.
    if (p.estado === "jugando" && p.porLanzar > 0) {
      const ini = ENFRIAMIENTO - 0.08, a = Math.min(1, Math.max(0, (p.desdeLanzar - ini) / 0.08));
      if (a > 0) { c.save(); c.globalAlpha = a; cuchillo(c, CX, PUNTA_LISTO + (1 - a) * 26, ENTRADA, 1.3); c.restore(); }
    }
  } else {
    romperBlanco(c, p, o.k);
  }

  // Tinte rojo breve al perder.
  if (choque && o.k < 0.4) { c.save(); c.globalAlpha = 0.28 * (1 - o.k / 0.4); c.fillStyle = "#ff3b30"; c.fillRect(0, 0, ANCHO, ALTO); c.restore(); }

  pintarBarra(c, p, o, superado);

  // Los cuchillos que faltan, en fila a la izquierda: los que ya tiraste quedan apagados.
  const total = nv.cuchillos, quedan = p.porLanzar, usados = total - quedan;
  for (let i = 0; i < total; i++) {
    c.save(); c.globalAlpha = i < usados ? 0.2 : 1;
    cuchillo(c, 24, 380 - (total - 1 - i) * 19, -Math.PI * 0.75, 0.5);
    c.restore();
  }

  // Solo el premio del jefe, si lo hay (sin rótulo de nivel superado).
  if (superado && o.nota) {
    c.globalAlpha = Math.min(1, Math.max(0, (o.k - 0.15) / 0.25)); c.fillStyle = TEMA.jefe; c.font = "800 13px system-ui, sans-serif";
    c.fillText(o.nota, CX, 340);
    c.globalAlpha = 1;
  }
  if (superado && o.cofre) pintarCofreJefe(c, o.kCofre ?? o.k);
  if (superado && o.cuchilloCae) pintarCuchilloCaido(c, o.cuchilloCae.id, o.cuchilloCae.t);
  if (nv.jefe && p.estado === "jugando" && o.aviso < DURACION_AVISO_JEFE) presentarJefe(c, nv.nombre, o.aviso);
  if (o.chispas && o.chispas.length > 0) pintarChispas(c, o.chispas);
  if (tr && tr.k < DURACION_CARTEL_MUNDO) cartelMundo(c, fondoActual, tr.mundo, tr.k);
  if (o.alerta && o.alerta > 0 && p.estado === "jugando") pintarAlerta(c, o.alerta, o.reloj);
}

/** Destello ámbar en el borde de la pantalla y un aro en el blanco justo antes de un cambio brusco. */
function pintarAlerta(c: Ctx, a: number, reloj: number): void {
  const pulso = 0.55 + 0.45 * Math.sin(reloj * 40);
  c.save();
  c.globalAlpha = Math.min(1, 0.35 + a * 0.65) * pulso;
  c.strokeStyle = "#ffb703"; c.lineWidth = 7; c.strokeRect(3.5, 3.5, ANCHO - 7, ALTO - 7);
  c.globalAlpha *= 0.55; c.lineWidth = 14; c.strokeStyle = "#ff8800"; c.strokeRect(7, 7, ANCHO - 14, ALTO - 14);
  c.restore();
}

/** El cuchillo del jefe: cae del blanco, rebota una vez y se queda brillando en el piso. */
function pintarCuchilloCaido(c: Ctx, id: string, t: number): void {
  const piso = 318, g = 560, vy0 = -170;
  let y = CY + vy0 * t + 0.5 * g * t * t;
  const tPiso = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g * (piso - CY))) / g;
  if (t >= tPiso) {
    const vRebote = -0.38 * (vy0 + g * tPiso), u = t - tPiso;
    y = Math.min(piso, piso + vRebote * u + 0.5 * g * u * u);
  }
  const x = CX + Math.min(t, 1.1) * 14, giro = 11 * (1 - Math.min(1, t / 1.15)) + 0.35;
  const brilla = Math.max(0, Math.min(1, (t - tPiso) / 0.3));
  c.save();
  if (brilla > 0) {
    c.globalAlpha = 0.5 * brilla; c.translate(x, piso); c.rotate(t * 1.2); c.fillStyle = "#ffe08a";
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -64); c.lineTo(7, -64); c.closePath(); c.fill(); }
  }
  c.restore();
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(2.1, 2.1); c.translate(-26, 0); pintarCuchillo(c, id); c.restore();
  if (brilla > 0) {
    c.save(); c.globalAlpha = brilla; c.fillStyle = TEMA.jefe; c.font = "800 13px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("¡Soltó su cuchillo!", CX, piso + 46); c.restore();
  }
}

/** El cofre que sale al vencer a un jefe: rebota al aparecer y brilla; al irse desaparece en su lugar, igual que el cuchillo. */
function pintarCofreJefe(c: Ctx, k: number): void {
  const entra = Math.min(1, k / 0.4);
  const e = entra < 1 ? 1 - Math.pow(1 - entra, 3) * Math.cos(entra * 9) : 1;
  const y = CY - 6, a = 1;
  c.save(); c.globalAlpha = a;
  // Rayos de luz detrás.
  c.save(); c.translate(CX, y); c.rotate(k * 0.8); c.fillStyle = "rgba(255, 224, 138, 0.28)";
  for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, -(70 + 10 * Math.sin(k * 6 + i))); c.lineTo(9, -(70 + 10 * Math.sin(k * 6 + i))); c.closePath(); c.fill(); }
  c.restore();
  c.translate(CX, y); c.scale(e, e);
  // El cofre.
  c.fillStyle = "#8a4a1c"; c.strokeStyle = "#3a1c06"; c.lineWidth = 3;
  c.beginPath(); c.roundRect(-34, -4, 68, 38, 5); c.fill(); c.stroke();
  c.fillStyle = "#a85a22"; c.beginPath(); c.moveTo(-34, -4); c.quadraticCurveTo(-34, -36, 0, -36); c.quadraticCurveTo(34, -36, 34, -4); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#ffd45c"; c.beginPath(); c.roundRect(-37, -8, 74, 9, 3); c.fill(); c.stroke();
  c.fillRect(-23, -34, 7, 66); c.fillRect(16, -34, 7, 66);
  c.beginPath(); c.roundRect(-8, -12, 16, 22, 4); c.fill(); c.stroke();
  c.fillStyle = "#3a1c06"; c.beginPath(); c.arc(0, -1, 2.6, 0, TAU); c.fill();
  c.restore();
  c.save(); c.globalAlpha = a * Math.min(1, Math.max(0, (k - 0.3) / 0.25)); c.fillStyle = TEMA.jefe; c.font = "800 13px system-ui, sans-serif"; c.textAlign = "center";
  c.fillText("¡Cofre ganado!", CX, y + 58); c.restore();
}

/** Un decimal estable por pieza, para que cada rotura se vea igual de desordenada. */
function azarPieza(i: number, k: number): number {
  let h = Math.imul(i * 7919 + k * 104729 + 777, 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h & 0xffff) / 0x10000;
}

/**
 * La rotura del blanco al pasar el nivel: se agrieta un instante, estalla con un destello y una
 * onda, los pedazos salen girando, saltan chispas y los cuchillos clavados salen disparados.
 */
function romperBlanco(c: Ctx, p: Partida, k: number): void {
  const nv = p.nivel, R = nv.radio, jefe = nv.jefe > 0;
  const T0 = 0.1;
  const tt = Math.max(0, k - T0);
  // Sacudida de la pantalla al reventar.
  const amp = k > T0 && k < T0 + 0.3 ? (jefe ? 5 : 3.2) * (1 - (k - T0) / 0.3) : 0;
  c.save();
  if (amp > 0) c.translate(Math.sin(k * 130) * amp, Math.cos(k * 110) * amp);
  if (k < T0) {
    // Se agrieta: el blanco entero, tembloroso, con rayas blancas.
    const f = k / T0;
    c.save(); c.translate(CX + Math.sin(k * 300) * 1.4, CY); c.scale(1 + 0.06 * f, 1 + 0.06 * f); BLANCOS[nv.blanco]!(c, R, p.rot);
    c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 1.8; c.lineCap = "round";
    for (let i = 0; i < 7; i++) { const a = azarPieza(i, 1) * TAU, l = R * f; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a + 0.2) * l * 0.5, Math.sin(a - 0.1) * l * 0.5); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }
    c.restore();
    p.clavados.forEach((a) => { const ang = a + p.rot; cuchillo(c, CX + Math.cos(ang) * (R - 6), CY + Math.sin(ang) * (R - 6), ang); });
  } else {
    // Pedazos: anillo de dentro (6) y de fuera (10), cada uno sale por su lado.
    const anillos = [{ r0: 0, r1: R * 0.5 + 1, n: 6 }, { r0: R * 0.5, r1: R + 4, n: 10 }];
    let idx = 0;
    for (const an of anillos) {
      for (let i = 0; i < an.n; i++, idx++) {
        const a0 = (i * TAU) / an.n + azarPieza(idx, 2) * 0.2, a1 = a0 + TAU / an.n, am = (a0 + a1) / 2;
        const v = 0.75 + azarPieza(idx, 3) * 0.7;
        const d = 170 * v * (1 - Math.exp(-tt * 3.2)), al = Math.max(0, 1 - tt / 0.95);
        c.save(); c.globalAlpha = al;
        const cx = Math.cos(am) * (an.r0 + an.r1) / 2, cy = Math.sin(am) * (an.r0 + an.r1) / 2;
        c.translate(CX + cx + Math.cos(am) * d, CY + cy + Math.sin(am) * d + 230 * tt * tt);
        c.rotate(tt * (azarPieza(idx, 4) - 0.5) * 9); c.translate(-cx, -cy);
        c.beginPath(); c.arc(0, 0, an.r1, a0, a1); if (an.r0 > 0) c.arc(0, 0, an.r0, a1, a0, true); else c.lineTo(0, 0); c.closePath(); c.clip();
        BLANCOS[nv.blanco]!(c, R, p.rot);
        c.restore();
      }
    }
    // Onda de choque y destello.
    if (tt < 0.4) {
      c.save(); c.globalAlpha = 0.9 * (1 - tt / 0.4); c.strokeStyle = "#ffffff"; c.lineWidth = 5 * (1 - tt / 0.4) + 1;
      c.beginPath(); c.arc(CX, CY, R * 0.6 + tt * (jefe ? 330 : 260), 0, TAU); c.stroke(); c.restore();
    }
    if (tt < 0.12) { c.save(); c.globalAlpha = 0.55 * (1 - tt / 0.12); c.fillStyle = "#ffffff"; c.fillRect(0, 0, ANCHO, ALTO); c.restore(); }
    // Chispas.
    const cols = ["#ffd166", "#ffffff", fondoActual.acento];
    const nCh = jefe ? 40 : 24;
    for (let i = 0; i < nCh; i++) {
      const a = azarPieza(i, 5) * TAU, v = 90 + azarPieza(i, 6) * 190, al = Math.max(0, 1 - tt / (0.5 + azarPieza(i, 7) * 0.4));
      if (al <= 0) continue;
      c.save(); c.globalAlpha = al; circ(c, CX + Math.cos(a) * v * tt * (1 - tt * 0.4), CY + Math.sin(a) * v * tt * (1 - tt * 0.4) + 120 * tt * tt, 1.4 + azarPieza(i, 8) * 2.2, cols[i % 3]); c.restore();
    }
    // Los cuchillos clavados salen disparados girando.
    p.clavados.forEach((a, i) => {
      const ang = a + p.rot, v = 190 + azarPieza(i, 9) * 90;
      const x = CX + Math.cos(ang) * (R - 6 + v * (1 - Math.exp(-tt * 3))), y = CY + Math.sin(ang) * (R - 6 + v * (1 - Math.exp(-tt * 3))) + 260 * tt * tt;
      c.save(); c.globalAlpha = Math.max(0, 1 - tt / 0.9); cuchillo(c, x, y, ang + tt * (i % 2 ? 9 : -9)); c.restore();
    });
  }
  c.restore();
}

/** Cuánto dura la presentación del jefe (segundos); en ese tiempo no se puede lanzar. */
export const DURACION_AVISO_JEFE = 1.5;

/** La presentación del jefe: destello, rayas que salen del centro, "JEFE" que cae con fuerza y su nombre. */
/** El cartel de "MUNDO N" con el nombre del fondo nuevo: entra, se sostiene y se va. */
function cartelMundo(c: Ctx, f: FondoNivel, mundo: number, t: number): void {
  const entra = Math.min(1, Math.max(0, (t - 0.2) / 0.3)), sale = Math.min(1, Math.max(0, (t - (DURACION_CARTEL_MUNDO - 0.5)) / 0.5));
  const al = entra * (1 - sale);
  if (al <= 0) return;
  const e = 1 - Math.pow(1 - entra, 3), y = 106 + (1 - e) * 16;
  c.save(); c.globalAlpha = al; c.textAlign = "center";
  c.fillStyle = "rgba(0,0,0,0.38)"; c.fillRect(CX - 80 * e, y - 30, 160 * e, 62);
  c.fillStyle = f.acento; c.font = "800 11px system-ui, sans-serif"; c.fillText(`MUNDO ${mundo}`.split("").join(" "), CX, y - 12);
  c.fillStyle = "#ffffff"; c.font = "900 28px system-ui, sans-serif"; c.fillText(f.nombre.toUpperCase(), CX, y + 16);
  c.fillStyle = f.acento; c.fillRect(CX - 26 * e, y + 24, 52 * e, 3);
  c.restore();
}

function presentarJefe(c: Ctx, nombre: string, t: number): void {
  const D = DURACION_AVISO_JEFE;
  const sale = Math.min(1, (D - t) / 0.3);
  const entra = Math.min(1, t / 0.12);
  const al = Math.min(entra, sale);
  c.save();
  // Oscurece y destello blanco al inicio.
  c.globalAlpha = 0.62 * al; c.fillStyle = "#0a0305"; c.fillRect(0, 0, ANCHO, ALTO);
  if (t < 0.14) { c.globalAlpha = 0.85 * (1 - t / 0.14); c.fillStyle = "#ffffff"; c.fillRect(0, 0, ANCHO, ALTO); }
  // Rayas que salen del blanco.
  c.globalAlpha = 0.5 * al; c.fillStyle = fondoActual.acento;
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18 + 0.1, r0 = 40 + t * 120, r1 = r0 + 90;
    c.beginPath(); c.moveTo(CX + Math.cos(a - 0.05) * r0, CY + Math.sin(a - 0.05) * r0); c.lineTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1); c.lineTo(CX + Math.cos(a + 0.05) * r0, CY + Math.sin(a + 0.05) * r0); c.closePath(); c.fill();
  }
  c.globalAlpha = al;
  // Dos franjas que entran de lados opuestos.
  const ef = 1 - Math.pow(1 - Math.min(1, t / 0.22), 3);
  c.fillStyle = TEMA.jefe;
  c.save(); c.translate((1 - ef) * -ANCHO, 0); c.beginPath(); c.moveTo(0, 96); c.lineTo(ANCHO, 88); c.lineTo(ANCHO, 100); c.lineTo(0, 108); c.closePath(); c.fill(); c.restore();
  c.save(); c.translate((1 - ef) * ANCHO, 0); c.beginPath(); c.moveTo(0, 206); c.lineTo(ANCHO, 198); c.lineTo(ANCHO, 210); c.lineTo(0, 218); c.closePath(); c.fill(); c.restore();
  // "JEFE": cae desde grande y rebota.
  const k = Math.min(1, t / 0.28);
  const escala = k < 1 ? 3.4 - 2.4 * (1 - Math.pow(1 - k, 3)) : 1 + 0.12 * Math.max(0, 1 - (t - 0.28) / 0.2);
  const temblor = t < 0.45 ? Math.sin(t * 150) * (1 - t / 0.45) * 3 : 0;
  c.save(); c.translate(CX + temblor, 152); c.scale(escala, escala);
  c.font = "900 54px system-ui, sans-serif"; c.textAlign = "center";
  c.fillStyle = "#3a0a05"; c.fillText("JEFE", 2.5, 3.5);
  c.fillStyle = TEMA.jefe; c.fillText("JEFE", 0, 0);
  c.restore();
  // El nombre sube debajo.
  const n = Math.min(1, Math.max(0, (t - 0.25) / 0.2));
  c.globalAlpha = al * n; c.fillStyle = "#ffffff"; c.font = "900 20px system-ui, sans-serif"; c.textAlign = "center";
  c.fillText(nombre.toUpperCase(), CX, 184 + (1 - n) * 14);
  c.restore();
}

/** Vista previa para el Arcade y la tienda: un blanco girando con cuchillos. */
export function pintarVistaPreviaHitIt(c: Ctx, W: number, H: number, t: number): void {
  c.save();
  const e = Math.min(W / ANCHO, H / ALTO) * 1.5;
  c.translate(W / 2 - CX * e, H / 2 - 128 * e); c.scale(e, e);
  const g = c.createLinearGradient(0, 0, 0, ALTO);
  g.addColorStop(0, TEMA.fondo[0]!); g.addColorStop(1, TEMA.fondo[1]!);
  c.fillStyle = g; c.fillRect(-ANCHO, -ALTO, ANCHO * 3, ALTO * 3);
  const rot = t * 1.6;
  c.save(); c.translate(CX, 128); BLANCOS.tronco!(c, 46, rot); c.restore();
  [0.4, 2.2, 3.9, 5.2].forEach((a) => { const ang = a + rot; cuchillo(c, CX + Math.cos(ang) * 40, 128 + Math.sin(ang) * 40, ang); });
  c.restore();
}
