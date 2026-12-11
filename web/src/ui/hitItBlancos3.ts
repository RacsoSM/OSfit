/**
 * Jefes de Hit It más realistas (entrenador, 2026-12-11): pizza, queso, planeta, sushi y
 * hamburguesa, con sombras, formas algo irregulares e imperfecciones. Siguen cabiendo en el radio
 * `r` del blanco. Se suman a `BLANCOS` en `hitItEscena.ts` y reemplazan a los planos de antes.
 */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
type Dibujo = (c: Ctx, r: number, a: number) => void;

/** Un número "al azar" fijo según la semilla: los dibujos no cambian de un cuadro a otro. */
const azar = (s: number): number => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Un contorno casi redondo pero irregular, de radio medio `r` y desvío `amp` (0 a 1). */
function mancha(c: Ctx, r: number, amp: number, semilla: number, n = 36): void {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * TAU;
    const k = 1 + amp * (0.55 * Math.sin(t * 3 + semilla) + 0.3 * Math.sin(t * 5 + semilla * 2.3) + 0.25 * (azar(semilla + i % n) - 0.5));
    c.lineTo(Math.cos(t) * r * k, Math.sin(t) * r * k);
  }
  c.closePath();
}
function rellenar(c: Ctx, f: string | CanvasGradient): void { c.fillStyle = f; c.fill(); }
function circ(c: Ctx, x: number, y: number, r: number, f: string): void { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); }
function elip(c: Ctx, x: number, y: number, rx: number, ry: number, rot: number, f: string): void { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = f; c.fill(); }
function radial(c: Ctx, x: number, y: number, r0: number, r1: number, paradas: [number, string][]): CanvasGradient {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  for (const [p, col] of paradas) g.addColorStop(p, col);
  return g;
}

export const BLANCOS_REALISTAS: Record<string, Dibujo> = {
  pizza(c, r, a) {
    c.save(); c.rotate(a);
    // La pizza de siempre: orilla dorada, queso naranja, pepperonis redondos y rebanadas marcadas.
    mancha(c, r * 0.97, 0.025, 4); rellenar(c, "#b8721f");
    mancha(c, r * 0.93, 0.025, 4.5); rellenar(c, radial(c, -r * 0.25, -r * 0.25, r * 0.1, r, [[0, "#f6c168"], [1, "#d9953a"]]));
    mancha(c, r * 0.8, 0.03, 9); rellenar(c, "#d63a1f");
    mancha(c, r * 0.77, 0.04, 15); rellenar(c, radial(c, -r * 0.15, -r * 0.15, r * 0.1, r * 0.8, [[0, "#ffd75e"], [1, "#f5a623"]]));
    // Rebanadas.
    c.strokeStyle = "rgba(170,90,10,0.55)"; c.lineWidth = 2;
    for (let i = 0; i < 8; i++) { const t = (i * TAU) / 8 + 0.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9); c.stroke(); }
    // Pepperonis redondos, uno por rebanada, alternando el anillo.
    for (let i = 0; i < 8; i++) {
      const t = (i * TAU) / 8 + 0.2 + TAU / 16, d = i % 2 ? 0.58 : 0.34, x = Math.cos(t) * r * d, y = Math.sin(t) * r * d, q = r * 0.14;
      circ(c, x, y, q, "#9c1c14"); circ(c, x, y, q * 0.88, "#d93a2b"); circ(c, x - q * 0.25, y - q * 0.3, q * 0.22, "#f08a6a");
      circ(c, x + q * 0.35, y + q * 0.1, q * 0.14, "#9c1c14"); circ(c, x - q * 0.1, y + q * 0.45, q * 0.12, "#9c1c14");
    }
    // Hojas verdes y aceitunas de adorno.
    for (let i = 0; i < 4; i++) { const t = 0.9 + i * 1.6, d = 0.66; c.save(); c.translate(Math.cos(t) * r * d, Math.sin(t) * r * d); c.rotate(t); elip(c, 0, 0, r * 0.07, r * 0.035, 0, "#2f9a3a"); c.restore(); }
    c.restore();
  },
  queso(c, r, a) {
    c.save(); c.rotate(a);
    // El queso de caricatura: amarillo, con hoyos redondos de varios tamaños.
    mancha(c, r * 0.97, 0.025, 2); rellenar(c, "#e0a010");
    mancha(c, r * 0.9, 0.03, 2.4); rellenar(c, radial(c, -r * 0.25, -r * 0.3, r * 0.1, r, [[0, "#ffe66d"], [1, "#f9c22e"]]));
    const huecos: [number, number, number][] = [[-0.4, -0.32, 0.19], [0.36, -0.42, 0.13], [0.06, 0.08, 0.22], [-0.52, 0.26, 0.11], [0.52, 0.22, 0.15], [-0.08, -0.66, 0.09], [0.14, 0.66, 0.1], [-0.3, 0.6, 0.08], [0.7, -0.1, 0.07], [-0.7, -0.08, 0.06]];
    for (const [x, y, q] of huecos) {
      circ(c, x * r, y * r, r * q, "#d88f0c");
      circ(c, x * r + r * q * 0.12, y * r + r * q * 0.14, r * q * 0.8, "#f0b520");
      circ(c, x * r - r * q * 0.3, y * r - r * q * 0.3, r * q * 0.18, "rgba(255,255,255,0.55)");
    }
    c.restore();
  },
  planeta(c, r, a) {
    c.save();
    // Gigante gaseoso: bandas onduladas, una tormenta y sombra en el borde.
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
    c.fillStyle = "#c9885a"; c.fillRect(-r, -r, r * 2, r * 2);
    const bandas: [number, number, string][] = [[-0.85, 0.2, "#e8c79a"], [-0.62, 0.16, "#a8603a"], [-0.4, 0.2, "#f1dcb8"], [-0.18, 0.16, "#b86a3c"], [0.02, 0.2, "#f3e2c2"], [0.24, 0.17, "#9b5632"], [0.44, 0.2, "#eed2a6"], [0.66, 0.16, "#b36a40"], [0.84, 0.2, "#e2bd8e"]];
    c.rotate(a * 0.35);
    for (const [y, h, col] of bandas) {
      c.beginPath(); c.moveTo(-r, y * r);
      for (let x = -r; x <= r; x += 4) c.lineTo(x, y * r + Math.sin(x * 0.07 + y * 9) * r * 0.035);
      for (let x = r; x >= -r; x -= 4) c.lineTo(x, (y + h) * r + Math.sin(x * 0.07 + y * 9 + 1) * r * 0.035);
      c.closePath(); rellenar(c, col);
    }
    // La gran mancha roja, ovalada, con remolino.
    elip(c, r * 0.22, r * 0.34, r * 0.3, r * 0.17, -0.1, "#c23d24"); elip(c, r * 0.22, r * 0.34, r * 0.2, r * 0.1, -0.1, "#e1694a"); elip(c, r * 0.2, r * 0.33, r * 0.08, r * 0.04, -0.1, "#f3a07e");
    c.rotate(-a * 0.35);
    // Luz desde arriba a la izquierda y oscuridad en el borde derecho.
    c.fillStyle = radial(c, -r * 0.35, -r * 0.35, r * 0.15, r * 1.25, [[0, "rgba(255,255,255,0.22)"], [0.55, "rgba(0,0,0,0)"], [1, "rgba(20,10,30,0.72)"]]);
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
    c.save(); c.strokeStyle = "rgba(255,210,150,0.55)"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r - 1, 0, TAU); c.stroke(); c.restore();
  },
  sushi(c, r, a) {
    c.save(); c.rotate(a);
    // Rollo por fuera: arroz con ajonjolí, forma ligeramente chueca.
    mancha(c, r * 0.97, 0.05, 6); rellenar(c, "#e9e4d3");
    mancha(c, r * 0.92, 0.05, 6.4); rellenar(c, radial(c, -r * 0.2, -r * 0.2, r * 0.1, r, [[0, "#fffdf4"], [1, "#e6dfc9"]]));
    for (let i = 0; i < 70; i++) { const t = azar(i + 1) * TAU, d = r * (0.55 + azar(i + 99) * 0.38); c.save(); c.translate(Math.cos(t) * d, Math.sin(t) * d); c.rotate(azar(i + 7) * TAU); elip(c, 0, 0, 3.2, 1.5, 0, "rgba(255,255,255,0.95)"); c.restore(); }
    for (let i = 0; i < 34; i++) { const t = azar(i + 200) * TAU, d = r * (0.6 + azar(i + 300) * 0.34); elip(c, Math.cos(t) * d, Math.sin(t) * d, 1.8, 1.1, t, i % 3 ? "#3a2a1a" : "#c9a15a"); }
    // Nori, grueso y algo desparejo.
    mancha(c, r * 0.58, 0.05, 11); rellenar(c, "#17231b");
    mancha(c, r * 0.52, 0.05, 12); rellenar(c, radial(c, 0, 0, 2, r * 0.55, [[0, "#223528"], [1, "#101a14"]]));
    // Relleno: salmón con vetas, pepino y aguacate.
    mancha(c, r * 0.46, 0.08, 13); rellenar(c, "#f5f0dc");
    c.save(); c.translate(-r * 0.1, -r * 0.05); mancha(c, r * 0.28, 0.1, 17); rellenar(c, radial(c, 0, 0, 2, r * 0.3, [[0, "#ff9b73"], [1, "#f06a48"]]));
    c.strokeStyle = "rgba(255,235,215,0.75)"; c.lineWidth = 1.6; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-r * 0.2, i * r * 0.08); c.quadraticCurveTo(0, i * r * 0.08 - 4, r * 0.2, i * r * 0.08 + 2); c.stroke(); }
    c.restore();
    c.save(); c.translate(r * 0.2, r * 0.14); mancha(c, r * 0.14, 0.12, 21); rellenar(c, "#7fc34a"); mancha(c, r * 0.09, 0.12, 22); rellenar(c, "#bfe58a"); c.restore();
    c.save(); c.translate(r * 0.17, -r * 0.2); mancha(c, r * 0.1, 0.15, 24); rellenar(c, "#a6d86a"); c.restore();
    c.restore();
  },
  hamburguesa(c, r, a) {
    c.save(); c.rotate(a);
    // Lo que asoma debajo del pan: lechuga rizada, queso y la carne.
    c.beginPath();
    for (let i = 0; i <= 72; i++) { const t = (i / 72) * TAU, k = 0.98 + 0.05 * Math.sin(t * 14 + 1) + 0.03 * Math.sin(t * 23); c.lineTo(Math.cos(t) * r * k, Math.sin(t) * r * k); }
    c.closePath(); rellenar(c, "#4fae3a");
    c.strokeStyle = "#2f7d27"; c.lineWidth = 2; c.stroke();
    mancha(c, r * 0.9, 0.04, 31); rellenar(c, "#5a2a14");
    for (let k = 0; k < 4; k++) { const t = k * 1.6 + 0.4; c.save(); c.rotate(t); c.fillStyle = "#ffc933"; c.beginPath(); c.moveTo(r * 0.5, -r * 0.46); c.lineTo(r * 0.9, -r * 0.46); c.lineTo(r * 0.9, r * 0.02); c.lineTo(r * 0.8, r * 0.1); c.lineTo(r * 0.66, -r * 0.1); c.closePath(); c.fill(); c.restore(); }
    // El pan de arriba: irregular, brilloso, con semillas de ajonjolí.
    mancha(c, r * 0.8, 0.045, 33); rellenar(c, "#b8651f");
    mancha(c, r * 0.76, 0.045, 33.5); rellenar(c, radial(c, -r * 0.25, -r * 0.3, r * 0.05, r * 0.85, [[0, "#f6b25a"], [0.6, "#dd8a32"], [1, "#b8651f"]]));
    elip(c, -r * 0.28, -r * 0.34, r * 0.28, r * 0.11, -0.7, "rgba(255,240,200,0.45)");
    for (let i = 0; i < 26; i++) { const t = azar(i + 5) * TAU, d = Math.sqrt(azar(i + 70)) * r * 0.6; c.save(); c.translate(Math.cos(t) * d, Math.sin(t) * d); c.rotate(azar(i + 9) * TAU); elip(c, 0, 0, 3.6, 1.8, 0, "#fff0c8"); elip(c, 0.6, 0.5, 3, 1.3, 0, "rgba(160,100,40,0.5)"); c.restore(); }
    c.restore();
  },
};
