import type { DocumentData } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";

/**
 * La tienda del Arcade (entrenador, 2026-12-03): banners para el renglón de cada quien en el
 * marcador de Records de los juegos (`docs/propuestas/banners-marcador.html`). Se pagan con
 * monedas, que todavía no se ganan: por ahora solo el administrador la ve y sus monedas se
 * pusieron a mano.
 *
 * Cada quien tiene `tiendaArcade/{clienteId}`: `monedas`, `banners` (los comprados) y `banner`
 * (el que trae puesto, o null). Solo estas funciones lo escriben (las reglas no abren la
 * colección), así nadie se regala monedas ni banners.
 */

/** El catálogo, en el orden de la tienda. GEMELO: `BANNERS` en `web/src/ui/tiendaArcade.ts`. */
export const BANNERS = [
  "dorado", "llamarada", "galaxia", "tormenta", "holograma", "atardecer",
  "glaciar", "hierro", "codigo", "carbono", "pixel", "sakura",
] as const;
export type Banner = (typeof BANNERS)[number];

/** Por ahora todos a 1 moneda, para probarla (entrenador, 2026-12-03). */
export const PRECIO_BANNER = 1;

export const esBanner = (x: unknown): x is Banner => typeof x === "string" && (BANNERS as readonly string[]).includes(x);

export interface Cartera { monedas: number; banners: Banner[]; banner: Banner | null }

export function carteraDesdeDoc(d: DocumentData | undefined): Cartera {
  const monedas = typeof d?.monedas === "number" && Number.isFinite(d.monedas) && d.monedas > 0 ? Math.floor(d.monedas) : 0;
  const banners = Array.isArray(d?.banners) ? [...new Set((d!.banners as unknown[]).filter(esBanner))] : [];
  const banner = esBanner(d?.banner) && banners.includes(d!.banner as Banner) ? (d!.banner as Banner) : null;
  return { monedas, banners, banner };
}

/** La cartera después de comprar, o el motivo por el que no se puede. */
export function comprar(c: Cartera, banner: Banner): Cartera | "ya_lo_tienes" | "sin_monedas" {
  if (c.banners.includes(banner)) return "ya_lo_tienes";
  if (c.monedas < PRECIO_BANNER) return "sin_monedas";
  return { monedas: c.monedas - PRECIO_BANNER, banners: [...c.banners, banner], banner: c.banner };
}

/** Mientras se prueba, solo el administrador. Quitarlo es borrar esta revisión y la de la web. */
async function exigirAdministrador(clienteId: string): Promise<void> {
  const admin = (await db().collection("clientes").doc(clienteId).get()).get("esAdministrador");
  if (admin !== true) throw new HttpsError("permission-denied", "sin_tienda");
}

const ref = (clienteId: string) => db().collection("tiendaArcade").doc(clienteId);

export const miTiendaArcade = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  return carteraDesdeDoc((await ref(clienteId).get()).data());
});

export const comprarBanner = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const banner = (request.data as { banner?: unknown } | null)?.banner;
  if (!esBanner(banner)) throw new HttpsError("invalid-argument", "banner_invalido");
  return db().runTransaction(async (tx) => {
    const r = comprar(carteraDesdeDoc((await tx.get(ref(clienteId))).data()), banner);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), r, { merge: true });
    return r;
  });
});

/** Ponerse uno de los suyos, o quitárselo (`banner: null`). */
export const ponerBanner = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const banner = (request.data as { banner?: unknown } | null)?.banner ?? null;
  if (banner !== null && !esBanner(banner)) throw new HttpsError("invalid-argument", "banner_invalido");
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    if (banner !== null && !c.banners.includes(banner)) throw new HttpsError("failed-precondition", "no_lo_tienes");
    tx.set(ref(clienteId), { banner }, { merge: true });
    return { ...c, banner };
  });
});

/** El banner que trae puesto cada quien, para el marcador de los juegos. */
export async function bannersPuestos(): Promise<Map<string, Banner>> {
  const snap = await db().collection("tiendaArcade").get();
  const m = new Map<string, Banner>();
  for (const d of snap.docs) {
    const b = carteraDesdeDoc(d.data()).banner;
    if (b) m.set(d.id, b);
  }
  return m;
}
