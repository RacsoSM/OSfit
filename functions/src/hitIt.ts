import { logger } from "firebase-functions";
import { db } from "./comun";
import { BANCOS_JEFES, bancoDeNivel, cuchilloDelJefe } from "./jefesHitIt";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";
import { BANNERS, NOMBRES_BANNER, BANNERS_NAVIDAD, carteraDesdeDoc, refCartera, temporadaNavidadActiva, type Banner, type PremioCofre } from "./tiendaArcade";

/**
 * Hit It, el juego del Arcade de lanzar cuchillos a un blanco que gira (entrenador, 2026-12-10;
 * `docs/superpowers/specs/2026-12-10-hit-it-design.md`). Su puntuación son los cuchillos que
 * clavó en un intento (entrenador, 2026-12-11), no el nivel: cada intento empieza en el nivel 1.
 * Aquí lo que vive en el servidor: qué puntuaciones son posibles y los premios de los jefes.
 *
 * GEMELO: `nivelDe` (cuchillos por nivel), `CADA_JEFE` y `NIVEL_MAXIMO` en `web/src/hitIt.ts`.
 */
export const NIVEL_MAXIMO = 100;
/** Un jefe cada 5 niveles: 20 jefes. */
export const CADA_JEFE = 5;

/**
 * Cuántos cuchillos hay que clavar en el nivel `n`: el mínimo y el máximo (en un nivel de jefe
 * depende de cuál salga). GEMELO: `nivelDe` en `web/src/hitIt.ts`.
 */
export function cuchillosDeNivel(n: number, maximo: boolean): number {
  const base = Math.min(n > 75 ? 10 : 9, 6 + Math.floor((n - 1) / 9));
  if (n < CADA_JEFE || n % CADA_JEFE !== 0) return base;
  return maximo ? Math.min(11, base + 4) : Math.min(10, base + 3);
}

/** Los cuchillos de los primeros `nivel` niveles, como mínimo o como máximo. */
export function cuchillosHasta(nivel: number, maximo: boolean): number {
  let t = 0;
  for (let n = 1; n <= Math.min(NIVEL_MAXIMO, Math.floor(nivel)); n++) t += cuchillosDeNivel(n, maximo);
  return t;
}

/** Lo más que puede valer una puntuación de Hit It: todos los niveles pasados. */
export const PUNTOS_MAXIMOS = cuchillosHasta(NIVEL_MAXIMO, true);

/**
 * Si `cuchillos` cuadra con haber pasado `nivel` niveles: al menos los de esos niveles y menos
 * que los del siguiente (quedó a medias; con el nivel 100 pasado no hay siguiente).
 */
export function puntuacionPosible(cuchillos: number, nivel: number): boolean {
  if (!Number.isInteger(nivel) || nivel < 0 || nivel > NIVEL_MAXIMO) return false;
  const piso = cuchillosHasta(nivel, false);
  const techo = cuchillosHasta(nivel, true) + (nivel < NIVEL_MAXIMO ? cuchillosDeNivel(nivel + 1, true) - 1 : 0);
  return cuchillos >= piso && cuchillos <= techo;
}

export interface PremioJefe { monedas: number; vidas: number; comodines: number; banners: number }

const VACIO: PremioJefe = { monedas: 0, vidas: 0, comodines: 0, banners: 0 };

/**
 * El premio de cada jefe, del 1 al 10 (entrenador, 2026-12-10): vida extra, tres jefes con 1
 * moneda, un banner al azar, 1 moneda (supuesto: no se dijo), un comodín, 1 moneda (supuesto),
 * otro banner al azar y 10 monedas al final. Cada uno se paga una sola vez.
 */
export const PREMIOS_JEFE: readonly PremioJefe[] = [
  { ...VACIO, vidas: 1 },
  { ...VACIO, monedas: 1 },
  { ...VACIO, monedas: 1 },
  { ...VACIO, monedas: 1 },
  { ...VACIO, banners: 1 },
  { ...VACIO, monedas: 1 },
  { ...VACIO, comodines: 1 },
  { ...VACIO, monedas: 1 },
  { ...VACIO, banners: 1 },
  { ...VACIO, monedas: 10 },
  // Del 11 al 20 (supuesto, 2026-12-10: el juego pasó a 100 niveles y no se dijo el premio).
  { ...VACIO, monedas: 2 },
  { ...VACIO, monedas: 2 },
  { ...VACIO, vidas: 1 },
  { ...VACIO, monedas: 2 },
  { ...VACIO, banners: 1 },
  { ...VACIO, monedas: 2 },
  { ...VACIO, comodines: 1 },
  { ...VACIO, monedas: 2 },
  { ...VACIO, banners: 1 },
  { ...VACIO, monedas: 20 },
];

/** Lo que se paga si el banner del premio ya no se puede dar porque tiene todos. */
export const MONEDAS_SI_TIENE_TODOS = 5;

/**
 * Los jefes que se vencen al pasar de `antes` a `ahora` niveles superados: los números de jefe
 * (1 a 20) cuyos niveles (5, 10, … 100) quedan después de `antes` y hasta `ahora`.
 */
export function jefesNuevos(antes: number, ahora: number): number[] {
  const tope = Math.min(Math.max(0, Math.floor(ahora)), NIVEL_MAXIMO);
  const desde = Math.max(0, Math.floor(antes));
  const r: number[] = [];
  for (let n = Math.floor(desde / CADA_JEFE) + 1; n * CADA_JEFE <= tope; n++) r.push(n);
  return r;
}

/** La suma de los premios de esos jefes (números del 1 al 10). */
export function sumarPremios(jefes: readonly number[]): PremioJefe {
  const t = { ...VACIO };
  for (const j of jefes) {
    const p = PREMIOS_JEFE[j - 1];
    if (!p) continue;
    t.monedas += p.monedas; t.vidas += p.vidas; t.comodines += p.comodines; t.banners += p.banners;
  }
  return t;
}

/** Un banner al azar de los que aún no tiene (sin los de Navidad fuera de temporada), o null si ya los tiene todos. */
export function elegirBanner(tiene: readonly string[], azar: () => number = Math.random, navidad: boolean = temporadaNavidadActiva()): Banner | null {
  const faltan = BANNERS.filter((b) => !tiene.includes(b) && (navidad || !BANNERS_NAVIDAD.has(b)));
  if (faltan.length === 0) return null;
  return faltan[Math.min(faltan.length - 1, Math.floor(azar() * faltan.length))]!;
}

/** Lo que se mandó a su cofre, para decírselo en la pantalla (`banners`: cuántos; el cuál se sortea al abrir el cofre). */
export interface PremiosJefe { jefes: number[]; monedas: number; vidas: number; comodines: number; banners: number }

/**
 * Manda los premios de los jefes recién vencidos al cofre del Arcade (entrenador, 2026-12-11: que
 * lleguen en un cofre y no directo). Cada jefe es un premio con id propio: si ya está en el cofre
 * o ya se cobró, no se repite. Si falla, la partida ya quedó guardada: se avisa en el registro.
 */
export async function darPremiosDeJefes(clienteId: string, jefes: readonly number[]): Promise<PremiosJefe | null> {
  if (jefes.length === 0) return null;
  try {
    return await db().runTransaction(async (tx) => {
      const ref = refCartera(clienteId);
      const c = carteraDesdeDoc((await tx.get(ref)).data());
      const ya = new Set([...(c.cofre ?? []).map((p) => p.id), ...(c.cobrados ?? [])]);
      const nuevos = jefes.filter((j) => !ya.has(`hitit_jefe_${j}`));
      if (nuevos.length === 0) return null;
      const premios: PremioCofre[] = nuevos.map((j) => {
        const p = PREMIOS_JEFE[j - 1] ?? VACIO;
        return {
          id: `hitit_jefe_${j}`, tipo: "jefe" as const, texto: `Jefe ${j} de Hit It`, monedas: p.monedas, vidas: p.vidas,
          ...(p.comodines ? { comodines: p.comodines } : {}), ...(p.banners ? { banners: p.banners } : {}),
        };
      });
      tx.set(ref, { cofre: [...(c.cofre ?? []), ...premios] }, { merge: true });
      const t = sumarPremios(nuevos);
      return { jefes: nuevos, monedas: t.monedas, vidas: t.vidas, comodines: t.comodines, banners: t.banners };
    });
  } catch (error) {
    logger.error("No se pudieron mandar al cofre los premios de los jefes de Hit It", { clienteId, jefes, error });
    return null;
  }
}

export { NOMBRES_BANNER };

/** El id del jefe si es uno del banco de ese nivel de jefe (5, 10, … 100), o null. */
export function jefeValido(jefe: unknown, nivel: unknown): string | null {
  if (typeof jefe !== "string" || typeof nivel !== "number" || !Number.isInteger(nivel)) return null;
  if (nivel < CADA_JEFE || nivel > NIVEL_MAXIMO || nivel % CADA_JEFE !== 0) return null;
  return BANCOS_JEFES[bancoDeNivel(nivel)]!.some((j) => j.id === jefe) ? jefe : null;
}

export interface CuchilloDeJefe { nuevo: boolean; cuchillo: string | null; /** Todos los jefes que ya venció (con este si es nuevo): para la pantalla de jefe descubierto. */ vencidos: string[] }

/**
 * La primera vez que vence a un jefe gana su cuchillo (entrenador, 2026-12-10). Se anota el jefe
 * en `hitItJefes` de su cartera y el cuchillo en sus aspectos; las demás veces no pasa nada.
 */
export async function darCuchilloDeJefe(clienteId: string, jefe: string): Promise<CuchilloDeJefe> {
  return db().runTransaction(async (tx) => {
    const ref = refCartera(clienteId);
    const snap = await tx.get(ref);
    const vencidos = Array.isArray(snap.get("hitItJefes")) ? (snap.get("hitItJefes") as unknown[]).filter((x): x is string => typeof x === "string") : [];
    if (vencidos.includes(jefe)) return { nuevo: false, cuchillo: null, vencidos };
    const c = carteraDesdeDoc(snap.data());
    const id = cuchilloDelJefe(jefe);
    const aspectos = c.aspectos ?? [];
    const gana = !aspectos.includes(id);
    tx.set(ref, { hitItJefes: [...vencidos, jefe], ...(gana ? { aspectos: [...aspectos, id] } : {}) }, { merge: true });
    return { nuevo: true, cuchillo: gana ? id : null, vencidos: [...vencidos, jefe] };
  });
}
