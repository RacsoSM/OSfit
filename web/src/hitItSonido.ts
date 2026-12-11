/**
 * El sonido de Hit It (entrenador, 2026-12-11): un silbido breve al lanzar que termina en el impacto,
 * y el impacto según el blanco: el tronco suena a madera (opción A elegida por Oscar) y cada jefe a
 * la familia de material que más se parece. Todo se sintetiza con Web Audio, sin archivos.
 */
type Ctx = AudioContext;

const LLAVE = "osfit:hitit-sonido";
let activo: boolean | null = null;
let audio: Ctx | null = null;
let master: GainNode | null = null;
/** Volumen general: todo pasa por aquí para poder bajarlo de un solo lugar. */
export const VOLUMEN = 0.45;

export function sonidoActivo(): boolean {
  if (activo === null) {
    try { activo = globalThis.localStorage?.getItem(LLAVE) !== "no"; } catch { activo = true; }
  }
  return activo;
}
export function ponerSonido(si: boolean): void {
  activo = si;
  try { globalThis.localStorage?.setItem(LLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ }
}

/** Se crea en el primer toque (los navegadores piden un gesto antes de dar sonido). */
function contexto(): Ctx | null {
  if (!sonidoActivo()) return null;
  try {
    const Clase = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Clase) return null;
    if (!audio) { audio = new Clase(); master = audio.createGain(); master.gain.value = VOLUMEN; master.connect(audio.destination); }
    if (audio.state !== "running") void audio.resume();
    return audio;
  } catch { return null; }
}

/** WAV de silencio: reproducirlo con un elemento audio hace que iPhone use el canal de reproducción
 *  (si no, el interruptor de silencio del teléfono mutea Web Audio). */
function silencioWav(): string {
  const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const t = (o: number, x: string): void => { for (let i = 0; i < x.length; i++) b[o + i] = x.charCodeAt(i); };
  t(0, "RIFF"); v.setUint32(4, 36 + n, true); t(8, "WAVE"); t(12, "fmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
  let s = ""; for (const x of b) s += String.fromCharCode(x);
  return "data:audio/wav;base64," + btoa(s);
}
let elementoSilencio: HTMLAudioElement | null = null;
let desbloqueoPuesto = false;

/** iPhone solo da sonido si el audio se inicia dentro de un toque terminado (touchend o click). */
export function desbloquearAudio(): void {
  const c = contexto();
  if (!c) return;
  // iOS 17+: pedir canal de reproducción para que el interruptor de silencio no calle el juego.
  try { (navigator as Navigator & { audioSession?: { type: string } }).audioSession && ((navigator as Navigator & { audioSession: { type: string } }).audioSession.type = "playback"); } catch { /* sin soporte */ }
  try {
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
    s.buffer = b; s.connect(c.destination); s.start(0);
  } catch { /* nada */ }
  try {
    if (!elementoSilencio && typeof Audio !== "undefined") {
      elementoSilencio = new Audio(silencioWav());
      elementoSilencio.loop = true;
      (elementoSilencio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    }
    void elementoSilencio?.play().catch(() => { /* sin permiso */ });
  } catch { /* nada */ }
}

/** Escucha los toques de la página para desbloquear el audio en iPhone. */
export function prepararAudio(): void {
  if (desbloqueoPuesto || typeof document === "undefined") return;
  desbloqueoPuesto = true;
  const f = (): void => { desbloquearAudio(); };
  document.addEventListener("touchend", f, { passive: true });
  document.addEventListener("click", f, { passive: true });
  document.addEventListener("pointerup", f, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && audio && audio.state !== "running") void audio.resume(); });
}

interface OpcionesR { tipo?: BiquadFilterType; f?: number; f2?: number; q?: number; g?: number }
interface OpcionesO { tipo?: OscillatorType; f: number; f2?: number; g?: number; vib?: number }

const salida = (c: Ctx): AudioNode => master ?? c.destination;

function ruido(c: Ctx, d: number): AudioBufferSourceNode {
  const b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * d)), c.sampleRate);
  const x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b; return s;
}
/** Un trozo de ruido filtrado que se apaga. */
function R(c: Ctx, t: number, d: number, { tipo = "bandpass", f = 1000, f2, q = 1, g = 0.5 }: OpcionesR = {}): void {
  const s = ruido(c, d + 0.05), fl = c.createBiquadFilter(), ga = c.createGain();
  fl.type = tipo; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
  fl.Q.value = q;
  ga.gain.setValueAtTime(g, t); ga.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(fl).connect(ga).connect(salida(c)); s.start(t); s.stop(t + d + 0.05);
}
/** Un tono con barrido de frecuencia que se apaga. */
function O(c: Ctx, t: number, d: number, { tipo = "sine", f, f2, g = 0.5, vib = 0 }: OpcionesO): void {
  const o = c.createOscillator(), ga = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  if (vib) {
    const l = c.createOscillator(), lg = c.createGain();
    l.frequency.value = vib; lg.gain.value = f * 0.04; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d);
  }
  ga.gain.setValueAtTime(g, t); ga.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(ga).connect(salida(c)); o.start(t); o.stop(t + d + 0.02);
}

type Sonido = (c: Ctx, t: number) => void;

/** Familias de material de los jefes (las que Oscar escuchó el 2026-12-11). */
export const FAMILIAS: Readonly<Record<string, Sonido>> = {
  madera: (c, t) => { R(c, t, 0.12, { tipo: "lowpass", f: 2600, f2: 300, g: 0.9 }); O(c, t, 0.16, { f: 110, f2: 48, g: 1 }); for (let i = 0; i < 4; i++) R(c, t + 0.03 + i * 0.025, 0.02, { f: 2500 + i * 600, q: 3, g: 0.18 }); },
  crujido: (c, t) => { for (let i = 0; i < 5; i++) R(c, t + i * 0.018, 0.03, { f: 2400 + Math.random() * 2200, q: 2, g: 0.35 }); O(c, t, 0.08, { f: 180, f2: 100, g: 0.5 }); },
  jugoso: (c, t) => { R(c, t, 0.22, { tipo: "lowpass", f: 1600, f2: 240, g: 0.65 }); O(c, t, 0.18, { f: 380, f2: 110, g: 0.45 }); R(c, t + 0.04, 0.16, { f: 4200, f2: 1800, q: 2, g: 0.2 }); for (let i = 0; i < 4; i++) O(c, t + 0.06 + i * 0.05 + Math.random() * 0.02, 0.07, { f: 500 + Math.random() * 500, f2: 1500 + Math.random() * 900, g: 0.16 }); },
  hueco: (c, t) => { O(c, t, 0.22, { f: 230, f2: 120, g: 0.9 }); O(c, t, 0.14, { f: 460, f2: 300, g: 0.25 }); R(c, t, 0.05, { f: 900, q: 1, g: 0.3 }); },
  diana: (c, t) => { O(c, t, 0.06, { f: 1200, f2: 700, g: 0.5, tipo: "triangle" }); R(c, t, 0.04, { f: 2600, q: 3, g: 0.5 }); O(c, t + 0.03, 0.2, { f: 880, g: 0.08, vib: 50 }); },
  hueso: (c, t) => { R(c, t, 0.03, { f: 3000, q: 4, g: 0.6 }); O(c, t, 0.07, { f: 300, f2: 180, g: 0.5, tipo: "square" }); R(c, t + 0.06, 0.03, { f: 3400, q: 4, g: 0.3 }); R(c, t + 0.11, 0.03, { f: 2800, q: 4, g: 0.2 }); },
  reloj: (c, t) => { O(c, t, 0.04, { f: 2400, g: 0.4, tipo: "square" }); R(c, t, 0.03, { f: 5000, q: 5, g: 0.5 }); O(c, t + 0.07, 0.05, { f: 1800, g: 0.25, tipo: "square" }); },
  rebote: (c, t) => { O(c, t, 0.22, { f: 320, f2: 90, g: 0.9 }); O(c, t + 0.01, 0.25, { f: 180, f2: 420, g: 0.18 }); },
  bola: (c, t) => { R(c, t, 0.025, { f: 4200, q: 5, g: 0.8 }); O(c, t, 0.06, { f: 1500, f2: 900, g: 0.4, tipo: "triangle" }); O(c, t, 0.08, { f: 200, f2: 120, g: 0.3 }); },
  roca: (c, t) => { O(c, t, 0.4, { f: 90, f2: 38, g: 1 }); R(c, t, 0.35, { tipo: "lowpass", f: 500, f2: 80, g: 0.7 }); R(c, t, 0.03, { f: 1500, q: 2, g: 0.3 }); },
  disco: (c, t) => { R(c, t, 0.12, { f: 1800, f2: 5200, q: 3, g: 0.45 }); for (let i = 0; i < 3; i++) O(c, t + i * 0.03, 0.02, { f: 2200 + i * 300, g: 0.2, tipo: "square" }); O(c, t, 0.07, { f: 200, f2: 110, g: 0.4 }); },
  campana: (c, t) => { R(c, t, 0.02, { f: 5000, q: 3, g: 0.5 }); for (const [m, g] of [[1, 0.35], [2.76, 0.22], [5.4, 0.14], [8.9, 0.08]] as const) O(c, t, 0.55, { f: 760 * m, g }); O(c, t, 0.07, { f: 200, f2: 120, g: 0.3 }); },
  vidrio: (c, t) => { R(c, t, 0.015, { f: 7000, q: 4, g: 0.5 }); for (const [f, g, d] of [[2640, 0.2, 0.3], [3510, 0.16, 0.25], [4720, 0.12, 0.2], [6100, 0.07, 0.15]] as const) O(c, t, d, { f, g }); },
  pop: (c, t) => { O(c, t, 0.07, { f: 300, f2: 1400, g: 0.55 }); R(c, t + 0.04, 0.12, { f: 6500, f2: 3000, q: 2, g: 0.35 }); for (let i = 0; i < 3; i++) R(c, t + 0.06 + i * 0.03, 0.015, { f: 5000 + i * 700, q: 6, g: 0.25 }); },
  electrico: (c, t) => { O(c, t, 0.09, { f: 3200, f2: 420, g: 0.35, tipo: "triangle" }); R(c, t, 0.03, { f: 6500, q: 4, g: 0.6 }); for (let i = 0; i < 5; i++) R(c, t + 0.02 + i * 0.035, 0.012, { f: 4000 + Math.random() * 3500, q: 6, g: 0.3 - i * 0.04 }); O(c, t, 0.1, { f: 150, f2: 70, g: 0.4 }); },
  explosion: (c, t) => { O(c, t, 0.45, { f: 120, f2: 36, g: 1 }); R(c, t, 0.5, { tipo: "lowpass", f: 3000, f2: 150, g: 0.9 }); R(c, t + 0.05, 0.3, { f: 900, f2: 300, q: 0.6, g: 0.3 }); },
  viento: (c, t) => { R(c, t, 0.4, { f: 400, f2: 2200, q: 5, g: 0.5 }); R(c, t + 0.1, 0.3, { f: 2200, f2: 500, q: 5, g: 0.35 }); O(c, t, 0.12, { f: 200, f2: 110, g: 0.4 }); },
  blando: (c, t) => { O(c, t, 0.12, { f: 250, f2: 130, g: 0.7 }); R(c, t, 0.06, { tipo: "lowpass", f: 900, g: 0.4 }); O(c, t + 0.03, 0.14, { f: 880, f2: 1180, g: 0.2, tipo: "triangle" }); },
};

const lista = (familia: string, ids: string): [string, string][] => ids.split(" ").map((i) => [i, familia]);
/** Qué familia suena con cada jefe (el tronco y lo demás suenan a madera). */
export const FAMILIA_DE_JEFE: Readonly<Record<string, string>> = Object.fromEntries([
  ...lista("crujido", "galleta pizza hamburguesa pastel dona"),
  ...lista("jugoso", "manzana sandia kiwi naranja tomate limon pomelo aguacate huevo sushi ojo"),
  ...lista("hueco", "calabaza queso"),
  ...lista("diana", "diana"),
  ...lista("hueso", "zombie calavera"),
  ...lista("reloj", "reloj brujula engranaje"),
  ...lista("rebote", "balon futbol tenis playa neumatico"),
  ...lista("bola", "bola8 golf"),
  ...lista("roca", "planeta luna tierra galaxia"),
  ...lista("disco", "vinilo ruleta radar mandala"),
  ...lista("campana", "moneda medalla escudo boton corona"),
  ...lista("vidrio", "espejos diamante"),
  ...lista("pop", "burbuja copo"),
  ...lista("electrico", "rayo ovni reactor"),
  ...lista("explosion", "sol bomba dragon"),
  ...lista("viento", "tornado"),
  ...lista("blando", "panda carita mariquita trebol piruleta"),
]);

/** El tinte de las chispas del impacto según el material del blanco (las demás son claras). */
export const TINTE_CHISPA: Readonly<Record<string, string>> = {
  madera: "#e2b37a", jugoso: "#9ff0a6", crujido: "#f2c27a", hueco: "#ffb15c", hueso: "#f4f1e6", campana: "#ffd166", vidrio: "#9ff3ff", pop: "#bfe9ff",
  electrico: "#9ad8ff", explosion: "#ffb347", roca: "#c9b7a0", disco: "#ff9fd0", reloj: "#e6ebf0", blando: "#ffd0e2",
};
export const familiaDeBlanco = (blanco: string): string => FAMILIA_DE_JEFE[blanco] ?? "madera";

/** El corte de aire breve del cuchillo: un "fsst" de aire sin tono (sin resonancia, para que no silbe ni zumbe) que termina en el impacto. */
export function sonarLanzamiento(vuelo: number): void {
  const c = contexto(); if (!c) return;
  const t = c.currentTime;
  const d = Math.max(0.05, vuelo);
  const s = ruido(c, d + 0.05), fl = c.createBiquadFilter(), ga = c.createGain();
  fl.type = "highpass"; fl.Q.value = 0.3;
  fl.frequency.setValueAtTime(1800, t); fl.frequency.exponentialRampToValueAtTime(5200, t + d);
  ga.gain.setValueAtTime(0.01, t); ga.gain.linearRampToValueAtTime(0.28, t + d * 0.7); ga.gain.linearRampToValueAtTime(0.0, t + d + 0.01);
  s.connect(fl).connect(ga).connect(salida(c)); s.start(t); s.stop(t + d + 0.05);
}

/** El impacto del cuchillo en el blanco que toca. */
export function sonarImpacto(blanco: string): void {
  const c = contexto(); if (!c) return;
  (FAMILIAS[familiaDeBlanco(blanco)] ?? FAMILIAS.madera!)(c, c.currentTime + 0.005);
}

/** El choque de un cuchillo contra otro: un clin metálico corto. */
export function sonarChoque(): void {
  const c = contexto(); if (!c) return;
  const t = c.currentTime + 0.005;
  R(c, t, 0.02, { f: 5200, q: 3, g: 0.6 });
  for (const [m, g] of [[1, 0.3], [2.4, 0.2], [4.1, 0.1]] as const) O(c, t, 0.28, { f: 1100 * m, g });
  O(c, t, 0.08, { f: 160, f2: 80, g: 0.4 });
}

/**
 * Cuando el blanco se rompe al pasar el nivel: un estallido grave y una cascada suave de escombro
 * que se va apagando, y un soplido de los cuchillos saliendo disparados. Sin tintineos ni chasquidos
 * agudos (a Oscar no le gustaron). Más sordo en madera y fruta, un poco más brillante en vidrio y metal.
 */
export function sonarRotura(blanco: string): void {
  const c = contexto(); if (!c) return;
  const t = c.currentTime + 0.03;
  const fam = familiaDeBlanco(blanco);
  const duro = ["vidrio", "pop", "campana", "reloj", "bola", "electrico"].includes(fam);
  O(c, t, 0.3, { f: 130, f2: 42, g: 0.9 });
  R(c, t, 0.14, { tipo: "lowpass", f: 2400, f2: 250, g: 0.7 });
  // Cascada de escombro: ruido grave que tiembla y se apaga.
  const s = ruido(c, 0.7), fl = c.createBiquadFilter(), ga = c.createGain(), tr = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  fl.type = "bandpass"; fl.Q.value = 0.7;
  fl.frequency.setValueAtTime(duro ? 1600 : 1000, t + 0.03); fl.frequency.exponentialRampToValueAtTime(duro ? 500 : 260, t + 0.6);
  ga.gain.setValueAtTime(0.5, t + 0.03); ga.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
  tr.gain.value = 0.55; lfo.frequency.value = 22; lg.gain.value = 0.45; lfo.connect(lg).connect(tr.gain);
  s.connect(fl).connect(ga).connect(tr).connect(salida(c));
  s.start(t + 0.03); s.stop(t + 0.75); lfo.start(t + 0.03); lfo.stop(t + 0.75);
  // Los cuchillos salen disparados: un soplido corto que baja.
  R(c, t + 0.05, 0.22, { f: 3000, f2: 700, q: 0.5, g: 0.25 });
}

/**
 * La aparición del jefe al empezar su nivel: una subida tensa que termina en un golpe grave.
 * En los niveles normales no suena nada.
 */
export function sonarAparicion(jefe: boolean): void {
  if (!jefe) return; // en los niveles normales no suena nada
  const c = contexto(); if (!c) return;
  const t = c.currentTime + 0.01;
  const s = ruido(c, 0.7), fl = c.createBiquadFilter(), ga = c.createGain();
  fl.type = "bandpass"; fl.Q.value = 0.8;
  fl.frequency.setValueAtTime(250, t); fl.frequency.exponentialRampToValueAtTime(2800, t + 0.55);
  ga.gain.setValueAtTime(0.02, t); ga.gain.linearRampToValueAtTime(0.4, t + 0.54); ga.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  s.connect(fl).connect(ga).connect(salida(c)); s.start(t); s.stop(t + 0.7);
  O(c, t + 0.55, 0.5, { f: 85, f2: 38, g: 1 });
  R(c, t + 0.55, 0.2, { tipo: "lowpass", f: 1800, f2: 200, g: 0.6 });
  O(c, t + 0.55, 0.35, { f: 190, f2: 95, g: 0.25, tipo: "triangle" });
}

/** Al entrar a un mundo nuevo: una subida brillante que se abre (como el barrido del fondo) y un acorde suave. */
export function sonarMundoNuevo(): void {
  const c = contexto(); if (!c) return;
  const t = c.currentTime + 0.01;
  R(c, t, 0.9, { f: 500, f2: 5200, q: 0.8, g: 0.22 });
  O(c, t, 0.8, { f: 220, f2: 880, g: 0.14, tipo: "triangle" });
  for (const [f, d] of [[523, 0.35], [659, 0.5], [784, 0.65]] as const) O(c, t + 0.6 + (d - 0.35) * 0.3, 0.9, { f, g: 0.12, tipo: "triangle" });
}
