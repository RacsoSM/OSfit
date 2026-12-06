import type { FilaTabla } from "./ui/juegoDiscos";

/**
 * La tabla semanal de los juegos del Arcade (entrenador, 2026-12-06; plan en `docs/backlog-2.md`,
 * sección 29). Quien decide los lugares y reparte los premios es el servidor
 * (`functions/src/semanaArcade.ts` y `functions/src/cofre.ts`); aquí solo se muestra.
 */

export interface Premio { monedas: number; vidas: number }

/** GEMELO: `PREMIOS_SEMANA` en `functions/src/semanaArcade.ts`. */
export const PREMIOS_SEMANA: Readonly<Record<number, Premio>> = {
  1: { monedas: 10, vidas: 0 },
  2: { monedas: 6, vidas: 0 },
  3: { monedas: 3, vidas: 0 },
  4: { monedas: 0, vidas: 1 },
  5: { monedas: 0, vidas: 1 },
};

/** La tabla de la semana como la manda el servidor. `cierra`: cuándo se reparten los premios (ISO). */
export interface TablaSemana { semana: string; cierra: string; filas: FilaTabla[]; tuMejor: number }

/** Cuánto falta para el cierre: "4d 11h", "5h 20m", "12m". */
export function faltaPara(cierra: string, ahora: number = Date.now()): string {
  const ms = Date.parse(cierra) - ahora;
  if (!Number.isFinite(ms) || ms <= 0) return "unos minutos";
  const min = Math.floor(ms / 60_000), h = Math.floor(min / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h ${min % 60}m`;
  return `${Math.max(1, min)}m`;
}

/**
 * La semana con la partida que acaba de jugar, antes de que conteste el servidor: su mejor de la
 * semana sube si la superó. Lugares como en el servidor: "1, 2, 2, 3".
 */
export function semanaConPartida(s: TablaSemana, puntos: number, nombre: string): TablaSemana {
  if (puntos <= s.tuMejor) return s;
  const mia = s.filas.find((f) => f.esTuyo);
  const visible = mia?.nombre ?? (nombre.trim().replace(/\s+/g, " ") || "Tú");
  const o = [...s.filas.filter((f) => !f.esTuyo), { puesto: 0, nombre: visible, puntos, esTuyo: true, ...(mia?.banner ? { banner: mia.banner } : {}) }]
    .sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre, "es"));
  let puesto = 0;
  const filas = o.map((f, i) => {
    if (i === 0 || o[i - 1]!.puntos !== f.puntos) puesto++;
    return { ...f, puesto };
  });
  return { ...s, filas, tuMejor: puntos };
}

/** La moneda dibujada (sin emoji). */
export const MONEDA = `<i class="sem-moneda" aria-hidden="true"></i>`;
/** El corazón de la vida extra, dibujado. */
export const CORAZON = `<svg class="sem-corazon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.6 1.2 4.3 2.4.7-1.2 2.1-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>`;

/** La etiqueta del premio de un lugar ("10" con moneda, "1" con corazón), o "". */
export function etiquetaPremio(puesto: number): string {
  const p = PREMIOS_SEMANA[puesto];
  if (!p) return "";
  return p.monedas > 0
    ? `<span class="sem-premio">${MONEDA}${p.monedas}</span>`
    : `<span class="sem-premio vida">${CORAZON}${p.vidas}</span>`;
}

/** Su línea de la semana: dónde va, o que juegue para entrar. */
export function tuLugarSemana(s: TablaSemana): string {
  const mia = s.filas.find((f) => f.esTuyo);
  if (!mia) return "Juega esta semana para entrar al marcador.";
  const empate = s.filas.filter((f) => f.puesto === mia.puesto).length > 1;
  const premio = PREMIOS_SEMANA[mia.puesto];
  const gana = premio ? (premio.monedas > 0 ? ` Vas por ${premio.monedas} monedas.` : " Vas por una vida extra.") : "";
  return `Esta semana vas en el lugar #${mia.puesto}${empate ? " (empate)" : ""}.${gana}`;
}
