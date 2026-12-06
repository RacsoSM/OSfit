import { randomInt } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import { costoConSiames, devolucionGatoNegro, poderActivo, rachaPoderesDe } from "./poderesMascota";
import {
  PRECIO_BANNER, PRECIO_COMODIN, PRECIO_MASCOTA, PRECIO_VIDA, carteraDesdeDoc, esBanner, esMascota, exigirAdministrador,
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

const NOMBRES_MASCOTA: Record<Mascota, string> = {
  pug: "Pug", golden: "Golden", doberman: "Doberman", naranja: "Gato naranja", siames: "Siamés", negro: "Gato negro",
};
const NOMBRES_BANNER: Record<Banner, string> = {
  dorado: "Dorado", llamarada: "Llamarada", galaxia: "Galaxia", tormenta: "Tormenta", holograma: "Holograma",
  atardecer: "Atardecer", glaciar: "Glaciar", hierro: "Hierro", codigo: "Código", carbono: "Carbono", pixel: "Pixel",
  sakura: "Sakura", ranita: "Ranita",
};

export function nombreObjeto(tipo: TipoRobo, id: string): string {
  if (tipo === "mascota") return NOMBRES_MASCOTA[id as Mascota] ?? id;
  if (tipo === "banner") return `banner ${NOMBRES_BANNER[id as Banner] ?? id}`;
  return tipo === "vida" ? "vida extra" : "comodín extra";
}

export interface ObjetoRobable {
  victima: string;
  dueno: string;
  tipo: TipoRobo;
  /** La raza o el banner; vacío en vidas y comodines. */
  id: string;
  nombre: string;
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
      ({ victima: d.id, dueno: d.nombre, tipo, id, nombre: nombreObjeto(tipo, id), cantidad, precio: PRECIOS[tipo], costo: costoRobo(PRECIOS[tipo]) });
    for (const m of d.cartera.mascotas) o.push(base("mascota", m, 1));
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
  if (tipo === "mascota") return c.mascotas.includes(id as Mascota);
  if (tipo === "banner") return c.banners.includes(id as Banner);
  return tipo === "vida" ? c.vidas > 0 : c.comodines > 0;
}

/** Las dos carteras después de un robo que salió bien. */
export function moverObjeto(ladron: Cartera, victima: Cartera, tipo: TipoRobo, id: string): { ladron: Cartera; victima: Cartera } {
  if (tipo === "mascota") {
    const m = id as Mascota;
    return {
      ladron: { ...ladron, mascotas: ladron.mascotas.includes(m) ? ladron.mascotas : [...ladron.mascotas, m] },
      victima: { ...victima, mascotas: victima.mascotas.filter((x) => x !== m), mascota: victima.mascota === m ? null : victima.mascota },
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

/** El aviso para la víctima: nunca dice quién fue. */
export function avisoRobo(victima: string, tipo: TipoRobo, id: string, exito: boolean, robo: string, paraLaVictima = 0): { id: string; titulo: string; texto: string } {
  const que = nombreObjeto(tipo, id);
  if (exito) return { id: `auto_robo_${robo}`, titulo: `Te robaron tu ${que}`, texto: "Alguien se lo llevó en Robos del Arcade." };
  if (paraLaVictima > 0) {
    return { id: `auto_robo_${robo}`, titulo: "Tu Doberman atrapó a alguien que te quiso robar",
      texto: `Te quedaste con ${paraLaVictima} ${paraLaVictima === 1 ? "moneda" : "monedas"}. Tu ${que} sigue siendo tuyo.` };
  }
  return { id: `auto_robo_${robo}`, titulo: `Alguien intentó robarte tu ${que}`, texto: "Pero no pudo. Sigue siendo tuyo." };
}

export const listaRobos = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  await exigirAdministrador(clienteId);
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
  await exigirAdministrador(clienteId);
  const d = (request.data ?? {}) as { victima?: unknown; tipo?: unknown; id?: unknown };
  const victima = typeof d.victima === "string" ? d.victima : "";
  const tipo = d.tipo;
  const id = typeof d.id === "string" ? d.id : "";
  if (!victima || !esTipoRobo(tipo)) throw new HttpsError("invalid-argument", "objeto_invalido");
  if ((tipo === "mascota" && !esMascota(id)) || (tipo === "banner" && !esBanner(id))) throw new HttpsError("invalid-argument", "objeto_invalido");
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
    const pago = pagoDelRobo(costo, exito, poderActivo(ladron, rachaLadron, "negro"), poderActivo(v, rachaVictima, "doberman"));
    let nuevoLadron: Cartera = { ...ladron, monedas: ladron.monedas - costo + pago.devuelto };
    if (exito) {
      const m = moverObjeto(nuevoLadron, v, tipo, id);
      nuevoLadron = m.ladron;
      tx.set(refCartera(victima), { mascotas: m.victima.mascotas, mascota: m.victima.mascota, banners: m.victima.banners, banner: m.victima.banner, vidas: m.victima.vidas, comodines: m.victima.comodines }, { merge: true });
    } else if (pago.paraLaVictima > 0) {
      tx.set(refCartera(victima), { monedas: v.monedas + pago.paraLaVictima }, { merge: true });
    }
    tx.set(refCartera(clienteId), { monedas: nuevoLadron.monedas, mascotas: nuevoLadron.mascotas, banners: nuevoLadron.banners, vidas: nuevoLadron.vidas, comodines: nuevoLadron.comodines }, { merge: true });
    tx.set(registro, { ladron: clienteId, victima, tipo, id, costo, exito, devuelto: pago.devuelto, paraLaVictima: pago.paraLaVictima, fecha: FieldValue.serverTimestamp() });
    return { exito, monedas: nuevoLadron.monedas, costo, devuelto: pago.devuelto, paraLaVictima: pago.paraLaVictima };
  });

  // El aviso a la víctima: si falla, el robo ya quedó hecho.
  try {
    const a = avisoRobo(victima, tipo, id, r.exito, registro.id, r.paraLaVictima);
    await firestore.collection("notificaciones").doc(a.id).set({
      id: a.id, titulo: a.titulo, texto: a.texto,
      destino: "elegidas", clientesElegidos: [victima],
      creada: FieldValue.serverTimestamp(), estado: "pendiente", enviadas: 0, fallidas: 0,
      automatico: "robo", abrir: { ventana: "arcade" },
    });
  } catch (error) {
    logger.error("No se pudo avisar del robo", { victima, error });
  }
  const { paraLaVictima: _oculto, ...paraElLadron } = r;
  return { ...paraElLadron, objeto: nombreObjeto(tipo, id) };
});
