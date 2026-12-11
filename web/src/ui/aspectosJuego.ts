import type { RanuraAspecto } from "../aspectosArcade";
import { svgCuchillo } from "../hitItCuchillos";

/**
 * Dibujos SVG para las tarjetas de la tienda, Robos y la vista previa en partida, más el
 * caché local (`osfit:aspectos`) que leen los 5 juegos a 60 fps.
 */

const LLAVE_ASPECTOS = "osfit:aspectos";
let previewOverride: { ranura: RanuraAspecto; id: string } | null = null;

export function ponerPreviewAspecto(ranura: RanuraAspecto, id: string): void {
  previewOverride = { ranura, id };
}

export function limpiarPreviewAspecto(): void {
  previewOverride = null;
}

/**
 * Lo puesto, en memoria: los juegos lo preguntan en cada cuadro (60 veces por segundo) y leer
 * `localStorage` y parsear el JSON cada vez se notaba en iPhone (entrenador, 2026-12-10: "Jumper
 * tiene un leve retraso"). Se lee del teléfono una vez y se actualiza al guardar.
 */
let enMemoria: Partial<Record<RanuraAspecto, string>> | null = null;

function leerGuardados(): Partial<Record<RanuraAspecto, string>> {
  try {
    const raw = globalThis.localStorage?.getItem(LLAVE_ASPECTOS);
    const d = raw ? (JSON.parse(raw) as unknown) : null;
    return d && typeof d === "object" ? (d as Partial<Record<RanuraAspecto, string>>) : {};
  } catch {
    return {};
  }
}

export function guardarAspectosLocal(puesto: Partial<Record<RanuraAspecto, string>> | undefined): void {
  enMemoria = { ...(puesto ?? {}) };
  try {
    globalThis.localStorage?.setItem(LLAVE_ASPECTOS, JSON.stringify(puesto ?? {}));
  } catch {
    /* modo privado */
  }
}

export function aspectoActual(ranura: RanuraAspecto): string | null {
  if (previewOverride?.ranura === ranura) return previewOverride.id;
  enMemoria ??= leerGuardados();
  const id = enMemoria[ranura];
  return typeof id === "string" ? id : null;
}

const SVG_ASPECTOS: Readonly<Record<string, string>> = {
  // Discos
  "d-neon": `<svg viewBox="0 0 68 68" aria-hidden="true"><ellipse cx="34" cy="46" rx="22" ry="7" fill="#091d2b" stroke="#00e5ff" stroke-width="2.5"/><ellipse cx="34" cy="36" rx="20" ry="6.5" fill="#2a0a2e" stroke="#ff3bd4" stroke-width="2.5"/><ellipse cx="34" cy="26" rx="18" ry="6" fill="#091d2b" stroke="#00e5ff" stroke-width="2.5"/><ellipse cx="34" cy="26" rx="6" ry="2" fill="#00e5ff"/></svg>`,
  "d-oro": `<svg viewBox="0 0 68 68" aria-hidden="true"><ellipse cx="34" cy="46" rx="22" ry="7" fill="#d97706" stroke="#fff9db" stroke-width="1.5"/><ellipse cx="34" cy="36" rx="20" ry="6.5" fill="#f59f00" stroke="#fff9db" stroke-width="1.5"/><ellipse cx="34" cy="26" rx="18" ry="6" fill="#ffd43b" stroke="#fff9db" stroke-width="1.5"/><circle cx="16" cy="18" r="2" fill="#fff9db"/><circle cx="52" cy="16" r="2.2" fill="#ffd43b"/></svg>`,
  "d-marmol": `<svg viewBox="0 0 68 68" aria-hidden="true"><ellipse cx="34" cy="46" rx="22" ry="7" fill="#23252c" stroke="#c08a55" stroke-width="2"/><ellipse cx="34" cy="36" rx="20" ry="6.5" fill="#2f323b" stroke="#c08a55" stroke-width="2"/><ellipse cx="34" cy="26" rx="18" ry="6" fill="#3a3d47" stroke="#e5b887" stroke-width="2"/><path d="M22 26q6-3 12 1t12-1" stroke="rgba(255,255,255,0.45)" fill="none" stroke-width="1.4"/></svg>`,
  "d-pixel": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="12" y="42" width="44" height="10" fill="#4f46e5" stroke="#a5b4fc" stroke-width="2"/><rect x="15" y="30" width="38" height="10" fill="#ec4899" stroke="#fbcfe8" stroke-width="2"/><rect x="18" y="18" width="32" height="10" fill="#22c55e" stroke="#bbf7d0" stroke-width="2"/></svg>`,
  // Fit Bird
  "fb-angel": `<svg viewBox="0 0 68 68" aria-hidden="true"><ellipse cx="34" cy="14" rx="10" ry="3" fill="none" stroke="#ffd43b" stroke-width="2.5"/><path d="M24 38c-12-10-16-4-12 4 3 5 10 4 12 0z" fill="#fff"/><path d="M44 38c12-10 16-4 12 4-3 5-10 4-12 0z" fill="#fff"/><path d="M27 26a7 7 0 0 1 14 0" fill="none" stroke="#94a3b8" stroke-width="3.5"/><circle cx="34" cy="40" r="12" fill="#e2e8f0" stroke="#fff" stroke-width="1.5"/><circle cx="30" cy="38" r="1.8" fill="#0f172a"/><circle cx="38" cy="38" r="1.8" fill="#0f172a"/></svg>`,
  "fb-fuego": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M24 36c-14-12-16-2-10 6 4 5 10 3 12-1z" fill="#ff6b00"/><path d="M44 36c14-12 16-2 10 6-4 5-10 3-12-1z" fill="#ff6b00"/><path d="M27 25a7 7 0 0 1 14 0" fill="none" stroke="#ffd43b" stroke-width="3.5"/><circle cx="34" cy="40" r="12" fill="#dc2626" stroke="#ff922b" stroke-width="2"/><circle cx="30" cy="38" r="2" fill="#fff3bf"/><circle cx="38" cy="38" r="2" fill="#fff3bf"/></svg>`,
  "fb-cyber": `<svg viewBox="0 0 68 68" aria-hidden="true"><polygon points="24,36 8,24 12,42 24,44" fill="rgba(0,229,255,0.28)" stroke="#00e5ff" stroke-width="2"/><polygon points="44,36 60,24 56,42 44,44" fill="rgba(0,229,255,0.28)" stroke="#00e5ff" stroke-width="2"/><path d="M27 25a7 7 0 0 1 14 0" fill="none" stroke="#00e5ff" stroke-width="3.5"/><circle cx="34" cy="40" r="12" fill="#0f172a" stroke="#00e5ff" stroke-width="2"/><rect x="27" y="36" width="14" height="4" rx="2" fill="#00e5ff"/></svg>`,
  "fb-bat": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M24 36L8 26l4 16 6-4 6 4z" fill="#6b21a8" stroke="#c084fc" stroke-width="1.5"/><path d="M44 36l16-10-4 16-6-4-6 4z" fill="#6b21a8" stroke="#c084fc" stroke-width="1.5"/><path d="M27 25a7 7 0 0 1 14 0" fill="none" stroke="#a855f7" stroke-width="3.5"/><circle cx="34" cy="40" r="12" fill="#1e1b4b" stroke="#c084fc" stroke-width="2"/><circle cx="30" cy="38" r="2" fill="#ff3bd4"/><circle cx="38" cy="38" r="2" fill="#ff3bd4"/></svg>`,
  "fb-oro": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M24 38c-13-11-15-3-11 5 3 4 9 3 11-1z" fill="#ffd43b"/><path d="M44 38c13-11 15-3 11 5-3 4-9 3-11-1z" fill="#ffd43b"/><path d="M27 25a7 7 0 0 1 14 0" fill="none" stroke="#fff3bf" stroke-width="3.5"/><circle cx="34" cy="40" r="12" fill="#f59f00" stroke="#fff9db" stroke-width="2"/><circle cx="30" cy="38" r="1.8" fill="#422006"/><circle cx="38" cy="38" r="1.8" fill="#422006"/></svg>`,
  // Jumper
  "jp-robot": `<svg viewBox="0 0 68 68" aria-hidden="true"><line x1="34" y1="10" x2="34" y2="16" stroke="#00e5ff" stroke-width="2"/><circle cx="34" cy="9" r="2.5" fill="#ff3bd4"/><rect x="22" y="16" width="24" height="18" rx="4" fill="#334155" stroke="#00e5ff" stroke-width="2"/><rect x="26" y="21" width="16" height="5" rx="2.5" fill="#00e5ff"/><rect x="24" y="36" width="20" height="16" rx="4" fill="#1e293b" stroke="#00e5ff" stroke-width="1.5"/><rect x="25" y="52" width="6" height="7" fill="#94a3b8"/><rect x="37" y="52" width="6" height="7" fill="#94a3b8"/></svg>`,
  "jp-ninja": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M22 22c-6-2-10 1-12 4 4 1 8 0 12-1z" fill="#ef4444"/><circle cx="34" cy="24" r="11" fill="#111827" stroke="#374151" stroke-width="1.5"/><rect x="23" y="19" width="22" height="4" fill="#ef4444"/><rect x="26" y="23" width="16" height="5" rx="2" fill="#fde68a"/><circle cx="30" cy="25.5" r="1.4" fill="#111"/><circle cx="38" cy="25.5" r="1.4" fill="#111"/><path d="M25 36h18l2 18H23z" fill="#111827"/></svg>`,
  "jp-astro": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="19" y="35" width="30" height="16" rx="6" fill="#cbd5e1"/><circle cx="34" cy="23" r="12" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/><ellipse cx="34" cy="23" rx="8" ry="6" fill="#0284c7"/><path d="M29 20a5 3 0 0 1 6-1" stroke="#bae6fd" stroke-width="1.5" fill="none"/><rect x="25" y="35" width="18" height="19" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/><rect x="29" y="40" width="10" height="6" rx="1" fill="#ff8a3d"/></svg>`,
  "jp-rana": `<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="26" cy="18" r="5" fill="#4ade80"/><circle cx="42" cy="18" r="5" fill="#4ade80"/><circle cx="26" cy="18" r="2.2" fill="#111"/><circle cx="42" cy="18" r="2.2" fill="#111"/><ellipse cx="34" cy="27" rx="12" ry="9" fill="#4ade80"/><rect x="22" y="22" width="24" height="3.5" fill="#ff3bd4"/><ellipse cx="34" cy="44" rx="11" ry="11" fill="#22c55e"/><ellipse cx="34" cy="45" rx="7" ry="7" fill="#bbf7d0"/></svg>`,
  "jp-calavera": `<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="23" r="11" fill="#f8fafc"/><rect x="28" y="30" width="12" height="6" rx="2" fill="#f8fafc"/><circle cx="29" cy="23" r="3" fill="#0f172a"/><circle cx="39" cy="23" r="3" fill="#0f172a"/><circle cx="29" cy="23" r="1.2" fill="#ff3bd4"/><circle cx="39" cy="23" r="1.2" fill="#ff3bd4"/><path d="M23 36h22l3 18H20z" fill="#7c3aed" stroke="#c084fc" stroke-width="1.5"/></svg>`,
  // Correle pa
  "cp-oro": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="16" y="22" width="10" height="22" rx="3" fill="#ffd43b" stroke="#fff3bf" stroke-width="1.5"/><rect x="42" y="22" width="10" height="22" rx="3" fill="#ffd43b" stroke="#fff3bf" stroke-width="1.5"/><rect x="26" y="29" width="16" height="8" fill="#f59f00"/><rect x="24" y="44" width="6" height="12" rx="2" fill="#ffd43b"/><rect x="38" y="44" width="6" height="12" rx="2" fill="#ffd43b"/></svg>`,
  "cp-cyborg": `<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="18" r="8" fill="#475569" stroke="#00e5ff" stroke-width="2"/><path d="M22 28h24l-3 18H25z" fill="#1e293b" stroke="#00e5ff" stroke-width="1.5"/><circle cx="34" cy="36" r="4" fill="#00e5ff"/><rect x="25" y="46" width="6" height="12" fill="#334155"/><rect x="37" y="46" width="6" height="12" fill="#334155"/><rect x="24" y="55" width="8" height="4" fill="#00e5ff"/><rect x="36" y="55" width="8" height="4" fill="#00e5ff"/></svg>`,
  "cp-lucha": `<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="18" r="8" fill="#ef4444" stroke="#ffd43b" stroke-width="1.5"/><path d="M24 27h20l6 22H18z" fill="#ff3bd4" opacity="0.85"/><rect x="27" y="46" width="5" height="11" fill="#fde68a"/><rect x="36" y="46" width="5" height="11" fill="#fde68a"/></svg>`,
  "cp-gato": `<svg viewBox="0 0 68 68" aria-hidden="true"><polygon points="26,15 24,6 32,12" fill="#fb923c"/><polygon points="42,15 44,6 36,12" fill="#fb923c"/><circle cx="34" cy="18" r="8" fill="#fb923c"/><rect x="24" y="27" width="20" height="19" rx="5" fill="#3b82f6"/><path d="M42 42q12-2 10-12" fill="none" stroke="#fb923c" stroke-width="3.5" stroke-linecap="round"/><rect x="26" y="46" width="5" height="11" fill="#fb923c"/><rect x="37" y="46" width="5" height="11" fill="#fb923c"/></svg>`,
  "cp-llama": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M34 8c6 8 10 12 8 20 4-3 6-7 5-11 6 8 5 22-3 29H24c-8-7-9-21-3-29-1 4 1 8 5 11-2-8 2-12 8-20z" fill="#ff6b00"/><path d="M34 18c4 6 5 12 3 22h-6c-2-10-1-16 3-22z" fill="#ffd43b"/><rect x="26" y="46" width="5" height="11" fill="#dc2626"/><rect x="37" y="46" width="5" height="11" fill="#dc2626"/></svg>`,
  // Turbo Shake personajes
  "ts-oro": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="23" y="14" width="22" height="7" rx="2" fill="#fff3bf"/><path d="M25 21h18l-2 32H27z" fill="#f59f00" stroke="#fff9db" stroke-width="2"/><rect x="28" y="30" width="12" height="10" rx="2" fill="#422006"/></svg>`,
  "ts-cohete": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M34 10c8 8 10 20 8 36H26c-2-16 0-28 8-36z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/><path d="M34 10c4 4 6 8 7 13H27c1-5 3-9 7-13z" fill="#ef4444"/><circle cx="34" cy="30" r="5" fill="#38bdf8" stroke="#1e293b" stroke-width="2"/><polygon points="26,38 18,48 26,46" fill="#ef4444"/><polygon points="42,38 50,48 42,46" fill="#ef4444"/></svg>`,
  "ts-alien": `<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="24" r="13" fill="rgba(125,211,252,0.22)" stroke="#7dd3fc" stroke-width="2"/><circle cx="34" cy="25" r="8" fill="#84cc16"/><ellipse cx="30" cy="24" rx="2.5" ry="3.5" fill="#111"/><ellipse cx="38" cy="24" rx="2.5" ry="3.5" fill="#111"/><rect x="26" y="37" width="16" height="16" rx="4" fill="#a855f7"/></svg>`,
  "ts-robot": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="22" y="16" width="24" height="17" rx="4" fill="#64748b" stroke="#cbd5e1" stroke-width="1.5"/><rect x="26" y="21" width="16" height="5" rx="2" fill="#ef4444"/><rect x="24" y="35" width="20" height="18" rx="4" fill="#334155"/><rect x="18" y="38" width="5" height="12" rx="2" fill="#f59f00"/><rect x="45" y="38" width="5" height="12" rx="2" fill="#f59f00"/></svg>`,
  "ts-metalslug": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="24" y="15" width="16" height="6" rx="2" fill="#475569"/><rect x="42" y="25" width="18" height="8" rx="2" fill="#64748b" stroke="#1e293b" stroke-width="1.5"/><rect x="55" y="23" width="5" height="12" rx="1.5" fill="#94a3b8"/><rect x="16" y="20" width="30" height="22" rx="7" fill="#7c8b6f" stroke="#1e293b" stroke-width="2"/><rect x="22" y="26" width="12" height="5" rx="2" fill="#0f172a"/><circle cx="26" cy="28.5" r="1.5" fill="#ffd43b"/><rect x="12" y="40" width="42" height="14" rx="7" fill="#334155" stroke="#1e293b" stroke-width="2"/><circle cx="20" cy="47" r="4" fill="#94a3b8"/><circle cx="33" cy="47" r="4" fill="#94a3b8"/><circle cx="46" cy="47" r="4" fill="#94a3b8"/></svg>`,
  // Turbo Shake estelas
  "es-arcoiris": `<svg viewBox="0 0 68 68" aria-hidden="true"><rect x="22" y="10" width="4" height="48" fill="#ef4444"/><rect x="26" y="10" width="4" height="48" fill="#f59e0b"/><rect x="30" y="10" width="4" height="48" fill="#eab308"/><rect x="34" y="10" width="4" height="48" fill="#22c55e"/><rect x="38" y="10" width="4" height="48" fill="#3b82f6"/><rect x="42" y="10" width="4" height="48" fill="#a855f7"/></svg>`,
  "es-monedas": `<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="28" cy="18" r="6" fill="#ffd43b" stroke="#fff3bf" stroke-width="1.5"/><circle cx="40" cy="28" r="6" fill="#f59f00" stroke="#fff3bf" stroke-width="1.5"/><circle cx="26" cy="40" r="6" fill="#ffd43b" stroke="#fff3bf" stroke-width="1.5"/><circle cx="38" cy="52" r="6" fill="#ffd43b" stroke="#fff3bf" stroke-width="1.5"/></svg>`,
  "es-fuego": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M34 10c10 14 14 26 8 46H26c-6-20-2-32 8-46z" fill="#ff5500"/><path d="M34 20c6 10 8 20 4 36h-8c-4-16-2-26 4-36z" fill="#ffd43b"/><circle cx="20" cy="46" r="2.2" fill="#ffd43b"/><circle cx="48" cy="38" r="2" fill="#ff8a3d"/></svg>`,
  "es-rayo": `<svg viewBox="0 0 68 68" aria-hidden="true"><polyline points="36,10 26,26 38,30 24,48 36,58" fill="none" stroke="#00e5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><polyline points="36,10 26,26 38,30 24,48 36,58" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  "es-galaxia": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M26 10h16l6 48H20z" fill="rgba(168,85,247,0.45)"/><circle cx="30" cy="22" r="2.2" fill="#fff"/><circle cx="39" cy="34" r="2.8" fill="#ffd43b"/><circle cx="28" cy="46" r="2.4" fill="#fff"/><circle cx="41" cy="52" r="1.8" fill="#7ef3ff"/></svg>`,
  // Navidad
  "cp-grinch": `<img src="/arcade/grinch-cara.png" alt="Grinch" style="width:100%;height:100%;object-fit:contain">`,
  "ts-trineo": `<svg viewBox="0 0 68 68" aria-hidden="true"><path d="M16 48h36q6 0 8-5" fill="none" stroke="#ffd43b" stroke-width="3.5" stroke-linecap="round"/><path d="M18 32h30l4 12H16z" fill="#dc2626" stroke="#ffd43b" stroke-width="2"/><circle cx="24" cy="25" r="7" fill="#991b1b"/><circle cx="38" cy="24" r="6" fill="#fde68a"/><path d="M32 20l6-8 6 8z" fill="#dc2626"/><circle cx="38" cy="12" r="2.5" fill="#fff"/></svg>`,
  "es-copos": `<svg viewBox="0 0 68 68" aria-hidden="true"><g stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"><line x1="34" y1="12" x2="34" y2="30"/><line x1="26" y1="16" x2="42" y2="26"/><line x1="42" y1="16" x2="26" y2="26"/><line x1="26" y1="36" x2="26" y2="54"/><line x1="18" y1="40" x2="34" y2="50"/><line x1="34" y1="40" x2="18" y2="50"/><line x1="44" y1="32" x2="44" y2="48"/><line x1="37" y1="36" x2="51" y2="44"/><line x1="51" y1="36" x2="37" y2="44"/></g></svg>`,
};

export const svgAspecto = (id: string): string => SVG_ASPECTOS[id] ?? svgCuchillo(id);

export function arrancarCanvasVistaPrevia(canvas: HTMLCanvasElement, ranura: RanuraAspecto, id: string): () => void {
  ponerPreviewAspecto(ranura, id);
  let activo = true;
  let raf = 0;
  let pintar: ((c: CanvasRenderingContext2D, w: number, h: number, t: number) => void) | null = null;

  const cargar = async () => {
    if (ranura === "discos") { const m = await import("./juegoDiscos"); pintar = m.pintarVistaPreviaDiscos; }
    else if (ranura === "fitbird") { const m = await import("./kettlebellBird"); pintar = m.pintarVistaPreviaKettlebell; }
    else if (ranura === "jumper") { const m = await import("./boxJump"); pintar = m.pintarVistaPreviaBoxJump; }
    else if (ranura === "correle") { const m = await import("./pesaRun"); pintar = m.pintarVistaPreviaPesaRun; }
    else if (ranura === "cuchillo") { const m = await import("./hitItEscena"); pintar = m.pintarVistaPreviaHitIt; }
    else { const m = await import("./turboShakeEscena"); pintar = m.pintarVistaPreviaTurboShake; }
  };
  void cargar();

  const inicio = performance.now();
  const loop = (ahora: number) => {
    if (!activo) return;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 190;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const c = canvas.getContext("2d");
    if (c && pintar) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      pintar(c, w, h, (ahora - inicio) / 1000);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    activo = false;
    cancelAnimationFrame(raf);
    limpiarPreviewAspecto();
  };
}
