/**
 * La "pista" de Whisper para el registro por voz: los nombres de ejercicios que le ayudan a
 * escribir bien lo que dice la clienta. Ver
 * `docs/superpowers/specs/2026-12-15-registro-por-voz-design.md`.
 *
 * Hay una lista por cada tipo de día común del gimnasio (los nombres los dio el entrenador el
 * 2026-12-15). Cada lista sale del HISTORIAL real de las clientas (338 sesiones del 13 de
 * octubre al 14 de diciembre de 2026), no de las rutinas prehechas, y la revisó el entrenador.
 * El tipo de día se deduce de los grupos musculares de los ejercicios que le tocan hoy. La
 * rutina de hoy va primero en la pista; la lista del tipo de día llena lo que sobra.
 */

export const TIPOS_DE_DIA = [
  "Pecho, hombro y tríceps",
  "Espalda y bíceps",
  "Pecho y espalda",
  "Hombro, bíceps y tríceps",
  "Pierna (Cuádriceps)",
  "Pierna (Glúteo)",
  "Pierna completa",
  "Superior completo",
] as const;
export type TipoDeDia = (typeof TIPOS_DE_DIA)[number];

const PIERNA = new Set(["cuadriceps", "gluteo", "femoral", "pantorrilla"]);
const EMPUJE = new Set(["pecho", "hombro", "triceps"]);
const JALON = new Set(["espalda", "biceps", "trapecio"]);
const BRAZOS = new Set(["hombro", "biceps", "triceps", "antebrazo", "trapecio"]);

/**
 * El tipo de día por los grupos de sus ejercicios (sin cardio ni abdomen), o null si mezcla
 * pierna y tren superior por igual. Las mismas reglas con las que se armaron las listas.
 */
export function tipoDeDia(grupos: readonly string[]): TipoDeDia | null {
  const g = grupos.filter((x) => x !== "cardio" && x !== "abdomen");
  if (g.length === 0) return null;
  const cuenta = (s: ReadonlySet<string>) => g.filter((x) => s.has(x)).length;
  const de = (x: string) => g.filter((y) => y === x).length;
  const n = g.length;
  if (cuenta(PIERNA) / n >= 0.7) {
    const cuad = de("cuadriceps"), glut = de("gluteo") + de("femoral"), total = cuad + glut || 1;
    if (cuad / total >= 0.65) return "Pierna (Cuádriceps)";
    if (glut / total >= 0.65) return "Pierna (Glúteo)";
    return "Pierna completa";
  }
  if ((cuenta(EMPUJE) + cuenta(JALON) + de("antebrazo")) / n >= 0.7) {
    if ((de("pecho") + de("espalda")) / n >= 0.6 && de("pecho") > 0 && de("espalda") > 0) return "Pecho y espalda";
    if (de("pecho") > 0 && cuenta(EMPUJE) / n >= 0.75) return "Pecho, hombro y tríceps";
    if (de("espalda") > 0 && cuenta(JALON) / n >= 0.75) return "Espalda y bíceps";
    if (cuenta(BRAZOS) / n >= 0.6) return "Hombro, bíceps y tríceps";
    return "Superior completo";
  }
  return null;
}

/**
 * Las listas, en orden de uso (lo más registrado primero). Los apodos ("mariposa",
 * "serrucho") van junto a su ejercicio porque así lo dicen las clientas. "Press militar en
 * máquina" en Hombro, bíceps y tríceps lo agregó el entrenador (2026-12-15).
 */
export const PISTAS: Readonly<Record<TipoDeDia, readonly string[]>> = {
  "Pecho, hombro y tríceps": [
    "Extensión de tríceps con cuerda",
    "Elevaciones laterales",
    "Press de pecho en máquina neutro",
    "Press militar en máquina",
    "Pec deck",
    "mariposa",
    "Press inclinado con mancuernas",
    "Extensión de tríceps trasnuca en polea",
    "Press militar con mancuernas",
    "Press de banca",
    "Face pull",
    "Copa trasnuca a 2 manos",
    "Extensión de tríceps agarre V",
    "Elevaciones laterales en polea",
    "Elevaciones frontales con disco",
    "Press inclinado con barra",
    "Cruce de poleas",
    "crossover",
  ],
  "Espalda y bíceps": [
    "Jalón con agarre abierto",
    "Curl martillo",
    "Pullover en polea",
    "Curl predicador en máquina",
    "Rear delt en máquina",
    "Remo en T",
    "Remo en máquina",
    "Remo sentado en polea",
    "Curl con mancuernas",
    "Jalón al pecho supino",
    "Curl inclinado con mancuernas",
    "Jalón con triángulo",
    "Encogimientos con mancuernas",
    "Encogimientos con barra",
    "Face pull",
    "Curl predicador",
    "Curl concentrado",
    "Remo con mancuerna",
    "serrucho",
    "Curl de muñeca con barra",
    "Curl en polea",
  ],
  "Pecho y espalda": [
    "Press de banca",
    "Remo en T",
    "Press inclinado con barra",
    "Pec deck",
    "mariposa",
    "Jalón con agarre abierto",
    "Face pull",
    "Pullover en polea",
    "Press inclinado con mancuernas",
    "Jalón con triángulo",
    "Cruce de poleas",
    "crossover",
    "Remo en máquina",
    "Jalón al pecho",
    "Encogimientos con barra",
    "Press de pecho en máquina neutro",
    "Remo sentado en polea",
    "Elevación de piernas colgado",
    "Plancha",
    "Crunch en máquina",
    "Jalón al pecho supino",
    "Dominadas asistidas",
    "Rear delt en máquina",
  ],
  "Hombro, bíceps y tríceps": [
    "Curl martillo",
    "Extensión de tríceps con cuerda",
    "Elevaciones laterales",
    "Curl con mancuernas",
    "Curl inclinado con mancuernas",
    "Press militar con mancuernas",
    "Press militar en máquina",
    "Curl predicador",
    "Jalón con agarre abierto",
    "Rear delt en máquina",
    "Curl de muñeca con barra",
    "Press francés",
    "Curl predicador en máquina",
    "Pullover en polea",
    "Extensión de tríceps agarre V",
    "Elevaciones frontales con disco",
    "Encogimientos con barra",
    "Remo en T",
  ],
  "Pierna (Cuádriceps)": [
    "Extensión de cuádriceps",
    "Aductores en máquina",
    "Prensa de piernas",
    "prensa",
    "Sentadilla goblet",
    "goblet",
    "Elevación de talones sentado",
    "Sentadilla en Smith",
    "Smith",
    "Elevación de talones de pie",
    "Elevación de talones en escalón",
    "Sentadilla hack en máquina",
    "Pantorrilla en prensa 45°",
    "Prensa en máquina",
    "Prensa horizontal a una pierna",
    "Crunch en máquina",
    "Abductores en máquina",
    "Pantorrilla en prensa",
    "Sentadilla búlgara",
    "Elevación de piernas acostado",
  ],
  "Pierna (Glúteo)": [
    "Curl femoral acostado",
    "Abductores en máquina",
    "Curl femoral sentado",
    "Hip thrust en máquina de barras",
    "hip thrust",
    "Patada de glúteo en polea",
    "Sentadilla sumo con mancuerna",
    "Peso muerto rumano con mancuernas",
    "Patada de glúteo en máquina",
    "Hip thrust libre",
    "Hip thrust en máquina de discos",
    "Crunch en máquina",
    "Prensa de piernas",
    "prensa",
    "Belt squat",
    "Aductores en máquina",
    "Prensa con pies abiertos",
    "Peso muerto unilateral con mancuerna",
    "Curl femoral parado en polea",
  ],
  "Pierna completa": [
    "Aductores en máquina",
    "Abductores en máquina",
    "Extensión de cuádriceps",
    "Curl femoral acostado",
    "Prensa de piernas",
    "prensa",
    "Hip thrust en máquina de barras",
    "hip thrust",
    "Patada de glúteo en máquina",
    "Sentadilla hack en máquina",
    "Sentadilla búlgara",
    "Peso muerto rumano con mancuernas",
    "Pantorrilla en prensa 45°",
    "Curl femoral sentado",
    "Elevación de talones de pie",
    "Prensa en máquina",
    "Elevación de talones en escalón",
    "Prensa horizontal a una pierna",
  ],
  "Superior completo": [
    "Jalón con agarre abierto",
    "Rear delt en máquina",
    "Pullover en polea",
    "Press de pecho en máquina neutro",
    "Press militar en máquina",
    "Remo sentado en polea",
    "Extensión de tríceps con cuerda",
    "Curl en polea",
    "Face pull",
    "Curl martillo",
    "Remo en T",
    "Curl predicador en máquina",
    "Jalón al pecho supino",
    "Curl inverso en polea",
    "Elevaciones laterales",
    "Pec deck",
    "mariposa",
    "Fondos en máquina",
    "Spider curl",
    "Remo en máquina",
    "Press inclinado con mancuernas",
    "Curl concentrado",
    "Press francés",
  ],
};

/** Lo que el servicio de Whisper arma en pista, recortando por tokens desde el final. */
export interface PistaWhisper { cabecera: string; terminos: string[]; cierre: string; }

const CIERRE = " Kilos, barras, libras, repeticiones, series.";

/**
 * La pista de hoy: primero los ejercicios de su rutina de hoy, después la lista de su tipo de
 * día. Sin rutina (o un día que no encaja en ningún tipo), los primeros de cada lista, para
 * que al menos los más comunes vayan.
 */
export function pistaDelDia(tipo: TipoDeDia | null, deHoy: readonly string[]): PistaWhisper {
  const resto = tipo
    ? PISTAS[tipo]
    : intercalar(TIPOS_DE_DIA.map((t) => PISTAS[t]));
  const terminos: string[] = [];
  for (const t of [...deHoy, ...resto]) {
    const limpio = t.trim();
    if (limpio && !terminos.some((x) => x.toLowerCase() === limpio.toLowerCase())) terminos.push(limpio);
  }
  return {
    cabecera: tipo ? `Registro de gimnasio, día de ${tipo.toLowerCase()}.` : "Registro de gimnasio.",
    terminos,
    cierre: CIERRE,
  };
}

/** El primero de cada lista, luego el segundo de cada una, y así. */
function intercalar(listas: readonly (readonly string[])[]): string[] {
  const salida: string[] = [];
  const largo = Math.max(...listas.map((l) => l.length));
  for (let i = 0; i < largo; i++) for (const l of listas) if (l[i]) salida.push(l[i]);
  return salida;
}
