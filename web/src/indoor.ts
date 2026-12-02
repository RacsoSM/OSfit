/**
 * Indoor (entrenador, 2026-12-02): la clase de bici con coach, en "Agregar cardio". Se anota con
 * qué coach la hizo, cuánto duró (45, 60 u otro) y qué tanto se cansó, del 1 al 10. Es la
 * máquina de cardio `indoor` del banco; el servidor valida lo mismo (`registrarSesion.ts`).
 */

export const INDOOR = "indoor";

export const COACHES = [
  { id: "alma", nombre: "Coach Alma" },
  { id: "damary", nombre: "Coach Damary" },
  { id: "scarleth", nombre: "Coach Scarleth" },
] as const;

export type CoachId = (typeof COACHES)[number]["id"];

/** Las duraciones de siempre; "otro" se escribe. */
export const DURACIONES = [45, 60] as const;

export function nombreCoach(id: string | undefined): string | null {
  return COACHES.find((c) => c.id === id)?.nombre ?? null;
}

/** "45 min con Coach Damary · RPE 7" (el cansancio del 1 al 10 es su RPE de la clase). */
export function textoIndoor(s: { reps: number; coach?: string; cansancio?: number }): string {
  const coach = nombreCoach(s.coach);
  return [`${s.reps} min${coach ? ` con ${coach}` : ""}`, s.cansancio !== undefined ? `RPE ${s.cansancio}` : null].filter(Boolean).join(" · ");
}
