import { logger } from "firebase-functions";
import { db } from "./comun";
import { BANCOS_JEFES, bancoDeNivel, cuchilloDelJefe } from "./jefesHitIt";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";
import { BANNERS, NOMBRES_BANNER, BANNERS_NAVIDAD, carteraDesdeDoc, refCartera, temporadaNavidadActiva, type Banner } from "./tiendaArcade";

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

/** Lo que se le dio, para decírselo en la pantalla. */
export interface PremiosJefe { jefes: number[]; monedas: number; vidas: number; comodines: number; banners: Banner[] }

/**
 * Paga los premios de los jefes recién vencidos en la cartera del Arcade. Si falla, la partida ya
 * quedó guardada: se avisa en el registro y no se tira la respuesta.
 */
export async function darPremiosDeJefes(clienteId: string, jefes: readonly number[]): Promise<PremiosJefe | null> {
  if (jefes.length === 0) return null;
  const premio = sumarPremios(jefes);
  try {
    return await db().runTransaction(async (tx) => {
      const ref = refCartera(clienteId);
      const c = carteraDesdeDoc((await tx.get(ref)).data());
      const banners: Banner[] = [];
      const tiene: string[] = [...c.banners];
      let monedas = premio.monedas;
      for (let i = 0; i < premio.banners; i++) {
        const b = elegirBanner(tiene);
        if (b) { banners.push(b); tiene.push(b); } else monedas += MONEDAS_SI_TIENE_TODOS;
      }
      tx.set(ref, {
        monedas: c.monedas + monedas,
        vidas: c.vidas + premio.vidas,
        comodines: c.comodines + premio.comodines,
        ...(banners.length ? { banners: [...c.banners, ...banners] } : {}),
      }, { merge: true });
      anotarMovimiento(tx, clienteId, monedas, TEXTOS_MOVIMIENTO.hitItJefe(jefes.join(", ")));
      return { jefes: [...jefes], monedas, vidas: premio.vidas, comodines: premio.comodines, banners };
    });
  } catch (error) {
    logger.error("No se pudieron dar los premios de los jefes de Hit It", { clienteId, jefes, error });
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

export interface CuchilloDeJefe { nuevo: boolean; cuchillo: string | null }

/**
 * La primera vez que vence a un jefe gana su cuchillo (entrenador, 2026-12-10). Se anota el jefe
 * en `hitItJefes` de su cartera y el cuchillo en sus aspectos; las demás veces no pasa nada.
 */
export async function darCuchilloDeJefe(clienteId: string, jefe: string): Promise<CuchilloDeJefe> {
  return db().runTransaction(async (tx) => {
    const ref = refCartera(clienteId);
    const snap = await tx.get(ref);
    const vencidos = Array.isArray(snap.get("hitItJefes")) ? (snap.get("hitItJefes") as unknown[]).filter((x): x is string => typeof x === "string") : [];
    if (vencidos.includes(jefe)) return { nuevo: false, cuchillo: null };
    const c = carteraDesdeDoc(snap.data());
    const id = cuchilloDelJefe(jefe);
    const aspectos = c.aspectos ?? [];
    const gana = !aspectos.includes(id);
    tx.set(ref, { hitItJefes: [...vencidos, jefe], ...(gana ? { aspectos: [...aspectos, id] } : {}) }, { merge: true });
    return { nuevo: true, cuchillo: gana ? id : null };
  });
}
