import { esMascotaArcade } from "../mascotasArcade";
import type { Acompanante } from "../mascotas3d/acompanante";

/**
 * La mascota que acompaña en la app (entrenador, 2026-12-06). Aquí solo se decide si sale y cuál;
 * el dibujo en 3D (three.js) vive en `mascotas3d/` y se descarga solo cuando hay mascota.
 *
 * La que se eligió se guarda también en el teléfono para que salga desde que abre la app, sin
 * esperar al servidor. En los juegos y en los videos se esconde para no estorbar.
 */

const CLAVE = "osfit.mascota";
let acompanante: Acompanante | null = null;
let querida: string | null = null;
let cargando = false;
let vigia: number | null = null;
/** Poder apagado (racha de poderes debajo de 3): la mascota se ve triste. */
let tristeza = false;

const OCUPADO = "#juego:not([hidden]), #kettlebell:not([hidden]), #boxjump:not([hidden]), #pesarun:not([hidden]), #videos:not([hidden])";

/** La que quedó guardada en este teléfono (o null). */
export function mascotaGuardada(almacen: Pick<Storage, "getItem"> | null = guardado()): string | null {
  const m = almacen?.getItem(CLAVE) ?? null;
  return esMascotaArcade(m) ? m : null;
}

function guardado(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

/** Pone (o quita, con null) la mascota que acompaña. */
export function ponerCompanero(raza: string | null): void {
  const r = esMascotaArcade(raza) ? raza : null;
  try { if (r) guardado()?.setItem(CLAVE, r); else guardado()?.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  querida = r;
  if (!r) {
    acompanante?.destruir(); acompanante = null;
    if (vigia !== null) { clearInterval(vigia); vigia = null; }
    return;
  }
  if (acompanante) { acompanante.poner(r); return; }
  if (cargando) return;
  cargando = true;
  import("../mascotas3d/acompanante").then((m) => {
    cargando = false;
    if (!querida) return;
    acompanante = m.crearAcompanante(querida);
    companeroTriste(tristeza);
    vigia ??= window.setInterval(() => acompanante?.mostrar(!document.querySelector(OCUPADO)), 500);
  }, () => { cargando = false; });
}

/** Que festeje un momento (al anotar una serie, por ejemplo). */
export function festejarCompanero(): void {
  acompanante?.festejar();
}

/**
 * Triste (gris y cabizbaja) mientras el poder de la mascota está apagado por la racha de poderes
 * (entrenador, 2026-12-06). Vuelve a la normal sola cuando la racha llega otra vez a 3.
 */
export function companeroTriste(si: boolean): void {
  tristeza = si;
  document.querySelector(".acompanante")?.classList.toggle("triste", si);
}
