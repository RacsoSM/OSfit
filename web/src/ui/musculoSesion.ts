import type { EjercicioBanco, Sesion } from "../datos";

/**
 * Con qué se nombra un entrenamiento en el historial: su músculo principal ("Pecho", "Hombro y
 * brazo") en lugar de la lista de ejercicios, y el color suave de ese músculo para el velo de
 * su tarjeta (entrenador, 2026-12-10).
 */
interface Familia { nombre: string; color: string; }

/** Los grupos del banco (`grupos.ts`) juntados en lo que se dice en el gimnasio. */
const FAMILIA: Readonly<Record<string, Familia>> = (() => {
  const pecho = { nombre: "Pecho", color: "#e8a598" };
  const espalda = { nombre: "Espalda", color: "#93b8e0" };
  const hombro = { nombre: "Hombro", color: "#b9a7dc" };
  const brazo = { nombre: "Brazo", color: "#e3c27f" };
  const pierna = { nombre: "Pierna", color: "#8fcfae" };
  const abdomen = { nombre: "Abdomen", color: "#e0a8c8" };
  const cardio = { nombre: "Cardio", color: "#eeb48c" };
  return {
    pecho, espalda, trapecio: espalda, hombro,
    biceps: brazo, triceps: brazo, antebrazo: brazo,
    cuadriceps: pierna, gluteo: pierna, femoral: pierna, pantorrilla: pierna,
    abdomen, cardio,
  };
})();

/** Sin ejercicios del banco que digan su grupo: gris de la paleta. */
const NEUTRO = "var(--texto-tenue)";

/** Una familia que se lleve al menos esta parte de las series entra en el nombre, junto a la primera. */
const PARTE_PARA_NOMBRE = 0.25;

export function musculoDeSesion(s: Sesion, banco: readonly EjercicioBanco[]): { titulo: string; color: string } {
  const grupoDe = new Map(banco.map((e) => [e.id, e.grupo] as const));
  const series = new Map<Familia, number>();
  let total = 0;
  for (const e of s.ejercicios) {
    const f = FAMILIA[grupoDe.get(e.ejercicioId) ?? ""];
    if (!f) continue;
    series.set(f, (series.get(f) ?? 0) + e.series.length);
    total += e.series.length;
  }
  const orden = [...series.entries()].sort((a, b) => b[1] - a[1]);
  if (orden.length === 0 || total === 0) return { titulo: "Entrenamiento", color: NEUTRO };
  const [primera, segunda] = orden;
  const titulo = segunda && segunda[1] / total >= PARTE_PARA_NOMBRE
    ? `${primera[0].nombre} y ${segunda[0].nombre.toLowerCase()}`
    : primera[0].nombre;
  return { titulo, color: primera[0].color };
}
