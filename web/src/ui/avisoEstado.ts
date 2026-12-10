import type { EstadoDia } from "../estadoDia";
import { carita } from "./hojaEstado";
import { escapar } from "./tarjetaDia";

/**
 * El aviso de la esquina después del check-in (entrenador, 2026-12-10: "que dure unos 3 segundos y
 * salga pequeño y en una esquina, como cuando en el arcade sale el avance de una misión"). Usa la
 * misma caja y animación que `avisoMisiones.ts`, con el borde del color de la carita. No se puede
 * tocar y deja pasar los toques.
 */
export const MS_AVISO_ESTADO = 3000;

export function htmlAvisoEstado(estado: EstadoDia, texto: string): string {
  return `${carita(estado)}<p class="av-texto">${escapar(texto)}</p>`;
}

export function avisarEstado(estado: EstadoDia, texto: string): void {
  if (typeof document === "undefined") return;
  document.querySelector(".aviso-estado")?.remove();
  const el = document.createElement("div");
  el.className = `aviso-mision aviso-estado aviso-estado-${estado}`;
  el.setAttribute("role", "status");
  el.setAttribute("aria-label", texto);
  el.innerHTML = htmlAvisoEstado(estado, texto);
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), MS_AVISO_ESTADO);
}
