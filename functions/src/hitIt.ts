import { logger } from "firebase-functions";
import { db } from "./comun";
import { ASPECTOS } from "./aspectosArcade";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";
import { BANNERS, NOMBRES_BANNER, BANNERS_NAVIDAD, carteraDesdeDoc, refCartera, temporadaNavidadActiva, type Banner } from "./tiendaArcade";

/**
 * Hit It, el juego del Arcade de lanzar cuchillos a un blanco que gira (entrenador, 2026-12-10;
 * `docs/superpowers/specs/2026-12-10-hit-it-design.md`). Su puntuación es el nivel más alto que
 * pasó la clienta. Aquí lo que vive en el servidor: los premios de los jefes.
 *
 * GEMELO: `NIVELES`, `CADA_JEFE` y `NIVEL_MAXIMO` en `web/src/hitIt.ts`.
 */
export const NIVEL_MAXIMO = 100;
/** Un jefe cada 5 niveles: 20 jefes. */
export const CADA_JEFE = 5;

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

/** El cuchillo que suelta cada jefe (del 1 al 10), si suelta alguno; sale de `soloJefe` del catálogo de aspectos. */
export const cuchilloDeJefe = (jefe: number): string | null => ASPECTOS.find((a) => a.ranura === "cuchillo" && a.soloJefe === jefe)?.id ?? null;

/** Lo que se paga si ya tenía el cuchillo que suelta el jefe. */
export const MONEDAS_SI_TIENE_CUCHILLO = 3;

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
export interface PremiosJefe { jefes: number[]; monedas: number; vidas: number; comodines: number; banners: Banner[]; cuchillos: string[] }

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
      const cuchillos: string[] = [];
      const aspectos = [...(c.aspectos ?? [])];
      for (const j of jefes) {
        const id = cuchilloDeJefe(j);
        if (!id) continue;
        if (aspectos.includes(id)) monedas += MONEDAS_SI_TIENE_CUCHILLO;
        else { aspectos.push(id); cuchillos.push(id); }
      }
      tx.set(ref, {
        monedas: c.monedas + monedas,
        ...(cuchillos.length ? { aspectos } : {}),
        vidas: c.vidas + premio.vidas,
        comodines: c.comodines + premio.comodines,
        ...(banners.length ? { banners: [...c.banners, ...banners] } : {}),
      }, { merge: true });
      anotarMovimiento(tx, clienteId, monedas, TEXTOS_MOVIMIENTO.hitItJefe(jefes.join(", ")));
      return { jefes: [...jefes], monedas, vidas: premio.vidas, comodines: premio.comodines, banners, cuchillos };
    });
  } catch (error) {
    logger.error("No se pudieron dar los premios de los jefes de Hit It", { clienteId, jefes, error });
    return null;
  }
}

export { NOMBRES_BANNER };
