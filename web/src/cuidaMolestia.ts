/**
 * Aviso por molestia (entrenador, 2026-12-08): en las rutinas que cuidan una molestia (rodilla
 * B14 a B17, hombro B18 a B21, espalda baja B22 a B25; etiqueta `cuida`), los ejercicios que la
 * pueden cargar llevan una nota amarilla debajo del peso sugerido para que los haga con
 * precaución y avise a su coach si le molesta. La lista es fija y está en el documento de las
 * rutinas (`docs/rutinas-mi-rutina.md`, "Aviso amarillo por molestia"): sale aunque cambie el
 * ejercicio por otro que también la cargue.
 */
import type { EjercicioBanco, Rutina } from "./datos";
import type { Molestia } from "./recomendarRutina";

const MOLESTIAS: readonly Molestia[] = ["rodilla", "hombro", "espalda"];

/** Cómo se nombra cada una en el aviso. */
const PARTE: Record<Molestia, string> = { rodilla: "tu rodilla", hombro: "tu hombro", espalda: "tu espalda baja" };

/**
 * Hombro (ids del banco): empujes de pecho, aperturas, fondos, todo lo que va por encima de la
 * cabeza o abre el hombro de más. Face pull, rear delt, pájaros y los remos no: le ayudan.
 */
const CARGAN_HOMBRO = new Set([
  "press-banca", "press-banca-inclinado", "press-banca-declinado", "press-mancuernas", "press-inclinado-mancuernas",
  "press-pecho-maquina", "aperturas-mancuernas", "aperturas-inclinadas", "aperturas-polea-alta", "aperturas-polea-media",
  "cruce-poleas", "pec-deck", "lagartijas", "fondos-pecho", "fondos-triceps", "fondos-banco", "fondos-maquina",
  "press-militar", "press-militar-sentado", "press-militar-maquina", "press-hombro-mancuernas", "press-arnold",
  "elevaciones-laterales", "elevaciones-laterales-polea", "elevacion-lateral-unilateral-polea", "elevaciones-frontales",
  "elevaciones-frontales-mancuernas", "remo-al-menton", "pullover-polea", "dominadas", "dominadas-supinas",
  "jalon-al-pecho", "jalon-agarre-abierto", "extension-triceps-trasnuca-polea", "extension-triceps-mancuerna",
  "extension-triceps-trasnuca-unilateral", "press-cerrado", "burpees", "cuerdas-batalla",
]);

/**
 * Espalda baja (ids del banco): carga sobre la columna, bisagras y lo que arquea o dobla la zona
 * lumbar. La plancha y los remos con apoyo no.
 */
const CARGAN_ESPALDA = new Set([
  "peso-muerto", "peso-muerto-rumano", "peso-muerto-rumano-mancuernas", "peso-muerto-unilateral-mancuerna",
  "peso-muerto-piernas-rigidas", "peso-muerto-piernas-rigidas-mancuernas", "peso-muerto-sumo", "buenos-dias",
  "hiperextensiones", "sentadilla", "sentadilla-frontal", "sentadilla-smith", "sentadilla-goblet", "zancadas",
  "zancadas-caminando", "zancadas-atras", "remo-con-barra", "remo-en-t", "swing-kettlebell", "press-militar",
  "caminata-granjero", "encogimientos-barra", "hip-thrust", "elevacion-piernas", "elevacion-piernas-colgado", "elevacion-piernas-silla-romana",
  "giros-rusos", "abdominales-completos", "burpees",
]);

/**
 * Las molestias que cuida su rutina: por la etiqueta que copia Mi rutina de la plantilla, o por el
 * nombre, por si se asignó o se renombró a mano: la letra suelta al final con que el entrenador
 * las nombra (R rodilla, H hombro, E espalda baja: "B16 · Legs + Push/Pull R", "B18 · Push/Pull/Legs
 * H"), o "cuida rodilla / hombro / espalda".
 */
export function molestiasQueCuida(rutina: Pick<Rutina, "nombre" | "etiquetas"> | null | undefined): Molestia[] {
  if (!rutina) return [];
  const etiqueta = rutina.etiquetas?.cuida ?? [];
  const nombre = (rutina.nombre ?? "").trim();
  const porNombre: Record<Molestia, boolean> = {
    rodilla: /rodilla/i.test(nombre) || /\sR$/.test(nombre),
    hombro: /cuida\b.*\bhombro/i.test(nombre) || /\sH$/.test(nombre),
    espalda: /cuida\b.*\bespalda/i.test(nombre) || /\sE$/.test(nombre),
  };
  return MOLESTIAS.filter((m) => etiqueta.includes(m) || porNombre[m]);
}

/**
 * Si el ejercicio carga esa molestia. Rodilla: los que trabajan el cuádriceps de lleno en el banco
 * (prensas, extensión, búlgara, sentadillas, zancadas, subidas al cajón). Hombro y espalda baja:
 * las listas de arriba, porque en el banco "hombro al 100 %" también es el face pull, que le ayuda.
 */
export function cargaMolestia(m: Molestia, e: Pick<EjercicioBanco, "id" | "musculos"> | null | undefined): boolean {
  if (!e) return false;
  if (m === "rodilla") return (e.musculos?.cuadriceps ?? 0) >= 1;
  return (m === "hombro" ? CARGAN_HOMBRO : CARGAN_ESPALDA).has(e.id);
}

/**
 * El texto del aviso para las molestias que ese ejercicio carga, con las palabras del entrenador;
 * "" si no carga ninguna de las que cuida su rutina.
 */
export function avisoMolestia(cuida: readonly Molestia[], e: Pick<EjercicioBanco, "id" | "musculos"> | null | undefined): string {
  const partes = cuida.filter((m) => cargaMolestia(m, e)).map((m) => PARTE[m]);
  if (partes.length === 0) return "";
  const cuales = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(", ")} o ${partes[partes.length - 1]}`;
  return `Haz este ejercicio con precaución, podría ser incómodo para ${cuales}. Ante cualquier incomodidad, coméntalo con tu coach.`;
}
