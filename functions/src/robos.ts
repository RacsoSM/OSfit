import { createHash, randomInt } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { aspectoDe, esAspecto } from "./aspectosArcade";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";
import { contarRobo } from "./misionesArcade";
import { registrarEnMisiones } from "./misionesFunciones";
import { lunesDe } from "./semanaArcade";
import { costoConSiames, devolucionGatoNegro, poderActivo, rachaPoderesDe } from "./poderesMascota";
import {
  NOMBRES_BANNER, PRECIO_BANNER, PRECIO_COMODIN, PRECIO_MASCOTA, PRECIO_VIDA, acompanarEn, botinDe, carteraDesdeDoc, esBanner, esMascota,
  refCartera, type Banner, type Botin, type Cartera, type Mascota,
} from "./tiendaArcade";

/**
 * Robos en el Arcade (entrenador, 2026-12-06; plan en
 * `docs/superpowers/plans/2026-12-06-robos-arcade.md`): pagar para intentar robarle a otra
 * persona algo que compró en la tienda. Se decide con la ruleta del atraco (4 gajos de ROBO y 4 de
 * ATRAPADO): 50/50 exacto con azar del servidor, sin trucos (entrenador, 2026-12-06: la ruleta de
 * la racha está cargada a favor del jugador; esta tiene que ser justa). Si falla, el ladrón pierde las monedas y nadie las recibe. La víctima siempre recibe
 * un aviso, sin saber quién fue.
 */

export const TIPOS_ROBO = ["mascota", "banner", "aspecto", "comodin", "vida"] as const;
export type TipoRobo = (typeof TIPOS_ROBO)[number];
export const esTipoRobo = (x: unknown): x is TipoRobo => typeof x === "string" && (TIPOS_ROBO as readonly string[]).includes(x);

const PRECIOS: Record<Exclude<TipoRobo, "aspecto">, number> = { mascota: PRECIO_MASCOTA, banner: PRECIO_BANNER, comodin: PRECIO_COMODIN, vida: PRECIO_VIDA };
export const precioDeRobo = (tipo: TipoRobo, id: string): number =>
  tipo === "aspecto" ? (aspectoDe(id)?.precio ?? 20) : PRECIOS[tipo];

/** La mitad del precio de la tienda más 1 (entrenador: "por la mitad de precio y un poquito más"). */
export const costoRobo = (precio: number): number => Math.floor(precio / 2) + 1;

export const NOMBRES_MASCOTA: Record<Mascota, string> = {
  pug: "Pug", golden: "Golden", doberman: "Doberman", naranja: "Gato naranja", siames: "Siamés", negro: "Gato negro", reno: "Reno navideño",
};

/**
 * Cómo se llama la cosa. Las mascotas, por su nombre (entrenador, 2026-12-06: "te robaron a
 * Gilberto"); si todavía no tiene, por su raza. `c`: la cartera donde está la mascota.
 */
export function nombreObjeto(tipo: TipoRobo, id: string, c?: Pick<Cartera, "mascotas">): string {
  if (tipo === "mascota") {
    const m = c?.mascotas.find((x) => x.id === id);
    return m?.nombre || (m ? NOMBRES_MASCOTA[m.raza] : "mascota");
  }
  if (tipo === "banner") return `banner ${NOMBRES_BANNER[id as Banner] ?? id}`;
  if (tipo === "aspecto") return aspectoDe(id)?.nombre ?? id;
  return tipo === "vida" ? "vida extra" : "comodín extra";
}

export interface ObjetoRobable {
  victima: string;
  dueno: string;
  tipo: TipoRobo;
  /** El id de la mascota, el banner; vacío en vidas y comodines. */
  id: string;
  nombre: string;
  /** Solo mascotas: su raza, para el dibujo. */
  raza?: Mascota;
  /** Cuántas tiene (vidas y comodines); 1 en lo demás. */
  cantidad: number;
  precio: number;
  costo: number;
  /** Lo consiguió robando: `dueno` es "alguien" y `victima` un código que solo entiende el servidor. */
  botin?: boolean;
}

/**
 * El código con que se pide robar un botín, en lugar del id de su dueño (que nadie lo vea ni en
 * las herramientas del navegador). Cambia según quién mira, así que no se pueden comparar entre
 * personas.
 */
export function tokenBotin(quienMira: string, dueno: string): string {
  return "b_" + createHash("sha256").update(`osfit-botin:${quienMira}:${dueno}`).digest("hex").slice(0, 24);
}

export const DUENO_BOTIN = "alguien";

const ORDEN_TIPO: Record<TipoRobo, number> = { mascota: 0, banner: 1, aspecto: 2, comodin: 3, vida: 4 };
export const MAXIMO_LISTA = 60;

/** Lo que se le puede robar a cada quien, de lo más valioso a lo menos, sin lo del ladrón. */
export function armarLista(duenos: readonly { id: string; nombre: string; cartera: Cartera }[], ladron: string): ObjetoRobable[] {
  const o: ObjetoRobable[] = [];
  for (const d of duenos) {
    if (d.id === ladron) continue;
    const b = botinDe(d.cartera);
    const base = (tipo: TipoRobo, id: string, cantidad: number, botin: boolean): ObjetoRobable => {
      const precio = precioDeRobo(tipo, id);
      return {
        victima: botin ? tokenBotin(ladron, d.id) : d.id, dueno: botin ? DUENO_BOTIN : d.nombre, tipo, id,
        nombre: nombreObjeto(tipo, id, d.cartera), cantidad, precio, costo: costoRobo(precio), ...(botin ? { botin: true } : {}),
      };
    };
    for (const m of d.cartera.mascotas) o.push({ ...base("mascota", m.id, 1, b.mascotas.includes(m.id)), raza: m.raza });
    for (const x of d.cartera.banners) o.push(base("banner", x, 1, b.banners.includes(x)));
    for (const a of d.cartera.aspectos ?? []) o.push(base("aspecto", a, 1, (b.aspectos ?? []).includes(a)));
    if (d.cartera.comodines - b.comodines > 0) o.push(base("comodin", "", d.cartera.comodines - b.comodines, false));
    if (b.comodines > 0) o.push(base("comodin", "", b.comodines, true));
    if (d.cartera.vidas - b.vidas > 0) o.push(base("vida", "", d.cartera.vidas - b.vidas, false));
    if (b.vidas > 0) o.push(base("vida", "", b.vidas, true));
  }
  return o
    .sort((a, b) => b.precio - a.precio || ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo] || a.dueno.localeCompare(b.dueno, "es") || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, MAXIMO_LISTA);
}

/** Si la víctima todavía tiene esa cosa. */
export function tieneObjeto(c: Cartera, tipo: TipoRobo, id: string): boolean {
  if (tipo === "mascota") return c.mascotas.some((m) => m.id === id);
  if (tipo === "banner") return c.banners.includes(id as Banner);
  if (tipo === "aspecto") return (c.aspectos ?? []).includes(id);
  return tipo === "vida" ? c.vidas > 0 : c.comodines > 0;
}

/** Si tiene esa cosa y es (o no es) botín, como venía en la lista. */
export function tieneParte(c: Cartera, tipo: TipoRobo, id: string, deBotin: boolean): boolean {
  if (!tieneObjeto(c, tipo, id)) return false;
  const b = botinDe(c);
  if (tipo === "mascota") return b.mascotas.includes(id) === deBotin;
  if (tipo === "banner") return b.banners.includes(id as Banner) === deBotin;
  if (tipo === "aspecto") return (b.aspectos ?? []).includes(id) === deBotin;
  const total = tipo === "vida" ? c.vidas : c.comodines;
  const robadas = tipo === "vida" ? b.vidas : b.comodines;
  return deBotin ? robadas > 0 : total - robadas > 0;
}

/**
 * El botín de los dos después de un robo que salió bien: lo robado entra al del ladrón; a la
 * víctima se le quita de su botín si de ahí salió.
 */
export function moverBotin(ladron: Cartera, victima: Cartera, tipo: TipoRobo, id: string, deBotin: boolean): { ladron: Botin; victima: Botin } {
  const l = botinDe(ladron), v = botinDe(victima);
  if (tipo === "mascota") return { ladron: { ...l, mascotas: [...l.mascotas.filter((x) => x !== id), id] }, victima: { ...v, mascotas: v.mascotas.filter((x) => x !== id) } };
  if (tipo === "banner") {
    const b = id as Banner;
    // Si ya lo tenía comprado, sigue siendo suyo y no botín.
    const yaLoTenia = ladron.banners.includes(b) && !l.banners.includes(b);
    return { ladron: yaLoTenia ? l : { ...l, banners: [...l.banners.filter((x) => x !== b), b] }, victima: { ...v, banners: v.banners.filter((x) => x !== b) } };
  }
  if (tipo === "aspecto") {
    const la = l.aspectos ?? [], va = v.aspectos ?? [];
    const yaLoTenia = (ladron.aspectos ?? []).includes(id) && !la.includes(id);
    return { ladron: yaLoTenia ? l : { ...l, aspectos: [...la.filter((x) => x !== id), id] }, victima: { ...v, aspectos: va.filter((x) => x !== id) } };
  }
  if (tipo === "vida") return { ladron: { ...l, vidas: l.vidas + 1 }, victima: { ...v, vidas: deBotin ? Math.max(0, v.vidas - 1) : v.vidas } };
  return { ladron: { ...l, comodines: l.comodines + 1 }, victima: { ...v, comodines: deBotin ? Math.max(0, v.comodines - 1) : v.comodines } };
}

/** Las dos carteras después de un robo que salió bien. */
export function moverObjeto(ladron: Cartera, victima: Cartera, tipo: TipoRobo, id: string): { ladron: Cartera; victima: Cartera } {
  if (tipo === "mascota") {
    // Se va con su nombre; el ladrón puede quedar con varias de la misma raza.
    const m = victima.mascotas.find((x) => x.id === id)!;
    // Si era la líder de su manada, la siguiente toma su lugar.
    const sin = acompanarEn(victima, id, false);
    return {
      ladron: { ...ladron, mascotas: [...ladron.mascotas, m] },
      victima: { ...(typeof sin === "string" ? victima : sin), mascotas: victima.mascotas.filter((x) => x.id !== id) },
    };
  }
  if (tipo === "banner") {
    const b = id as Banner;
    return {
      ladron: { ...ladron, banners: ladron.banners.includes(b) ? ladron.banners : [...ladron.banners, b] },
      victima: { ...victima, banners: victima.banners.filter((x) => x !== b), banner: victima.banner === b ? null : victima.banner },
    };
  }
  if (tipo === "aspecto") {
    const la = ladron.aspectos ?? [], va = victima.aspectos ?? [];
    const ranura = aspectoDe(id)?.ranura;
    const puesto = { ...(victima.aspectoPuesto ?? {}) };
    if (ranura && puesto[ranura] === id) delete puesto[ranura];
    return {
      ladron: { ...ladron, aspectos: la.includes(id) ? la : [...la, id] },
      victima: { ...victima, aspectos: va.filter((x) => x !== id), aspectoPuesto: puesto },
    };
  }
  if (tipo === "vida") return { ladron: { ...ladron, vidas: ladron.vidas + 1 }, victima: { ...victima, vidas: victima.vidas - 1 } };
  return { ladron: { ...ladron, comodines: ladron.comodines + 1 }, victima: { ...victima, comodines: victima.comodines - 1 } };
}

/**
 * A dónde van las monedas de un robo que salió ATRAPADO (poderes de las mascotas, entrenador
 * 2026-12-06): el Gato negro del ladrón le devuelve la mitad; el Doberman de la víctima se queda
 * con lo que el ladrón perdió de verdad. Nunca se crean monedas.
 */
export function pagoDelRobo(costo: number, exito: boolean, gatoNegro: boolean, doberman: boolean): { devuelto: number; paraLaVictima: number } {
  if (exito) return { devuelto: 0, paraLaVictima: 0 };
  const devuelto = devolucionGatoNegro(costo, gatoNegro);
  return { devuelto, paraLaVictima: doberman ? costo - devuelto : 0 };
}

/**
 * El aviso para la víctima: nunca dice quién fue. `que`: el nombre de la cosa; a una mascota se
 * le llama por su nombre ("Te robaron a Gilberto").
 */
/** Manda un aviso a una sola persona; abre el Arcade. Si falla, solo se anota. */
export async function avisarA(para: string, id: string, titulo: string, texto: string, automatico = "robo"): Promise<void> {
  try {
    await db().collection("notificaciones").doc(id).set({
      id, titulo, texto, destino: "elegidas", clientesElegidos: [para],
      creada: FieldValue.serverTimestamp(), estado: "pendiente", enviadas: 0, fallidas: 0,
      automatico, abrir: { ventana: "arcade" },
    });
  } catch (error) {
    logger.error("No se pudo mandar el aviso", { para, id, error });
  }
}

export function avisoRobo(victima: string, tipo: TipoRobo, que: string, exito: boolean, robo: string, paraLaVictima = 0): { id: string; titulo: string; texto: string } {
  const mascota = tipo === "mascota";
  const id = `auto_robo_${robo}`;
  const sigue = mascota ? `${que} sigue contigo.` : "Sigue siendo tuyo.";
  if (exito) return { id, titulo: mascota ? `Te robaron a ${que}` : `Te robaron tu ${que}`, texto: mascota ? `Alguien se llevó a ${que} en Robos del Arcade.` : "Alguien se lo llevó en Robos del Arcade." };
  if (paraLaVictima > 0) {
    return { id, titulo: "Tu Doberman atrapó a alguien que te quiso robar",
      texto: `Te quedaste con ${paraLaVictima} ${paraLaVictima === 1 ? "moneda" : "monedas"}. ${mascota ? sigue : `Tu ${que} sigue siendo tuyo.`}` };
  }
  return { id, titulo: mascota ? `Alguien intentó robarte a ${que}` : `Alguien intentó robarte tu ${que}`, texto: `Pero no pudo. ${sigue}` };
}

const CACHE_NOMBRES_MS = 60_000;
let cacheNombres: { expira: number; mapa: Map<string, string> } | null = null;

/** Los nombres de clientes rara vez cambian; guardarlos 1 min evita leer toda la colección en cada lista. */
export async function nombresClientes(): Promise<Map<string, string>> {
  const ahora = Date.now();
  if (cacheNombres && ahora < cacheNombres.expira) return cacheNombres.mapa;
  const clientes = await db().collection("clientes").select("nombre").get();
  const mapa = new Map(clientes.docs.map((d) => [d.id, ((d.get("nombre") as string | undefined) ?? "").trim().replace(/\s+/g, " ") || "Sin nombre"]));
  cacheNombres = { expira: ahora + CACHE_NOMBRES_MS, mapa };
  return mapa;
}

export const listaRobos = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const firestore = db();
  const [carteras, nombres, racha] = await Promise.all([
    firestore.collection("tiendaArcade").get(),
    nombresClientes(),
    rachaPoderesDe(clienteId),
  ]);
  const duenos = carteras.docs.map((d) => ({ id: d.id, nombre: nombres.get(d.id) ?? "Sin nombre", cartera: carteraDesdeDoc(d.data()) }));
  const mia = carteraDesdeDoc(carteras.docs.find((d) => d.id === clienteId)?.data());
  // Siamés: la lista ya trae el costo rebajado.
  const siames = poderActivo(mia, racha, "siames");
  const objetos = armarLista(duenos, clienteId).map((o) => ({ ...o, costo: costoConSiames(o.costo, siames) }));
  return { monedas: mia.monedas, objetos };
});

export const intentarRobo = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { victima?: unknown; tipo?: unknown; id?: unknown };
  const pedida = typeof d.victima === "string" ? d.victima : "";
  const tipo = d.tipo;
  const id = typeof d.id === "string" ? d.id : "";
  if (!pedida || !esTipoRobo(tipo)) throw new HttpsError("invalid-argument", "objeto_invalido");
  if ((tipo === "mascota" && !id) || (tipo === "banner" && !esBanner(id)) || (tipo === "aspecto" && !esAspecto(id))) throw new HttpsError("invalid-argument", "objeto_invalido");

  const firestore = db();
  // Un botín llega con su código: se busca de quién es sin que el teléfono lo sepa.
  const deBotin = pedida.startsWith("b_");
  const victima = deBotin
    ? ((await firestore.collection("tiendaArcade").select().get()).docs.find((x) => tokenBotin(clienteId, x.id) === pedida)?.id ?? "")
    : pedida;
  if (!victima) throw new HttpsError("failed-precondition", "ya_no_lo_tiene");
  if (victima === clienteId) throw new HttpsError("failed-precondition", "a_ti_mismo");
  const [rachaLadron, rachaVictima] = await Promise.all([rachaPoderesDe(clienteId), rachaPoderesDe(victima)]);
  const registro = firestore.collection("robos").doc();
  const r = await firestore.runTransaction(async (tx) => {
    const [docLadron, docVictima] = await Promise.all([tx.get(refCartera(clienteId)), tx.get(refCartera(victima))]);
    const ladron = carteraDesdeDoc(docLadron.data());
    const v = carteraDesdeDoc(docVictima.data());
    if (!tieneParte(v, tipo, id, deBotin)) throw new HttpsError("failed-precondition", "ya_no_lo_tiene");
    const costo = costoConSiames(costoRobo(precioDeRobo(tipo, id)), poderActivo(ladron, rachaLadron, "siames"));
    if (ladron.monedas < costo) throw new HttpsError("failed-precondition", "sin_monedas");
    // 50/50 exacto: `randomInt(2)` de node:crypto.
    const exito = randomInt(2) === 1;
    const que = nombreObjeto(tipo, id, v);
    const pago = pagoDelRobo(costo, exito, poderActivo(ladron, rachaLadron, "negro"), poderActivo(v, rachaVictima, "doberman"));
    let nuevoLadron: Cartera = { ...ladron, monedas: ladron.monedas - costo + pago.devuelto };
    if (exito) {
      const botin = moverBotin(ladron, v, tipo, id, deBotin);
      const m = moverObjeto(nuevoLadron, v, tipo, id);
      nuevoLadron = { ...m.ladron, botin: botin.ladron };
      tx.set(refCartera(victima), { mascotas: m.victima.mascotas, mascota: m.victima.mascota, manada: m.victima.manada ?? [], banners: m.victima.banners, banner: m.victima.banner, aspectos: m.victima.aspectos ?? [], aspectoPuesto: m.victima.aspectoPuesto ?? {}, vidas: m.victima.vidas, comodines: m.victima.comodines, botin: botin.victima }, { merge: true });
    } else if (pago.paraLaVictima > 0) {
      tx.set(refCartera(victima), { monedas: v.monedas + pago.paraLaVictima }, { merge: true });
      anotarMovimiento(tx, victima, pago.paraLaVictima, TEXTOS_MOVIMIENTO.roboVictima());
    }
    anotarMovimiento(tx, clienteId, nuevoLadron.monedas - ladron.monedas, TEXTOS_MOVIMIENTO.roboLadron(que));
    tx.set(refCartera(clienteId), { monedas: nuevoLadron.monedas, mascotas: nuevoLadron.mascotas, banners: nuevoLadron.banners, aspectos: nuevoLadron.aspectos ?? [], vidas: nuevoLadron.vidas, comodines: nuevoLadron.comodines, botin: botinDe(nuevoLadron) }, { merge: true });
    tx.set(registro, { ladron: clienteId, victima, tipo, id, nombre: que, costo, exito, botin: deBotin, devuelto: pago.devuelto, paraLaVictima: pago.paraLaVictima, fecha: FieldValue.serverTimestamp() });
    return { exito, monedas: nuevoLadron.monedas, costo, devuelto: pago.devuelto, paraLaVictima: pago.paraLaVictima, que };
  });

  // El aviso a la víctima: si falla, el robo ya quedó hecho.
  const a = avisoRobo(victima, tipo, r.que, r.exito, registro.id, r.paraLaVictima);
  await avisarA(victima, a.id, a.titulo, a.texto);
  // Misiones (2026-12-08): el intento cuenta hoy; si salió, también en la semana.
  const hoy = hoyEnMazatlan();
  const avances = await registrarEnMisiones(clienteId, (c) => contarRobo(c, { exito: r.exito, hoy, lunes: lunesDe(hoy) }));
  const { paraLaVictima: _oculto, que, ...paraElLadron } = r;
  return { ...paraElLadron, objeto: que, ...(avances.length ? { avances } : {}) };
});

