import type { Rutina } from "./datos";

/**
 * La recomendación de Mi rutina (entrenador, 2026-12-02): de las plantillas que el entrenador
 * marcó "Mostrar en Mi rutina", cuál le queda mejor según el cuestionario. Las reglas están en
 * `docs/superpowers/specs/2026-12-02-mi-rutina-design.md`; los ids de las etiquetas son los de
 * `OpcionesMiRutina` en la app.
 */

export type Objetivo = "grasa" | "musculo" | "fuerza" | "tonificar" | "salud";
export type Experiencia = "empiezo" | "menos6" | "6a24" | "mas2";
export type Nivel = "principiante" | "intermedio" | "avanzado";
export type Zona = "pierna" | "superior" | "parejo";
export type Molestia = "rodilla" | "hombro" | "espalda";

export interface Respuestas {
  objetivo: Objetivo;
  experiencia: Experiencia;
  dias: number;
  minutos: number;
  zona: Zona;
  molestias: Molestia[];
}

/** Opcionales todas: el entrenador puede dejar una etiqueta sin elegir. */
export interface EtiquetasRutina {
  objetivos?: string[];
  nivel?: string;
  zona?: string;
  evita?: string[];
  minutos?: number;
}

export interface PlantillaVisible extends Rutina {
  descripcion?: string;
  etiquetas?: EtiquetasRutina;
}

export interface Recomendada {
  plantilla: PlantillaVisible;
  puntaje: number;
  /** Para las líneas de "por qué". */
  razones: string[];
}

export const TEXTO_OBJETIVO: Record<Objetivo, string> = {
  grasa: "Bajar grasa", musculo: "Ganar músculo", fuerza: "Fuerza", tonificar: "Tonificar", salud: "Salud general",
};
export const TEXTO_NIVEL: Record<Nivel, string> = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };
export const TEXTO_ZONA: Record<Zona, string> = { pierna: "Pierna y glúteo", superior: "Tren superior", parejo: "Todo parejo" };

const NIVELES: Nivel[] = ["principiante", "intermedio", "avanzado"];

/** Con menos de 6 meses todavía es principiante: la técnica pesa más que el volumen. */
export function nivelDeExperiencia(e: Experiencia): Nivel {
  if (e === "mas2") return "avanzado";
  if (e === "6a24") return "intermedio";
  return "principiante";
}

function puntuar(p: PlantillaVisible, r: Respuestas): Recomendada {
  const e = p.etiquetas ?? {};
  const razones: string[] = [];
  let puntaje = 0;
  if (e.objetivos?.includes(r.objetivo)) {
    puntaje += 3;
    razones.push(`Pensada para ${TEXTO_OBJETIVO[r.objetivo].toLowerCase()}`);
  }
  const nivel = nivelDeExperiencia(r.experiencia);
  const distancia = NIVELES.indexOf(e.nivel as Nivel);
  if (distancia >= 0) {
    const d = Math.abs(distancia - NIVELES.indexOf(nivel));
    if (d === 0) { puntaje += 2; razones.push(`Para tu nivel: ${TEXTO_NIVEL[nivel].toLowerCase()}`); }
    else if (d === 1) puntaje += 1;
  }
  if (e.zona === r.zona) {
    puntaje += 2;
    razones.push(r.zona === "parejo" ? "Trabaja todo el cuerpo parejo" : `Enfocada en ${TEXTO_ZONA[r.zona].toLowerCase()}`);
  }
  if (p.dias.length === r.dias) {
    puntaje += 2;
    razones.push(`${r.dias} días, los que vienes`);
  }
  if (e.minutos && (r.minutos >= 120 || e.minutos <= r.minutos)) {
    puntaje += 1;
    razones.push(r.minutos >= 120 ? "Cabe en tus 2 horas o más" : `Cabe en tus ${r.minutos} min`);
  }
  return { plantilla: p, puntaje, razones };
}

/** La mejor y hasta 2 alternativas; `mejor` null si ninguna le sirve. */
export function recomendarRutina(
  plantillas: readonly PlantillaVisible[],
  r: Respuestas,
): { mejor: Recomendada | null; alternativas: Recomendada[] } {
  const posibles = plantillas
    .filter((p) => p.dias.length > 0 && p.dias.length <= r.dias)
    .filter((p) => !(p.etiquetas?.evita ?? []).some((m) => (r.molestias as string[]).includes(m)))
    .map((p) => puntuar(p, r))
    // Empate → la de más días: aprovecha los que sí puede venir.
    .sort((a, b) => b.puntaje - a.puntaje || b.plantilla.dias.length - a.plantilla.dias.length);
  return { mejor: posibles[0] ?? null, alternativas: posibles.slice(1, 3) };
}
