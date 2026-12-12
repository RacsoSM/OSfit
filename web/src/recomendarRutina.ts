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
  /**
   * De las principales (sesión larga, split clásico; entrenador, 2026-12-03): le sirven a
   * cualquier objetivo, tiempo y zona, y llevan un bono para salir primero.
   */
  principal?: boolean;
  /** La que más se les recomienda a las mujeres (B13, Pierna ×3). */
  mujeres?: boolean;
  /**
   * Hecha para esas molestias (B14–B17 "cuida rodilla", entrenador, 2026-12-08): a quien marcó
   * una le suma, y a quien no, le resta para que primero le salga la versión normal.
   */
  cuida?: string[];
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

/** Lo que suma ser de las principales: con él, una principal de tu nivel y tus días va primero. */
export const BONO_PRINCIPAL = 3;
/** Lo que suma la de mujeres (B13) si quien contesta es mujer. */
export const BONO_MUJERES = 2;

/**
 * La estructura de la rutina, sacada de su nombre ("B8 · Upper/Lower", "C8 · Arnold Split"…):
 * no es una etiqueta, así que también reconoce las que arme el entrenador con esos nombres.
 */
export type Estructura = "fullBody" | "upperLower" | "ppl" | "arnold" | "legsPushPull" | "otra";

export function estructuraDe(nombre: string | null | undefined): Estructura {
  const n = (nombre ?? "").toLowerCase();
  if (n.includes("arnold")) return "arnold";
  if (/legs\s*\+\s*push|pierna\s*[×x]\s*3/.test(n)) return "legsPushPull";
  if (/push|ppl/.test(n)) return "ppl";
  if (/upper|lower/.test(n)) return "upperLower";
  if (/full\s*body|cuerpo completo|circuito/.test(n)) return "fullBody";
  return "otra";
}

/**
 * La estructura que toca según los días que viene (entrenador, 2026-12-08): full body solo con
 * 2 días o menos; con 3, PPL o Arnold; con 4, Upper/Lower repetido dos veces; con 5 o 6, Legs +
 * Push/Pull (pierna, empuje, pierna, jalón, pierna), Arnold o PPL.
 */
export function estructurasPara(dias: number, zona?: Zona, sexo?: string | null): Estructura[] {
  // Con 5 días y "todo parejo" (entrenador, 2026-12-12) el reparto depende de quién es: los
  // hombres, 3 días de tren superior y 2 de pierna (Arnold Split o PPL); las mujeres, 3 de
  // pierna y 2 de tren superior (Legs + Push/Pull). Con 4 días ya es dos y dos (Upper/Lower).
  if (dias === 5 && zona === "parejo") {
    if (sexo === "H") return ["arnold", "ppl"];
    if (sexo === "M") return ["legsPushPull"];
  }
  if (dias <= 2) return ["fullBody"];
  if (dias === 3) return ["ppl", "arnold"];
  if (dias === 4) return ["upperLower"];
  return ["legsPushPull", "arnold", "ppl"];
}

/** Lo que suma tener la estructura que toca: pesa más que el objetivo o la zona. */
export const BONO_ESTRUCTURA = 4;
/** Lo que resta un full body a quien viene 3 días: sigue saliendo, pero de alternativa. */
export const CASTIGO_FULL_BODY_3_DIAS = 2;
/** Con cuántos días ya no se ofrece ningún full body. */
export const DIAS_SIN_FULL_BODY = 4;

/** Lo que resta tener la misma estructura que su rutina de ahora: más que el bono de estructura. */
export const CASTIGO_MISMA_ESTRUCTURA = BONO_ESTRUCTURA + 2;

/** Su rutina de ahora (entrenador, 2026-12-12): para no recomendarle lo mismo que ya tiene. */
export interface RutinaActual {
  /** La plantilla de la que viene, si sigue una; ausente si la rutina es suya. */
  plantillaId?: string | null;
  nombre?: string | null;
}

function puntuar(
  p: PlantillaVisible, r: Respuestas, sexo: string | null | undefined, actual?: RutinaActual
): Recomendada {
  const e = p.etiquetas ?? {};
  const razones: string[] = [];
  let puntaje = 0;
  if (e.principal) {
    puntaje += BONO_PRINCIPAL;
    razones.push("Una de nuestras rutinas principales");
  }
  if (e.mujeres && sexo === "M") puntaje += BONO_MUJERES;
  const estructura = estructuraDe(p.nombre);
  if (estructurasPara(r.dias, r.zona, sexo).includes(estructura)) {
    puntaje += BONO_ESTRUCTURA;
    razones.push(`La estructura que recomendamos para ${r.dias} ${r.dias === 1 ? "día" : "días"}`);
  } else if (estructura === "fullBody") {
    puntaje -= CASTIGO_FULL_BODY_3_DIAS;
  }
  // La misma estructura que ya tiene (Upper/Lower otra vez, otro PPL…): sigue saliendo si no hay
  // más, pero detrás de las que le dan algo distinto. "otra" no cuenta: no dice nada.
  const estructuraActual = estructuraDe(actual?.nombre);
  if (estructuraActual !== "otra" && estructura === estructuraActual) puntaje -= CASTIGO_MISMA_ESTRUCTURA;
  if (e.cuida && e.cuida.length > 0) {
    const cuidadas = e.cuida.filter((m) => (r.molestias as string[]).includes(m));
    if (cuidadas.length > 0) {
      puntaje += 2;
      razones.push(`Cuida tu ${cuidadas.join(" y ")}`);
    } else puntaje -= 1;
  }
  if (e.principal) {
    // El objetivo no la filtra: es equilibrada y sirve para cualquiera.
    puntaje += 3;
  } else if (e.objetivos?.includes(r.objetivo)) {
    puntaje += 3;
    razones.push(`Pensada para ${TEXTO_OBJETIVO[r.objetivo].toLowerCase()}`);
  }
  const nivel = nivelDeExperiencia(r.experiencia);
  const distancia = NIVELES.indexOf(e.nivel as Nivel);
  if (distancia >= 0) {
    const d = Math.abs(distancia - NIVELES.indexOf(nivel));
    if (d === 0) { puntaje += 2; razones.push(`Para tu nivel: ${TEXTO_NIVEL[nivel].toLowerCase()}`); }
    else if (e.principal) {
      // Una principal de otro nivel: no suma, y resta si es más pesada que su nivel o está a
      // dos de distancia. Así a una principiante que viene 5 días le sale su Upper/Lower de 4,
      // y a un avanzado que viene 3, la intermedia antes que la de principiante.
      const masPesada = distancia > NIVELES.indexOf(nivel);
      puntaje -= (masPesada ? 1 : 0) + (d === 2 ? 1 : 0);
    } else if (d === 1) puntaje += 1;
  }
  if (e.zona === r.zona) {
    puntaje += 2;
    razones.push(r.zona === "parejo" ? "Trabaja todo el cuerpo parejo" : `Enfocada en ${TEXTO_ZONA[r.zona].toLowerCase()}`);
  } else if (e.principal) {
    // Tampoco la zona: suma algo, pero menos que una que sí va enfocada a lo que eligió.
    puntaje += 1;
  }
  if (p.dias.length === r.dias) {
    puntaje += 2;
    razones.push(`${r.dias} días, los que vienes`);
  }
  if (e.principal) {
    // Ni el tiempo: es de sesión larga y se puede recortar.
    puntaje += 1;
  } else if (e.minutos && (r.minutos >= 120 || e.minutos <= r.minutos)) {
    puntaje += 1;
    razones.push(r.minutos >= 120 ? "Cabe en tus 2 horas o más" : `Cabe en tus ${r.minutos} min`);
  }
  return { plantilla: p, puntaje, razones };
}

/** La mejor y hasta 2 alternativas; `mejor` null si ninguna le sirve. */
export function recomendarRutina(
  plantillas: readonly PlantillaVisible[],
  r: Respuestas,
  /** El de su perfil ("H" | "M"): solo para el bono de la de mujeres. */
  sexo?: string | null,
  /** Su rutina de ahora: esa misma plantilla no se recomienda, y su estructura baja de lugar. */
  actual?: RutinaActual,
): { mejor: Recomendada | null; alternativas: Recomendada[] } {
  const posibles = plantillas
    .filter((p) => p.dias.length > 0 && p.dias.length <= r.dias)
    .filter((p) => r.dias < DIAS_SIN_FULL_BODY || estructuraDe(p.nombre) !== "fullBody")
    .filter((p) => !actual?.plantillaId || p.id !== actual.plantillaId)
    .filter((p) => !(p.etiquetas?.evita ?? []).some((m) => (r.molestias as string[]).includes(m)))
    .map((p) => puntuar(p, r, sexo, actual))
    // Empate → la de más días: aprovecha los que sí puede venir.
    .sort((a, b) => b.puntaje - a.puntaje || b.plantilla.dias.length - a.plantilla.dias.length);
  return { mejor: posibles[0] ?? null, alternativas: posibles.slice(1, 3) };
}
