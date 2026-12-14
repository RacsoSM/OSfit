import { claveBanco } from "./banco";
import type { EjercicioBanco } from "./datos";
import { palabrasDeGrupo, type Seccion } from "./grupos";

/**
 * La búsqueda de la pantalla "elegir" de Registro (entrenador, 2026-10-31). Sin acentos ni
 * mayúsculas (`claveBanco`, como el ligado de la rutina), sobre el nombre y los alias del banco,
 * y cada palabra de lo que escribe tiene que aparecer en alguna parte: "curl manc" encuentra
 * "Curl con mancuernas", "jalon" encuentra "Jalón al pecho".
 *
 * También busca por grupo muscular (entrenador, 2026-12-02): "triceps" trae todos los ejercicios
 * del grupo Tríceps, aunque su nombre no lo diga (un "Press francés").
 */

/**
 * El texto en que se busca: nombre, alias y las palabras de sus grupos (`palabrasDeGrupo`), ya
 * normalizados. Va en `data-buscar` de cada opción.
 */
export function textoBusqueda(e: Pick<EjercicioBanco, "nombre" | "alias">, grupos: readonly string[] = []): string {
  return [e.nombre, ...(e.alias ?? []), ...grupos.flatMap(palabrasDeGrupo)].map(claveBanco).join(" | ");
}

/**
 * En qué grupos sale cada ejercicio: las secciones de Registro donde aparece, o sea la lista que
 * armó el entrenador para cada grupo (si la armó; si no, el grupo del banco). Lo que quedó en
 * "Otros" usa su grupo de origen del banco (`EjercicioBanco.grupo`), si trae.
 */
export function gruposPorEjercicio(secciones: readonly Seccion[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const s of secciones) {
    for (const e of s.ejercicios) {
      const g = s.grupo ?? e.grupo;
      if (!g) continue;
      const lista = m.get(e.id) ?? [];
      if (!lista.includes(g)) lista.push(g);
      m.set(e.id, lista);
    }
  }
  return m;
}

/** Si un texto de `textoBusqueda` coincide con lo escrito. Vacío coincide con todo. */
export function coincide(texto: string, consulta: string): boolean {
  const palabras = claveBanco(consulta).split(" ").filter(Boolean);
  return palabras.every((p) => texto.includes(p));
}

/** Cuántos favoritos como máximo por grupo, y cuántas veces lo tiene que haber hecho para serlo. */
export const MAX_FAVORITOS = 5;
export const MIN_VECES_FAVORITO = 2;

/**
 * Los ejercicios que más hace la clienta en cada grupo (entrenador, 2026-12-14): por título de
 * sección, los ids de hasta `MAX_FAVORITOS` ejercicios que ha hecho al menos `MIN_VECES_FAVORITO`
 * veces (cuenta una por sesión), del más frecuente al menos; empata por el orden de la sección.
 * Sin historial no hay favoritos.
 */
export function favoritosPorSeccion(
  secciones: readonly Seccion[],
  sesiones: readonly { ejercicios: readonly { ejercicioId: string }[] }[] | null,
): Map<string, string[]> {
  const res = new Map<string, string[]>();
  if (!sesiones || sesiones.length === 0) return res;
  const veces = new Map<string, number>();
  for (const s of sesiones) {
    for (const id of new Set(s.ejercicios.map((e) => e.ejercicioId))) veces.set(id, (veces.get(id) ?? 0) + 1);
  }
  for (const s of secciones) {
    if (s.grupo?.startsWith("cardio")) continue;
    const orden = new Map(s.ejercicios.map((e, i) => [e.id, i]));
    const top = s.ejercicios
      .filter((e) => (veces.get(e.id) ?? 0) >= MIN_VECES_FAVORITO)
      .sort((a, b) => (veces.get(b.id)! - veces.get(a.id)!) || (orden.get(a.id)! - orden.get(b.id)!))
      .slice(0, MAX_FAVORITOS)
      .map((e) => e.id);
    if (top.length > 0) res.set(s.titulo, top);
  }
  return res;
}
