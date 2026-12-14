/**
 * El modelo de Blender trae seis animaciones; la app conoce más actividades. Aquí se decide cuál
 * se usa para cada una y a qué velocidad.
 */
export type Clip = "reposo" | "camina" | "festeja" | "caricia" | "duerme" | "triste";

const CLIPS: Record<string, [Clip, number]> = {
  reposo: ["reposo", 1], sienta: ["reposo", 1], grune: ["reposo", 1.8], sacude: ["camina", 1.6],
  camina: ["camina", 1], corre: ["camina", 1.8], olfatea: ["camina", 0.6], persigue: ["camina", 1.2],
  festeja: ["festeja", 1], juega: ["festeja", 1], caza: ["festeja", 0.9],
  caricia: ["caricia", 1], rasca: ["caricia", 1.6], estira: ["caricia", 0.6], panza: ["caricia", 0.7], rueda: ["caricia", 1.4],
  duerme: ["duerme", 1],
};

export const clipDe = (pose: string): [Clip, number] => CLIPS[pose] ?? ["reposo", 1];
