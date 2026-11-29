/**
 * Las mascotas de Mi espacio (entrenador, 2026-11-29: "agrega a la tienda mascotas, Gato, Perro,
 * Perico, Tigre [...] que estén caminando o dormidos en algún lugar del lugar donde esté yo, si
 * estoy afuera que estén afuera, si estoy en casa que estén en casa").
 *
 * Andan donde está el habitante: pasean entre unos puntos de cada lugar, se sientan un rato y a
 * veces se echan a dormir (con sus "z"). El perico va volando de un punto a otro. La posición va
 * en cuadros del piso (i, j), como el habitante; quien dibuja convierte a pantalla.
 */

export type IdMascota = "gato" | "perro" | "perico" | "tigre";
export type LugarMascota = "pradera" | "casa" | "gimnasio";
export type AccionMascota = "camina" | "parada" | "sentada" | "duerme";

export const MASCOTAS: readonly { id: IdMascota; nombre: string }[] = [
  { id: "gato", nombre: "Gato" },
  { id: "perro", nombre: "Perro" },
  { id: "perico", nombre: "Perico" },
  { id: "tigre", nombre: "Tigre" },
];
export function esMascota(id: string): id is IdMascota { return MASCOTAS.some((m) => m.id === id); }

interface Punto { i: number; j: number }

/**
 * Por dónde andan en cada lugar. En la pradera, enfrente de la casa y el gimnasio (donde no los
 * atraviesan); en los cuartos, en el piso libre. Los de `CAMAS` son donde se echan a dormir.
 */
const PUNTOS: Record<LugarMascota, Punto[]> = {
  pradera: [{ i: 9, j: 9 }, { i: 10.6, j: 8.4 }, { i: 8.2, j: 10.6 }, { i: 11.2, j: 10.6 }, { i: 7.4, j: 8.2 }, { i: 8.6, j: 7.2 }, { i: 5.8, j: 9.6 }, { i: 10, j: 11.8 }],
  casa: [{ i: 1.6, j: 2.2 }, { i: 4.4, j: 2.3 }, { i: 4.5, j: 4.6 }, { i: 2.2, j: 4.3 }, { i: 3.2, j: 5.0 }, { i: 1.7, j: 3.4 }],
  gimnasio: [{ i: 1.6, j: 2.0 }, { i: 4.8, j: 1.8 }, { i: 4.7, j: 4.9 }, { i: 2.2, j: 3.0 }, { i: 1.9, j: 5.1 }, { i: 5.0, j: 3.4 }],
};
const CAMAS: Record<LugarMascota, Punto[]> = {
  pradera: [{ i: 8.7, j: 9.8 }, { i: 10.8, j: 7.6 }],
  casa: [{ i: 3.1, j: 4.4 }, { i: 1.5, j: 2.0 }],
  gimnasio: [{ i: 4.9, j: 5.0 }, { i: 1.5, j: 2.1 }],
};
/** Cuadros por segundo al caminar (o volar). */
const VELOCIDAD: Record<IdMascota, number> = { gato: 0.75, perro: 1.0, perico: 1.4, tigre: 0.65 };
/** El tamaño de cada una (el gato es 1). */
export const TAMANO: Record<IdMascota, number> = { gato: 0.85, perro: 1.0, perico: 0.75, tigre: 1.45 };

export interface Mascota {
  id: IdMascota;
  lugar: LugarMascota;
  i: number; j: number;
  /** De dónde salió y a dónde va (el perico vuela en arco entre ellos). */
  origen: Punto | null;
  destino: Punto | null;
  /** Lo que hará al llegar. */
  luego: Exclude<AccionMascota, "camina">;
  accion: AccionMascota;
  hasta: number;
  desde: number;
  mira: 1 | -1;
}

/** Las mascotas que andan contigo, repartidas por el lugar. */
export function nuevasMascotas(ids: readonly string[], lugar: LugarMascota, ahora: number, azar: () => number = Math.random): Mascota[] {
  const puntos = [...PUNTOS[lugar]].sort(() => azar() - 0.5);
  return ids.filter(esMascota).map((id, k) => {
    const p = puntos[k % puntos.length]!;
    // Unas empiezan dormidas, otras sentadas: que no arranquen todas a la vez.
    const accion: AccionMascota = azar() < 0.3 ? "duerme" : "sentada";
    return { id, lugar, i: p.i, j: p.j, origen: null, destino: null, luego: "parada", accion, hasta: ahora + 1 + azar() * (accion === "duerme" ? 8 : 3), desde: ahora, mira: azar() < 0.5 ? 1 : -1 };
  });
}

/**
 * Acariciar (entrenador, 2026-11-29: "a las mascotas de momento déjales la opción de acariciar"):
 * la mascota se detiene, se sienta (o se despierta) y le salen corazones un rato.
 */
const caricias = new Map<string, number>();
const SEGUNDOS_CARICIA = 2.6;
export function acariciar(id: string, ahora: number): void { caricias.set(id, ahora); }
export function laEstanAcariciando(id: string, ahora: number): boolean {
  const t0 = caricias.get(id);
  return t0 !== undefined && ahora - t0 < SEGUNDOS_CARICIA;
}

/** Un paso: si terminó lo que hacía, elige a dónde ir y qué hacer al llegar. */
export function avanzarMascota(m: Mascota, ahora: number, dt: number, aPantallaX: (i: number, j: number) => number, azar: () => number = Math.random): void {
  if (laEstanAcariciando(m.id, ahora)) {
    if (m.accion === "camina" || m.accion === "duerme") { m.accion = m.id === "perico" ? "parada" : "sentada"; m.desde = ahora; m.destino = null; }
    m.hasta = Math.max(m.hasta, ahora + 2);
    return;
  }
  if (m.accion !== "camina") {
    if (ahora < m.hasta) return;
    const dormir = azar() < 0.3;
    const lista = (dormir ? CAMAS : PUNTOS)[m.lugar].filter((p) => Math.hypot(p.i - m.i, p.j - m.j) > 0.4);
    const p = lista[Math.floor(azar() * lista.length)] ?? PUNTOS[m.lugar][0]!;
    m.origen = { i: m.i, j: m.j }; m.destino = p;
    m.luego = dormir ? "duerme" : azar() < 0.5 ? "sentada" : "parada";
    m.accion = "camina"; m.desde = ahora;
  }
  const d0 = m.destino;
  if (!d0) return;
  const di = d0.i - m.i, dj = d0.j - m.j, d = Math.hypot(di, dj);
  const paso = VELOCIDAD[m.id] * dt;
  const dx = aPantallaX(d0.i, d0.j) - aPantallaX(m.i, m.j);
  if (Math.abs(dx) > 0.5) m.mira = dx > 0 ? 1 : -1;
  if (d <= paso) {
    m.i = d0.i; m.j = d0.j; m.destino = null;
    m.accion = m.luego; m.desde = ahora;
    const [a, b] = m.luego === "duerme" ? [10, 20] : m.luego === "sentada" ? [3, 7] : [1, 3];
    m.hasta = ahora + a + azar() * (b - a);
  } else {
    m.i += (di / d) * paso; m.j += (dj / d) * paso;
  }
}

/** Qué tan alto va volando el perico (en tamaños), según lo que le falta del trayecto. */
export function alturaDeVuelo(m: Mascota): number {
  if (m.id !== "perico" || m.accion !== "camina" || !m.origen || !m.destino) return 0;
  const total = Math.hypot(m.destino.i - m.origen.i, m.destino.j - m.origen.j);
  if (total < 0.01) return 0;
  const hecho = 1 - Math.hypot(m.destino.i - m.i, m.destino.j - m.j) / total;
  return Math.sin(Math.max(0, Math.min(1, hecho)) * Math.PI) * Math.min(2.2, 0.8 + total * 0.4);
}

// ── Dibujo ──────────────────────────────────────────────────────────────────

interface Pelaje { cuerpo: string; sombra: string; panza: string; oreja: "punta" | "caida" | "redonda"; largo: number; pata: number; grueso: number; cola: "larga" | "arriba"; rayas: boolean; hocico: boolean; nariz: string }
const PELAJE: Record<Exclude<IdMascota, "perico">, Pelaje> = {
  gato: { cuerpo: "#8b919c", sombra: "#6c727d", panza: "#eef0f3", oreja: "punta", largo: 0.5, pata: 0.4, grueso: 0.9, cola: "larga", rayas: false, hocico: false, nariz: "#e98aa0" },
  perro: { cuerpo: "#c08a52", sombra: "#9a6a3a", panza: "#f3e2c8", oreja: "caida", largo: 0.55, pata: 0.45, grueso: 1.05, cola: "arriba", rayas: false, hocico: true, nariz: "#2a1d14" },
  tigre: { cuerpo: "#f08a24", sombra: "#c96a12", panza: "#fff4e2", oreja: "redonda", largo: 0.62, pata: 0.42, grueso: 1.1, cola: "larga", rayas: true, hocico: true, nariz: "#3a2418" },
};

/** Dibuja una mascota con los pies en (x, y). `u` es la medida del habitante del lugar. */
export function pintarMascota(c: CanvasRenderingContext2D, x: number, y: number, u0: number, m: Pick<Mascota, "id" | "accion" | "mira" | "desde">, t: number, vuelo = 0): void {
  const u = u0 * TAMANO[m.id];
  c.save();
  c.translate(x, y);
  // Sombra en el piso (más chica si va volando).
  c.fillStyle = "rgba(20, 30, 15, 0.25)";
  const sx = m.id === "perico" ? 0.25 : 0.62;
  c.beginPath(); c.ellipse(0, 0, u * sx / (1 + vuelo * 0.3), u * 0.13 / (1 + vuelo * 0.3), 0, 0, Math.PI * 2); c.fill();
  c.translate(0, -vuelo * u);
  c.scale(m.mira, 1);
  c.lineCap = "round"; c.lineJoin = "round";
  if (m.id === "perico") perico(c, u, m, t, vuelo > 0.05);
  else if (m.accion === "duerme") echado(c, u, PELAJE[m.id], t);
  else if (m.accion === "sentada") sentado(c, u, PELAJE[m.id], t, m.id === "perro");
  else parado(c, u, PELAJE[m.id], m, t);
  c.restore();
  if (m.accion === "duerme") zetas(c, x + m.mira * u * 0.25, y - u * (m.id === "perico" ? 1.1 : 0.75), u, t);
  const t0 = caricias.get(m.id);
  if (t0 !== undefined && t - t0 < SEGUNDOS_CARICIA) corazones(c, x, y - u * (m.id === "perico" ? 1.1 : 1.0) - vuelo * u, u, t - t0);
}

/** Corazones que suben al acariciarla. */
function corazones(c: CanvasRenderingContext2D, x: number, y: number, u0: number, dt: number): void {
  const u = Math.max(u0, 34);
  c.save();
  for (let k = 0; k < 3; k++) {
    const f = (dt - k * 0.35) / 1.6;
    if (f < 0 || f > 1) continue;
    const hx = x + (k - 1) * u * 0.4 + Math.sin(f * 6 + k) * u * 0.1, hy = y - 22 - f * u * 1.2, r = u * (0.16 + f * 0.06);
    c.globalAlpha = Math.sin(f * Math.PI);
    c.fillStyle = "#ff4d7d";
    c.beginPath();
    c.moveTo(hx, hy + r * 0.9);
    c.bezierCurveTo(hx - r * 1.4, hy - r * 0.2, hx - r * 0.6, hy - r * 1.3, hx, hy - r * 0.45);
    c.bezierCurveTo(hx + r * 0.6, hy - r * 1.3, hx + r * 1.4, hy - r * 0.2, hx, hy + r * 0.9);
    c.fill();
  }
  c.restore();
}

function zetas(c: CanvasRenderingContext2D, x: number, y: number, u: number, t: number): void {
  c.save();
  c.textAlign = "center"; c.textBaseline = "middle";
  for (let k = 0; k < 2; k++) {
    const f = ((t * 0.5 + k * 0.5) % 1);
    c.globalAlpha = Math.sin(f * Math.PI) * 0.9;
    c.font = `900 ${Math.max(7, u * (0.28 + f * 0.18))}px system-ui, sans-serif`;
    c.fillStyle = "#ffffff"; c.strokeStyle = "rgba(30, 30, 60, 0.6)"; c.lineWidth = Math.max(1, u * 0.04);
    c.strokeText("z", x + f * u * 0.35, y - f * u * 0.7); c.fillText("z", x + f * u * 0.35, y - f * u * 0.7);
  }
  c.restore();
}

function ojo(c: CanvasRenderingContext2D, x: number, y: number, u: number, cerrado: boolean): void {
  if (cerrado) {
    c.strokeStyle = "#2a1d14"; c.lineWidth = Math.max(1, u * 0.035);
    c.beginPath(); c.arc(x, y - u * 0.01, u * 0.045, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    return;
  }
  c.fillStyle = "#1c1410"; c.beginPath(); c.arc(x, y, u * 0.05, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x + u * 0.017, y - u * 0.018, u * 0.017, 0, Math.PI * 2); c.fill();
}

/** La cabeza mirando a la derecha, centrada en (hx, hy). */
function cabeza(c: CanvasRenderingContext2D, u: number, e: Pelaje, hx: number, hy: number, dormido: boolean, t: number): void {
  const r = u * 0.24 * (e.rayas ? 1.1 : 1);
  // Orejas (las de punta y redondas atrás de la cabeza; las caídas, encima).
  c.fillStyle = e.cuerpo;
  if (e.oreja === "punta") for (const s of [-0.55, 0.35]) { c.beginPath(); c.moveTo(hx + r * (s - 0.25), hy - r * 0.6); c.lineTo(hx + r * (s + 0.05), hy - r * 1.45); c.lineTo(hx + r * (s + 0.5), hy - r * 0.55); c.fill(); }
  if (e.oreja === "redonda") for (const s of [-0.5, 0.4]) { c.beginPath(); c.arc(hx + r * s, hy - r * 0.85, r * 0.32, 0, Math.PI * 2); c.fill(); c.fillStyle = e.sombra; c.beginPath(); c.arc(hx + r * s, hy - r * 0.85, r * 0.16, 0, Math.PI * 2); c.fill(); c.fillStyle = e.cuerpo; }
  c.beginPath(); c.arc(hx, hy, r, 0, Math.PI * 2); c.fill();
  if (e.hocico) { c.fillStyle = e.panza; c.beginPath(); c.ellipse(hx + r * 0.75, hy + r * 0.25, r * 0.5, r * 0.38, 0, 0, Math.PI * 2); c.fill(); }
  else { c.fillStyle = e.panza; c.beginPath(); c.ellipse(hx + r * 0.45, hy + r * 0.45, r * 0.42, r * 0.3, 0, 0, Math.PI * 2); c.fill(); }
  if (e.rayas) {
    c.strokeStyle = "#2a1a10"; c.lineWidth = Math.max(1, u * 0.04);
    for (const s of [-0.35, 0, 0.3]) { c.beginPath(); c.moveTo(hx + r * s, hy - r * 0.95); c.lineTo(hx + r * (s + 0.05), hy - r * 0.55); c.stroke(); }
  }
  if (e.oreja === "caida") { c.fillStyle = e.sombra; c.beginPath(); c.ellipse(hx - r * 0.35, hy - r * 0.05, r * 0.28, r * 0.62, 0.35, 0, Math.PI * 2); c.fill(); }
  ojo(c, hx + r * 0.38, hy - r * 0.18, u, dormido);
  c.fillStyle = e.nariz; c.beginPath(); c.ellipse(hx + r * (e.hocico ? 1.18 : 0.92), hy + r * (e.hocico ? 0.08 : 0.2), r * 0.13, r * 0.1, 0, 0, Math.PI * 2); c.fill();
  // Bigotes del gato.
  if (!e.hocico) {
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = Math.max(0.6, u * 0.015);
    for (const s of [-0.08, 0.08]) { c.beginPath(); c.moveTo(hx + r * 0.85, hy + r * 0.3); c.lineTo(hx + r * 1.45, hy + r * (0.3 + s * 3) + Math.sin(t * 2) * u * 0.005); c.stroke(); }
  }
}

function rayas(c: CanvasRenderingContext2D, u: number, cx: number, cy: number, L: number, h: number): void {
  c.strokeStyle = "#2a1a10"; c.lineWidth = Math.max(1, u * 0.055);
  for (let k = -2; k <= 2; k++) { const x = cx + k * L * 0.32; c.beginPath(); c.moveTo(x + u * 0.04, cy - h * 0.95); c.quadraticCurveTo(x - u * 0.04, cy - h * 0.2, x + u * 0.02, cy + h * 0.15); c.stroke(); }
}

function parado(c: CanvasRenderingContext2D, u: number, e: Pelaje, m: Pick<Mascota, "accion" | "desde">, t: number): void {
  const camina = m.accion === "camina";
  const fase = (t - m.desde) * 9;
  const L = e.largo * u, A = e.pata * u, g = u * 0.22 * e.grueso;
  const rebote = camina ? Math.abs(Math.sin(fase)) * 0.035 * u : Math.sin(t * 2.2) * 0.008 * u;
  const cy = -A - g * 0.6 - rebote;
  const pierna = (x: number, desfase: number, color: string) => {
    const dx = camina ? Math.sin(fase + desfase) * 0.13 * u : 0;
    c.strokeStyle = color; c.lineWidth = u * 0.13 * e.grueso;
    c.beginPath(); c.moveTo(x, cy + g * 0.2); c.lineTo(x + dx, -u * 0.05); c.stroke();
  };
  // Las de atrás (del lado lejano), más oscuras.
  pierna(L * 0.62, Math.PI, e.sombra); pierna(-L * 0.55, 0, e.sombra);
  // Cola.
  c.strokeStyle = e.cuerpo; c.lineWidth = u * (e.cola === "larga" ? 0.09 : 0.1) * e.grueso;
  const mueve = e.cola === "arriba" ? Math.sin(t * 12) * 0.12 * u : Math.sin(t * 2.5) * 0.08 * u;
  c.beginPath(); c.moveTo(-L * 0.9, cy - g * 0.2);
  if (e.cola === "larga") c.quadraticCurveTo(-L * 1.5, cy + mueve, -L * 1.45, cy - g * 2.1 + mueve);
  else c.quadraticCurveTo(-L * 1.25, cy - g * 0.8, -L * 1.15 + mueve, cy - g * 2);
  c.stroke();
  if (e.rayas) { c.strokeStyle = "#2a1a10"; c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(-L * 1.47, cy - g * 1.7 + mueve); c.lineTo(-L * 1.45, cy - g * 2.1 + mueve); c.stroke(); }
  // Cuerpo.
  c.fillStyle = e.cuerpo; c.beginPath(); c.ellipse(0, cy, L, g, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = e.panza; c.beginPath(); c.ellipse(L * 0.1, cy + g * 0.45, L * 0.6, g * 0.45, 0, 0, Math.PI * 2); c.fill();
  if (e.rayas) rayas(c, u, -L * 0.05, cy, L, g);
  // Las de adelante (del lado cercano).
  pierna(L * 0.5, 0, e.cuerpo); pierna(-L * 0.65, Math.PI, e.cuerpo);
  cabeza(c, u, e, L * 0.95, cy - g * 1.25, false, t);
}

function sentado(c: CanvasRenderingContext2D, u: number, e: Pelaje, t: number, jadea: boolean): void {
  const L = e.largo * u, g = u * 0.22 * e.grueso;
  // Cola en el piso, por detrás.
  c.strokeStyle = e.cuerpo; c.lineWidth = u * 0.09 * e.grueso;
  const mueve = Math.sin(t * (jadea ? 10 : 2)) * 0.06 * u;
  c.beginPath(); c.moveTo(-L * 0.45, -g * 0.5); c.quadraticCurveTo(-L * 1.1, -u * 0.02, -L * 1.2 + mueve, -g * 0.8); c.stroke();
  // Anca y pecho, inclinado hacia arriba.
  c.fillStyle = e.sombra; c.beginPath(); c.ellipse(-L * 0.25, -g * 1.05, g * 1.25, g * 1.0, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = e.cuerpo; c.beginPath(); c.ellipse(L * 0.05, -g * 1.9, g * 0.95, g * 1.55, 0.35, 0, Math.PI * 2); c.fill();
  c.fillStyle = e.panza; c.beginPath(); c.ellipse(L * 0.3, -g * 1.8, g * 0.45, g * 1.0, 0.3, 0, Math.PI * 2); c.fill();
  if (e.rayas) rayas(c, u, -L * 0.1, -g * 1.6, L * 0.6, g * 1.2);
  // Patas de adelante, rectas.
  c.strokeStyle = e.cuerpo; c.lineWidth = u * 0.13 * e.grueso;
  for (const dx of [0.28, 0.48]) { c.beginPath(); c.moveTo(L * dx, -g * 1.6); c.lineTo(L * dx, -u * 0.05); c.stroke(); }
  cabeza(c, u, e, L * 0.45, -g * 3.4 + Math.sin(t * 1.5) * u * 0.01, false, t);
  if (jadea) { c.fillStyle = "#e8607a"; c.beginPath(); c.ellipse(L * 0.45 + u * 0.3, -g * 3.4 + u * 0.15 + Math.abs(Math.sin(t * 6)) * u * 0.02, u * 0.04, u * 0.07, 0, 0, Math.PI * 2); c.fill(); }
}

function echado(c: CanvasRenderingContext2D, u: number, e: Pelaje, t: number): void {
  const L = e.largo * u, g = u * 0.22 * e.grueso;
  const respira = 1 + Math.sin(t * 1.6) * 0.04;
  // Cuerpo hecho bolita, con la cola alrededor.
  c.fillStyle = e.cuerpo; c.beginPath(); c.ellipse(0, -g * 0.95 * respira, L * 0.85, g * 1.0 * respira, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = e.sombra; c.beginPath(); c.ellipse(-L * 0.25, -g * 0.85, L * 0.45, g * 0.75, 0, 0, Math.PI * 2); c.fill();
  if (e.rayas) rayas(c, u, -L * 0.1, -g * 0.9, L * 0.7, g * 0.9);
  c.strokeStyle = e.cuerpo; c.lineWidth = u * 0.1 * e.grueso;
  c.beginPath(); c.moveTo(-L * 0.75, -g * 0.5); c.quadraticCurveTo(-L * 0.2, u * 0.03, L * 0.5, -g * 0.15); c.stroke();
  // La cabeza recostada al frente.
  c.save(); c.translate(L * 0.7, -g * 0.85); c.rotate(0.25);
  cabeza(c, u, e, 0, 0, true, t);
  c.restore();
}

function perico(c: CanvasRenderingContext2D, u: number, m: Pick<Mascota, "accion" | "desde">, t: number, volando: boolean): void {
  const verde = "#3fbf4a", verdeOsc = "#2a8f36", amarillo = "#ffd84a";
  const dormido = m.accion === "duerme";
  const brinco = m.accion === "camina" && !volando ? Math.abs(Math.sin((t - m.desde) * 10)) * 0.12 * u : 0;
  c.translate(0, -brinco);
  // Cola larga hacia atrás y abajo.
  c.fillStyle = "#2a6fd1"; c.beginPath(); c.moveTo(-u * 0.12, -u * 0.35); c.lineTo(-u * 0.55, -u * 0.02); c.lineTo(-u * 0.48, u * 0.04); c.lineTo(-u * 0.02, -u * 0.25); c.fill();
  // Patitas.
  if (!volando) { c.strokeStyle = "#e0a060"; c.lineWidth = Math.max(1, u * 0.04); for (const dx of [-0.03, 0.06]) { c.beginPath(); c.moveTo(u * dx, -u * 0.2); c.lineTo(u * dx, -u * 0.02); c.stroke(); } }
  // Cuerpo.
  c.fillStyle = verde; c.beginPath(); c.ellipse(0, -u * 0.45, u * 0.2, u * 0.3, -0.25, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#8ee07a"; c.beginPath(); c.ellipse(u * 0.07, -u * 0.4, u * 0.1, u * 0.2, -0.25, 0, Math.PI * 2); c.fill();
  // Ala: plegada, o batiendo al volar.
  const aleteo = volando ? Math.sin(t * 22) * 0.9 : 0;
  c.fillStyle = verdeOsc; c.save(); c.translate(-u * 0.03, -u * 0.55); c.rotate(-0.4 - aleteo);
  c.beginPath(); c.ellipse(-u * 0.1, u * 0.08, u * 0.1, volando ? u * 0.3 : u * 0.22, 0.2, 0, Math.PI * 2); c.fill(); c.restore();
  // Cabeza (agachada si duerme).
  const hx = u * 0.1, hy = dormido ? -u * 0.68 : -u * 0.82;
  c.fillStyle = amarillo; c.beginPath(); c.arc(hx, hy, u * 0.16, 0, Math.PI * 2); c.fill();
  c.fillStyle = verde; c.beginPath(); c.arc(hx - u * 0.04, hy - u * 0.05, u * 0.14, Math.PI * 0.95, Math.PI * 1.9); c.fill();
  c.fillStyle = "#ff6b4a"; c.beginPath(); c.arc(hx + u * 0.07, hy + u * 0.06, u * 0.04, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#f0c890"; c.beginPath(); c.moveTo(hx + u * 0.13, hy - u * 0.03); c.quadraticCurveTo(hx + u * 0.27, hy + u * 0.02, hx + u * 0.15, hy + u * 0.1); c.closePath(); c.fill();
  ojo(c, hx + u * 0.04, hy - u * 0.03, u * 0.8, dormido);
}
