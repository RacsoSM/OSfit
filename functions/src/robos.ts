import { randomInt } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import { costoConSiames, devolucionGatoNegro, poderActivo, rachaPoderesDe } from "./poderesMascota";
import {
  PRECIO_BANNER, PRECIO_COMODIN, PRECIO_MASCOTA, PRECIO_VIDA, acompanarEn, carteraDesdeDoc, esBanner, esMascota,
  refCartera, type Banner, type Cartera, type Mascota,
} from "./tiendaArcade";

/**
 * Robos en el Arcade (entrenador, 2026-12-06; plan en
 * `docs/superpowers/plans/2026-12-06-robos-arcade.md`): pagar para intentar robarle a otra
 * persona algo que compró en la tienda. Se decide con la ruleta del atraco (4 gajos de ROBO y 4 de
 * ATRAPADO): 50/50 exacto con azar del servidor, sin trucos (entrenador, 2026-12-06: la ruleta de
 * la racha está cargada a favor del jugador; esta tiene que ser justa). Si falla, el ladrón pierde las monedas y nadie las recibe. La víctima siempre recibe
 * un aviso, sin saber quién fue.
 */

export const TIPOS_ROBO = ["mascota", "banner", "comodin", "vida"] as const;
export type TipoRobo = (typeof TIPOS_ROBO)[number];
export const esTipoRobo = (x: unknown): x is TipoRobo => typeof x === "string" && (TIPOS_ROBO as readonly string[]).includes(x);

const PRECIOS: Record<TipoRobo, number> = { mascota: PRECIO_MASCOTA, banner: PRECIO_BANNER, comodin: PRECIO_COMODIN, vida: PRECIO_VIDA };

/** La mitad del precio de la tienda más 1 (entrenador: "por la mitad de precio y un poquito más"). */
export const costoRobo = (precio: number): number => Math.floor(precio / 2) + 1;

export const NOMBRES_MASCOTA: Record<Mascota, string> = {
  pug: "Pug", golden: "Golden", doberman: "Doberman", naranja: "Gato naranja", siames: "Siamés", negro: "Gato negro",
};
const NOMBRES_BANNER: Record<Banner, string> = {
  dorado: "Dorado", llamarada: "Llamarada", galaxia: "Galaxia", tormenta: "Tormenta", holograma: "Holograma",
  atardecer: "Atardecer", glaciar: "Glaciar", hierro: "Hierro", codigo: "Código", carbono: "Carbono", pixel: "Pixel",
  sakura: "Sakura", ranita: "Ranita",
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
}

const ORDEN_TIPO: Record<TipoRobo, number> = { mascota: 0, banner: 1, comodin: 2, vida: 3 };
export const MAXIMO_LISTA = 60;

/** Lo que se le puede robar a cada quien, de lo más valioso a lo menos, sin lo del ladrón. */
export function armarLista(duenos: readonly { id: string; nombre: string; cartera: Cartera }[], ladron: string): ObjetoRobable[] {
  const o: ObjetoRobable[] = [];
  for (const d of duenos) {
    if (d.id === ladron) continue;
    const base = (tipo: TipoRobo, id: string, cantidad: number): ObjetoRobable =>
      ({ victima: d.id, dueno: d.nombre, tipo, id, nombre: nombreObjeto(tipo, id, d.cartera), cantidad, precio: PRECIOS[tipo], costo: costoRobo(PRECIOS[tipo]) });
    for (const m of d.cartera.mascotas) o.push({ ...base("mascota", m.id, 1), raza: m.raza });
    for (const b of d.cartera.banners) o.push(base("banner", b, 1));
    if (d.cartera.comodines > 0) o.push(base("comodin", "", d.cartera.comodines));
    if (d.cartera.vidas > 0) o.push(base("vida", "", d.cartera.vidas));
  }
  return o
    .sort((a, b) => b.precio - a.precio || ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo] || a.dueno.localeCompare(b.dueno, "es") || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, MAXIMO_LISTA);
}

/** Si la víctima todavía tiene esa cosa. */
export function tieneObjeto(c: Cartera, tipo: TipoRobo, id: string): boolean {
  if (tipo === "mascota") return c.mascotas.some((m) => m.id === id);
  if (tipo === "banner") return c.banners.includes(id as Banner);
  return tipo === "vida" ? c.vidas > 0 : c.comodines > 0;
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

export const listaRobos = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const firestore = db();
  const [carteras, clientes] = await Promise.all([
    firestore.collection("tiendaArcade").get(),
    firestore.collection("clientes").select("nombre").get(),
  ]);
  const nombres = new Map(clientes.docs.map((d) => [d.id, ((d.get("nombre") as string | undefined) ?? "").trim().replace(/\s+/g, " ") || "Sin nombre"]));
  const duenos = carteras.docs.map((d) => ({ id: d.id, nombre: nombres.get(d.id) ?? "Sin nombre", cartera: carteraDesdeDoc(d.data()) }));
  const mia = carteraDesdeDoc(carteras.docs.find((d) => d.id === clienteId)?.data());
  // Siamés: la lista ya trae el costo rebajado.
  const siames = poderActivo(mia, await rachaPoderesDe(clienteId), "siames");
  const objetos = armarLista(duenos, clienteId).map((o) => ({ ...o, costo: costoConSiames(o.costo, siames) }));
  return { monedas: mia.monedas, objetos };
});

export const intentarRobo = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { victima?: unknown; tipo?: unknown; id?: unknown };
  const victima = typeof d.victima === "string" ? d.victima : "";
  const tipo = d.tipo;
  const id = typeof d.id === "string" ? d.id : "";
  if (!victima || !esTipoRobo(tipo)) throw new HttpsError("invalid-argument", "objeto_invalido");
  if ((tipo === "mascota" && !id) || (tipo === "banner" && !esBanner(id))) throw new HttpsError("invalid-argument", "objeto_invalido");
  if (victima === clienteId) throw new HttpsError("failed-precondition", "a_ti_mismo");

  const firestore = db();
  const [rachaLadron, rachaVictima] = await Promise.all([rachaPoderesDe(clienteId), rachaPoderesDe(victima)]);
  const registro = firestore.collection("robos").doc();
  const r = await firestore.runTransaction(async (tx) => {
    const [docLadron, docVictima] = await Promise.all([tx.get(refCartera(clienteId)), tx.get(refCartera(victima))]);
    const ladron = carteraDesdeDoc(docLadron.data());
    const v = carteraDesdeDoc(docVictima.data());
    if (!tieneObjeto(v, tipo, id)) throw new HttpsError("failed-precondition", "ya_no_lo_tiene");
    const costo = costoConSiames(costoRobo(PRECIOS[tipo]), poderActivo(ladron, rachaLadron, "siames"));
    if (ladron.monedas < costo) throw new HttpsError("failed-precondition", "sin_monedas");
    // 50/50 exacto: `randomInt(2)` de node:crypto.
    const exito = randomInt(2) === 1;
    const que = nombreObjeto(tipo, id, v);
    const pago = pagoDelRobo(costo, exito, poderActivo(ladron, rachaLadron, "negro"), poderActivo(v, rachaVictima, "doberman"));
    let nuevoLadron: Cartera = { ...ladron, monedas: ladron.monedas - costo + pago.devuelto };
    if (exito) {
      const m = moverObjeto(nuevoLadron, v, tipo, id);
      nuevoLadron = m.ladron;
      tx.set(refCartera(victima), { mascotas: m.victima.mascotas, mascota: m.victima.mascota, manada: m.victima.manada ?? [], banners: m.victima.banners, banner: m.victima.banner, vidas: m.victima.vidas, comodines: m.victima.comodines }, { merge: true });
    } else if (pago.paraLaVictima > 0) {
      tx.set(refCartera(victima), { monedas: v.monedas + pago.paraLaVictima }, { merge: true });
    }
    tx.set(refCartera(clienteId), { monedas: nuevoLadron.monedas, mascotas: nuevoLadron.mascotas, banners: nuevoLadron.banners, vidas: nuevoLadron.vidas, comodines: nuevoLadron.comodines }, { merge: true });
    tx.set(registro, { ladron: clienteId, victima, tipo, id, nombre: que, costo, exito, devuelto: pago.devuelto, paraLaVictima: pago.paraLaVictima, fecha: FieldValue.serverTimestamp() });
    return { exito, monedas: nuevoLadron.monedas, costo, devuelto: pago.devuelto, paraLaVictima: pago.paraLaVictima, que };
  });

  // El aviso a la víctima: si falla, el robo ya quedó hecho.
  try {
    const a = avisoRobo(victima, tipo, r.que, r.exito, registro.id, r.paraLaVictima);
    await firestore.collection("notificaciones").doc(a.id).set({
      id: a.id, titulo: a.titulo, texto: a.texto,
      destino: "elegidas", clientesElegidos: [victima],
      creada: FieldValue.serverTimestamp(), estado: "pendiente", enviadas: 0, fallidas: 0,
      automatico: "robo", abrir: { ventana: "arcade" },
    });
  } catch (error) {
    logger.error("No se pudo avisar del robo", { victima, error });
  }
  const { paraLaVictima: _oculto, que, ...paraElLadron } = r;
  return { ...paraElLadron, objeto: que };
});

/** Cuántos renglones se mandan de cada lado del historial. */
export const MAXIMO_HISTORIAL = 40;

/** Un robo como lo guarda `intentarRobo` en `robos/{id}`. */
export interface RegistroRobo {
  ladron: string; victima: string; tipo: TipoRobo; nombre: string; costo: number; exito: boolean;
  devuelto: number; paraLaVictima: number; fecha: string;
}

/** Lo que hiciste: a quién, qué, cuánto pagaste y cómo salió. */
export interface RoboHecho { tipo: TipoRobo; objeto: string; a: string; costo: number; exito: boolean; devuelto: number; fecha: string }
/** Lo que te intentaron robar: nunca dice quién fue. */
export interface RoboRecibido { tipo: TipoRobo; objeto: string; exito: boolean; ganaste: number; fecha: string }

const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);

/** Lee un documento de `robos`; `null` si no cuadra. `fecha` llega como Timestamp de Firestore. */
export function registroRoboDesdeDoc(d: Record<string, unknown> | undefined): RegistroRobo | null {
  if (!d || typeof d.ladron !== "string" || typeof d.victima !== "string" || !esTipoRobo(d.tipo)) return null;
  const f = d.fecha as { toDate?: () => Date } | undefined;
  const fecha = typeof f?.toDate === "function" ? f.toDate().toISOString() : "";
  if (!fecha) return null;
  return {
    ladron: d.ladron, victima: d.victima, tipo: d.tipo, nombre: typeof d.nombre === "string" ? d.nombre : "",
    costo: num(d.costo), exito: d.exito === true, devuelto: num(d.devuelto), paraLaVictima: num(d.paraLaVictima), fecha,
  };
}

/** Los dos lados del historial, del más nuevo al más viejo. A la víctima no se le dice quién fue. */
export function armarHistorial(registros: readonly RegistroRobo[], yo: string, nombres: ReadonlyMap<string, string>): { hechos: RoboHecho[]; recibidos: RoboRecibido[] } {
  const orden = [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const hechos = orden.filter((r) => r.ladron === yo).slice(0, MAXIMO_HISTORIAL).map((r) => ({
    tipo: r.tipo, objeto: r.nombre, a: nombres.get(r.victima) ?? "Sin nombre", costo: r.costo, exito: r.exito, devuelto: r.devuelto, fecha: r.fecha,
  }));
  const recibidos = orden.filter((r) => r.victima === yo && r.ladron !== yo).slice(0, MAXIMO_HISTORIAL).map((r) => ({
    tipo: r.tipo, objeto: r.nombre, exito: r.exito, ganaste: r.paraLaVictima, fecha: r.fecha,
  }));
  return { hechos, recibidos };
}

export const historialRobos = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const firestore = db();
  // Sin orderBy en la consulta: así no hace falta un índice compuesto; se ordena aquí.
  const [hechos, recibidos] = await Promise.all([
    firestore.collection("robos").where("ladron", "==", clienteId).get(),
    firestore.collection("robos").where("victima", "==", clienteId).get(),
  ]);
  const registros = [...hechos.docs, ...recibidos.docs].map((d) => registroRoboDesdeDoc(d.data())).filter((r): r is RegistroRobo => r !== null);
  const victimas = [...new Set(registros.filter((r) => r.ladron === clienteId).map((r) => r.victima))];
  const nombres = new Map<string, string>();
  if (victimas.length) {
    const docs = await firestore.getAll(...victimas.map((v) => firestore.collection("clientes").doc(v)));
    for (const d of docs) nombres.set(d.id, ((d.get("nombre") as string | undefined) ?? "").trim().replace(/\s+/g, " ") || "Sin nombre");
  }
  return armarHistorial(registros, clienteId, nombres);
});
