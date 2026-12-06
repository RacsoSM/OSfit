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
  "glaciar", "hierro", "codigo", "carbono", "pixel", "sakura", "ranita",
] as const;
export type Banner = (typeof BANNERS)[number];

/** Por ahora todos a 1 moneda, para probarla (entrenador, 2026-12-03). */
export const PRECIO_BANNER = 1;

export const esBanner = (x: unknown): x is Banner => typeof x === "string" && (BANNERS as readonly string[]).includes(x);

/**
 * El banner exclusivo del administrador (entrenador, 2026-12-03): no se vende ni se compra;
 * solo se lo puede poner quien tiene `esAdministrador`. GEMELO: `BANNER_ADMIN` en la web.
 */
export const BANNER_ADMIN = "admin";
export type BannerPuesto = Banner | typeof BANNER_ADMIN;

/**
 * Las mascotas (entrenador, 2026-12-06): peluches que se compran con monedas; la que se elige
 * (`mascota`) acompaña en la app caminando encima de la barra de abajo. Elegir una es el permiso
 * para que salga; `null` la quita. GEMELO: `MASCOTAS_ARCADE` en `web/src/mascotasArcade.ts`.
 */
export const MASCOTAS = ["pug", "golden", "doberman", "naranja", "siames", "negro"] as const;
export type Mascota = (typeof MASCOTAS)[number];
export const PRECIO_MASCOTA = 1;
export const esMascota = (x: unknown): x is Mascota => typeof x === "string" && (MASCOTAS as readonly string[]).includes(x);

export interface Cartera { monedas: number; banners: Banner[]; banner: BannerPuesto | null; mascotas: Mascota[]; mascota: Mascota | null }
/** Lo que ve la tienda: la cartera más los exclusivos que esta cuenta puede ponerse. */
export interface CarteraConExclusivos extends Cartera { exclusivos: string[] }

export function carteraDesdeDoc(d: DocumentData | undefined): Cartera {
  const monedas = typeof d?.monedas === "number" && Number.isFinite(d.monedas) && d.monedas > 0 ? Math.floor(d.monedas) : 0;
  const banners = Array.isArray(d?.banners) ? [...new Set((d!.banners as unknown[]).filter(esBanner))] : [];
  // El del administrador no está en `banners`: solo `ponerBanner` lo deja poner, y solo a él.
  const banner = d?.banner === BANNER_ADMIN ? BANNER_ADMIN
    : esBanner(d?.banner) && banners.includes(d!.banner as Banner) ? (d!.banner as Banner) : null;
  const mascotas = Array.isArray(d?.mascotas) ? [...new Set((d!.mascotas as unknown[]).filter(esMascota))] : [];
  const mascota = esMascota(d?.mascota) && mascotas.includes(d!.mascota as Mascota) ? (d!.mascota as Mascota) : null;
  return { monedas, banners, banner, mascotas, mascota };
}

/** La cartera después de comprar, o el motivo por el que no se puede. */
export function comprar(c: Cartera, banner: Banner): Cartera | "ya_lo_tienes" | "sin_monedas" {
  if (c.banners.includes(banner)) return "ya_lo_tienes";
  if (c.monedas < PRECIO_BANNER) return "sin_monedas";
  return { ...c, monedas: c.monedas - PRECIO_BANNER, banners: [...c.banners, banner] };
}

/** Lo mismo para una mascota. */
export function comprarMascotaEn(c: Cartera, mascota: Mascota): Cartera | "ya_lo_tienes" | "sin_monedas" {
  if (c.mascotas.includes(mascota)) return "ya_lo_tienes";
  if (c.monedas < PRECIO_MASCOTA) return "sin_monedas";
  return { ...c, monedas: c.monedas - PRECIO_MASCOTA, mascotas: [...c.mascotas, mascota] };
}

async function esAdministrador(clienteId: string): Promise<boolean> {
  return (await db().collection("clientes").doc(clienteId).get()).get("esAdministrador") === true;
}

/** Mientras se prueba, solo el administrador. Quitarlo es borrar esta revisión y la de la web. */
async function exigirAdministrador(clienteId: string): Promise<void> {
  if (!(await esAdministrador(clienteId))) throw new HttpsError("permission-denied", "sin_tienda");
}

export const exclusivosDe = (admin: boolean): string[] => (admin ? [BANNER_ADMIN] : []);

/** Si ese banner (o ninguno) se lo puede poner quien tiene esa cartera. */
export function puedePoner(c: Cartera, banner: BannerPuesto | null, admin: boolean): boolean {
  if (banner === null) return true;
  if (banner === BANNER_ADMIN) return admin;
  return c.banners.includes(banner);
}

const ref = (clienteId: string) => db().collection("tiendaArcade").doc(clienteId);

export const miTiendaArcade = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const c: CarteraConExclusivos = { ...carteraDesdeDoc((await ref(clienteId).get()).data()), exclusivos: exclusivosDe(await esAdministrador(clienteId)) };
  return c;
});

export const comprarBanner = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const banner = (request.data as { banner?: unknown } | null)?.banner;
  if (!esBanner(banner)) throw new HttpsError("invalid-argument", "banner_invalido");
  const admin = await esAdministrador(clienteId);
  return db().runTransaction(async (tx) => {
    const r = comprar(carteraDesdeDoc((await tx.get(ref(clienteId))).data()), banner);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), r, { merge: true });
    return { ...r, exclusivos: exclusivosDe(admin) };
  });
});

/** Ponerse uno de los suyos, o quitárselo (`banner: null`). */
export const ponerBanner = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const banner = (request.data as { banner?: unknown } | null)?.banner ?? null;
  if (banner !== null && banner !== BANNER_ADMIN && !esBanner(banner)) throw new HttpsError("invalid-argument", "banner_invalido");
  const admin = await esAdministrador(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    if (!puedePoner(c, banner, admin)) throw new HttpsError("failed-precondition", banner === BANNER_ADMIN ? "solo_administrador" : "no_lo_tienes");
    tx.set(ref(clienteId), { banner }, { merge: true });
    return { ...c, banner, exclusivos: exclusivosDe(admin) };
  });
});

/** El banner que trae puesto cada quien, para el marcador de los juegos. */
export async function bannersPuestos(): Promise<Map<string, BannerPuesto>> {
  const snap = await db().collection("tiendaArcade").get();
  const m = new Map<string, BannerPuesto>();
  for (const d of snap.docs) {
    const b = carteraDesdeDoc(d.data()).banner;
    if (b) m.set(d.id, b);
  }
  return m;
}

export const comprarMascota = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const mascota = (request.data as { mascota?: unknown } | null)?.mascota;
  if (!esMascota(mascota)) throw new HttpsError("invalid-argument", "mascota_invalida");
  return db().runTransaction(async (tx) => {
    const r = comprarMascotaEn(carteraDesdeDoc((await tx.get(ref(clienteId))).data()), mascota);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { monedas: r.monedas, mascotas: r.mascotas }, { merge: true });
    return { ...r, exclusivos: exclusivosDe(true) };
  });
});

/** Elegir la mascota que acompaña en la app (una de las suyas), o ninguna (`mascota: null`). */
export const ponerMascota = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
  const mascota = (request.data as { mascota?: unknown } | null)?.mascota ?? null;
  if (mascota !== null && !esMascota(mascota)) throw new HttpsError("invalid-argument", "mascota_invalida");
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    if (mascota !== null && !c.mascotas.includes(mascota)) throw new HttpsError("failed-precondition", "no_lo_tienes");
    tx.set(ref(clienteId), { mascota }, { merge: true });
    return { ...c, mascota, exclusivos: exclusivosDe(true) };
  });
});
