import { caja, p, type Vista } from "./iso";

/**
 * Los 4 lugares secundarios de Mi espacio por fuera (entrenador, 2026-12-01): ya no se entra a
 * ninguno; se ven bonitos desde el mapa y se les compran mejoras (`MEJORAS` en
 * `lugaresMejoras.ts`, cobradas por `mejorarLugar` en functions). Cada pieza dice qué mejora la
 * hace aparecer (null: viene con el lugar). Diseños aprobados en las propuestas del 2026-12-01:
 * Hábitats del mundo, Malecón al atardecer, Termas del bosque y Mansión con jardines.
 *
 * Cada quien los pone donde quiera (`edificios.ts`): cada diseño se pinta con una vista
 * `colocada` en su posición y compactado (la rejilla se encoge para que ocupen menos, pero los
 * árboles, animales y muebles conservan su tamaño), en vez de mover cada coordenada.
 */

const u = (v: Vista) => (v.tw / 2) * (v.talla ?? 1);

function elipse(v: Vista, i: number, j: number, z: number, rx: number, ry: number, color: string, rot = 0): void {
  const [x, y] = p(v, i, j, z); v.c.fillStyle = color; v.c.beginPath(); v.c.ellipse(x, y, rx * u(v), ry * u(v), rot, 0, Math.PI * 2); v.c.fill();
}
function sombra(v: Vista, i: number, j: number, r: number): void { elipse(v, i, j, 0, r, r * 0.5, "rgba(0,0,0,0.18)"); }
function poste(v: Vista, i: number, j: number, alto: number, color: string, grosor = 0.07): void {
  const [x0, y0] = p(v, i, j, 0), [, y1] = p(v, i, j, alto);
  v.c.fillStyle = color; v.c.fillRect(x0 - grosor * u(v), y1, grosor * 2 * u(v), y0 - y1);
}
function acacia(v: Vista, i: number, j: number, s = 1): void {
  sombra(v, i + 0.3, j + 0.3, 1.1 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.strokeStyle = "#6b4423"; c.lineWidth = k * 0.16; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - k * 1.1); c.lineTo(x - k * 0.6, y - k * 1.9); c.moveTo(x, y - k * 1.1); c.lineTo(x + k * 0.55, y - k * 1.85); c.stroke();
  for (const [dx, dy, r] of [[-0.6, -2.0, 0.9], [0.55, -1.95, 0.85], [0, -2.15, 1.0]] as const) {
    c.fillStyle = "#5f9a34"; c.beginPath(); c.ellipse(x + dx * k, y + dy * k, r * k, r * k * 0.32, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#7cb944"; c.beginPath(); c.ellipse(x + dx * k, y + dy * k - k * 0.08, r * k * 0.8, r * k * 0.2, 0, 0, Math.PI * 2); c.fill();
  }
}
function palmera(v: Vista, i: number, j: number, s = 1): void {
  sombra(v, i + 0.2, j + 0.2, 0.8 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.strokeStyle = "#9a6b3c"; c.lineWidth = k * 0.15; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 0.35, y - k * 1.3, x + k * 0.15, y - k * 2.3); c.stroke();
  const tx = x + k * 0.15, ty = y - k * 2.3;
  c.fillStyle = "#3f9e3c";
  for (let a = 0; a < 7; a++) {
    const ang = (a / 7) * Math.PI * 2;
    c.beginPath(); c.ellipse(tx + Math.cos(ang) * k * 0.55, ty + Math.sin(ang) * k * 0.22 + k * 0.1, k * 0.62, k * 0.16, ang, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = "#6b4423"; c.beginPath(); c.arc(tx, ty + k * 0.1, k * 0.1, 0, Math.PI * 2); c.fill();
}
function pino(v: Vista, i: number, j: number, s = 1, nieve = false): void {
  sombra(v, i + 0.2, j + 0.2, 0.7 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "#5c3818"; c.fillRect(x - k * 0.08, y - k * 0.4, k * 0.16, k * 0.4);
  for (let n = 0; n < 3; n++) {
    c.fillStyle = n % 2 ? "#2f7a43" : "#256b38";
    c.beginPath(); c.moveTo(x, y - k * (1.5 + n * 0.45)); c.lineTo(x + k * (0.65 - n * 0.15), y - k * (0.35 + n * 0.45)); c.lineTo(x - k * (0.65 - n * 0.15), y - k * (0.35 + n * 0.45)); c.closePath(); c.fill();
    if (nieve) { c.fillStyle = "#f4fbff"; c.beginPath(); c.moveTo(x, y - k * (1.5 + n * 0.45)); c.lineTo(x + k * 0.2, y - k * (1.15 + n * 0.45)); c.lineTo(x - k * 0.2, y - k * (1.15 + n * 0.45)); c.closePath(); c.fill(); }
  }
}
function roca(v: Vista, i: number, j: number, s = 1, color = "#9a948a"): void {
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  sombra(v, i + 0.1, j + 0.1, 0.7 * s);
  c.fillStyle = color; c.beginPath(); c.moveTo(x - k * 0.7, y); c.lineTo(x - k * 0.5, y - k * 0.55); c.lineTo(x + k * 0.05, y - k * 0.8); c.lineTo(x + k * 0.6, y - k * 0.45); c.lineTo(x + k * 0.75, y); c.closePath(); c.fill();
  c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.moveTo(x - k * 0.5, y - k * 0.55); c.lineTo(x + k * 0.05, y - k * 0.8); c.lineTo(x + k * 0.1, y - k * 0.4); c.closePath(); c.fill();
}
function jirafa(v: Vista, i: number, j: number, s = 1, mira = 1): void {
  sombra(v, i, j, 0.55 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "#d9952b";
  for (const dx of [-0.32, -0.15, 0.15, 0.32]) c.fillRect(x + dx * k * mira - k * 0.04, y - k * 0.75, k * 0.08, k * 0.75);
  c.beginPath(); c.ellipse(x, y - k * 0.85, k * 0.45, k * 0.22, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(x + k * 0.3 * mira, y - k * 0.95); c.rotate(-0.35 * mira); c.fillRect(-k * 0.08, -k * 1.05, k * 0.16, k * 1.05); c.restore();
  const hx = x + k * 0.68 * mira, hy = y - k * 1.95;
  c.beginPath(); c.ellipse(hx, hy, k * 0.2, k * 0.11, 0.3 * mira, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#8a4f1b"; for (const [dx, dy] of [[-0.15, -0.85], [0.12, -0.9], [0, -0.78], [0.3, -1.3]] as const) { c.beginPath(); c.arc(x + dx * k * mira, y + dy * k, k * 0.06, 0, Math.PI * 2); c.fill(); }
  c.fillRect(hx - k * 0.06, hy - k * 0.2, k * 0.03, k * 0.1); c.fillRect(hx + k * 0.02, hy - k * 0.2, k * 0.03, k * 0.1);
}
function cebra(v: Vista, i: number, j: number, s = 1, mira = 1): void {
  sombra(v, i, j, 0.45 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "#f6f4ef";
  for (const dx of [-0.25, -0.1, 0.12, 0.27]) c.fillRect(x + dx * k * mira - k * 0.035, y - k * 0.45, k * 0.07, k * 0.45);
  c.beginPath(); c.ellipse(x, y - k * 0.55, k * 0.38, k * 0.18, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x + k * 0.42 * mira, y - k * 0.78, k * 0.13, k * 0.24, -0.6 * mira, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#1d1d22"; c.lineWidth = k * 0.05;
  for (const dx of [-0.25, -0.12, 0, 0.12, 0.24]) { c.beginPath(); c.moveTo(x + dx * k, y - k * 0.7); c.lineTo(x + dx * k + k * 0.04, y - k * 0.42); c.stroke(); }
  c.fillStyle = "#1d1d22"; c.fillRect(x + k * 0.3 * mira - k * 0.03, y - k * 0.98, k * 0.12, k * 0.06);
}
function pinguino(v: Vista, i: number, j: number, s = 1): void {
  sombra(v, i, j, 0.22 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "#1f2330"; c.beginPath(); c.ellipse(x, y - k * 0.32, k * 0.17, k * 0.3, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(x + k * 0.03, y - k * 0.28, k * 0.1, k * 0.22, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffb627"; c.beginPath(); c.moveTo(x + k * 0.1, y - k * 0.5); c.lineTo(x + k * 0.22, y - k * 0.47); c.lineTo(x + k * 0.1, y - k * 0.44); c.fill();
}
function flamenco(v: Vista, i: number, j: number, s = 1, mira = 1): void {
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.strokeStyle = "#f07aa6"; c.lineWidth = k * 0.04;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - k * 0.55); c.stroke();
  c.fillStyle = "#ff8fb8"; c.beginPath(); c.ellipse(x, y - k * 0.62, k * 0.22, k * 0.12, -0.2 * mira, 0, Math.PI * 2); c.fill();
  c.lineWidth = k * 0.06; c.beginPath(); c.moveTo(x + k * 0.15 * mira, y - k * 0.65); c.quadraticCurveTo(x + k * 0.35 * mira, y - k * 1.0, x + k * 0.18 * mira, y - k * 1.12); c.stroke();
  c.fillStyle = "#ff8fb8"; c.beginPath(); c.arc(x + k * 0.2 * mira, y - k * 1.13, k * 0.07, 0, Math.PI * 2); c.fill();
}
function mono(v: Vista, i: number, j: number, s = 1, z = 0): void {
  const [x, y] = p(v, i, j, z), k = u(v) * s, c = v.c;
  c.fillStyle = "#7a4a26"; c.beginPath(); c.ellipse(x, y - k * 0.2, k * 0.13, k * 0.18, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x, y - k * 0.45, k * 0.12, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#e3b98a"; c.beginPath(); c.arc(x + k * 0.03, y - k * 0.43, k * 0.07, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#7a4a26"; c.lineWidth = k * 0.04; c.beginPath(); c.moveTo(x - k * 0.1, y - k * 0.1); c.quadraticCurveTo(x - k * 0.35, y, x - k * 0.3, y - k * 0.3); c.stroke();
}
function gaviota(v: Vista, i: number, j: number, z: number, s = 1): void {
  const [x, y] = p(v, i, j, z), k = u(v) * s, c = v.c;
  c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(1.2, k * 0.06); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - k * 0.3, y - k * 0.05); c.quadraticCurveTo(x - k * 0.15, y - k * 0.2, x, y); c.quadraticCurveTo(x + k * 0.15, y - k * 0.2, x + k * 0.3, y - k * 0.05); c.stroke();
}
function letrero(v: Vista, i: number, j: number, z: number, texto: string, fondo: string, color = "#fff"): void {
  const [x, y] = p(v, i, j, z), c = v.c, k = u(v);
  c.font = `900 ${Math.round(k * 0.42)}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  const w = c.measureText(texto).width + k * 0.5, h = k * 0.62;
  c.fillStyle = fondo; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, k * 0.12); c.fill();
  c.fillStyle = color; c.fillText(texto, x, y + 1);
}
function velero(v: Vista, i: number, j: number, s = 1, vela = "#ffffff", casco = "#1e4f7a"): void {
  const [x, y] = p(v, i, j, 0.1), k = u(v) * s, c = v.c;
  c.fillStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.ellipse(x, y + k * 0.1, k * 1.0, k * 0.3, -0.35, 0, Math.PI * 2); c.fill();
  c.fillStyle = casco; c.beginPath(); c.moveTo(x - k * 0.9, y - k * 0.1); c.lineTo(x + k * 0.9, y - k * 0.35); c.lineTo(x + k * 0.65, y + k * 0.1); c.lineTo(x - k * 0.7, y + k * 0.25); c.closePath(); c.fill();
  c.fillStyle = "#c98a4b"; c.beginPath(); c.moveTo(x - k * 0.8, y - k * 0.12); c.lineTo(x + k * 0.85, y - k * 0.36); c.lineTo(x + k * 0.8, y - k * 0.28); c.lineTo(x - k * 0.78, y - k * 0.04); c.closePath(); c.fill();
  c.fillStyle = "#5c3818"; c.fillRect(x - k * 0.03, y - k * 2.0, k * 0.06, k * 1.8);
  c.fillStyle = vela; c.beginPath(); c.moveTo(x + k * 0.04, y - k * 1.95); c.lineTo(x + k * 0.75, y - k * 0.45); c.lineTo(x + k * 0.04, y - k * 0.4); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x - k * 0.04, y - k * 1.7); c.lineTo(x - k * 0.55, y - k * 0.35); c.lineTo(x - k * 0.04, y - k * 0.3); c.closePath(); c.fill();
}
function farol(v: Vista, i: number, j: number, alto = 0.9): void {
  poste(v, i, j, alto, "#3b2d1f", 0.05);
  const [x, y] = p(v, i, j, alto + 0.08), k = u(v), c = v.c;
  const g = c.createRadialGradient(x, y, 0, x, y, k * 0.6); g.addColorStop(0, "rgba(255,229,138,0.6)"); g.addColorStop(1, "rgba(255,229,138,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, k * 0.6, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffe58a"; c.beginPath(); c.arc(x, y, k * 0.12, 0, Math.PI * 2); c.fill();
}
function guirnalda(v: Vista, a: [number, number, number], b: [number, number, number]): void {
  const c = v.c, [x0, y0] = p(v, ...a), [x1, y1] = p(v, ...b), k = u(v);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + k * 0.35;
  c.strokeStyle = "rgba(40,30,20,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
  const cols = ["#ffe58a", "#ff9ec7", "#7ef3ff", "#b6ff8a"];
  for (let t = 0.08, n = 0; t < 0.95; t += 0.11, n++) {
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    c.fillStyle = cols[n % cols.length]!; c.beginPath(); c.arc(x, y + 2, Math.max(1.5, k * 0.07), 0, Math.PI * 2); c.fill();
  }
}
function sombrilla(v: Vista, i: number, j: number, a: string, b: string): void {
  poste(v, i, j, 0.85, "#ddd", 0.025);
  const [x, y] = p(v, i, j, 0.9), k = u(v), c = v.c;
  for (let n = 0; n < 8; n++) {
    c.fillStyle = n % 2 ? a : b; c.beginPath(); c.moveTo(x, y - k * 0.2);
    c.ellipse(x, y, k * 0.6, k * 0.25, 0, (n / 8) * Math.PI * 2, ((n + 1) / 8) * Math.PI * 2); c.closePath(); c.fill();
  }
}
function camastro(v: Vista, i: number, j: number, color: string): void {
  caja(v, i, j, 0.75, 0.32, 0.12, [color, "#d9d9d9", "#c4c4c4"], 0.06);
}
function blob(v: Vista, ci: number, cj: number, ri: number, rj: number, color: string, semilla = 1, z = 0): void {
  const c = v.c; c.beginPath();
  for (let k = 0; k <= 40; k++) {
    const a = (k / 40) * Math.PI * 2, f = 1 + 0.1 * Math.sin(a * 3 + semilla) + 0.07 * Math.cos(a * 5 + semilla * 1.7);
    const [x, y] = p(v, ci + Math.cos(a) * ri * f, cj + Math.sin(a) * rj * f, z);
    if (k) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.closePath(); c.fillStyle = color; c.fill();
}
function sendero(v: Vista, pts: [number, number][], ancho: number, color: string, borde?: string): void {
  const c = v.c, sp = pts.map(([i, j]) => p(v, i, j));
  const trazo = (w: number, col: string) => {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
    c.moveTo(sp[0]![0], sp[0]![1]);
    for (let k = 1; k < sp.length - 1; k++) { const mx = (sp[k]![0] + sp[k + 1]![0]) / 2, my = (sp[k]![1] + sp[k + 1]![1]) / 2; c.quadraticCurveTo(sp[k]![0], sp[k]![1], mx, my); }
    const u2 = sp[sp.length - 1]!; c.lineTo(u2[0], u2[1]); c.stroke();
  };
  if (borde) trazo(ancho * v.tw * 0.5 + 3, borde);
  trazo(ancho * v.tw * 0.5, color);
}
function arbusto(v: Vista, i: number, j: number, s = 1, tono = "#3f8a3a", flor?: string): void {
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "rgba(0,0,0,0.16)"; c.beginPath(); c.ellipse(x, y, k * 0.6, k * 0.25, 0, 0, Math.PI * 2); c.fill();
  for (const [dx, dy, r, t] of [[-0.3, -0.25, 0.36, 0], [0.3, -0.25, 0.36, 0], [0, -0.45, 0.42, 1], [0, -0.2, 0.38, 0]] as const) {
    c.fillStyle = t ? "#5aa548" : tono; c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, Math.PI * 2); c.fill();
  }
  if (flor) { c.fillStyle = flor; for (const [dx, dy] of [[-0.25, -0.45], [0.2, -0.6], [0.1, -0.3], [-0.05, -0.7]] as const) { c.beginPath(); c.arc(x + dx * k, y + dy * k, k * 0.07, 0, Math.PI * 2); c.fill(); } }
}
function frondoso(v: Vista, i: number, j: number, s = 1, tono = "#3f8f45"): void {
  sombra(v, i + 0.3, j + 0.3, 1.0 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "#6b4423"; c.fillRect(x - k * 0.1, y - k * 1.0, k * 0.2, k * 1.0);
  for (const [dx, dy, r, t] of [[-0.45, -1.3, 0.6, 0], [0.45, -1.35, 0.6, 0], [0, -1.8, 0.7, 1], [0, -1.25, 0.6, 0]] as const) {
    c.fillStyle = t ? "#5aa548" : tono; c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, Math.PI * 2); c.fill();
  }
}
function juncos(v: Vista, i: number, j: number, s = 1): void {
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.strokeStyle = "#4f8a3c"; c.lineWidth = Math.max(1, k * 0.05); c.lineCap = "round";
  for (let n = -3; n <= 3; n++) { c.beginPath(); c.moveTo(x + n * k * 0.07, y); c.quadraticCurveTo(x + n * k * 0.12, y - k * 0.5, x + n * k * 0.18, y - k * (0.75 + (n % 2) * 0.15)); c.stroke(); }
  c.fillStyle = "#7a4a26"; for (const n of [-2, 1, 3]) { c.beginPath(); c.ellipse(x + n * k * 0.16, y - k * (0.7 + (n % 2) * 0.12), k * 0.035, k * 0.1, 0, 0, Math.PI * 2); c.fill(); }
}
function nenufar(v: Vista, i: number, j: number): void {
  elipse(v, i, j, 0.02, 0.2, 0.1, "#4f9a3c"); const [x, y] = p(v, i, j, 0.04); v.c.fillStyle = "#ff9ec7"; v.c.beginPath(); v.c.arc(x, y - 1, Math.max(1.5, u(v) * 0.06), 0, Math.PI * 2); v.c.fill();
}
function banca(v: Vista, i: number, j: number): void { caja(v, i, j, 0.6, 0.22, 0.12, ["#c4884d", "#a46d39", "#8a5a2b"], 0.2); poste(v, i + 0.05, j + 0.2, 0.2, "#5c3818", 0.03); poste(v, i + 0.55, j + 0.2, 0.2, "#5c3818", 0.03); }
function lago(v: Vista, ci: number, cj: number, ri: number, rj: number, s = 1): void {
  blob(v, ci, cj, ri + 0.55, rj + 0.55, "#c4b07e", s);
  blob(v, ci, cj, ri + 0.15, rj + 0.15, "#3ba3c7", s);
  blob(v, ci - 0.2, cj - 0.1, ri * 0.72, rj * 0.72, "#1f7299", s + 1);
  const c = v.c; c.strokeStyle = "rgba(215,248,255,0.4)"; c.lineWidth = 1.2;
  for (let n = 0; n < 18; n++) {
    const a = n * 2.399, r = 0.25 + ((n * 0.37) % 0.6);
    const [x, y] = p(v, ci + Math.cos(a) * ri * r, cj + Math.sin(a) * rj * r); c.beginPath(); c.moveTo(x - u(v) * 0.2, y); c.lineTo(x + u(v) * 0.2, y); c.stroke();
  }
}
function poza(v: Vista, ci: number, cj: number, ri: number, rj: number, z: number, s: number): void {
  blob(v, ci, cj, ri + 0.45, rj + 0.45, "#7d776c", s, 0);
  blob(v, ci, cj, ri + 0.45, rj + 0.45, "#9c968a", s, z * 0.5);
  blob(v, ci, cj, ri + 0.4, rj + 0.4, "#c9c2b4", s, z);
  blob(v, ci, cj, ri, rj, "#3fc1cf", s + 2, z + 0.02);
  blob(v, ci - 0.15, cj - 0.1, ri * 0.65, rj * 0.65, "#7fe3e6", s + 3, z + 0.03);
}
function vapor(v: Vista, i: number, j: number, z: number, s = 1): void {
  const c = v.c, k = u(v) * s;
  for (let n = 0; n < 4; n++) {
    const [x, y] = p(v, i + (n % 2 ? 0.4 : -0.3), j + (n > 1 ? 0.3 : -0.2), z);
    const g = c.createRadialGradient(x, y - k * (0.5 + n * 0.35), 0, x, y - k * (0.5 + n * 0.35), k * (0.6 + n * 0.15));
    g.addColorStop(0, "rgba(255,255,255,0.42)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y - k * (0.5 + n * 0.35), k * (0.6 + n * 0.15), 0, Math.PI * 2); c.fill();
  }
}
function cascada(v: Vista, a: [number, number, number], b: [number, number, number]): void {
  const c = v.c, [x0, y0] = p(v, ...a), [x1, y1] = p(v, ...b);
  for (const [w, col] of [[u(v) * 0.5, "#7fe3e6"], [u(v) * 0.22, "rgba(255,255,255,0.8)"]] as const) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  elipse(v, b[0], b[1], b[2] + 0.03, 0.35, 0.15, "rgba(255,255,255,0.7)");
}
function cerezo(v: Vista, i: number, j: number, s = 1): void {
  sombra(v, i + 0.3, j + 0.3, 1.0 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.strokeStyle = "#5c3a28"; c.lineWidth = k * 0.16; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - k * 0.9); c.lineTo(x - k * 0.4, y - k * 1.4); c.moveTo(x, y - k * 0.9); c.lineTo(x + k * 0.45, y - k * 1.35); c.stroke();
  for (const [dx, dy, r, col] of [[-0.5, -1.45, 0.6, "#f7a8c8"], [0.5, -1.45, 0.6, "#f7a8c8"], [0, -1.85, 0.7, "#ffc4dc"], [0, -1.35, 0.55, "#f290ba"]] as const) {
    c.fillStyle = col; c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = "#ffd6e6"; for (let n = 0; n < 5; n++) c.fillRect(x + (n - 2) * k * 0.35, y + k * 0.1 + (n % 2) * k * 0.15, k * 0.08, k * 0.05);
}
function farolPiedra(v: Vista, i: number, j: number): void {
  const [x, y] = p(v, i, j), k = u(v), c = v.c;
  sombra(v, i, j, 0.3);
  c.fillStyle = "#8f8a80"; c.fillRect(x - k * 0.09, y - k * 0.55, k * 0.18, k * 0.55);
  c.fillStyle = "#a9a497"; c.fillRect(x - k * 0.2, y - k * 0.6, k * 0.4, k * 0.08);
  const g = c.createRadialGradient(x, y - k * 0.75, 0, x, y - k * 0.75, k * 0.6); g.addColorStop(0, "rgba(255,214,140,0.6)"); g.addColorStop(1, "rgba(255,214,140,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y - k * 0.75, k * 0.6, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffd98c"; c.fillRect(x - k * 0.12, y - k * 0.86, k * 0.24, k * 0.24);
  c.fillStyle = "#7d786e"; c.beginPath(); c.moveTo(x - k * 0.28, y - k * 0.86); c.lineTo(x + k * 0.28, y - k * 0.86); c.lineTo(x, y - k * 1.08); c.closePath(); c.fill();
}
function bambu(v: Vista, i: number, j: number, s = 1): void {
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  for (let n = -2; n <= 2; n++) {
    const h = k * (1.4 + ((n + 5) % 3) * 0.3), bx = x + n * k * 0.12;
    c.strokeStyle = "#6fae3c"; c.lineWidth = k * 0.07; c.beginPath(); c.moveTo(bx, y); c.lineTo(bx + n * k * 0.03, y - h); c.stroke();
    c.fillStyle = "#4f9a3c"; c.beginPath(); c.ellipse(bx + k * 0.12, y - h + k * 0.1, k * 0.16, k * 0.05, -0.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(bx - k * 0.1, y - h * 0.7, k * 0.15, k * 0.05, 0.5, 0, Math.PI * 2); c.fill();
  }
}
function linternaPapel(v: Vista, i: number, j: number, z: number): void {
  const [x, y] = p(v, i, j, z), k = u(v), c = v.c;
  const g = c.createRadialGradient(x, y, 0, x, y, k * 0.45); g.addColorStop(0, "rgba(255,190,110,0.55)"); g.addColorStop(1, "rgba(255,190,110,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, k * 0.45, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ff8a5c"; c.beginPath(); c.ellipse(x, y, k * 0.1, k * 0.14, 0, 0, Math.PI * 2); c.fill();
}
function cipres(v: Vista, i: number, j: number, s = 1): void {
  sombra(v, i + 0.2, j + 0.2, 0.45 * s);
  const [x, y] = p(v, i, j), k = u(v) * s, c = v.c;
  c.fillStyle = "#5c3818"; c.fillRect(x - k * 0.05, y - k * 0.3, k * 0.1, k * 0.3);
  c.fillStyle = "#24603a"; c.beginPath(); c.ellipse(x, y - k * 1.35, k * 0.3, k * 1.15, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#2f7a48"; c.beginPath(); c.ellipse(x - k * 0.08, y - k * 1.45, k * 0.16, k * 0.95, 0, 0, Math.PI * 2); c.fill();
}
function topiario(v: Vista, i: number, j: number): void {
  const [x, y] = p(v, i, j), k = u(v), c = v.c;
  caja(v, i - 0.18, j - 0.18, 0.36, 0.36, 0.3, ["#e9e4d8", "#d4cdbd", "#bdb5a3"]);
  c.fillStyle = "#2f7a3c"; c.beginPath(); c.arc(x, y - k * 0.75, k * 0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#3f8f45"; c.beginPath(); c.arc(x, y - k * 1.15, k * 0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.arc(x - k * 0.1, y - k * 0.85, k * 0.1, 0, Math.PI * 2); c.fill();
}
function seto(v: Vista, i0: number, j0: number, i1: number, j1: number, alto = 0.4): void {
  const w = Math.max(0.28, i1 - i0), d = Math.max(0.28, j1 - j0);
  caja(v, i0, j0, w, d, alto, ["#3f8f45", "#2f7a3c", "#256b34"]);
}
function cisne(v: Vista, i: number, j: number, mira = 1): void {
  const [x, y] = p(v, i, j, 0.05), k = u(v), c = v.c;
  c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(x, y, k * 0.28, k * 0.13, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#ffffff"; c.lineWidth = k * 0.08; c.lineCap = "round";
  c.beginPath(); c.moveTo(x + k * 0.18 * mira, y - k * 0.05); c.quadraticCurveTo(x + k * 0.32 * mira, y - k * 0.35, x + k * 0.2 * mira, y - k * 0.45); c.stroke();
  c.fillStyle = "#ff8a3c"; c.beginPath(); c.moveTo(x + k * 0.22 * mira, y - k * 0.46); c.lineTo(x + k * 0.32 * mira, y - k * 0.43); c.lineTo(x + k * 0.22 * mira, y - k * 0.41); c.fill();
}
function glorieta(v: Vista, i: number, j: number): void {
  const c = v.c, k = u(v);
  blob(v, i, j, 0.9, 0.9, "#e6e0d2", 0, 0); blob(v, i, j, 0.85, 0.85, "#f4f0e6", 0, 0.12);
  for (let n = 0; n < 6; n++) { const a = (n / 6) * Math.PI * 2 + 0.3; poste(v, i + Math.cos(a) * 0.7, j + Math.sin(a) * 0.7, 1.35, "#ffffff", 0.045); }
  const [x, y] = p(v, i, j, 1.35);
  c.fillStyle = "#4a7d6a"; c.beginPath(); c.moveTo(x - k * 1.0, y + k * 0.05); c.lineTo(x + k * 1.0, y + k * 0.05); c.lineTo(x, y - k * 0.75); c.closePath(); c.fill();
  c.fillStyle = "#3a6656"; c.beginPath(); c.ellipse(x, y + k * 0.05, k * 1.0, k * 0.3, 0, 0, Math.PI); c.fill();
  c.fillStyle = "#ffd45c"; c.beginPath(); c.arc(x, y - k * 0.78, k * 0.08, 0, Math.PI * 2); c.fill();
}
function rosal(v: Vista, i: number, j: number, flor: string): void { arbusto(v, i, j, 0.7, "#2f7a3c", flor); }
// ── Lo que se arma con un lugar ──────────────────────────────────────────────

/** Una pieza parada en el mapa (con su base en i, j) y la mejora que la trae. */
/**
 * Una pieza parada en el mapa (con su base en i, j) y la mejora que la trae. `capa`: va en su
 * propia capa aunque sea de la misma mejora (para que la tape o la destape bien lo de alrededor).
 */
export interface PiezaLugar { mejora: string | null; i: number; j: number; pinta: () => void; capa?: string }
export interface DibujoLugar { suelo: () => void; piezas: PiezaLugar[] }
type Tiene = (mejora: string) => boolean;

/**
 * La vista de un diseño puesto en el mapa: su `centro` (en coordenadas del diseño) cae en `pos`,
 * con la rejilla encogida a `esc` pero las figuras y las alturas de su tamaño. Lee siempre el
 * lienzo de `v`: quien pinta el mapa cambia `v.c` para pintar cada cosa en su propio recorte.
 */
export interface Colocacion { i: number; j: number }
function colocada(v: Vista, centro: readonly [number, number], pos: Colocacion, esc: number): Vista {
  const vs = Object.create(v) as Vista;
  const [x, y] = p(v, pos.i, pos.j);
  vs.tw = v.tw * esc; vs.th = v.th * esc;
  vs.zEsc = v.zEsc ?? v.th;
  vs.talla = (v.talla ?? 1) / esc;
  vs.ox = x - (centro[0] - centro[1]) * (vs.tw / 2);
  vs.oy = y - (centro[0] + centro[1]) * (vs.th / 2);
  return vs;
}

/** Arma la lista de piezas, con su base ya en coordenadas del mapa (ver `colocada`). */
function armador(centro: readonly [number, number], pos: Colocacion, esc: number): { piezas: PiezaLugar[]; pon: (mejora: string | null, i: number, j: number, f: () => void, capa?: string) => void } {
  const piezas: PiezaLugar[] = [];
  return { piezas, pon: (mejora, i, j, f, capa) => piezas.push({ mejora, i: pos.i + (i - centro[0]) * esc, j: pos.j + (j - centro[1]) * esc, pinta: f, ...(capa ? { capa } : {}) }) };
}

/** Los diseños: su centro y qué tanto se compactan para caber en su caja de `edificios.ts`. */
export const DISENOS = {
  zoologico: { centro: [19.15, 3.7], esc: 0.68 },
  muelle: { centro: [-0.4, 16.4], esc: 0.7 },
  spa: { centro: [-16.7, -2.2], esc: 0.75 },
  mansion: { centro: [0.1, -11.8], esc: 0.65 },
} as const;

/** Zoológico · Hábitats del mundo. */
export function dibujoZoologico(v0: Vista, tiene: Tiene, pos: Colocacion): DibujoLugar {
  const { centro, esc } = DISENOS.zoologico;
  const v = colocada(v0, centro, pos, esc);
  const { piezas, pon } = armador(centro, pos, esc);
  const plaza: [number, number] = [17.2, 4.4];
  const suelo = () => {
    if (tiene("sabana")) {
      blob(v, 19.0, -0.6, 3.6, 2.6, "#cdb06a", 2); blob(v, 19.0, -0.6, 3.2, 2.2, "#e0c47f", 2);
      for (const [a, b, r] of [[17.6, -1.6, 0.7], [20.6, 0.4, 0.8], [19.8, -2.0, 0.5]] as const) blob(v, a, b, r, r * 0.8, "#b8bf63", 7);
    }
    if (tiene("selva")) { blob(v, 22.6, 4.6, 2.3, 3.2, "#2f7a3c", 4); blob(v, 22.4, 4.4, 1.9, 2.7, "#3a8a44", 5); }
    if (tiene("artico")) { blob(v, 15.7, 8.2, 2.5, 1.9, "#cfe9f4", 3); blob(v, 15.7, 8.2, 2.2, 1.6, "#eef9fd", 3); blob(v, 15.3, 8.6, 1.1, 0.8, "#62bfe6", 6); }
    if (tiene("flamencos")) {
      lago(v, 20.4, 8.3, 1.8, 1.3, 9);
      for (const [a, b] of [[19.9, 7.9], [20.8, 8.6], [19.7, 8.9]] as const) nenufar(v, a, b);
    }
    if (tiene("plaza")) {
      sendero(v, [[13.8, 4.5], [15.4, 4.6], plaza], 1.0, "#e6d9bb", "#cbbd9c");
      sendero(v, [plaza, [17.8, 2.6], [18.6, 1.4]], 0.75, "#e6d9bb", "#cbbd9c");
      sendero(v, [plaza, [19.0, 4.6], [20.4, 4.4]], 0.75, "#e6d9bb", "#cbbd9c");
      sendero(v, [plaza, [16.8, 5.8], [16.4, 6.6]], 0.75, "#e6d9bb", "#cbbd9c");
      sendero(v, [plaza, [18.6, 5.6], [19.4, 6.8]], 0.75, "#e6d9bb", "#cbbd9c");
      blob(v, plaza[0], plaza[1], 1.05, 1.05, "#e6d9bb", 0); blob(v, plaza[0], plaza[1], 0.55, 0.55, "#b9b2a4", 0); blob(v, plaza[0], plaza[1], 0.4, 0.4, "#52c4eb", 0);
    }
  };
  // Sabana.
  pon("sabana", 17.4, -2.2, () => acacia(v, 17.4, -2.2, 1.2)); pon("sabana", 21.0, -1.4, () => acacia(v, 21.0, -1.4, 1.0)); pon("sabana", 19.6, 1.0, () => acacia(v, 19.6, 1.0, 0.85));
  pon("sabana", 18.6, -0.8, () => jirafa(v, 18.6, -0.8, 1.05, 1)); pon("sabana", 19.3, -1.5, () => jirafa(v, 19.3, -1.5, 0.9, -1));
  for (const [a, b, m] of [[20.4, -0.2, 1], [20.9, 0.4, -1], [21.4, -0.4, 1]] as const) pon("sabana", a, b, () => cebra(v, a, b, 0.95, m));
  pon("sabana", 17.0, 0.3, () => roca(v, 17.0, 0.3, 1.1, "#b8a27c"));
  // Selva.
  for (const [a, b, s] of [[22.0, 3.0, 1.15], [23.4, 4.2, 1.0], [21.6, 5.6, 1.1], [23.0, 6.4, 0.95]] as const) pon("selva", a, b, () => palmera(v, a, b, s));
  for (const [a, b, s] of [[23.8, 2.4, 1.1], [24.2, 5.8, 1.0], [22.8, 1.6, 0.9]] as const) pon("selva", a, b, () => frondoso(v, a, b, s, "#2f7a3c"));
  pon("selva", 22.0, 3.0, () => mono(v, 22.0, 3.0, 1.1, 2.0)); pon("selva", 21.7, 5.6, () => mono(v, 21.7, 5.6, 1.1, 1.9)); pon("selva", 22.6, 4.8, () => mono(v, 22.6, 4.8, 1.1));
  // Ártico.
  pon("artico", 14.6, 7.4, () => pino(v, 14.6, 7.4, 0.9, true)); pon("artico", 16.8, 9.4, () => pino(v, 16.8, 9.4, 0.8, true)); pon("artico", 14.4, 9.0, () => pino(v, 14.4, 9.0, 0.75, true));
  pon("artico", 16.2, 7.6, () => caja(v, 15.9, 7.3, 0.8, 0.6, 0.4, ["#ffffff", "#d6eef8", "#bfe2f2"]));
  for (const [a, b] of [[15.8, 7.9], [16.3, 8.2], [14.9, 8.3], [15.6, 9.3], [16.1, 9.0]] as const) pon("artico", a, b, () => pinguino(v, a, b, 1.1));
  // Flamencos.
  for (const [a, b, m] of [[19.8, 8.1, 1], [20.5, 8.6, -1], [21.0, 7.9, 1], [20.1, 7.5, -1], [21.2, 8.8, 1]] as const) pon("flamencos", a, b, () => flamenco(v, a, b, 1.15, m));
  for (const [a, b] of [[18.8, 9.0], [22.0, 8.0], [19.2, 9.6], [21.8, 9.2]] as const) pon("flamencos", a, b, () => juncos(v, a, b, 1));
  // Plaza: faroles y bancas.
  for (const [a, b] of [[16.3, 3.6], [18.1, 5.2], [16.2, 5.3], [18.2, 3.4]] as const) pon("plaza", a, b, () => farol(v, a, b, 0.85));
  pon("plaza", 17.0, 3.2, () => banca(v, 16.7, 3.2)); pon("plaza", 17.8, 5.6, () => banca(v, 17.5, 5.6));
  // Arco al final del camino y jardines con flores en la orilla.
  pon("arco", 14.0, 4.5, () => {
    for (const j of [3.9, 5.1]) caja(v, 13.9, j - 0.12, 0.24, 0.24, 1.7, ["#e9dfc9", "#d6c9ab", "#bfb08f"]);
    caja(v, 13.85, 3.7, 0.34, 1.6, 0.28, ["#2f7a43", "#25653a", "#1d5230"], 1.7);
    letrero(v, 14.0, 4.5, 2.45, "🌍 ZOO", "#2f7a43");
  }, "arco");
  const orilla: [number, number, string?][] = [
    [15.2, -1.0, "#ffe27a"], [16.0, -2.6], [22.6, -2.0, "#ffffff"], [23.4, -0.4], [24.6, 1.0], [25.0, 3.6, "#ff9ec7"], [25.0, 7.2],
    [24.0, 8.4, "#ffe27a"], [22.6, 10.2], [17.8, 10.4, "#ff9ec7"], [13.6, 9.8], [13.2, 7.0, "#ffffff"], [14.6, 2.4, "#ffe27a"], [14.6, 6.2],
    [16.0, 1.6], [18.8, 2.6, "#ff9ec7"], [20.4, 2.4], [19.6, 6.4, "#ffe27a"], [17.6, 7.2],
  ];
  for (const [a, b, f] of orilla) pon("arco", a, b, () => arbusto(v, a, b, 1.05, "#3f8a3a", f));
  return { suelo, piezas };
}

/** Muelle · Malecón al atardecer. Va sobre el río: su lago es el río que se abre. */
export function dibujoMuelle(v0: Vista, tiene: Tiene, pos: Colocacion): DibujoLugar {
  const { centro, esc } = DISENOS.muelle;
  const v = colocada(v0, centro, pos, esc);
  const { piezas, pon } = armador(centro, pos, esc);
  const suelo = () => {
    lago(v, -1.8, 16.4, 4.4, 3.8, 2);
    if (tiene("playa")) {
      blob(v, 3.2, 13.6, 3.3, 3.6, "#e8cf96", 3); blob(v, 3.0, 13.7, 2.9, 3.2, "#f3dfab", 3);
    }
    for (const [a, b] of [[-3.6, 18.6], [-2.4, 19.2], [-4.4, 15.8], [-1.0, 13.4]] as const) nenufar(v, a, b);
  };
  const postes: [number, number][] = [[2.7, 14.75], [2.7, 15.35], [0.8, 14.75], [0.8, 15.35], [-1.1, 14.75], [-1.1, 15.35], [-2.85, 14.45], [-2.85, 16.15]];
  pon("pasarela", 1.0, 14.4, () => {
    caja(v, -1.1, 14.7, 3.9, 0.7, 0.22, ["#d6a46a", "#b07d48", "#8f6034"]);
    caja(v, -2.9, 14.4, 1.8, 1.8, 0.22, ["#d6a46a", "#b07d48", "#8f6034"]);
    for (const [a, b] of postes) poste(v, a, b, 1.1, "#5c3818", 0.05);
  });
  // Las guirnaldas cuelgan de los postes de la pasarela (por eso la necesitan).
  pon("luces", 1.05, 14.45, () => {
    for (const b of [14.75, 15.35]) { guirnalda(v, [2.7, b, 1.1], [0.8, b, 1.1]); guirnalda(v, [0.8, b, 1.1], [-1.1, b, 1.1]); }
    guirnalda(v, [-2.85, 14.45, 1.1], [-2.85, 16.15, 1.1]); guirnalda(v, [-1.1, 14.75, 1.1], [-2.85, 14.45, 1.1]);
  });
  pon("velero", -3.6, 18.4, () => velero(v, -3.6, 18.4, 1.35, "#fff6e8", "#a6452e"));
  pon("kayaks", 0.4, 19.2, () => { elipse(v, 0.4, 19.2, 0.05, 0.6, 0.12, "#ffb627", -0.4); elipse(v, 1.0, 18.6, 0.05, 0.6, 0.12, "#ff5a8a", -0.4); });
  // Playa: palmeras, sombrillas, camastros y faroles.
  for (const [a, b, s] of [[4.6, 11.4, 1.2], [5.6, 13.6, 1.05], [5.0, 16.2, 1.25], [2.0, 16.9, 1.0]] as const) pon("playa", a, b, () => palmera(v, a, b, s));
  pon("playa", 3.6, 12.6, () => { sombrilla(v, 3.6, 12.6, "#ff5a8a", "#fff"); camastro(v, 3.8, 12.9, "#ff9ec7"); });
  pon("playa", 3.9, 14.9, () => { sombrilla(v, 3.9, 14.9, "#ffb627", "#fff"); camastro(v, 4.1, 15.2, "#ffe58a"); });
  for (const [a, b] of [[2.0, 12.0], [6.2, 14.6], [5.6, 17.2]] as const) pon("playa", a, b, () => farol(v, a, b, 1.0));
  // Columpio y fogata.
  pon("columpio", 5.8, 11.8, () => {
    const sx = 5.8, sj = 11.8, c = v.c;
    poste(v, sx, sj - 0.5, 1.3, "#6b4423", 0.05); poste(v, sx, sj + 0.5, 1.3, "#6b4423", 0.05);
    const [x0, y0] = p(v, sx, sj - 0.5, 1.3), [x1, y1] = p(v, sx, sj + 0.5, 1.3); c.strokeStyle = "#6b4423"; c.lineWidth = u(v) * 0.1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = "#e8d6b8"; c.lineWidth = 1; for (const d of [-0.15, 0.15]) { const [a, b] = p(v, sx, sj + d, 1.3), [cc, dd] = p(v, sx, sj + d, 0.35); c.beginPath(); c.moveTo(a, b); c.lineTo(cc, dd); c.stroke(); }
    caja(v, sx - 0.12, sj - 0.2, 0.24, 0.4, 0.05, ["#c4884d", "#a46d39", "#8a5a2b"], 0.32);
  });
  pon("columpio", 3.6, 16.6, () => {
    const c = v.c;
    for (const [a, b] of [[3.3, 16.4], [3.9, 16.4], [3.6, 16.9]] as const) caja(v, a - 0.2, b - 0.08, 0.4, 0.16, 0.12, ["#b07d48", "#8f6034", "#6b4423"]);
    const [x, y] = p(v, 3.6, 16.6, 0.2), k = u(v); const g = c.createRadialGradient(x, y, 0, x, y, k * 0.9); g.addColorStop(0, "rgba(255,170,60,0.75)"); g.addColorStop(1, "rgba(255,170,60,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, k * 0.9, 0, Math.PI * 2); c.fill(); c.fillStyle = "#ffd45c"; c.beginPath(); c.moveTo(x - k * 0.15, y); c.lineTo(x, y - k * 0.4); c.lineTo(x + k * 0.15, y); c.fill();
  });
  // La otra orilla, natural (viene con el lugar): juncos, rocas, arbustos y gaviotas.
  for (const [a, b] of [[-6.0, 15.4], [-5.6, 17.6], [-4.8, 19.8], [-2.4, 20.8], [-5.8, 13.6], [-0.2, 20.6], [-3.8, 12.6]] as const) pon(null, a, b, () => juncos(v, a, b, 1.1));
  for (const [a, b] of [[-6.6, 16.6], [-3.0, 21.4], [-5.2, 12.2]] as const) pon(null, a, b, () => roca(v, a, b, 1.0));
  for (const [a, b, f] of [[-6.8, 18.8, "#ffe27a"], [-1.2, 21.6], [0.8, 21.2, "#ff9ec7"], [-6.4, 11.6], [-2.6, 11.8, "#ffffff"]] as [number, number, string?][]) pon(null, a, b, () => arbusto(v, a, b, 1.05, "#3f8a3a", f));
  for (const [a, b] of [[-2.6, 13.8], [-0.6, 18.0], [-4.0, 16.2], [0.8, 16.6]] as const) pon(null, a, b, () => gaviota(v, a, b, 3.0 + ((a + b) % 1), 0.9));
  return { suelo, piezas };
}

/** Termas del bosque (el spa). */
export function dibujoTermas(v0: Vista, tiene: Tiene, pos: Colocacion): DibujoLugar {
  const { centro, esc } = DISENOS.spa;
  const v = colocada(v0, centro, pos, esc);
  const { piezas, pon } = armador(centro, pos, esc);
  const U: [number, number] = [-17.2, -5.1], M: [number, number] = [-15.0, -3.5], L: [number, number] = [-15.8, -0.9];
  const suelo = () => {
    // El claro con musgo viene con el lugar.
    blob(v, -16.5, -2.2, 5.0, 4.4, "#6aa84a", 11);
    if (tiene("jardin")) {
      blob(v, -19.7, -1.0, 1.7, 1.4, "#e9e1cc", 4);
      const c = v.c; c.strokeStyle = "rgba(160,145,110,0.55)"; c.lineWidth = 1;
      for (let r = 0.4; r < 1.4; r += 0.25) { c.beginPath(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2; const [x, y] = p(v, -19.9 + Math.cos(a) * r, -1.2 + Math.sin(a) * r * 0.8); if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    }
    for (const [a, b] of [[-12.6, 1.2], [-13.2, 1.6], [-17.0, 1.2], [-17.7, 0.8], [-18.4, 0.3]] as const) elipse(v, a, b, 0.01, 0.28, 0.16, "#cfc9bd");
  };
  pon("terrazas", U[0], U[1], () => { poza(v, U[0], U[1], 1.5, 1.1, 0.75, 21); vapor(v, U[0], U[1], 0.8, 1); });
  pon("terrazas", M[0], M[1], () => { poza(v, M[0], M[1], 1.35, 1.05, 0.4, 22); cascada(v, [-16.1, -4.3, 0.77], [-15.6, -3.9, 0.42]); vapor(v, M[0], M[1], 0.45, 0.9); });
  pon("poza", L[0], L[1], () => {
    poza(v, L[0], L[1], 2.0, 1.4, 0.05, 23);
    if (tiene("terrazas")) cascada(v, [-15.4, -2.6, 0.42], [-15.5, -2.1, 0.07]);
    vapor(v, L[0], L[1], 0.1, 1.15);
  });
  pon("deck", -13.0, -1.4, () => {
    caja(v, -13.6, -2.2, 1.5, 3.2, 0.14, ["#c9925a", "#a87644", "#8a5e34"]);
    camastro(v, -13.3, -1.9, "#ffffff"); camastro(v, -13.3, -1.2, "#ffffff");
    caja(v, -13.3, 0.15, 0.9, 0.6, 0.25, ["#f2efe8", "#dad5ca", "#c4beb2"], 0.14);
  });
  pon("pergola", -12.9, 0.4, () => {
    for (const [a, b] of [[-13.6, -0.2], [-12.2, -0.2], [-13.6, 1.0], [-12.2, 1.0]] as const) poste(v, a, b, 1.3, "#6b4423", 0.05);
    for (let t = 0; t <= 6; t++) caja(v, -13.7, -0.25 + t * 0.2, 1.6, 0.06, 0.05, ["#8a5a2b", "#6b4423", "#5c3818"], 1.3);
    for (const [a, b] of [[-13.4, 0.1], [-12.5, 0.5], [-13.2, 0.8]] as const) linternaPapel(v, a, b, 1.1);
  });
  for (const [a, b, s] of [[-20.2, -1.6, 1.0], [-19.4, -0.6, 0.7], [-20.4, -0.3, 0.6]] as const) pon("jardin", a, b, () => roca(v, a, b, s, "#8f8a80"));
  for (const [a, b] of [[-21.2, -2.6], [-21.4, 0.4], [-20.6, -3.6]] as const) pon("jardin", a, b, () => bambu(v, a, b, 1.05));
  for (const [a, b, s] of [[-19.6, -5.2, 1.15], [-12.6, -4.6, 1.05], [-18.6, 1.8, 1.0], [-13.0, 2.4, 0.9]] as const) pon("cerezos", a, b, () => cerezo(v, a, b, s));
  for (const [a, b] of [[-12.4, 1.8], [-17.8, -2.6], [-14.0, -5.6], [-17.0, 2.0]] as const) pon("cerezos", a, b, () => farolPiedra(v, a, b));
  pon("cerezos", -12.2, 0.9, () => {
    for (const j of [0.4, 1.4]) caja(v, -12.3, j - 0.1, 0.2, 0.2, 1.5, ["#6b4423", "#5c3818", "#452910"]);
    caja(v, -12.4, 0.1, 0.4, 1.6, 0.18, ["#3a2a1e", "#2b1f16", "#21170f"], 1.5);
    letrero(v, -12.3, 0.9, 2.2, "♨️ TERMAS", "#8a3a5c");
  }, "porton");
  // La orilla del claro, con azaleas (viene con el lugar).
  for (const [a, b, f] of [[-21.6, -4.8, "#ff9ec7"], [-18.2, -7.4], [-14.8, -6.6, "#ff9ec7"], [-11.6, -2.4, "#ffffff"], [-11.8, -0.8], [-15.6, 2.6, "#ff9ec7"], [-20.8, 2.0], [-17.6, -3.0, "#ffffff"]] as [number, number, string?][]) pon(null, a, b, () => arbusto(v, a, b, 1.0, "#3f8a3a", f));
  return { suelo, piezas };
}

/**
 * Mansión con jardines: el edificio (en `praderaEstilos.ts`, de su tamaño) y todo lo de
 * alrededor, compactado. La fuente y la avenida van frente a la escalinata.
 */
export function dibujoJardinMansion(v0: Vista, tiene: Tiene, pos: Colocacion): DibujoLugar {
  const { centro, esc } = DISENOS.mansion;
  const v = colocada(v0, centro, pos, esc);
  const { piezas, pon } = armador(centro, pos, esc);
  const F: [number, number] = [0.1, -4.6];
  const suelo = () => {
    // El césped recortado viene con la mansión.
    blob(v, 0.2, -11.6, 9.5, 5.6, "#86c45a", 31);
    if (tiene("rosas")) { blob(v, -5.6, -9.6, 1.9, 1.7, "#d9cfb8", 2); blob(v, -5.6, -9.6, 0.4, 0.4, "#bdb5a3", 0); sendero(v, [[-0.6, -8.0], [-3.0, -9.0], [-4.2, -9.4]], 0.6, "#e6dfcf", "#cbbd9c"); }
    if (tiene("laberinto")) { blob(v, -6.4, -13.6, 2.3, 2.1, "#d9cfb8", 5); sendero(v, [[-5.6, -11.2], [-6.0, -11.8]], 0.5, "#e6dfcf", "#cbbd9c"); }
    if (tiene("estanque")) {
      lago(v, 6.2, -11.6, 2.2, 1.7, 33);
      sendero(v, [[3.4, -9.6], [4.2, -10.4]], 0.6, "#e6dfcf", "#cbbd9c");
      for (const [a, b] of [[5.3, -12.4], [6.9, -10.6], [5.6, -10.8]] as const) nenufar(v, a, b);
    }
    if (tiene("fuente")) blob(v, F[0], F[1], 1.6, 1.6, "#e6dfcf", 0);
  };
  // Avenida corta de cipreses a los lados de la fuente, y la reja al frente.
  for (const di of [-3.2, 3.2]) for (const dj of [-0.8, 0.6]) { const a = F[0] + di, b = F[1] + dj; pon("avenida", a, b, () => cipres(v, a, b, 1.05)); }
  pon("avenida", F[0], F[1] + 1.6, () => {
    const b0 = F[1] + 1.6, a0 = F[0] - 1.9, a1 = F[0] + 1.9;
    caja(v, a0 - 0.15, b0 - 0.15, 0.3, 0.3, 1.2, ["#e9e4d8", "#d4cdbd", "#bdb5a3"]); caja(v, a1 - 0.15, b0 - 0.15, 0.3, 0.3, 1.2, ["#e9e4d8", "#d4cdbd", "#bdb5a3"]);
    const c = v.c; c.strokeStyle = "#2b2b33"; c.lineWidth = Math.max(1, u(v) * 0.05);
    for (let k = 1; k < 10; k++) { const t = k / 10, a = a0 + (a1 - a0) * t; if (Math.abs(t - 0.5) < 0.25) continue; const [x0, y0] = p(v, a, b0, 0), [x1, y1] = p(v, a, b0, 0.95); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    const [ax, ay] = p(v, a0, b0, 1.0), [bx, by] = p(v, a1, b0, 1.0); c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - u(v) * 0.5, bx, by); c.stroke();
    const [gx, gy] = p(v, a0, b0, 1.35), [hx, hy] = p(v, a1, b0, 1.35); c.fillStyle = "#ffd45c"; for (const [x, y] of [[gx, gy], [hx, hy]]) { c.beginPath(); c.arc(x, y, u(v) * 0.1, 0, Math.PI * 2); c.fill(); }
  });
  pon("fuente", F[0], F[1], () => {
    blob(v, F[0], F[1], 1.05, 1.05, "#cfc8b8", 0, 0); blob(v, F[0], F[1], 1.0, 1.0, "#e9e4d8", 0, 0.25); blob(v, F[0], F[1], 0.85, 0.85, "#52c4eb", 0, 0.26);
    caja(v, F[0] - 0.12, F[1] - 0.12, 0.24, 0.24, 0.9, ["#e9e4d8", "#d4cdbd", "#bdb5a3"], 0.25);
    blob(v, F[0], F[1], 0.5, 0.5, "#e9e4d8", 0, 1.15); blob(v, F[0], F[1], 0.4, 0.4, "#7fd8f0", 0, 1.16);
    caja(v, F[0] - 0.07, F[1] - 0.07, 0.14, 0.14, 0.5, ["#e9e4d8", "#d4cdbd", "#bdb5a3"], 1.15);
    const [x, y] = p(v, F[0], F[1], 1.7), k = u(v), c = v.c; c.strokeStyle = "rgba(220,246,255,0.85)"; c.lineWidth = Math.max(1.2, k * 0.06);
    for (const d of [-1, -0.4, 0.4, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * k * 0.5, y - k * 0.4, x + d * k * 0.7, y + k * 0.55); c.stroke(); }
  });
  pon("rosas", -5.6, -9.6, () => {
    for (const [a, b, c2, d] of [[-7.3, -11.2, -4.0, -11.0], [-7.3, -8.2, -6.2, -8.0], [-5.0, -8.2, -4.0, -8.0], [-7.4, -11.2, -7.2, -8.0], [-4.1, -11.2, -3.9, -8.0]] as const) seto(v, a, b, c2, d, 0.3);
    for (const [a, b, f] of [[-6.6, -10.4, "#e8364f"], [-4.6, -10.4, "#ff9ec7"], [-6.6, -8.8, "#ffffff"], [-4.6, -8.8, "#e8364f"], [-5.6, -10.6, "#ff9ec7"], [-6.8, -9.6, "#ff9ec7"], [-4.4, -9.6, "#ffffff"]] as const) rosal(v, a, b, f);
    const [x, y] = p(v, -5.6, -9.6, 0.5); v.c.fillStyle = "#d4cdbd"; v.c.fillRect(x - u(v) * 0.08, y, u(v) * 0.16, u(v) * 0.25);
  });
  pon("laberinto", -6.4, -13.6, () => {
    const L = [-8.4, -4.4, -15.6, -11.6] as const;
    const muros: [number, number, number, number][] = [
      [L[0], L[2], L[1], L[2] + 0.3], [L[0], L[3] - 0.3, -6.9, L[3]], [-5.9, L[3] - 0.3, L[1], L[3]], [L[0], L[2], L[0] + 0.3, L[3]], [L[1] - 0.3, L[2], L[1], L[3]],
      [-7.6, -14.8, -5.0, -14.5], [-7.6, -13.9, -7.3, -12.4], [-6.6, -13.9, -6.3, -12.4], [-5.4, -14.5, -5.1, -12.8], [-7.3, -13.0, -5.7, -12.7],
    ];
    for (const [a, b, c2, d] of muros) seto(v, a, b, c2, d, 0.45);
    topiario(v, -6.4, -13.6);
  });
  pon("estanque", 6.2, -11.6, () => { cisne(v, 5.8, -11.4, 1); cisne(v, 6.6, -12.1, -1); cisne(v, 6.9, -11.0, 1); });
  pon("estanque", 8.3, -13.6, () => glorieta(v, 8.3, -13.6));
  for (const [a, b] of [[4.4, -9.6], [7.9, -9.8], [4.6, -13.2]] as const) pon("estanque", a, b, () => juncos(v, a, b, 0.9));
  for (const [a, b] of [[-3.6, -7.2], [-2.2, -7.0], [2.4, -7.0], [3.8, -7.2], [-0.9, -6.9], [3.0, -8.4]] as const) pon("topiarios", a, b, () => topiario(v, a, b));
  for (const [a, b] of [[-1.6, -5.6], [2.6, -4.6], [-4.4, -8.4], [4.0, -8.6]] as const) pon("topiarios", a, b, () => farolPiedra(v, a, b));
  // La orilla con arbustos en flor viene con la mansión.
  for (const [a, b, f] of [[-9.6, -10.0, "#ffe27a"], [-9.4, -14.6], [-3.4, -16.2, "#ffffff"], [3.0, -16.4], [8.8, -16.0, "#ff9ec7"], [10.2, -11.6], [9.6, -8.6, "#ffe27a"], [-8.4, -7.4]] as [number, number, string?][]) pon(null, a, b, () => arbusto(v, a, b, 1.05, "#3f8a3a", f));
  return { suelo, piezas };
}
