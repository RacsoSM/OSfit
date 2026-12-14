/**
 * El modelo tiene dos cuerpos. Quieto se ve sentado, con las animaciones hechas en Blender; para
 * moverse por la pantalla y lo que necesita las cuatro patas se pone de pie, y ahí lo mueven las
 * posturas de su especie (`gatoAnim.ts`, `perroAnim.ts`...).
 */
export type Clip = "reposo" | "festeja" | "caricia" | "duerme";

const SENTADO: Record<string, Clip> = {
  reposo: "reposo", sienta: "reposo", festeja: "festeja", caricia: "caricia", duerme: "duerme",
};

/** La animación del gato sentado para esa actividad, o `null` si va de pie. */
export const clipSentado = (pose: string): Clip | null => SENTADO[pose] ?? null;
