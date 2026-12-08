/**
 * El aviso de avance de las misiones (entrenador, 2026-12-08: "que cuando se cumpla algo de alguna
 * misión, aparezca el progreso en un pequeño pop-up de unos 3 segundos arriba a la derecha que no
 * interrumpa la experiencia de juego"). Llega con la respuesta de guardar una partida o de un
 * robo (`avances`). Uno tras otro; no se puede tocar y deja pasar los toques al juego.
 */
import type { AvanceMision } from "../acciones";

export const MS_AVISO_MISION = 3000;

export function textoAviso(a: AvanceMision): string {
  return a.cumplida ? `¡Misión cumplida! ${a.texto} · Reclámala en Misiones` : `${a.texto} · ${a.avance}/${a.meta}`;
}

const cola: string[] = [];
let enPantalla = 0;

/** Para las pruebas: cuántos avisos hay a la vista (0 o 1). */
export const _avisosEnPantalla = (): number => enPantalla;

/** Pinta el aviso arriba a la derecha y lo quita a los 3 s. */
function pintarAviso(texto: string): void {
  if (typeof document === "undefined") return;
  const a = document.createElement("div");
  a.className = `aviso-mision${texto.startsWith("¡Misión cumplida!") ? " cumplida" : ""}`;
  a.setAttribute("role", "status");
  a.textContent = texto;
  document.body.appendChild(a);
  window.setTimeout(() => a.remove(), MS_AVISO_MISION);
}

function siguiente(mostrar: (texto: string) => void): void {
  const t = cola.shift();
  if (t === undefined) { enPantalla = 0; return; }
  enPantalla = 1;
  mostrar(t);
  setTimeout(() => siguiente(mostrar), MS_AVISO_MISION);
}

/** Pone en fila los avances (uno tras otro, unos 3 s cada uno). */
export function avisarMisiones(avances: readonly AvanceMision[] | undefined, mostrar: (texto: string) => void = pintarAviso): void {
  if (!avances?.length) return;
  cola.push(...avances.map(textoAviso));
  if (!enPantalla) siguiente(mostrar);
}
