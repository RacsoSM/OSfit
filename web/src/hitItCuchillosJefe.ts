/**
 * Los cuchillos de los jefes de Hit It (entrenador, 2026-12-10: "más creativos, mangos más
 * refinados, distintas formas de filo"). Cada uno se arma con una forma de hoja (13), un adorno
 * sobre la hoja (6), una guarda (5), un mango (6) y un pomo (8), con los colores de su jefe. Todo
 * son trazos planos con la punta en (0, 0) y el mango hacia la derecha; `clip` recorta una forma
 * con otra (para el sombreado y los adornos de la hoja).
 */
export interface Forma { d: string; f: string; eo?: boolean; clip?: string }

const caja = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}z`;
const redond = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const circ = (cx: number, cy: number, r: number): string => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** Mezcla un color "#rrggbb" con negro (`f` < 1) o con blanco (`f` > 1). */
function tono(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number): string => Math.max(0, Math.min(255, Math.round(f <= 1 ? v * f : v + (255 - v) * (f - 1)))).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

export type TipoHoja = "daga" | "ancha" | "kunai" | "recta" | "curva" | "sierra" | "aguja" | "ondulada" | "hoja" | "tanto" | "cleaver" | "falcata" | "romboidal";
export type Adorno = "ninguno" | "canal" | "puntos" | "rayas" | "zigzag" | "ondas";
export type TipoGuarda = "cruz" | "lunas" | "alas" | "gancho" | "bulbos";
export type TipoMango = "cuero" | "ergo" | "barril" | "hueso" | "facetado" | "espiral";
export type TipoPomo = "bola" | "gema" | "anillo" | "borla" | "flama" | "hoja" | "calavera" | "disco";

const HOJAS: Record<TipoHoja, { d: string; largo: number }> = {
  daga: { d: "M0 0Q6 -4.6 14 -4.8L27 -4.4V4.4L14 4.8Q6 3.8 0 0Z", largo: 27 },
  ancha: { d: "M0 1.5Q2 -3 10 -6.5H28V5.5H10Q3 4.5 0 1.5Z", largo: 28 },
  kunai: { d: "M0 0Q7 -8 18 -4.5L24 -1.4V1.4L18 4.5Q7 8 0 0Z", largo: 24 },
  recta: { d: "M0 0L10 -4.4L27 -3.8V3.8L10 4.4Z", largo: 27 },
  curva: { d: "M0 0Q8 -6.5 27 -6.4V4.6Q12 4.8 5 3Q0 1.8 0 0Z", largo: 27 },
  sierra: { d: "M0 0L7 -4.6L10 -3.2L13 -4.8L16 -3.4L19 -5L22 -3.6L27 -4V4.2L8 4.4Z", largo: 27 },
  aguja: { d: "M0 0L14 -2.8L28 -2.4V2.4L14 2.8Z", largo: 28 },
  ondulada: { d: "M0 0Q4 -3 7 -2.2Q10 -5 14 -3.4Q17 -6 21 -4.2Q24 -5 27 -4V4Q24 5 21 3.6Q18 6 14 3.8Q11 5.6 8 3Q4 3.6 0 0Z", largo: 27 },
  hoja: { d: "M0 0Q8 -7 18 -5.6Q25 -4.6 28 -1.2V1.2Q25 4.6 18 5.6Q8 7 0 0Z", largo: 28 },
  tanto: { d: "M0 0L7 -4.4H27V4.4H5Z", largo: 27 },
  cleaver: { d: "M0 -1.8Q-0.6 0 0 1.8L3 6.8H28V-6.8H3Z", largo: 28 },
  falcata: { d: "M0 0Q3 -6.2 14 -7Q22 -7.2 28 -5V3.6Q20 2 14 3.2Q6 3.4 0 0Z", largo: 28 },
  romboidal: { d: "M0 0L12 -5.6L28 -2.6V2.6L12 5.6Z", largo: 28 },
};

function adorno(tipo: Adorno, color: string, largo: number, hoja: string): Forma[] {
  if (tipo === "ninguno") return [];
  if (tipo === "canal") return [{ d: caja(5, -0.9, largo - 8, 1.8), f: color, clip: hoja }];
  if (tipo === "puntos") return [{ d: [[9, -2.2], [14, 1.6], [18, -2.4], [22.5, 1.4], [13, -0.4], [24, -1.2]].map(([x, y]) => circ(x!, y!, 1.15)).join(""), f: color, clip: hoja }];
  if (tipo === "rayas") return [{ d: Array.from({ length: 4 }, (_, i) => `M${9 + i * 4.4} -9l1.7 0 -2.6 18 -1.7 0z`).join(""), f: color, clip: hoja }];
  if (tipo === "zigzag") return [{ d: `M6 -0.4L10 -2.8L14 0.4L18 -2.8L22 0.4L26 -2.8V-1.4L22 1.8L18 -1.4L14 1.8L10 -1.4L6 1Z`, f: color, clip: hoja }];
  return [{ d: `M5 0.2Q8.5 -2.6 12 0.2Q15.5 3 19 0.2Q22.5 -2.6 26 0.2V1.6Q22.5 -1.2 19 1.6Q15.5 4.4 12 1.6Q8.5 -1.2 5 1.6Z`, f: color, clip: hoja }];
}

function guarda(tipo: TipoGuarda, c: string, g: number): Forma[] {
  if (tipo === "cruz") return [{ d: redond(g - 1.6, -6.4, 3.4, 12.8, 1.5), f: c }, { d: caja(g - 0.6, -6.4, 0.9, 12.8), f: tono(c, 1.35) }];
  if (tipo === "lunas") return [{ d: `M${g} -1.6L${g - 3} -7.6Q${g + 0.8} -6.6 ${g + 2} -1.6V1.6Q${g + 0.8} 6.6 ${g - 3} 7.6L${g} 1.6Z`, f: c }, { d: circ(g + 0.6, 0, 1.2), f: tono(c, 1.5) }];
  if (tipo === "alas") return [{ d: `M${g - 1.4} -1.8L${g + 0.8} -8L${g + 2.8} -5.8L${g + 1.8} -1.8V1.8L${g + 2.8} 5.8L${g + 0.8} 8L${g - 1.4} 1.8Z`, f: c }];
  if (tipo === "gancho") return [{ d: redond(g - 1.4, -5.4, 3.2, 10.8, 1.4), f: c }, { d: `M${g - 1.4} 5L${g - 1.4} 7.6Q${g - 4} 9.2 ${g - 7.4} 8.2Q${g - 4} 6.6 ${g - 1.4} 5Z`, f: c }];
  return [{ d: redond(g - 1.2, -5, 2.8, 10, 1.2), f: c }, { d: circ(g + 0.2, -5.6, 2.4) + circ(g + 0.2, 5.6, 2.4), f: tono(c, 1.25) }];
}

function mango(tipo: TipoMango, c: string, a: string, h: number): Forma[] {
  const claro = tono(c, 1.3), oscuro = tono(c, 0.72);
  const luz = (d: string): Forma => ({ d: caja(h, -5, 16, 2.2), f: claro, clip: d });
  const sombra = (d: string): Forma => ({ d: caja(h, 1.6, 16, 5), f: oscuro, clip: d });
  if (tipo === "cuero") {
    const d = redond(h, -3.8, 15, 7.6, 3);
    return [{ d, f: c }, luz(d), sombra(d), { d: Array.from({ length: 5 }, (_, i) => `M${h + 1.6 + i * 2.7} -3.8l1.3 0 -1.5 7.6 -1.3 0z`).join(""), f: a, clip: d }];
  }
  if (tipo === "ergo") {
    const d = `M${h} -3.4Q${h + 4} -4.8 ${h + 8} -3.4Q${h + 12} -2.2 ${h + 15} -4.4V4.4Q${h + 12} 2.2 ${h + 8} 3.4Q${h + 4} 4.8 ${h} 3.4Z`;
    return [{ d, f: c }, luz(d), sombra(d), { d: circ(h + 3.6, 4.6, 1.3) + circ(h + 7.6, 4.1, 1.3) + circ(h + 11.6, 3.2, 1.3), f: tono(c, 0.45), clip: d }, { d: caja(h + 1, -0.4, 13, 0.8), f: a, clip: d }];
  }
  if (tipo === "barril") {
    const d = `M${h} -2.8Q${h + 7.5} -6.6 ${h + 15} -2.8V2.8Q${h + 7.5} 6.6 ${h} 2.8Z`;
    return [{ d, f: c }, luz(d), sombra(d), { d: caja(h, -6, 1.8, 12) + caja(h + 13.2, -6, 1.8, 12) + caja(h + 6.6, -6, 1.8, 12), f: a, clip: d }];
  }
  if (tipo === "hueso") {
    const d = redond(h + 1.6, -2, 11.8, 4, 1.6) + circ(h + 2.2, -2.7, 2.2) + circ(h + 2.2, 2.7, 2.2) + circ(h + 12.8, -2.7, 2.2) + circ(h + 12.8, 2.7, 2.2);
    return [{ d, f: c }, { d: caja(h, -6, 16, 2.4), f: claro, clip: d }, { d: caja(h + 4, -0.5, 7.6, 1), f: a }];
  }
  if (tipo === "facetado") {
    const d = `M${h} 0L${h + 2.5} -4H${h + 12.5}L${h + 15} 0L${h + 12.5} 4H${h + 2.5}Z`;
    return [{ d, f: c }, luz(d), sombra(d), { d: caja(h + 2.5, -0.5, 10, 1), f: a }, { d: `M${h + 7.5} -4V4`, f: a }];
  }
  const d = redond(h, -3.6, 15, 7.2, 2.4);
  return [{ d, f: c }, luz(d), { d: Array.from({ length: 8 }, (_, i) => `M${h + 0.6 + i * 2} -3.6l1 0 -1.3 7.2 -1 0z`).join(""), f: a, clip: d }, sombra(d)];
}

function pomo(tipo: TipoPomo, c: string, p: number): Forma[] {
  if (tipo === "bola") return [{ d: circ(p + 1.2, 0, 2.7), f: c }, { d: circ(p + 0.4, -0.9, 0.9), f: tono(c, 1.6) }];
  if (tipo === "gema") return [{ d: `M${p + 5} 0L${p + 1.5} -3.4L${p - 1.6} 0L${p + 1.5} 3.4Z`, f: c }, { d: `M${p + 1.5} -3.4L${p + 3.2} -1.4L${p + 1.5} 0L${p - 0.3} -1.4Z`, f: tono(c, 1.6) }];
  if (tipo === "anillo") return [{ d: circ(p + 2.4, 0, 3.8) + circ(p + 2.4, 0, 2), f: c, eo: true }];
  if (tipo === "borla") return [{ d: `M${p - 0.6} -1.4L${p + 6.8} -3.4L${p + 4.6} 0L${p + 6.8} 3.4L${p - 0.6} 1.4Z`, f: c }, { d: circ(p, 0, 1.4), f: tono(c, 0.7) }];
  if (tipo === "flama") return [{ d: `M${p - 0.4} 0Q${p + 1.8} -4.4 ${p + 7.6} 0Q${p + 1.8} 4.4 ${p - 0.4} 0Z`, f: c }, { d: `M${p + 1} 0Q${p + 2.6} -2 ${p + 5} 0Q${p + 2.6} 2 ${p + 1} 0Z`, f: tono(c, 1.6) }];
  if (tipo === "hoja") return [{ d: `M${p - 0.4} 0Q${p + 2.8} -4.6 ${p + 7.6} 0Q${p + 2.8} 4.6 ${p - 0.4} 0Z`, f: c }, { d: caja(p + 0.6, -0.3, 6, 0.6), f: tono(c, 0.6) }];
  if (tipo === "calavera") return [{ d: circ(p + 1.8, 0, 3.2), f: c }, { d: circ(p + 0.8, -1.1, 0.8) + circ(p + 0.8, 1.1, 0.8), f: "#222222" }];
  return [{ d: circ(p + 2.4, 0, 3.6) + circ(p + 2.4, 0, 1.3), f: c, eo: true }];
}

export interface Receta { hoja: TipoHoja; hc: string; adorno: Adorno; ac: string; guarda: TipoGuarda; gc: string; mango: TipoMango; mc: string; mac: string; pomo: TipoPomo; pc: string }

export function armarCuchillo(r: Receta): readonly Forma[] {
  const h = HOJAS[r.hoja];
  const x0 = h.largo;
  const formas: Forma[] = [
    { d: h.d, f: r.hc },
    // Sombra en la mitad de abajo y filo claro arriba.
    { d: caja(0, 0.5, x0 + 1, 8), f: tono(r.hc, 0.78), clip: h.d },
    { d: caja(0, -8, x0 + 1, 2.4), f: tono(r.hc, 1.3), clip: h.d },
    ...adorno(r.adorno, r.ac, x0, h.d),
    ...guarda(r.guarda, r.gc, x0 + 0.6),
    ...mango(r.mango, r.mc, r.mac, x0 + 3),
    ...pomo(r.pomo, r.pc, x0 + 18),
  ];
  return formas;
}

const R = (hoja: TipoHoja, hc: string, adorno: Adorno, ac: string, guarda: TipoGuarda, gc: string, mango: TipoMango, mc: string, mac: string, pomo: TipoPomo, pc: string): Receta => ({ hoja, hc, adorno, ac, guarda, gc, mango, mc, mac, pomo, pc });

/** La receta de cada jefe (los 5 cuchillos de jefe hechos a mano, en `hitItCuchillos.ts`, no van aquí). */
export const RECETAS_JEFE: Readonly<Record<string, Receta>> = {
  manzana: R("hoja", "#9be585", "canal", "#e8284f", "cruz", "#7a3b12", "ergo", "#e8284f", "#a11a38", "hoja", "#2ee6a8"),
  sandia: R("ancha", "#e8f5e1", "puntos", "#1a0f3d", "bulbos", "#1f9d55", "barril", "#ff4d6d", "#1f9d55", "bola", "#1a0f3d"),
  pizza: R("cleaver", "#f4e3c0", "puntos", "#d62828", "cruz", "#ffd166", "cuero", "#d62828", "#ffd166", "disco", "#ffd166"),
  galleta: R("tanto", "#f1d7ae", "puntos", "#4a2c18", "lunas", "#7a4a22", "hueso", "#4a2c18", "#e2a860", "bola", "#e2a860"),
  huevo: R("aguja", "#ffffff", "canal", "#ffb703", "alas", "#ffd166", "espiral", "#fff3c4", "#ffb703", "gema", "#ffb703"),
  reloj: R("romboidal", "#f4f7fb", "rayas", "#2a2f3a", "cruz", "#ffd166", "facetado", "#2a2f3a", "#ffd166", "anillo", "#ff3d7f"),
  ojo: R("falcata", "#f4f7fb", "canal", "#ff7a8a", "gancho", "#2e6bff", "ergo", "#7a1030", "#ff7a8a", "gema", "#2e6bff"),
  naranja: R("curva", "#ffd37a", "rayas", "#ff8a00", "lunas", "#ff8a00", "barril", "#e86a00", "#ffd37a", "bola", "#fff1c9"),
  dona: R("ondulada", "#ffd0e2", "puntos", "#5ee6ff", "bulbos", "#d9953f", "espiral", "#ff7fb0", "#ffffff", "borla", "#5ee6ff"),
  balon: R("cleaver", "#f6c9a0", "zigzag", "#2a1208", "cruz", "#2a1208", "cuero", "#e8651a", "#2a1208", "bola", "#2a1208"),
  queso: R("sierra", "#fff0a8", "puntos", "#e8aa1f", "alas", "#e0a526", "hueso", "#e8aa1f", "#fff0a8", "bola", "#ffd34d"),
  tomate: R("daga", "#ffd1d1", "canal", "#d62828", "alas", "#2ee6a8", "ergo", "#d62828", "#2ee6a8", "hoja", "#1f7a56"),
  limon: R("kunai", "#fff6a8", "rayas", "#c9b400", "cruz", "#c9b400", "facetado", "#f2e14a", "#2ee6a8", "anillo", "#2ee6a8"),
  pomelo: R("ancha", "#ffc2c9", "rayas", "#d94a5c", "lunas", "#d94a5c", "barril", "#ff7a8a", "#ffffff", "bola", "#ffffff"),
  futbol: R("tanto", "#ffffff", "puntos", "#1c2230", "cruz", "#1c2230", "cuero", "#2f7dff", "#ffffff", "disco", "#1c2230"),
  vinilo: R("aguja", "#8a90a8", "canal", "#ff3d7f", "bulbos", "#ff3d7f", "espiral", "#14151c", "#ff3d7f", "disco", "#ff3d7f"),
  sol: R("ondulada", "#ffe066", "canal", "#ff9f1c", "alas", "#ff9f1c", "ergo", "#ffc233", "#ff9f1c", "flama", "#fff3c4"),
  tenis: R("sierra", "#e8f56a", "zigzag", "#b6d82a", "cruz", "#ffffff", "cuero", "#b6d82a", "#ffffff", "bola", "#ffffff"),
  moneda: R("romboidal", "#ffe9a0", "puntos", "#b8860b", "lunas", "#b8860b", "barril", "#ffd166", "#b8860b", "disco", "#ffd166"),
  sushi: R("falcata", "#e9f1ea", "canal", "#1a2a22", "gancho", "#1a2a22", "facetado", "#2a3d33", "#ff8a6a", "bola", "#ff8a6a"),
  pastel: R("hoja", "#ffe1ee", "puntos", "#ff7fb0", "bulbos", "#ff7fb0", "espiral", "#7a3b12", "#ffe1ee", "gema", "#ff3a5a"),
  escudo: R("romboidal", "#c9d3de", "canal", "#3a6ea8", "lunas", "#3a6ea8", "cuero", "#2e4a78", "#ffd166", "gema", "#ffd166"),
  luna: R("curva", "#f3f1e0", "puntos", "#d6d3b8", "lunas", "#7a7f99", "ergo", "#2a2f4a", "#f3f1e0", "disco", "#d6d3b8"),
  bola8: R("aguja", "#dfe3ea", "canal", "#14151c", "cruz", "#14151c", "barril", "#14151c", "#ffffff", "bola", "#ffffff"),
  tierra: R("hoja", "#bfe9ff", "puntos", "#2fa876", "alas", "#2fa876", "hueso", "#2e6bff", "#7cf29a", "anillo", "#7cf29a"),
  ruleta: R("ondulada", "#ffd0d0", "rayas", "#c21f2b", "bulbos", "#14151c", "facetado", "#c21f2b", "#14151c", "gema", "#ffd166"),
  radar: R("tanto", "#b9ffcf", "canal", "#1f5f3a", "cruz", "#1f5f3a", "ergo", "#0f2a1a", "#5dff8a", "gema", "#5dff8a"),
  golf: R("aguja", "#ffffff", "puntos", "#e3e8ee", "gancho", "#2fa876", "espiral", "#1d6b4b", "#ffffff", "bola", "#ffffff"),
  espejos: R("romboidal", "#e6ebff", "zigzag", "#8d5cf0", "alas", "#8d5cf0", "facetado", "#35d0ff", "#ffffff", "gema", "#ffffff"),
  boton: R("cleaver", "#d8e3f0", "puntos", "#2f7dff", "bulbos", "#5ee6ff", "cuero", "#2f7dff", "#ffd166", "disco", "#ffd166"),
  engranaje: R("sierra", "#cfd6de", "puntos", "#555d6e", "alas", "#555d6e", "barril", "#3a4150", "#ffb03a", "disco", "#ffb03a"),
  neumatico: R("tanto", "#aab2bd", "rayas", "#2a2f3a", "cruz", "#14151c", "espiral", "#2a2f3a", "#ffd166", "anillo", "#ffd166"),
  playa: R("falcata", "#fff3c4", "rayas", "#ff3d7f", "lunas", "#ff3d7f", "ergo", "#35d0ff", "#ffd166", "borla", "#ffd166"),
  piruleta: R("hoja", "#ffd0e8", "rayas", "#ff3d7f", "bulbos", "#b58cff", "espiral", "#b58cff", "#ffffff", "bola", "#5ee6ff"),
  mandala: R("ondulada", "#f0e0ff", "zigzag", "#b58cff", "lunas", "#b58cff", "hueso", "#5a2a8a", "#ffd166", "flama", "#ffd166"),
  hamburguesa: R("cleaver", "#ffd9a0", "puntos", "#c9822e", "cruz", "#7a3b12", "barril", "#a0522d", "#ffd166", "disco", "#e8284f"),
  brujula: R("romboidal", "#f6f1e0", "rayas", "#b8860b", "lunas", "#b8860b", "facetado", "#2a2f3a", "#ffd166", "anillo", "#e8284f"),
  galaxia: R("ondulada", "#c9b8ff", "zigzag", "#5ee6ff", "alas", "#6a3cff", "espiral", "#241450", "#ff7fd0", "gema", "#5ee6ff"),
  panda: R("ancha", "#f6f6f6", "puntos", "#14151c", "bulbos", "#14151c", "cuero", "#14151c", "#f6f6f6", "bola", "#f6f6f6"),
  carita: R("curva", "#fff0a0", "canal", "#e0a000", "lunas", "#e0a000", "ergo", "#ffd23f", "#2a1a08", "bola", "#2a1a08"),
  burbuja: R("aguja", "#e6f6ff", "canal", "#6fb7ff", "bulbos", "#6fb7ff", "barril", "#bfe6ff", "#ffffff", "anillo", "#ff7fd0"),
  aguacate: R("hoja", "#d9ee8a", "canal", "#2e5a1c", "cruz", "#2e5a1c", "hueso", "#7fbf3a", "#8a5a2a", "bola", "#8a5a2a"),
  copo: R("kunai", "#e6f6ff", "zigzag", "#2e6bff", "alas", "#a8d8ff", "espiral", "#2e6bff", "#ffffff", "gema", "#ffffff"),
  diamante: R("romboidal", "#a8f4ff", "canal", "#2fb8d6", "gancho", "#5ee6ff", "facetado", "#3a6ea8", "#cfeeff", "gema", "#5ee6ff"),
  calavera: R("falcata", "#d8d4c8", "puntos", "#3a3550", "gancho", "#3a3550", "hueso", "#f4f1e6", "#14151c", "calavera", "#f4f1e6"),
  mariquita: R("daga", "#ffd1d1", "puntos", "#14151c", "lunas", "#14151c", "ergo", "#e8284f", "#14151c", "bola", "#14151c"),
  trebol: R("sierra", "#c9f2b8", "canal", "#1f9d55", "bulbos", "#1f9d55", "espiral", "#14572e", "#9be585", "hoja", "#1f9d55"),
  rayo: R("kunai", "#fff3a0", "zigzag", "#6a3cff", "alas", "#6a3cff", "facetado", "#2a1a6a", "#ffe066", "flama", "#ffe066"),
  bomba: R("cleaver", "#555d6e", "rayas", "#14151c", "cruz", "#ffd166", "barril", "#14151c", "#ff8a00", "flama", "#ff8a00"),
  ovni: R("tanto", "#b8b8cc", "puntos", "#9bf0ff", "lunas", "#7a6a9a", "ergo", "#3a3550", "#ff3d7f", "disco", "#9bf0ff"),
  medalla: R("hoja", "#ffe9a0", "rayas", "#b8860b", "bulbos", "#b8860b", "cuero", "#e0a526", "#fff3c4", "disco", "#ffd166"),
  corona: R("falcata", "#ffd166", "puntos", "#b3203f", "alas", "#ffd166", "facetado", "#7a1030", "#ffd166", "gema", "#5ee6ff"),
  dragon: R("curva", "#9be5c0", "zigzag", "#14572e", "gancho", "#ffd166", "espiral", "#14572e", "#ffd166", "calavera", "#2fa876"),
  reactor: R("romboidal", "#ffd166", "rayas", "#14151c", "cruz", "#2a2f3a", "barril", "#2a2f3a", "#ffd166", "anillo", "#ff3d3d"),
  tornado: R("ondulada", "#e6ebf0", "ondas", "#7a8599", "bulbos", "#3a4150", "hueso", "#3a4150", "#ffffff", "disco", "#9aa4b5"),
};

/** Cuánto se achica el cuchillo al pintarlo en el juego para que mida lo mismo que los demás (unos 47 de largo). */
export const escalaDeReceta = (r: Receta): number => Math.min(1, 47 / (HOJAS[r.hoja].largo + 23));
