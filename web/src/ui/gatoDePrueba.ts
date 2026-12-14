import { MODELOS } from "../mascotas3d/gatoModelos";
import type { Companera } from "./companero";

/**
 * El gato 3D nuevo, modelado en Blender, a prueba en un solo perfil antes de abrirlo a todas
 * (entrenador, 2026-12-14). Se reconoce al perfil por una huella de su nombre para no dejar el
 * nombre escrito en el repo.
 */
const HUELLA = 0xbb37a0a4;

/** Huella (FNV-1a) del primer nombre y primer apellido, sin acentos ni mayúsculas. */
export function huella(nombre: string): number {
  const limpio = nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().split(/\s+/).slice(0, 2).join(" ");
  let h = 0x811c9dc5;
  for (let i = 0; i < limpio.length; i++) h = Math.imul(h ^ limpio.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

export const esPerfilDePrueba = (nombre: string | undefined): boolean => !!nombre && huella(nombre) === HUELLA;

/**
 * La manada que se ve en el perfil de prueba: la líder sale con el modelo nuevo de su raza (si su
 * raza todavía no tiene, o no hay ninguna mascota, sale el gato naranja). Es solo lo que se
 * dibuja: no se guarda en ningún lado.
 */
export function conGatoNuevo(lista: Companera[]): Companera[] {
  if (!lista.length) return [{ id: "gato-de-prueba", raza: "naranja", nombre: "", lider: true, nuevo: true }];
  const lider = Math.max(0, lista.findIndex((m) => m.lider));
  return lista.map((m, i) => (i === lider ? { ...m, raza: MODELOS[m.raza] ? m.raza : "naranja", nuevo: true } : m));
}
