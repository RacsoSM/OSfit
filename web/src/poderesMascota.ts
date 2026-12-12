import type { CarteraArcade } from "./acciones";
import type { Companera } from "./ui/companero";

/**
 * Los poderes de las mascotas (entrenador, 2026-12-06; plan en
 * `docs/superpowers/plans/2026-12-06-poderes-mascotas.md`). Aquí solo los textos y cómo se
 * muestran: quien decide si el poder está activo y lo aplica es el servidor
 * (`functions/src/poderesMascota.ts`).
 */

/** GEMELO: `RACHA_MINIMA_PODER` en `functions/src/rachaPoderes.ts`. */
export const RACHA_MINIMA_PODER = 3;
/** GEMELO: `COMPRAS_GOLDEN` en `functions/src/poderesMascota.ts`. */
export const COMPRAS_GOLDEN = 5;

export const PODERES: Record<string, { nombre: string; texto: string }> = {
  pug: { nombre: "Siesta", texto: "1 revivida gratis al día en los juegos del Arcade." },
  golden: { nombre: "Buen chico", texto: `Cada ${COMPRAS_GOLDEN} compras en la tienda, la siguiente sale gratis.` },
  doberman: { nombre: "Guardián", texto: "Si alguien te intenta robar y le sale ATRAPADO, te quedas con sus monedas." },
  naranja: { nombre: "Glotón", texto: "1 moneda cada vez que haces récord personal en un juego del Arcade." },
  siames: { nombre: "Sigiloso", texto: "Tus robos cuestan 20% menos." },
  negro: { nombre: "Siete vidas", texto: "Si te sale ATRAPADO en un robo, recuperas la mitad de lo que pagaste." },
  reno: { nombre: "Comodín de Navidad", texto: "Cada semana recibes 1 comodín gratis para salvar tu racha (si tienes menos de 2 guardados)." },
};

/** Cuántas acompañan a la vez. GEMELO: `MAX_MANADA` en `functions/src/tiendaArcade.ts`. */
export const MAX_MANADA = 3;

/** Las que acompañan (la manada), con la líder primero, ya listas para la app. */
export function manadaDe(c: Pick<CarteraArcade, "mascota" | "mascotas" | "manada"> | null): Companera[] {
  const ids = [...(c?.mascota ? [c.mascota] : []), ...(c?.manada ?? [])];
  const r: Companera[] = [];
  for (const id of ids) {
    const m = c?.mascotas?.find((x) => x.id === id);
    if (m?.nombre && !r.some((y) => y.id === id) && r.length < MAX_MANADA) r.push({ id, raza: m.raza, nombre: m.nombre, lider: id === c?.mascota });
  }
  return r;
}

/** La raza de la líder (la mascota cuyo poder cuenta), o null. */
export function razaPuesta(c: Pick<CarteraArcade, "mascota" | "mascotas"> | null): string | null {
  return c?.mascotas?.find((m) => m.id === c.mascota)?.raza ?? null;
}

/** Si el poder de la mascota puesta está activo. */
export function poderActivo(c: Pick<CarteraArcade, "mascota" | "rachaPoderes"> | null): boolean {
  return !!c?.mascota && (c.rachaPoderes ?? 0) >= RACHA_MINIMA_PODER;
}

/** La línea de estado de la mascota puesta. */
export function estadoPoder(c: Pick<CarteraArcade, "rachaPoderes">): string {
  const r = c.rachaPoderes ?? 0;
  return r >= RACHA_MINIMA_PODER
    ? `Poder activo, racha de ${r}`
    : `Poder apagado: necesitas racha de ${RACHA_MINIMA_PODER}, llevas ${r}`;
}

/** Golden activo y ya con sus compras: la siguiente sale gratis. */
export function siguienteGratis(c: Pick<CarteraArcade, "mascota" | "mascotas" | "rachaPoderes" | "comprasGolden"> | null): boolean {
  return !!c && razaPuesta(c) === "golden" && poderActivo(c) && (c.comprasGolden ?? 0) >= COMPRAS_GOLDEN;
}

/** Pug activo y sin usar la revivida de hoy. */
export function siestaDisponible(c: Pick<CarteraArcade, "mascota" | "mascotas" | "rachaPoderes" | "siestaUsada" | "hoy"> | null): boolean {
  return !!c && razaPuesta(c) === "pug" && poderActivo(c) && !!c.hoy && c.siestaUsada !== c.hoy;
}
