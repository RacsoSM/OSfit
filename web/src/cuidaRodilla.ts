/**
 * Aviso de rodilla (entrenador, 2026-12-08): en las rutinas que cuidan la rodilla (B14 a B17,
 * etiqueta `cuida: ["rodilla"]`), los ejercicios que la cargan llevan una nota amarilla debajo
 * del peso sugerido para que los haga con precaución y avise a su coach si le molesta.
 */
import type { EjercicioBanco, Rutina } from "./datos";

/** El texto del aviso, con las palabras del entrenador. */
export const AVISO_RODILLA =
  "Haz este ejercicio con precaución, podría ser incómodo para tu rodilla. Ante cualquier incomodidad, coméntalo con tu coach.";

/**
 * Si su rutina es de las que cuidan la rodilla: por la etiqueta que copia Mi rutina de la
 * plantilla, o por el nombre, por si se asignó o se renombró a mano: "… cuida rodilla" o la "R"
 * suelta al final con que el entrenador las nombra ("B16 Legs + Push/Pull R").
 */
export function rutinaCuidaRodilla(rutina: Pick<Rutina, "nombre" | "etiquetas"> | null | undefined): boolean {
  if (!rutina) return false;
  if (rutina.etiquetas?.cuida?.includes("rodilla")) return true;
  const nombre = (rutina.nombre ?? "").trim();
  return /rodilla/i.test(nombre) || /\sR$/.test(nombre);
}

/**
 * Si el ejercicio carga la rodilla: los que trabajan el cuádriceps de lleno en el banco (prensas,
 * extensión, búlgara, sentadillas, zancadas, subidas al cajón). Las prensas de pantorrilla o la
 * escaladora, con cuádriceps a medias o sin él, no.
 */
export function cargaRodilla(e: Pick<EjercicioBanco, "musculos"> | null | undefined): boolean {
  return (e?.musculos?.cuadriceps ?? 0) >= 1;
}
