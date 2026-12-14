import { esMascotaArcade } from "../mascotasArcade";
import { conGatoNuevo } from "./gatoDePrueba";
import type { Acompanante } from "../mascotas3d/acompanante";

/**
 * Las mascotas que acompañan en la app (entrenador, 2026-12-06): la manada, hasta 3 a la vez, cada
 * una paseando por su lado. Aquí solo se decide cuáles salen; el dibujo en 3D (three.js) vive en
 * `mascotas3d/` y se descarga solo cuando hay alguna.
 *
 * Las que se eligieron se guardan también en el teléfono para que salgan desde que abre la app, sin
 * esperar al servidor. En los juegos y en los videos se esconden para no estorbar.
 */

/** Una de la manada, como la pinta la app. */
export interface Companera {
  id: string; raza: string; nombre: string; lider: boolean;
  /** Se dibuja con el modelo nuevo de Blender (solo el perfil de prueba, `gatoDePrueba.ts`). */
  nuevo?: boolean;
}

const CLAVE = "osfit.manada";
/** GEMELO: `MAX_MANADA` en `functions/src/tiendaArcade.ts`. */
const MAXIMO = 3;
const vivas = new Map<string, Acompanante>();
let querida: Companera[] = [];
let modulo: typeof import("../mascotas3d/acompanante") | null = null;
let cargando = false;
let vigia: number | null = null;
/** Poder apagado (racha de poderes debajo de 3): la líder se ve triste. */
let tristeza = false;
let gatoNuevo = false;

/** Se avisa antes de `ponerManada` cuando el perfil es el que prueba el gato nuevo. */
export function usarGatoNuevo(si: boolean): void { gatoNuevo = si; }

const OCUPADO = "#juego:not([hidden]), #kettlebell:not([hidden]), #boxjump:not([hidden]), #pesarun:not([hidden]), #turboshake:not([hidden]), #hitit:not([hidden]), #videos:not([hidden])";

/** Solo las que tienen forma de mascota de la tienda; máximo 3, una sola líder. */
export function limpiarManada(x: unknown): Companera[] {
  const r: Companera[] = [];
  for (const m of Array.isArray(x) ? x : []) {
    const c = m as Partial<Companera> | null;
    if (r.length >= MAXIMO || !c || typeof c.id !== "string" || !esMascotaArcade(c.raza) || r.some((y) => y.id === c.id)) continue;
    r.push({ id: c.id, raza: c.raza, nombre: typeof c.nombre === "string" ? c.nombre : "", lider: c.lider === true && !r.some((y) => y.lider) });
  }
  return r;
}

/** Las que quedaron guardadas en este teléfono. */
export function manadaGuardada(almacen: Pick<Storage, "getItem"> | null = guardado()): Companera[] {
  try { return limpiarManada(JSON.parse(almacen?.getItem(CLAVE) ?? "[]")); } catch { return []; }
}

function guardado(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

/** Pone la manada que acompaña (lista vacía: ninguna). */
export function ponerManada(lista: Companera[]): void {
  querida = limpiarManada(lista);
  try { if (querida.length) guardado()?.setItem(CLAVE, JSON.stringify(querida)); else guardado()?.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  if (gatoNuevo) querida = conGatoNuevo(querida);
  if (!querida.length) {
    for (const a of vivas.values()) a.destruir();
    vivas.clear();
    if (vigia !== null) { clearInterval(vigia); vigia = null; }
    return;
  }
  if (modulo) { acomodar(modulo); return; }
  if (cargando) return;
  cargando = true;
  import("../mascotas3d/acompanante").then((m) => {
    cargando = false;
    modulo = m;
    acomodar(m);
  }, () => { cargando = false; });
}

/** Quita las que ya no van, cambia las que cambiaron y crea las nuevas. */
function acomodar(m: typeof import("../mascotas3d/acompanante")): void {
  for (const [id, a] of vivas) if (!querida.some((q) => q.id === id)) { a.destruir(); vivas.delete(id); }
  for (const q of querida) {
    const a = vivas.get(q.id);
    if (a) a.poner(q.raza, q.nombre, q.nuevo);
    else vivas.set(q.id, m.crearAcompanante(q.raza, () => {}, q.nombre, q.nuevo));
  }
  companeroTriste(tristeza);
  if (querida.length) vigia ??= window.setInterval(() => {
    const ver = !document.querySelector(OCUPADO);
    for (const a of vivas.values()) a.mostrar(ver);
  }, 500);
}

/** Que festejen un momento (al anotar una serie, por ejemplo). */
export function festejarCompanero(): void {
  for (const a of vivas.values()) a.festejar();
}

/**
 * Triste (gris y cabizbaja) mientras el poder está apagado por la racha de poderes (entrenador,
 * 2026-12-06). Solo la líder: es la única con poder. Vuelve a la normal sola cuando la racha llega
 * otra vez a 3.
 */
export function companeroTriste(si: boolean): void {
  tristeza = si;
  for (const [id, a] of vivas) a.triste(si && querida.some((q) => q.id === id && q.lider));
}
