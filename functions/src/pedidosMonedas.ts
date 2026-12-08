/**
 * Pedir monedas en el Arcade (entrenador, 2026-12-08; diseño en
 * `docs/superpowers/specs/2026-12-08-historial-pedir-monedas-design.md`, punto 29 del backlog 2):
 * le pides a otra persona del Arcade, le llega un aviso, decide cuántas te da (todas, menos o
 * ninguna) y el servidor hace el traspaso. Cuidados aprobados: una solicitud pendiente a la vez
 * por pareja (`pedidosMonedas/{de}_{para}`), caduca a las 48 h y se piden de 1 a 50.
 *
 * Solo el servidor lee y escribe `pedidosMonedas` (Firestore niega lo que no tiene regla).
 */
import type { DocumentData, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import { anotarMovimiento } from "./movimientosMonedas";
import { avisarA, nombresClientes } from "./robos";
import { contarRegalo } from "./misionesArcade";
import { registrarEnMisiones } from "./misionesFunciones";
import { lunesDe } from "./semanaArcade";
import { hoyEnMazatlan } from "./comun";
import { carteraDesdeDoc, refCartera } from "./tiendaArcade";

/** Lo más que se puede pedir de una vez. */
export const TOPE_PEDIDO = 50;
/** Cuánto dura una solicitud sin responder. */
export const HORAS_PEDIDO = 48;
/** Cuántos días se muestran tus pedidos ya respondidos (para el "¡Gracias!"). */
const DIAS_MIOS = 7;

/** Lo más largo del mensaje de quien da (entrenador, 2026-12-08: "solo quien da"). */
export const TOPE_MENSAJE = 80;

export type EstadoPedido = "pendiente" | "dado" | "rechazado" | "vencido";
export interface Pedido {
  de: string; para: string; cuantas: number; estado: EstadoPedido;
  /** ISO. */
  creado: string; vence: string;
  dadas: number; gracias: boolean;
  /** Lo que le escribió quien dio (o no dio) al responder; puede no haber. */
  mensaje?: string;
  /** Lo que escribió quien pidió al pedir (entrenador, 2026-12-08); puede no haber. */
  mensajePide?: string;
}

/** El mensaje como se guarda: una línea, sin espacios de sobra, hasta 80 letras; lo raro es vacío. */
export function limpiarMensaje(x: unknown): string {
  return typeof x === "string" ? [...x.replace(/\s+/g, " ").trim()].slice(0, TOPE_MENSAJE).join("").trim() : "";
}

/** El aviso a quien le piden, con el mensaje de quien pide si hay. */
export function avisoPedido(nombre: string, cuantas: number, mensaje: string): { titulo: string; texto: string } {
  const pide = `Te pide ${cuantas} ${cuantas === 1 ? "moneda" : "monedas"}.`;
  return { titulo: `${nombre} te está pidiendo monedas`, texto: mensaje ? `${pide} Te dice: «${mensaje}»` : `${pide} ¿Le echas la mano?` };
}

/** El aviso a quien pidió, con el mensaje si hay. */
export function avisoRespuestaPedido(nombre: string, dadas: number, mensaje: string): { titulo: string; texto: string } {
  const titulo = dadas > 0 ? `${nombre} te dio ${dadas} ${dadas === 1 ? "moneda" : "monedas"}` : `${nombre} no pudo darte monedas esta vez`;
  const texto = mensaje ? `Te dice: «${mensaje}»` : dadas > 0 ? "Ya están en tu cartera del Arcade." : "Puedes pedirle a alguien más.";
  return { titulo, texto };
}

export const idPedido = (de: string, para: string): string => `${de}_${para}`;

/** El estado real: un pendiente que ya pasó su hora está vencido (no hace falta un proceso que lo marque). */
export function estadoActual(p: Pedido, ahora: number): EstadoPedido {
  return p.estado === "pendiente" && ahora >= Date.parse(p.vence) ? "vencido" : p.estado;
}

/** El motivo por el que no se puede pedir, o null si se puede. */
export function validarPedido(de: string, para: string, cuantas: unknown, previo: Pedido | null, ahora: number): string | null {
  if (de === para) return "a_ti_mismo";
  if (typeof cuantas !== "number" || !Number.isInteger(cuantas) || cuantas < 1 || cuantas > TOPE_PEDIDO) return "cantidad_invalida";
  if (previo && estadoActual(previo, ahora) === "pendiente") return "ya_pendiente";
  return null;
}

/** Lo que de verdad se da: nunca más de lo pedido ni de lo que tiene; lo raro o negativo es 0. */
export function cuantoDar(pedidas: number, dar: unknown, saldo: number): number {
  const n = typeof dar === "number" && Number.isFinite(dar) ? Math.floor(dar) : 0;
  return Math.max(0, Math.min(n, pedidas, saldo));
}

/** Responder: cierra el pedido como dado o rechazado; si ya no está pendiente, no hace nada. */
export function aplicarRespuesta(p: Pedido, dar: unknown, saldoDeQuienDa: number, ahora: number): { pedido: Pedido; mover: number } | "no_pendiente" {
  if (estadoActual(p, ahora) !== "pendiente") return "no_pendiente";
  const mover = cuantoDar(p.cuantas, dar, saldoDeQuienDa);
  return { pedido: { ...p, estado: mover > 0 ? "dado" : "rechazado", dadas: mover }, mover };
}

const ESTADOS: readonly EstadoPedido[] = ["pendiente", "dado", "rechazado", "vencido"];
const iso = (x: unknown): string => (x && typeof (x as Timestamp).toDate === "function" ? (x as Timestamp).toDate().toISOString() : typeof x === "string" ? x : "");

export function pedidoDesdeDoc(d: DocumentData | undefined): Pedido | null {
  if (!d || typeof d.de !== "string" || typeof d.para !== "string") return null;
  return {
    de: d.de, para: d.para, cuantas: Math.floor(Number(d.cuantas) || 0),
    estado: ESTADOS.includes(d.estado) ? d.estado : "vencido",
    creado: iso(d.creado), vence: iso(d.vence), dadas: Math.floor(Number(d.dadas) || 0), gracias: d.gracias === true,
    ...(typeof d.mensaje === "string" && d.mensaje ? { mensaje: d.mensaje } : {}),
    ...(typeof d.mensajePide === "string" && d.mensajePide ? { mensajePide: d.mensajePide } : {}),
  };
}

const refPedido = (de: string, para: string) => db().collection("pedidosMonedas").doc(idPedido(de, para));
const plural = (n: number) => `${n} ${n === 1 ? "moneda" : "monedas"}`;

/**
 * A quién se le puede pedir, con sus monedas (entrenador, 2026-12-08: "una lista vertical con las
 * monedas de cada quien"): quienes tienen cartera del Arcade y nombre, menos uno mismo, de más a
 * menos monedas (y por nombre si empatan), para ver quién puede echar la mano.
 */
export function listaJugadores(carteras: readonly { id: string; monedas: number }[], nombres: ReadonlyMap<string, string>, yo: string): { id: string; nombre: string; monedas: number }[] {
  return carteras
    .filter((c) => c.id !== yo && nombres.has(c.id))
    .map((c) => ({ id: c.id, nombre: nombres.get(c.id)!, monedas: c.monedas }))
    .sort((a, b) => b.monedas - a.monedas || a.nombre.localeCompare(b.nombre, "es"));
}

export const jugadoresArcade = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const [carteras, nombres] = await Promise.all([db().collection("tiendaArcade").select("monedas").get(), nombresClientes()]);
  const jugadores = listaJugadores(carteras.docs.map((d) => ({ id: d.id, monedas: carteraDesdeDoc(d.data()).monedas })), nombres, clienteId);
  return { jugadores };
});

export const pedirMonedas = onCall({ region: REGION }, async (request) => {
  const de = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { para?: unknown; cuantas?: unknown; mensaje?: unknown };
  if (typeof d.para !== "string" || !d.para) throw new HttpsError("invalid-argument", "para_invalido");
  const para = d.para;
  const ahora = Date.now();
  const mensaje = limpiarMensaje(d.mensaje);
  const creado = new Date(ahora).toISOString();
  await db().runTransaction(async (tx) => {
    const [previo, cartera] = await Promise.all([tx.get(refPedido(de, para)), tx.get(refCartera(para))]);
    if (!cartera.exists) throw new HttpsError("not-found", "sin_arcade");
    const motivo = validarPedido(de, para, d.cuantas, pedidoDesdeDoc(previo.data()), ahora);
    if (motivo) throw new HttpsError(motivo === "ya_pendiente" ? "failed-precondition" : "invalid-argument", motivo);
    const p: Pedido = {
      de, para, cuantas: d.cuantas as number, estado: "pendiente",
      creado, vence: new Date(ahora + HORAS_PEDIDO * 3_600_000).toISOString(), dadas: 0, gracias: false,
      ...(mensaje ? { mensajePide: mensaje } : {}),
    };
    tx.set(refPedido(de, para), p);
  });
  const nombre = (await nombresClientes()).get(de) ?? "Alguien";
  const aviso = avisoPedido(nombre, d.cuantas as number, mensaje);
  await avisarA(para, `auto_pedido_${idPedido(de, para)}_${ahora}`, aviso.titulo, aviso.texto, "pedido");
  return { ok: true };
});

export const responderPedido = onCall({ region: REGION }, async (request) => {
  const para = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { de?: unknown; dar?: unknown; mensaje?: unknown };
  if (typeof d.de !== "string" || !d.de) throw new HttpsError("invalid-argument", "de_invalido");
  const de = d.de;
  const ahora = Date.now();
  const mensaje = limpiarMensaje(d.mensaje);
  const nombres = await nombresClientes();
  const nombreDe = nombres.get(de) ?? "Alguien", nombrePara = nombres.get(para) ?? "Alguien";
  const r = await db().runTransaction(async (tx) => {
    const [docPedido, docDa, docRecibe] = await Promise.all([tx.get(refPedido(de, para)), tx.get(refCartera(para)), tx.get(refCartera(de))]);
    const p = pedidoDesdeDoc(docPedido.data());
    if (!p) throw new HttpsError("not-found", "sin_pedido");
    const da = carteraDesdeDoc(docDa.data()), recibe = carteraDesdeDoc(docRecibe.data());
    const hecho = aplicarRespuesta(p, d.dar, da.monedas, ahora);
    if (hecho === "no_pendiente") throw new HttpsError("failed-precondition", "no_pendiente");
    tx.set(refPedido(de, para), mensaje ? { ...hecho.pedido, mensaje } : hecho.pedido);
    if (hecho.mover > 0) {
      tx.set(refCartera(para), { monedas: da.monedas - hecho.mover }, { merge: true });
      tx.set(refCartera(de), { monedas: recibe.monedas + hecho.mover }, { merge: true });
      anotarMovimiento(tx, para, -hecho.mover, `Le diste a ${nombreDe}`);
      anotarMovimiento(tx, de, hecho.mover, `Te dio ${nombrePara}`);
    }
    return { dadas: hecho.mover, monedas: da.monedas - hecho.mover };
  });
  // Misiones (2026-12-08): "Consigue que alguien te regale mínimo una moneda", para quien recibe.
  if (r.dadas > 0) {
    const hoy = hoyEnMazatlan();
    await registrarEnMisiones(de, (c) => contarRegalo(c, { hoy, lunes: lunesDe(hoy) }));
  }
  const aviso = avisoRespuestaPedido(nombrePara, r.dadas, mensaje);
  await avisarA(de, `auto_pedido_${idPedido(de, para)}_${ahora}_respuesta`, aviso.titulo, aviso.texto, "pedido");
  return r;
});

/** Quien recibió monedas le manda "¡Gracias!" a quien se las dio, una sola vez. */
export const graciasPedido = onCall({ region: REGION }, async (request) => {
  const de = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { para?: unknown };
  if (typeof d.para !== "string" || !d.para) throw new HttpsError("invalid-argument", "para_invalido");
  const para = d.para;
  await db().runTransaction(async (tx) => {
    const p = pedidoDesdeDoc((await tx.get(refPedido(de, para))).data());
    if (!p || p.estado !== "dado" || p.gracias) throw new HttpsError("failed-precondition", "sin_gracias");
    tx.update(refPedido(de, para), { gracias: true });
  });
  const nombre = (await nombresClientes()).get(de) ?? "Alguien";
  await avisarA(para, `auto_pedido_${idPedido(de, para)}_gracias_${Date.now()}`, `${nombre} te dice ¡Gracias!`, "Por echarle la mano con monedas.", "pedido");
  return { ok: true };
});

/** Los pedidos de quien pregunta: los que le hicieron (pendientes) y los suyos de los últimos días. */
export const misPedidos = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const ahora = Date.now();
  const [aMi, mios, nombres, cartera] = await Promise.all([
    db().collection("pedidosMonedas").where("para", "==", clienteId).get(),
    db().collection("pedidosMonedas").where("de", "==", clienteId).get(),
    nombresClientes(),
    refCartera(clienteId).get(),
  ]);
  const nombre = (id: string) => nombres.get(id) ?? "Alguien";
  const paraMi = aMi.docs.map((x) => pedidoDesdeDoc(x.data())).filter((p): p is Pedido => !!p && estadoActual(p, ahora) === "pendiente")
    .map((p) => ({ de: p.de, nombre: nombre(p.de), cuantas: p.cuantas, vence: p.vence, ...(p.mensajePide ? { mensaje: p.mensajePide } : {}) }));
  const desde = ahora - DIAS_MIOS * 86_400_000;
  const misPedidosHechos = mios.docs.map((x) => pedidoDesdeDoc(x.data())).filter((p): p is Pedido => !!p && Date.parse(p.creado) >= desde)
    .map((p) => ({ para: p.para, nombre: nombre(p.para), cuantas: p.cuantas, estado: estadoActual(p, ahora), dadas: p.dadas, gracias: p.gracias, creado: p.creado, ...(p.mensaje ? { mensaje: p.mensaje } : {}) }));
  // Su saldo, para el pop-up: hasta cuántas puede dar.
  return { paraMi, mios: misPedidosHechos, monedas: carteraDesdeDoc(cartera.data()).monedas };
});
