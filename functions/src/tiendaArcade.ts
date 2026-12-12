import { randomBytes, randomInt } from "node:crypto";
import type { DocumentData } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { limpiarNombre } from "./espacioTienda";
import { comodinDeNavidad, poderActivo, precioConGolden, puedeRecibirComodinNavidad, rachaPoderesDe, siestaDisponible } from "./poderesMascota";
import { RANURAS_ASPECTO, aspectoDe, esAspecto, esRanuraAspecto, type RanuraAspecto } from "./aspectosArcade";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";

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
  "santa", "nieve", "grinch",
] as const;
export type Banner = (typeof BANNERS)[number];
/** Cómo se llama cada banner (en Robos y en el historial de monedas). */
export const NOMBRES_BANNER: Record<Banner, string> = {
  dorado: "Dorado", llamarada: "Llamarada", galaxia: "Galaxia", tormenta: "Tormenta", holograma: "Holograma",
  atardecer: "Atardecer", glaciar: "Glaciar", hierro: "Hierro", codigo: "Código", carbono: "Carbono", pixel: "Pixel",
  sakura: "Sakura", ranita: "Ranita", santa: "Santa Claus", nieve: "Mono de nieve", grinch: "Grinch",
};
export const BANNERS_NAVIDAD: ReadonlySet<string> = new Set(["santa", "nieve", "grinch"]);
/** Fin de año 2026 en Mazatlán (UTC-7): 2026-12-31 23:59:59. */
export const FIN_NAVIDAD_MS = Date.parse("2027-01-01T07:00:00Z");
export const temporadaNavidadActiva = (ahora = Date.now()): boolean => ahora < FIN_NAVIDAD_MS;

/** Precios de la economía del Arcade (entrenador, 2026-12-06; `docs/backlog-2.md`, sección 29). */
export const PRECIO_BANNER = 10;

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
export const MASCOTAS = ["pug", "golden", "doberman", "naranja", "siames", "negro", "reno"] as const;
export type Mascota = (typeof MASCOTAS)[number];
/**
 * No se escoge la raza (entrenador, 2026-12-06): se compra "un perro" o "un gato" y aquí se sortea
 * cuál toca, entre las de esa especie que todavía no tiene. Así se van desbloqueando.
 */
export const ESPECIES = { perro: ["pug", "golden", "doberman"], gato: ["naranja", "siames", "negro"] } as const satisfies Record<string, readonly Mascota[]>;
export type Especie = keyof typeof ESPECIES;
export const esEspecie = (x: unknown): x is Especie => x === "perro" || x === "gato";
export const PRECIO_MASCOTA = 50;
/**
 * El reno navideño (entrenador, 2026-12-12): mascota de la temporada de Navidad, solo en la tienda
 * y mientras dure; no entra al sorteo de las cajas. Una por clienta.
 */
export const RENO = "reno" as const;
export const PRECIO_RENO = 65;
export const esMascota = (x: unknown): x is Mascota => typeof x === "string" && (MASCOTAS as readonly string[]).includes(x);

/**
 * Cada mascota es única y tiene nombre (entrenador, 2026-12-06): al adoptarla se le pone un nombre
 * que ya no se puede cambiar, y viaja con ella si se la roban. Se puede tener varias de la misma
 * raza (robadas). `nombre` es null solo entre la compra y el momento de nombrarla.
 */
export interface MascotaAdoptada { id: string; raza: Mascota; nombre: string | null }

const ID_MASCOTA = /^[a-z0-9]{6,24}$/;
export const nuevoIdMascota = (): string => randomBytes(6).toString("hex");

function mascotaDesdeDoc(x: unknown): MascotaAdoptada | null {
  if (!x || typeof x !== "object") return null;
  const { id, raza, nombre } = x as Record<string, unknown>;
  if (typeof id !== "string" || !ID_MASCOTA.test(id) || !esMascota(raza)) return null;
  return { id, raza, nombre: limpiarNombre(nombre) };
}

/** La raza de la mascota que trae puesta, o null. */
export function razaPuesta(c: Pick<Cartera, "mascota" | "mascotas">): Mascota | null {
  return c.mascotas.find((m) => m.id === c.mascota)?.raza ?? null;
}

/**
 * Vidas extra (entrenador, 2026-12-06): al morir en un juego del Arcade se gasta una para seguir
 * la misma partida. Se compran en la tienda (se guardan) o ahí mismo al morir (se usan al
 * instante). GEMELO: `PRECIO_VIDA` y `MAX_CONTINUAR` en `web/src/vidasArcade.ts`.
 */
export const PRECIO_VIDA = 3;

/**
 * Comodines extra para revivir la racha (entrenador, 2026-12-06): se compran y se guardan; se
 * gastan en `revivirRacha` solo cuando ya no le quedan comodines del mes. GEMELO: `PRECIO_COMODIN`
 * en `web/src/ui/tiendaArcade.ts`.
 */
export const PRECIO_COMODIN = 8;

export interface Cartera {
  /** `mascota`: el id de la que acompaña. */
  monedas: number; banners: Banner[]; banner: BannerPuesto | null; mascotas: MascotaAdoptada[]; mascota: string | null; vidas: number; comodines: number;
  /** Golden: compras hechas con su poder activo desde la última gratis. */
  comprasGolden?: number;
  /** Pug: el día (AAAA-MM-DD) en que ya se usó la revivida gratis. */
  siestaUsada?: string | null;
  /** Reno: el lunes (AAAA-MM-DD) de la semana en que ya recibió su comodín gratis. */
  renoComodin?: string;
  /**
   * Las que lo acompañan en la app (entrenador, 2026-12-06: "varias mascotas [...] conviviendo
   * conmigo"): hasta `MAX_MANADA` ids, todas con nombre. La líder (`mascota`) siempre está aquí y
   * es la única cuyo poder cuenta.
   */
  manada?: string[];
  /** Premios por abrir (`cofre.ts`): de la tabla semanal del Arcade y del gym. */
  cofre?: PremioCofre[];
  /** Los ids de los premios ya cobrados (los últimos), para no pagar dos veces. */
  cobrados?: string[];
  /** Lo que consiguió robando (`robos.ts`): en la lista de Robos sale como "Botín de alguien". */
  botin?: Botin;
  /** Aspectos estéticos por juego (`aspectosArcade.ts`). */
  aspectos?: string[];
  aspectoPuesto?: Partial<Record<RanuraAspecto, string>>;
}

/**
 * Lo robado (entrenador, 2026-12-06: que no se sepa quién robó). Al leer se recorta a lo que de
 * verdad tiene: si gastó la vida robada, ya no hay botín de vidas.
 */
export interface Botin { mascotas: string[]; banners: Banner[]; vidas: number; comodines: number; aspectos?: string[] }

export const BOTIN_VACIO: Botin = { mascotas: [], banners: [], vidas: 0, comodines: 0, aspectos: [] };

export function botinDe(c: Pick<Cartera, "botin">): Botin { return c.botin ?? BOTIN_VACIO; }

function botinDesdeDoc(x: unknown, c: Pick<Cartera, "mascotas" | "banners" | "vidas" | "comodines" | "aspectos">): Botin {
  const b = (x ?? {}) as Record<string, unknown>;
  const ids = (y: unknown) => (Array.isArray(y) ? [...new Set(y.filter((z): z is string => typeof z === "string"))] : []);
  const n = (y: unknown) => (typeof y === "number" && Number.isFinite(y) && y > 0 ? Math.floor(y) : 0);
  return {
    mascotas: ids(b.mascotas).filter((id) => c.mascotas.some((m) => m.id === id)),
    banners: ids(b.banners).filter((id): id is Banner => c.banners.includes(id as Banner)),
    vidas: Math.min(n(b.vidas), c.vidas),
    comodines: Math.min(n(b.comodines), c.comodines),
    aspectos: ids(b.aspectos).filter((id) => (c.aspectos ?? []).includes(id)),
  };
}

/** Un premio del cofre. `id` único: `arcade_<lunes>_<juego>`, `entreno_<fecha>`, `semana_<lunes>`, `mes_<AAAA-MM>`. */
/**
 * Un premio del cofre. Los de los jefes de Hit It (2026-12-11) también pueden traer comodines y
 * banners: el banner se elige al azar al abrir el cofre y `bannersDados` dice cuáles le tocaron.
 */
export interface PremioCofre { id: string; tipo: "arcade" | "entreno" | "semana" | "mes" | "regalo" | "jefe"; texto: string; monedas: number; vidas: number; comodines?: number; banners?: number; bannersDados?: string[] }

/**
 * El regalo de bienvenida (entrenador, 2026-12-06: "le daremos a todos 10 monedas solo por
 * empezar"): llega al cofre la primera vez que abre el Arcade, una sola vez por persona (también a
 * quien se inscriba después). Mientras siga en el cofre, la web muestra la bienvenida.
 */
export const MONEDAS_BIENVENIDA = 10;
export const PREMIO_BIENVENIDA: PremioCofre = { id: "bienvenida", tipo: "regalo", texto: "Regalo de bienvenida", monedas: MONEDAS_BIENVENIDA, vidas: 0 };

/** El cofre con el regalo, si todavía no se le ha dado; `null` si ya se le dio. */
export function cofreConBienvenida(c: Cartera, yaSeDio: boolean): PremioCofre[] | null {
  if (yaSeDio || (c.cobrados ?? []).includes(PREMIO_BIENVENIDA.id) || (c.cofre ?? []).some((p) => p.id === PREMIO_BIENVENIDA.id)) return null;
  return [PREMIO_BIENVENIDA, ...(c.cofre ?? [])];
}

function premioDesdeDoc(x: unknown): PremioCofre | null {
  const p = x as Partial<PremioCofre> | null;
  if (!p || typeof p.id !== "string" || !p.id || typeof p.texto !== "string") return null;
  if (p.tipo !== "arcade" && p.tipo !== "entreno" && p.tipo !== "semana" && p.tipo !== "mes" && p.tipo !== "regalo" && p.tipo !== "jefe") return null;
  const n = (v: unknown): number => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : 0);
  return { id: p.id, tipo: p.tipo, texto: p.texto, monedas: n(p.monedas), vidas: n(p.vidas), ...(n(p.comodines) ? { comodines: n(p.comodines) } : {}), ...(n(p.banners) ? { banners: n(p.banners) } : {}) };
}

/** Cuántas lo acompañan a la vez. GEMELO: `MAX_MANADA` en `web/src/poderesMascota.ts`. */
export const MAX_MANADA = 3;

/** Las que lo acompañan (ids), con la líder primero si no estaba. */
export function manadaDe(c: Pick<Cartera, "mascota" | "mascotas" | "manada">): string[] {
  const conNombre = (id: string): boolean => c.mascotas.some((m) => m.id === id && !!m.nombre);
  const r: string[] = [];
  if (c.mascota && conNombre(c.mascota)) r.push(c.mascota);
  for (const id of c.manada ?? []) if (r.length < MAX_MANADA && !r.includes(id) && conNombre(id)) r.push(id);
  return r;
}

/**
 * Que una lo acompañe (`si`) o que se quede guardada. La primera que entra queda de líder; si se
 * guarda a la líder, la siguiente toma su lugar.
 */
export function acompanarEn(c: Cartera, id: string, si: boolean): Cartera | "no_la_tienes" | "sin_nombre" | "manada_llena" {
  const m = c.mascotas.find((x) => x.id === id);
  if (!m) return "no_la_tienes";
  const manada = manadaDe(c);
  if (si) {
    if (!m.nombre) return "sin_nombre";
    if (manada.includes(id)) return { ...c, manada };
    if (manada.length >= MAX_MANADA) return "manada_llena";
    return { ...c, manada: [...manada, id], mascota: c.mascota && manada.includes(c.mascota) ? c.mascota : id };
  }
  const queda = manada.filter((x) => x !== id);
  return { ...c, manada: queda, mascota: c.mascota === id || !c.mascota ? (queda[0] ?? null) : c.mascota };
}

/** Hacer líder a una (si no lo acompañaba, entra a la manada). */
export function liderEn(c: Cartera, id: string): Cartera | "no_la_tienes" | "sin_nombre" | "manada_llena" {
  const r = acompanarEn(c, id, true);
  return typeof r === "string" ? r : { ...r, mascota: id };
}
/** Lo que ve la tienda: la cartera más los exclusivos que esta cuenta puede ponerse. */
export interface CarteraConExclusivos extends Cartera { exclusivos: string[] }

export function carteraDesdeDoc(d: DocumentData | undefined): Cartera {
  const monedas = typeof d?.monedas === "number" && Number.isFinite(d.monedas) && d.monedas > 0 ? Math.floor(d.monedas) : 0;
  const banners = Array.isArray(d?.banners) ? [...new Set((d!.banners as unknown[]).filter(esBanner))] : [];
  // El del administrador no está en `banners`: solo `ponerBanner` lo deja poner, y solo a él.
  const banner = d?.banner === BANNER_ADMIN ? BANNER_ADMIN
    : esBanner(d?.banner) && banners.includes(d!.banner as Banner) ? (d!.banner as Banner) : null;
  // Las de antes de los nombres (solo la raza, un string) ya no cuentan.
  const mascotas: MascotaAdoptada[] = [];
  for (const x of Array.isArray(d?.mascotas) ? (d!.mascotas as unknown[]) : []) {
    const m = mascotaDesdeDoc(x);
    if (m && !mascotas.some((y) => y.id === m.id)) mascotas.push(m);
  }
  const mascota = typeof d?.mascota === "string" && mascotas.some((m) => m.id === d.mascota) ? (d.mascota as string) : null;
  const vidas = typeof d?.vidas === "number" && Number.isFinite(d.vidas) && d.vidas > 0 ? Math.floor(d.vidas) : 0;
  const comodines = typeof d?.comodines === "number" && Number.isFinite(d.comodines) && d.comodines > 0 ? Math.floor(d.comodines) : 0;
  const comprasGolden = typeof d?.comprasGolden === "number" && Number.isFinite(d.comprasGolden) && d.comprasGolden > 0 ? Math.floor(d.comprasGolden) : 0;
  const siestaUsada = typeof d?.siestaUsada === "string" ? d.siestaUsada : null;
  const renoComodin = typeof d?.renoComodin === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.renoComodin) ? d.renoComodin : null;
  const manadaCruda = Array.isArray(d?.manada) ? (d!.manada as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const manada = manadaDe({ mascota, mascotas, manada: manadaCruda });
  const cofre: PremioCofre[] = [];
  for (const x of Array.isArray(d?.cofre) ? (d!.cofre as unknown[]) : []) {
    const p = premioDesdeDoc(x);
    if (p && !cofre.some((y) => y.id === p.id)) cofre.push(p);
  }
  const cobrados = Array.isArray(d?.cobrados) ? (d!.cobrados as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const aspectos = Array.isArray(d?.aspectos) ? [...new Set((d!.aspectos as unknown[]).filter(esAspecto))] : [];
  const puestoCrudo = (d?.aspectoPuesto ?? {}) as Record<string, unknown>;
  const aspectoPuesto: Partial<Record<RanuraAspecto, string>> = {};
  for (const r of RANURAS_ASPECTO) {
    const val = puestoCrudo[r];
    if (typeof val === "string" && aspectos.includes(val) && aspectoDe(val)?.ranura === r) aspectoPuesto[r] = val;
  }
  const botin = botinDesdeDoc(d?.botin, { mascotas, banners, vidas, comodines, aspectos });
  return { monedas, banners, banner, mascotas, mascota: mascota && manada.includes(mascota) ? mascota : null, vidas, comodines, comprasGolden, siestaUsada, ...(renoComodin ? { renoComodin } : {}), manada, cofre, cobrados, botin, aspectos, aspectoPuesto };
}

/** La cartera después de comprar, o el motivo por el que no se puede. */
export function comprar(c: Cartera, banner: Banner, precio = PRECIO_BANNER): Cartera | "ya_lo_tienes" | "sin_monedas" {
  if (c.banners.includes(banner)) return "ya_lo_tienes";
  if (c.monedas < precio) return "sin_monedas";
  return { ...c, monedas: c.monedas - precio, banners: [...c.banners, banner] };
}

export function comprarAspectoEn(c: Cartera, id: string, precio: number): Cartera | "ya_lo_tienes" | "sin_monedas" {
  const lista = c.aspectos ?? [];
  if (lista.includes(id)) return "ya_lo_tienes";
  if (c.monedas < precio) return "sin_monedas";
  return { ...c, monedas: c.monedas - precio, aspectos: [...lista, id] };
}

/**
 * Comprar una mascota de esa especie: toca una al azar de las que todavía no tiene. Devuelve la
 * cartera y la que tocó, o el motivo por el que no se puede.
 */
export function comprarMascotaEn(c: Cartera, especie: Especie, azar: () => number = Math.random, precio = PRECIO_MASCOTA, id: string = nuevoIdMascota()): { cartera: Cartera; nueva: MascotaAdoptada } | "ya_las_tienes" | "sin_monedas" {
  const faltan = ESPECIES[especie].filter((r) => !c.mascotas.some((m) => m.raza === r));
  if (!faltan.length) return "ya_las_tienes";
  if (c.monedas < precio) return "sin_monedas";
  const nueva: MascotaAdoptada = { id, raza: faltan[Math.min(faltan.length - 1, Math.floor(azar() * faltan.length))]!, nombre: null };
  return { cartera: { ...c, monedas: c.monedas - precio, mascotas: [...c.mascotas, nueva] }, nueva };
}

/** Comprar el reno navideño: solo en temporada y una sola vez (si te lo robaron, puedes comprarlo otra vez). */
export function comprarRenoEn(c: Cartera, ahora = Date.now(), precio = PRECIO_RENO, id: string = nuevoIdMascota()): { cartera: Cartera; nueva: MascotaAdoptada } | "temporada_terminada" | "ya_las_tienes" | "sin_monedas" {
  if (!temporadaNavidadActiva(ahora)) return "temporada_terminada";
  if (c.mascotas.some((m) => m.raza === RENO)) return "ya_las_tienes";
  if (c.monedas < precio) return "sin_monedas";
  const nueva: MascotaAdoptada = { id, raza: RENO, nombre: null };
  return { cartera: { ...c, monedas: c.monedas - precio, mascotas: [...c.mascotas, nueva] }, nueva };
}

/** Ponerle nombre a una mascota que todavía no tiene: una sola vez, ya no se puede cambiar. */
export function nombrarMascotaEn(c: Cartera, id: string, nombreCrudo: unknown): Cartera | "no_la_tienes" | "ya_tiene_nombre" | "nombre_invalido" {
  const m = c.mascotas.find((x) => x.id === id);
  if (!m) return "no_la_tienes";
  if (m.nombre) return "ya_tiene_nombre";
  const nombre = limpiarNombre(nombreCrudo);
  if (!nombre) return "nombre_invalido";
  return { ...c, mascotas: c.mascotas.map((x) => (x.id === id ? { ...x, nombre } : x)) };
}

/** Comprar una vida para guardarla. */
export function comprarVidaEn(c: Cartera, precio = PRECIO_VIDA): Cartera | "sin_monedas" {
  if (c.monedas < precio) return "sin_monedas";
  return { ...c, monedas: c.monedas - precio, vidas: c.vidas + 1 };
}

/**
 * Gastar una vida para seguir jugando: una de las guardadas o, con `comprar`, una pagada en ese
 * momento. Sin `comprar` nunca toca las monedas, para no cobrar sin que se haya pedido.
 */
export function usarVidaEn(c: Cartera, comprar: boolean, siestaHoy: string | null = null): Cartera | "sin_vidas" | "sin_monedas" {
  // Pug activo: la revivida gratis del día va antes que todo y no toca vidas ni monedas.
  if (siestaHoy !== null) return { ...c, siestaUsada: siestaHoy };
  if (c.vidas > 0) return { ...c, vidas: c.vidas - 1 };
  if (!comprar) return "sin_vidas";
  if (c.monedas < PRECIO_VIDA) return "sin_monedas";
  return { ...c, monedas: c.monedas - PRECIO_VIDA };
}

/** Comprar un comodín extra para revivir la racha. */
export function comprarComodinEn(c: Cartera, precio = PRECIO_COMODIN): Cartera | "sin_monedas" {
  if (c.monedas < precio) return "sin_monedas";
  return { ...c, monedas: c.monedas - precio, comodines: c.comodines + 1 };
}

async function esAdministrador(clienteId: string): Promise<boolean> {
  return (await db().collection("clientes").doc(clienteId).get()).get("esAdministrador") === true;
}

/** Para `revivirRacha`: el doc de su cartera (las transacciones de allá lo leen y lo escriben). */
export const refCartera = (clienteId: string) => db().collection("tiendaArcade").doc(clienteId);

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
  const [doc, admin, racha] = await Promise.all([ref(clienteId).get(), esAdministrador(clienteId), rachaPoderesDe(clienteId)]);
  let cartera = carteraDesdeDoc(doc.data());
  // La primera vez: el regalo de bienvenida al cofre (en transacción, para no darlo dos veces).
  if (doc.get("bienvenidaDada") !== true) {
    cartera = await db().runTransaction(async (tx) => {
      const d = await tx.get(ref(clienteId));
      const actual = carteraDesdeDoc(d.data());
      const cofre = cofreConBienvenida(actual, d.get("bienvenidaDada") === true);
      if (!cofre) return actual;
      tx.set(ref(clienteId), { cofre, bienvenidaDada: true }, { merge: true });
      return { ...actual, cofre };
    });
  }
  // Reno: el comodín gratis de la semana (si es la líder, con racha, y es la primera vez de la semana).
  if (puedeRecibirComodinNavidad(cartera, racha, hoyEnMazatlan())) {
    cartera = await db().runTransaction(async (tx) => {
      const actual = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
      const r = comodinDeNavidad(actual, racha, hoyEnMazatlan());
      if (!r.otorgado) return actual;
      tx.set(ref(clienteId), { comodines: r.cartera.comodines, renoComodin: r.cartera.renoComodin }, { merge: true });
      return r.cartera;
    });
  }
  const c: CarteraConExclusivos = { ...cartera, exclusivos: exclusivosDe(admin) };
  // Los jefes de Hit It que ya venció (para la colección del juego).
  const hitItJefes = Array.isArray(doc.get("hitItJefes")) ? (doc.get("hitItJefes") as unknown[]).filter((x): x is string => typeof x === "string") : [];
  return { ...c, rachaPoderes: racha, hoy: hoyEnMazatlan(), hitItJefes };
});

export const comprarBanner = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const banner = (request.data as { banner?: unknown } | null)?.banner;
  if (!esBanner(banner)) throw new HttpsError("invalid-argument", "banner_invalido");
  if (BANNERS_NAVIDAD.has(banner) && !temporadaNavidadActiva()) throw new HttpsError("failed-precondition", "temporada_terminada");
  const [admin, racha] = await Promise.all([esAdministrador(clienteId), rachaPoderesDe(clienteId)]);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    const g = precioConGolden(c, PRECIO_BANNER, poderActivo(c, racha, "golden"));
    const r = comprar(c, banner, g.precio);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { monedas: r.monedas, banners: r.banners, comprasGolden: g.comprasGolden }, { merge: true });
    anotarMovimiento(tx, clienteId, r.monedas - c.monedas, `Banner ${NOMBRES_BANNER[banner]}`);
    return { ...r, comprasGolden: g.comprasGolden, exclusivos: exclusivosDe(admin), rachaPoderes: racha, hoy: hoyEnMazatlan(), gratis: g.precio === 0 };
  });
});

export const comprarAspecto = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const id = (request.data as { aspecto?: unknown } | null)?.aspecto;
  const ficha = aspectoDe(id);
  if (!ficha) throw new HttpsError("invalid-argument", "aspecto_invalido");
  if (ficha.temporada === "navidad" && !temporadaNavidadActiva()) throw new HttpsError("failed-precondition", "temporada_terminada");
  if (ficha.soloJefe || ficha.retirado) throw new HttpsError("failed-precondition", "solo_de_jefe");
  const racha = await rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    const g = precioConGolden(c, ficha.precio, poderActivo(c, racha, "golden"));
    const r = comprarAspectoEn(c, ficha.id, g.precio);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    const puesto = { ...(r.aspectoPuesto ?? {}), [ficha.ranura]: ficha.id };
    tx.set(ref(clienteId), { monedas: r.monedas, aspectos: r.aspectos, aspectoPuesto: puesto, comprasGolden: g.comprasGolden }, { merge: true });
    anotarMovimiento(tx, clienteId, r.monedas - c.monedas, ficha.nombre);
    return { ...r, aspectoPuesto: puesto, comprasGolden: g.comprasGolden, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy: hoyEnMazatlan(), gratis: g.precio === 0 };
  });
});

export const ponerAspecto = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { ranura?: unknown; aspecto?: unknown };
  if (!esRanuraAspecto(d.ranura)) throw new HttpsError("invalid-argument", "ranura_invalida");
  const ranura = d.ranura;
  const id = d.aspecto == null ? null : typeof d.aspecto === "string" ? d.aspecto : undefined;
  if (id === undefined) throw new HttpsError("invalid-argument", "aspecto_invalido");
  if (id !== null) {
    const f = aspectoDe(id);
    if (!f || f.ranura !== ranura) throw new HttpsError("invalid-argument", "aspecto_invalido");
  }
  const racha = await rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    if (id !== null && !(c.aspectos ?? []).includes(id)) throw new HttpsError("failed-precondition", "no_lo_tienes");
    const aspectoPuesto = { ...(c.aspectoPuesto ?? {}) };
    if (id === null) delete aspectoPuesto[ranura];
    else aspectoPuesto[ranura] = id;
    tx.set(ref(clienteId), { aspectoPuesto }, { merge: true });
    return { ...c, aspectoPuesto, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy: hoyEnMazatlan() };
  });
});

/** Ponerse uno de los suyos, o quitárselo (`banner: null`). */
export const ponerBanner = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const banner = (request.data as { banner?: unknown } | null)?.banner ?? null;
  if (banner !== null && banner !== BANNER_ADMIN && !esBanner(banner)) throw new HttpsError("invalid-argument", "banner_invalido");
  const admin = await esAdministrador(clienteId);
  const racha = rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    if (!puedePoner(c, banner, admin)) throw new HttpsError("failed-precondition", banner === BANNER_ADMIN ? "solo_administrador" : "no_lo_tienes");
    tx.set(ref(clienteId), { banner }, { merge: true });
    return { ...c, banner, exclusivos: exclusivosDe(admin), rachaPoderes: await racha, hoy: hoyEnMazatlan() };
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
  const especie = (request.data as { especie?: unknown } | null)?.especie;
  if (!esEspecie(especie) && especie !== RENO) throw new HttpsError("invalid-argument", "especie_invalida");
  const racha = await rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    if (especie === RENO) {
      const r = comprarRenoEn(c);
      if (typeof r === "string") throw new HttpsError("failed-precondition", r);
      tx.set(ref(clienteId), { monedas: r.cartera.monedas, mascotas: r.cartera.mascotas }, { merge: true });
      anotarMovimiento(tx, clienteId, r.cartera.monedas - c.monedas, "Reno navideño");
      return { ...r.cartera, nueva: r.nueva.id, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy: hoyEnMazatlan(), gratis: false };
    }
    const g = precioConGolden(c, PRECIO_MASCOTA, poderActivo(c, racha, "golden"));
    const r = comprarMascotaEn(c, especie, () => randomInt(1_000_000) / 1_000_000, g.precio);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { monedas: r.cartera.monedas, mascotas: r.cartera.mascotas, comprasGolden: g.comprasGolden }, { merge: true });
    anotarMovimiento(tx, clienteId, r.cartera.monedas - c.monedas, especie === "perro" ? "Perro sorpresa" : "Gato sorpresa");
    return { ...r.cartera, comprasGolden: g.comprasGolden, nueva: r.nueva.id, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy: hoyEnMazatlan(), gratis: g.precio === 0 };
  });
});

/** Ponerle nombre a la que acaba de adoptar: `{mascota: id, nombre}`. Una sola vez. */
export const nombrarMascotaArcade = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { mascota?: unknown; nombre?: unknown };
  const id = typeof d.mascota === "string" ? d.mascota : "";
  const racha = rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const r = nombrarMascotaEn(carteraDesdeDoc((await tx.get(ref(clienteId))).data()), id, d.nombre);
    if (typeof r === "string") throw new HttpsError(r === "nombre_invalido" ? "invalid-argument" : "failed-precondition", r);
    tx.set(ref(clienteId), { mascotas: r.mascotas }, { merge: true });
    return { ...r, exclusivos: exclusivosDe(true), rachaPoderes: await racha, hoy: hoyEnMazatlan() };
  });
});

/** Hacer líder a una de las suyas (ya con nombre; si no lo acompañaba, entra a la manada), o ninguna (`mascota: null`, se guardan todas). */
export const ponerMascota = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const mascota = (request.data as { mascota?: unknown } | null)?.mascota ?? null;
  if (mascota !== null && typeof mascota !== "string") throw new HttpsError("invalid-argument", "mascota_invalida");
  const racha = rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    const r = mascota === null ? { ...c, mascota: null, manada: [] } : liderEn(c, mascota);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { mascota: r.mascota, manada: r.manada }, { merge: true });
    return { ...r, exclusivos: exclusivosDe(true), rachaPoderes: await racha, hoy: hoyEnMazatlan() };
  });
});

/** Que una lo acompañe en la app o que se quede guardada: `{mascota: id, si: boolean}`. */
export const acompanarMascota = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { mascota?: unknown; si?: unknown };
  if (typeof d.mascota !== "string" || typeof d.si !== "boolean") throw new HttpsError("invalid-argument", "mascota_invalida");
  const id = d.mascota, si = d.si;
  const racha = rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const r = acompanarEn(carteraDesdeDoc((await tx.get(ref(clienteId))).data()), id, si);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { mascota: r.mascota, manada: r.manada }, { merge: true });
    return { ...r, exclusivos: exclusivosDe(true), rachaPoderes: await racha, hoy: hoyEnMazatlan() };
  });
});

export const comprarVida = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const racha = await rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    const g = precioConGolden(c, PRECIO_VIDA, poderActivo(c, racha, "golden"));
    const r = comprarVidaEn(c, g.precio);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { monedas: r.monedas, vidas: r.vidas, comprasGolden: g.comprasGolden }, { merge: true });
    anotarMovimiento(tx, clienteId, r.monedas - c.monedas, "Vida extra");
    return { ...r, comprasGolden: g.comprasGolden, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy: hoyEnMazatlan(), gratis: g.precio === 0 };
  });
});

/** Al morir en un juego: gastar una vida guardada o, con `comprar: true`, pagar una y usarla. */
export const usarVida = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const comprar = (request.data as { comprar?: unknown } | null)?.comprar === true;
  const racha = await rachaPoderesDe(clienteId);
  const hoy = hoyEnMazatlan();
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    const siesta = siestaDisponible(c, hoy, poderActivo(c, racha, "pug"));
    const r = usarVidaEn(c, comprar, siesta ? hoy : null);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { monedas: r.monedas, vidas: r.vidas, siestaUsada: r.siestaUsada ?? null }, { merge: true });
    anotarMovimiento(tx, clienteId, r.monedas - c.monedas, TEXTOS_MOVIMIENTO.revivir());
    return { ...r, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy, siesta };
  });
});

export const comprarComodin = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const racha = await rachaPoderesDe(clienteId);
  return db().runTransaction(async (tx) => {
    const c = carteraDesdeDoc((await tx.get(ref(clienteId))).data());
    const g = precioConGolden(c, PRECIO_COMODIN, poderActivo(c, racha, "golden"));
    const r = comprarComodinEn(c, g.precio);
    if (typeof r === "string") throw new HttpsError("failed-precondition", r);
    tx.set(ref(clienteId), { monedas: r.monedas, comodines: r.comodines, comprasGolden: g.comprasGolden }, { merge: true });
    anotarMovimiento(tx, clienteId, r.monedas - c.monedas, "Comodín");
    return { ...r, comprasGolden: g.comprasGolden, exclusivos: exclusivosDe(true), rachaPoderes: racha, hoy: hoyEnMazatlan(), gratis: g.precio === 0 };
  });
});
