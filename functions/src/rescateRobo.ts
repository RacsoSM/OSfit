import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import { DUENO_BOTIN, avisarA, esTipoRobo, moverObjeto, tieneObjeto, type TipoRobo } from "./robos";
import { botinDe, carteraDesdeDoc, refCartera, type Banner, type Cartera } from "./tiendaArcade";
import { TEXTOS_MOVIMIENTO, anotarMovimiento } from "./movimientosMonedas";

/**
 * Lo que pasa después de un robo (entrenador, 2026-12-06): el historial de cada quien, los
 * mensajes entre la víctima y el ladrón, y el rescate (la víctima ofrece monedas para que se lo
 * regresen; el ladrón acepta o rechaza).
 *
 * Regla de oro: la víctima nunca sabe quién fue. El ladrón sí sabe a quién le robó, salvo que haya
 * robado un botín: entonces tampoco (le robó a "alguien").
 *
 * Todo vive en el registro del robo, `robos/{id}`, que solo lee el servidor.
 */

/** Cuántos renglones se mandan de cada lado del historial. */
export const MAXIMO_HISTORIAL = 40;
/** Mensajes por robo de cada lado (entrenador: "3 mensajes, 1 oferta viva"). */
export const MAX_MENSAJES = 3;
export const LARGO_MENSAJE = 140;
/** Cuánto dura una oferta de rescate sin contestar. */
export const HORAS_RESCATE = 48;
export const RESCATE_MAXIMO = 500;

export type Lado = "victima" | "ladron";
export interface MensajeRobo { de: Lado; texto: string; fecha: string }
export type EstadoRescate = "pendiente" | "aceptado" | "rechazado" | "caido" | "vencido";
export interface Rescate { monedas: number; estado: EstadoRescate; creada: string; vence: string }

/** Un robo como lo guarda `intentarRobo` en `robos/{id}`, con lo que vino después. */
export interface RegistroRobo {
  ref: string; ladron: string; victima: string; tipo: TipoRobo; id: string; nombre: string; costo: number; exito: boolean;
  devuelto: number; paraLaVictima: number; fecha: string;
  /** Se robó un botín: el ladrón no sabe a quién. */
  botin: boolean;
  mensajes: MensajeRobo[];
  rescate: Rescate | null;
  /** Ya se lo regresaron por un rescate. */
  regresado: boolean;
}

export interface MensajeVisto { mio: boolean; texto: string; fecha: string }
export interface RescateVisto { monedas: number; estado: EstadoRescate; vence: string }

/** Lo que hiciste: a quién ("alguien" si era botín), qué, cuánto pagaste y cómo salió. */
export interface RoboHecho {
  ref: string; tipo: TipoRobo; objeto: string; a: string; costo: number; exito: boolean; devuelto: number; fecha: string;
  mensajes: MensajeVisto[]; rescate: RescateVisto | null; regresado: boolean; puedeContestar: boolean;
}
/** Lo que te intentaron robar: nunca dice quién fue. */
export interface RoboRecibido {
  ref: string; tipo: TipoRobo; objeto: string; exito: boolean; ganaste: number; fecha: string;
  mensajes: MensajeVisto[]; rescate: RescateVisto | null; regresado: boolean; puedeEscribir: boolean; puedeOfrecer: boolean;
}

const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const txt = (x: unknown) => (typeof x === "string" ? x : "");

function fechaIso(x: unknown): string {
  const f = x as { toDate?: () => Date } | undefined;
  if (typeof f?.toDate === "function") return f.toDate().toISOString();
  return typeof x === "string" && !Number.isNaN(Date.parse(x)) ? x : "";
}

function rescateDesdeDoc(x: unknown): Rescate | null {
  const r = x as Partial<Rescate> | null | undefined;
  if (!r || !(num(r.monedas) > 0)) return null;
  const estados: EstadoRescate[] = ["pendiente", "aceptado", "rechazado", "caido", "vencido"];
  if (!estados.includes(r.estado as EstadoRescate)) return null;
  return { monedas: Math.floor(num(r.monedas)), estado: r.estado as EstadoRescate, creada: fechaIso(r.creada), vence: fechaIso(r.vence) };
}

/** Lee un documento de `robos`; `null` si no cuadra. */
export function registroRoboDesdeDoc(ref: string, d: Record<string, unknown> | undefined): RegistroRobo | null {
  if (!d || typeof d.ladron !== "string" || typeof d.victima !== "string" || !esTipoRobo(d.tipo)) return null;
  const fecha = fechaIso(d.fecha);
  if (!fecha) return null;
  const mensajes: MensajeRobo[] = [];
  for (const x of Array.isArray(d.mensajes) ? d.mensajes : []) {
    const m = x as Partial<MensajeRobo>;
    if ((m.de === "victima" || m.de === "ladron") && typeof m.texto === "string") mensajes.push({ de: m.de, texto: m.texto, fecha: fechaIso(m.fecha) });
  }
  return {
    ref, ladron: d.ladron, victima: d.victima, tipo: d.tipo, id: txt(d.id), nombre: txt(d.nombre),
    costo: num(d.costo), exito: d.exito === true, devuelto: num(d.devuelto), paraLaVictima: num(d.paraLaVictima), fecha,
    botin: d.botin === true, mensajes, rescate: rescateDesdeDoc(d.rescate), regresado: d.regresado === true,
  };
}

/** El estado de verdad: una oferta pendiente que ya pasó su hora está vencida. */
export function estadoDe(r: Rescate, ahora: number): EstadoRescate {
  return r.estado === "pendiente" && Date.parse(r.vence) <= ahora ? "vencido" : r.estado;
}

export const rescateVivo = (reg: Pick<RegistroRobo, "rescate">, ahora: number): boolean =>
  !!reg.rescate && estadoDe(reg.rescate, ahora) === "pendiente";

const cuantos = (reg: Pick<RegistroRobo, "mensajes">, lado: Lado) => reg.mensajes.filter((m) => m.de === lado).length;

/** La víctima puede escribir hasta 3; el ladrón solo contesta (después de que ella escribió), hasta 3. */
export function puedeMandar(reg: Pick<RegistroRobo, "mensajes">, lado: Lado): boolean {
  if (cuantos(reg, lado) >= MAX_MENSAJES) return false;
  return lado === "victima" || cuantos(reg, "victima") > 0;
}

/** Solo si se lo llevaron, no se lo han regresado y no hay otra oferta esperando. */
export const puedeOfrecer = (reg: RegistroRobo, ahora: number): boolean => reg.exito && !reg.regresado && !rescateVivo(reg, ahora);

/** El texto limpio (sin saltos ni espacios de más), o `null` si está vacío o es muy largo. */
export function limpiarMensaje(t: unknown): string | null {
  if (typeof t !== "string") return null;
  const limpio = t.replace(/\s+/g, " ").trim();
  return limpio && [...limpio].length <= LARGO_MENSAJE ? limpio : null;
}

function rescateVisto(r: Rescate | null, ahora: number): RescateVisto | null {
  return r ? { monedas: r.monedas, estado: estadoDe(r, ahora), vence: r.vence } : null;
}

const vistos = (reg: RegistroRobo, yo: Lado): MensajeVisto[] => reg.mensajes.map((m) => ({ mio: m.de === yo, texto: m.texto, fecha: m.fecha }));

/** Los dos lados del historial, del más nuevo al más viejo. A la víctima no se le dice quién fue. */
export function armarHistorial(registros: readonly RegistroRobo[], yo: string, nombres: ReadonlyMap<string, string>, ahora: number = Date.now()): { hechos: RoboHecho[]; recibidos: RoboRecibido[] } {
  const orden = [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const hechos = orden.filter((r) => r.ladron === yo).slice(0, MAXIMO_HISTORIAL).map((r): RoboHecho => ({
    ref: r.ref, tipo: r.tipo, objeto: r.nombre, a: r.botin ? DUENO_BOTIN : (nombres.get(r.victima) ?? "Sin nombre"),
    costo: r.costo, exito: r.exito, devuelto: r.devuelto, fecha: r.fecha,
    mensajes: vistos(r, "ladron"), rescate: rescateVisto(r.rescate, ahora), regresado: r.regresado, puedeContestar: puedeMandar(r, "ladron"),
  }));
  const recibidos = orden.filter((r) => r.victima === yo && r.ladron !== yo).slice(0, MAXIMO_HISTORIAL).map((r): RoboRecibido => ({
    ref: r.ref, tipo: r.tipo, objeto: r.nombre, exito: r.exito, ganaste: r.paraLaVictima, fecha: r.fecha,
    mensajes: vistos(r, "victima"), rescate: rescateVisto(r.rescate, ahora), regresado: r.regresado,
    puedeEscribir: puedeMandar(r, "victima"), puedeOfrecer: puedeOfrecer(r, ahora),
  }));
  return { hechos, recibidos };
}

const esMascota = (reg: Pick<RegistroRobo, "tipo">) => reg.tipo === "mascota";
/** "a Pancho" o "su banner Sakura" (para hablarle al ladrón de lo que se llevó). */
const suCosa = (reg: Pick<RegistroRobo, "tipo" | "nombre">) => (esMascota(reg) ? `a ${reg.nombre}` : `su ${reg.nombre}`);
/** "a Pancho" o "tu banner Sakura" (para hablarle a la víctima). */
const tuCosa = (reg: Pick<RegistroRobo, "tipo" | "nombre">) => (esMascota(reg) ? `a ${reg.nombre}` : `tu ${reg.nombre}`);

/**
 * Los avisos. Al ladrón se le dice quién le escribe (ya sabe a quién le robó), salvo que haya
 * robado un botín. A la víctima nunca se le dice quién fue.
 */
export function avisoMensaje(reg: RegistroRobo, de: Lado, texto: string, nombreVictima: string): { para: string; titulo: string; texto: string } {
  if (de === "victima") {
    const quien = reg.botin ? "Alguien" : nombreVictima;
    return { para: reg.ladron, titulo: `${quien} te mandó un mensaje`, texto: `Por ${reg.exito ? "robarle" : "intentar robarle"} ${suCosa(reg)}: «${texto}»` };
  }
  return { para: reg.victima, titulo: `Quien ${reg.exito ? "te robó" : "intentó robarte"} ${tuCosa(reg)} te contestó`, texto: `«${texto}»` };
}

export function avisoOferta(reg: RegistroRobo, monedas: number, nombreVictima: string): { titulo: string; texto: string } {
  const quien = reg.botin ? "Alguien" : nombreVictima;
  return { titulo: `${quien} te ofrece ${monedas} ${monedas === 1 ? "moneda" : "monedas"}`, texto: `Por regresarle ${suCosa(reg)}. Tienes ${HORAS_RESCATE} horas para aceptar o rechazar en Robos.` };
}

export function avisoRespuesta(reg: RegistroRobo, resultado: "aceptado" | "rechazado" | "sin_monedas" | "ya_no_lo_tiene", monedas: number): { titulo: string; texto: string } {
  if (resultado === "aceptado") {
    return { titulo: esMascota(reg) ? `${reg.nombre} volvió contigo` : `Te regresaron tu ${reg.nombre}`, texto: `Pagaste ${monedas} ${monedas === 1 ? "moneda" : "monedas"} de rescate.` };
  }
  if (resultado === "rechazado") return { titulo: "Rechazaron tu rescate", texto: `No te regresaron ${tuCosa(reg)}. Puedes ofrecer otra cantidad.` };
  if (resultado === "sin_monedas") return { titulo: "Tu rescate se cayó", texto: `Lo aceptaron, pero ya no te alcanzaban las ${monedas} monedas.` };
  return { titulo: "Tu rescate se cayó", texto: `Quien te robó ya no tiene ${tuCosa(reg)}.` };
}

/**
 * Regresar lo robado a cambio del rescate: la cosa vuelve a la víctima (ya no como botín) y las
 * monedas pasan al ladrón. O el motivo por el que no se puede.
 */
export function devolverPorRescate(victima: Cartera, ladron: Cartera, reg: Pick<RegistroRobo, "tipo" | "id">, monedas: number): { victima: Cartera; ladron: Cartera } | "sin_monedas" | "ya_no_lo_tiene" {
  if (!tieneObjeto(ladron, reg.tipo, reg.id)) return "ya_no_lo_tiene";
  if (reg.tipo === "banner" && victima.banners.includes(reg.id as Banner)) return "ya_no_lo_tiene";
  if (reg.tipo === "aspecto" && (victima.aspectos ?? []).includes(reg.id)) return "ya_no_lo_tiene";
  if (victima.monedas < monedas) return "sin_monedas";
  const m = moverObjeto(victima, ladron, reg.tipo, reg.id);
  const b = botinDe(ladron);
  const botin = reg.tipo === "mascota" ? { ...b, mascotas: b.mascotas.filter((x) => x !== reg.id) }
    : reg.tipo === "banner" ? { ...b, banners: b.banners.filter((x) => x !== reg.id) }
      : reg.tipo === "aspecto" ? { ...b, aspectos: (b.aspectos ?? []).filter((x) => x !== reg.id) }
        : reg.tipo === "vida" ? { ...b, vidas: Math.max(0, b.vidas - 1) }
          : { ...b, comodines: Math.max(0, b.comodines - 1) };
  return {
    victima: { ...m.ladron, monedas: m.ladron.monedas - monedas },
    ladron: { ...m.victima, monedas: m.victima.monedas + monedas, botin },
  };
}

const nombreLimpio = (x: unknown) => (typeof x === "string" ? x.trim().replace(/\s+/g, " ") : "") || "Sin nombre";

async function nombreDe(clienteId: string): Promise<string> {
  return nombreLimpio((await db().collection("clientes").doc(clienteId).get()).get("nombre"));
}

/** El registro del robo y de qué lado está quien pregunta; si no es suyo, no existe. */
async function registroPara(ref: unknown, clienteId: string): Promise<{ reg: RegistroRobo; lado: Lado }> {
  if (typeof ref !== "string" || !/^[A-Za-z0-9]{10,40}$/.test(ref)) throw new HttpsError("invalid-argument", "robo_invalido");
  const d = await db().collection("robos").doc(ref).get();
  const reg = registroRoboDesdeDoc(ref, d.data());
  if (!reg || (reg.ladron !== clienteId && reg.victima !== clienteId)) throw new HttpsError("not-found", "robo_invalido");
  return { reg, lado: reg.victima === clienteId ? "victima" : "ladron" };
}

export const historialRobos = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const firestore = db();
  // Sin orderBy en la consulta: así no hace falta un índice compuesto; se ordena aquí.
  const [hechos, recibidos] = await Promise.all([
    firestore.collection("robos").where("ladron", "==", clienteId).get(),
    firestore.collection("robos").where("victima", "==", clienteId).get(),
  ]);
  const registros = [...hechos.docs, ...recibidos.docs].map((d) => registroRoboDesdeDoc(d.id, d.data())).filter((r): r is RegistroRobo => r !== null);
  const victimas = [...new Set(registros.filter((r) => r.ladron === clienteId && !r.botin).map((r) => r.victima))];
  const nombres = new Map<string, string>();
  if (victimas.length) {
    const docs = await firestore.getAll(...victimas.map((v) => firestore.collection("clientes").doc(v)));
    for (const d of docs) nombres.set(d.id, nombreLimpio(d.get("nombre")));
  }
  return armarHistorial(registros, clienteId, nombres);
});

export const mensajeRobo = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { robo?: unknown; texto?: unknown };
  const texto = limpiarMensaje(d.texto);
  if (!texto) throw new HttpsError("invalid-argument", "mensaje_invalido");
  const { reg, lado } = await registroPara(d.robo, clienteId);
  const ref = db().collection("robos").doc(reg.ref);
  const n = await db().runTransaction(async (tx) => {
    const actual = registroRoboDesdeDoc(reg.ref, (await tx.get(ref)).data());
    if (!actual || !puedeMandar(actual, lado)) throw new HttpsError("failed-precondition", "sin_mensajes");
    const mensajes = [...actual.mensajes, { de: lado, texto, fecha: new Date().toISOString() }];
    tx.update(ref, { mensajes });
    return mensajes.length;
  });
  const a = avisoMensaje(reg, lado, texto, lado === "victima" && !reg.botin ? await nombreDe(reg.victima) : "");
  await avisarA(a.para, `auto_robo_${reg.ref}_m${n}`, a.titulo, a.texto);
  return { ok: true };
});

export const ofrecerRescate = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { robo?: unknown; monedas?: unknown };
  const monedas = typeof d.monedas === "number" && Number.isInteger(d.monedas) ? d.monedas : 0;
  if (monedas < 1 || monedas > RESCATE_MAXIMO) throw new HttpsError("invalid-argument", "monto_invalido");
  const { reg, lado } = await registroPara(d.robo, clienteId);
  if (lado !== "victima") throw new HttpsError("permission-denied", "robo_invalido");
  const ref = db().collection("robos").doc(reg.ref);
  const creada = new Date();
  const n = await db().runTransaction(async (tx) => {
    const [doc, cartera] = await Promise.all([tx.get(ref), tx.get(refCartera(clienteId))]);
    const actual = registroRoboDesdeDoc(reg.ref, doc.data());
    if (!actual || !puedeOfrecer(actual, creada.getTime())) throw new HttpsError("failed-precondition", "no_se_puede_ofrecer");
    // No se aparta nada (entrenador: se cobra al aceptar), pero no se ofrece lo que no se tiene.
    if (carteraDesdeDoc(cartera.data()).monedas < monedas) throw new HttpsError("failed-precondition", "sin_monedas");
    const rescate: Rescate = { monedas, estado: "pendiente", creada: creada.toISOString(), vence: new Date(creada.getTime() + HORAS_RESCATE * 3_600_000).toISOString() };
    const ofertas = num(doc.get("ofertas")) + 1;
    tx.update(ref, { rescate, ofertas });
    return ofertas;
  });
  const a = avisoOferta(reg, monedas, reg.botin ? "" : await nombreDe(reg.victima));
  await avisarA(reg.ladron, `auto_robo_${reg.ref}_o${n}`, a.titulo, a.texto);
  return { ok: true };
});

export const responderRescate = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const d = (request.data ?? {}) as { robo?: unknown; acepta?: unknown };
  const acepta = d.acepta === true;
  const { reg, lado } = await registroPara(d.robo, clienteId);
  if (lado !== "ladron") throw new HttpsError("permission-denied", "robo_invalido");
  const ref = db().collection("robos").doc(reg.ref);
  const ahora = Date.now();
  // Si se cae, se anota en el registro (por eso no se lanza el error dentro de la transacción).
  const r = await db().runTransaction(async (tx) => {
    const [doc, docVictima, docLadron] = await Promise.all([tx.get(ref), tx.get(refCartera(reg.victima)), tx.get(refCartera(reg.ladron))]);
    const actual = registroRoboDesdeDoc(reg.ref, doc.data());
    if (!actual || !actual.rescate || !rescateVivo(actual, ahora)) return { resultado: "sin_oferta" as const, monedas: 0 };
    const monedas = actual.rescate.monedas;
    if (!acepta) {
      tx.update(ref, { "rescate.estado": "rechazado" });
      return { resultado: "rechazado" as const, monedas };
    }
    const v = carteraDesdeDoc(docVictima.data()), l = carteraDesdeDoc(docLadron.data());
    const hecho = devolverPorRescate(v, l, actual, monedas);
    if (typeof hecho === "string") {
      tx.update(ref, { "rescate.estado": "caido" });
      return { resultado: hecho, monedas };
    }
    const escribir = (id: string, c: Cartera) => tx.set(refCartera(id), {
      monedas: c.monedas, mascotas: c.mascotas, mascota: c.mascota, manada: c.manada ?? [], banners: c.banners, banner: c.banner,
      aspectos: c.aspectos ?? [], aspectoPuesto: c.aspectoPuesto ?? {},
      vidas: c.vidas, comodines: c.comodines, botin: botinDe(c),
    }, { merge: true });
    escribir(reg.victima, hecho.victima);
    escribir(reg.ladron, hecho.ladron);
    anotarMovimiento(tx, reg.victima, -monedas, TEXTOS_MOVIMIENTO.rescatePagado(actual.nombre));
    anotarMovimiento(tx, reg.ladron, monedas, TEXTOS_MOVIMIENTO.rescateCobrado(actual.nombre));
    tx.update(ref, { "rescate.estado": "aceptado", regresado: true });
    return { resultado: "aceptado" as const, monedas, tusMonedas: hecho.ladron.monedas };
  });
  if (r.resultado === "sin_oferta") throw new HttpsError("failed-precondition", "sin_oferta");
  const a = avisoRespuesta(reg, r.resultado, r.monedas);
  await avisarA(reg.victima, `auto_robo_${reg.ref}_r${Date.now()}`, a.titulo, a.texto);
  if (r.resultado === "sin_monedas" || r.resultado === "ya_no_lo_tiene") throw new HttpsError("failed-precondition", `rescate_${r.resultado}`);
  return { resultado: r.resultado, monedas: "tusMonedas" in r ? r.tusMonedas : undefined };
});
