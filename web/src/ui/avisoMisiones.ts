/**
 * El aviso de avance de las misiones (entrenador, 2026-12-08: "que cuando se cumpla algo de alguna
 * misión, aparezca el progreso en un pequeño pop-up de unos 3 segundos arriba a la derecha que no
 * interrumpa la experiencia de juego"; "que se vea al lado del 5/8 como una barra llenándose").
 * Uno tras otro; no se puede tocar y deja pasar los toques al juego.
 */
import type { AvanceMision } from "../acciones";
import { escapar } from "./tarjetaDia";

export const MS_AVISO_MISION = 3000;

/** El aviso en una línea (para lectores de pantalla y pruebas). */
export function textoAviso(a: AvanceMision): string {
  return a.cumplida ? `¡Misión cumplida! ${a.texto} · Reclámala en Misiones` : `${a.texto} · ${a.avance}/${a.meta}`;
}

const pct = (n: number, meta: number) => `${Math.round((Math.max(0, Math.min(n, meta)) / Math.max(1, meta)) * 1000) / 10}%`;

/** La tarjeta: el texto y, debajo, una barra que se llena de donde estabas a donde llegaste, con el "5/8". */
export function htmlAviso(a: AvanceMision): string {
  return `${a.cumplida ? `<p class="av-titulo">¡Misión cumplida!</p>` : ""}
    <p class="av-texto">${escapar(a.texto)}</p>
    <div class="av-avance"><span class="av-barra" style="--de:${pct(a.avance - 1, a.meta)};--a:${pct(a.avance, a.meta)}"></span><b>${a.avance}/${a.meta}</b></div>
    ${a.cumplida ? `<p class="av-nota">Reclámala en Misiones</p>` : ""}`;
}

const cola: AvanceMision[] = [];
let enPantalla = 0;

/** Para las pruebas: cuántos avisos hay a la vista (0 o 1). */
export const _avisosEnPantalla = (): number => enPantalla;

/** Pinta el aviso arriba a la derecha y lo quita a los 3 s. */
function pintarAviso(a: AvanceMision): void {
  if (typeof document === "undefined") return;
  const el = document.createElement("div");
  el.className = `aviso-mision${a.cumplida ? " cumplida" : ""}`;
  el.setAttribute("role", "status");
  el.setAttribute("aria-label", textoAviso(a));
  el.innerHTML = htmlAviso(a);
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), MS_AVISO_MISION);
}

function siguiente(mostrar: (a: AvanceMision) => void): void {
  const a = cola.shift();
  if (a === undefined) { enPantalla = 0; return; }
  enPantalla = 1;
  mostrar(a);
  setTimeout(() => siguiente(mostrar), MS_AVISO_MISION);
}

/** Pone en fila los avances (uno tras otro, unos 3 s cada uno). */
export function avisarMisiones(avances: readonly AvanceMision[] | undefined, mostrar: (a: AvanceMision) => void = pintarAviso): void {
  if (!avances?.length) return;
  cola.push(...avances);
  if (!enPantalla) siguiente(mostrar);
}
