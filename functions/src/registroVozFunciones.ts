/**
 * Registro por voz desde WhatsApp: las funciones. La lógica pura está en `registroVoz.ts`.
 * Diseño en `docs/superpowers/specs/2026-12-15-registro-por-voz-design.md`.
 *
 * El camino de un audio:
 *  1. `whatsappWebhook` recibe el aviso de Meta, revisa la firma y deja cada mensaje en
 *     `whatsappEntrantes/{id}`. Contesta 200 de inmediato: Meta reintenta si tarda.
 *  2. `procesarWhatsapp` (trigger) lo toma una sola vez, baja el audio, arma la pista con el
 *     día que le toca hoy en OSfit, lo manda a Whisper (Cloud Run), convierte el texto a
 *     series (reglas, y Haiku si hay dudas) y contesta un resumen con "Guardar" y "Corregir".
 *     Lo entendido queda en `whatsappPendientes/{id}`.
 *  3. "Guardar" suma esos ejercicios a la sesión de WhatsApp del día; "Corregir" la descarta.
 *     Ninguno de los dos contesta: una sola respuesta por audio.
 *
 * Para ligar su número la clienta saca un código en la web (`codigoWhatsapp`) y lo manda por
 * WhatsApp. Todas estas colecciones son solo del servidor: las reglas no las abren.
 */
import { randomInt } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { defineSecret, defineString } from "firebase-functions/params";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { GoogleAuth } from "google-auth-library";
import { actualizarDuracionDelDia, interpretar, marcarAsistenciaDelDia, variacionQueToca, type AsistenciaLeida } from "./asistenciaWeb";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { sesionVigente } from "./corteAcceso";
import { REGION_FIRESTORE } from "./enviarNotificacion";
import { pistaDelDia, tipoDeDia, type PistaWhisper } from "./pistaVoz";
import { sesionValida, type DelBanco } from "./registrarSesion";
import {
  CODIGO_VENCIDO, LIGADO, NO_ENTENDI, SIN_LIGAR,
  aGuardar, codigoEnTexto, ejerciciosDeLaRutina, firmaValida, idPendiente, idSesionWhatsapp, leerBoton,
  leerWebhook, mensajeConBotones, mensajeDeTexto, textoResumen, unirEjercicios,
  type EjercicioDelBanco, type EjercicioGuardable, type Entrante, type TipoBanco,
} from "./registroVoz";
import { interpretarConRespaldo, preguntarAHaiku } from "./vozSeriesIA";

const WHATSAPP_TOKEN = defineSecret("WHATSAPP_TOKEN");
const WHATSAPP_APP_SECRET = defineSecret("WHATSAPP_APP_SECRET");
const WHATSAPP_VERIFY_TOKEN = defineSecret("WHATSAPP_VERIFY_TOKEN");
const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");
/** El id del número del bot en la Cloud API (no es el número de teléfono). */
const WHATSAPP_PHONE_ID = defineString("WHATSAPP_PHONE_ID");
/** El número del bot con lada, para el enlace wa.me que abre la web con el código escrito. */
const WHATSAPP_NUMERO_BOT = defineString("WHATSAPP_NUMERO_BOT", { default: "" });
/** La URL del servicio de Whisper en Cloud Run (`whisper/`). */
const WHISPER_URL = defineString("WHISPER_URL");

/** Versión de la Graph API (v26.0 salió el 2026-07-29). */
const GRAPH = "https://graph.facebook.com/v26.0";
/** Lo que dura un código para ligar el número. */
const VIGENCIA_CODIGO_MS = 15 * 60_000;
/** Lo que dura un resumen sin contestar: después "Guardar" ya no hace nada. */
const VIGENCIA_PENDIENTE_MS = 24 * 3_600_000;

// ---------------------------------------------------------------------------------------------
// 1. El webhook

export const whatsappWebhook = onRequest(
  { region: REGION, secrets: [WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN] },
  async (req, res) => {
    // Meta verifica la URL una vez, al darla de alta, con un GET.
    if (req.method === "GET") {
      const ok = req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === WHATSAPP_VERIFY_TOKEN.value();
      if (ok) res.status(200).send(String(req.query["hub.challenge"] ?? ""));
      else res.status(403).send("no");
      return;
    }
    if (req.method !== "POST") { res.status(405).send("no"); return; }
    if (!firmaValida(req.rawBody, req.get("X-Hub-Signature-256"), WHATSAPP_APP_SECRET.value())) {
      res.status(401).send("firma");
      return;
    }
    for (const entrante of leerWebhook(req.body)) {
      // `create` y no `set`: si Meta reintenta el mismo mensaje, ya existe y no se procesa dos veces.
      await db().collection("whatsappEntrantes").doc(idPendiente(entrante.id))
        .create({ ...entrante, estado: "pendiente", llegada: FieldValue.serverTimestamp() })
        .catch((error: { code?: number }) => {
          if (error?.code !== 6) throw error; // 6 = ALREADY_EXISTS
        });
    }
    res.status(200).send("ok");
  },
);

// ---------------------------------------------------------------------------------------------
// 2. El proceso

export const procesarWhatsapp = onDocumentCreated(
  {
    document: "whatsappEntrantes/{id}",
    region: REGION_FIRESTORE,
    secrets: [WHATSAPP_TOKEN, ANTHROPIC_API_KEY],
    timeoutSeconds: 120,
    memory: "512MiB",
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    // Los triggers pueden correr dos veces: se toma el mensaje en una transacción.
    const tomado = await db().runTransaction(async (tx) => {
      const actual = await tx.get(snap.ref);
      if (actual.get("estado") !== "pendiente") return false;
      tx.update(snap.ref, { estado: "procesando" });
      return true;
    });
    if (!tomado) return;

    const entrante = snap.data() as Entrante;
    try {
      const resultado = await procesar(entrante, event.params.id);
      await snap.ref.update({ estado: "listo", resultado });
    } catch (error) {
      logger.error("registro por voz: falló", entrante.id, error);
      await snap.ref.update({ estado: "error", error: String((error as Error)?.message ?? error) });
    }
  },
);

async function procesar(entrante: Entrante, docId: string): Promise<string> {
  if (entrante.tipo === "texto") {
    const codigo = codigoEnTexto(entrante.texto);
    if (!codigo) return "texto_ignorado"; // Charla: no se contesta, cada respuesta cuesta.
    const ligado = await ligarNumero(entrante.de, codigo);
    await enviar(mensajeDeTexto(entrante.de, ligado ? LIGADO : CODIGO_VENCIDO));
    return ligado ? "ligado" : "codigo_vencido";
  }

  const clienteId = await clienteDelNumero(entrante.de);
  if (entrante.tipo === "boton") return clienteId ? contestarBoton(clienteId, entrante.botonId) : "boton_sin_ligar";

  if (!clienteId) {
    await enviar(mensajeDeTexto(entrante.de, SIN_LIGAR));
    return "audio_sin_ligar";
  }

  const fecha = hoyEnMazatlan();
  const [banco, hoy] = await Promise.all([leerBancoCompleto(), rutinaDeHoy(clienteId, fecha)]);
  const deLaRutina = ejerciciosDeLaRutina(hoy, banco);
  const pista = pistaDelDia(tipoDeDia(deLaRutina.grupos), deLaRutina.nombres);
  const audio = await bajarAudio(entrante.mediaId);
  const texto = await transcribir(audio, pista);

  const interpretado = await interpretarConRespaldo(texto, banco, deLaRutina.ids, preguntarAHaiku(new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() })));
  const tipos = new Map<string, TipoBanco>(banco.filter((e) => e.tipo).map((e) => [e.id, e.tipo as TipoBanco]));
  const { ejercicios, dudas } = aGuardar(interpretado.ejercicios, tipos);
  if (ejercicios.length === 0) {
    await enviar(mensajeDeTexto(entrante.de, NO_ENTENDI));
    await db().collection("whatsappPendientes").doc(docId).set({
      clienteId, fecha, texto, ejercicios: [], estado: "sin_entender", creado: FieldValue.serverTimestamp(),
    });
    return "no_entendi";
  }

  await db().collection("whatsappPendientes").doc(docId).set({
    clienteId, waId: entrante.de, fecha, texto, pista: pista.cabecera, fuente: interpretado.fuente,
    ejercicios, dudas: [...interpretado.dudas, ...dudas], estado: "pendiente", creado: FieldValue.serverTimestamp(),
  });
  await enviar(mensajeConBotones(entrante.de, textoResumen(interpretado, ejercicios, dudas), docId));
  return "resumen";
}

async function contestarBoton(clienteId: string, botonId: string): Promise<string> {
  const boton = leerBoton(botonId);
  if (!boton) return "boton_desconocido";
  const ref = db().collection("whatsappPendientes").doc(boton.pendienteId);
  const pendiente = await db().runTransaction(async (tx) => {
    const p = await tx.get(ref);
    if (!p.exists || p.get("clienteId") !== clienteId || p.get("estado") !== "pendiente") return null;
    const creado = p.get("creado") as Timestamp | undefined;
    if (creado && Date.now() - creado.toMillis() > VIGENCIA_PENDIENTE_MS) {
      tx.update(ref, { estado: "vencido" });
      return null;
    }
    tx.update(ref, { estado: boton.accion === "guardar" ? "guardando" : "corregido" });
    return { fecha: p.get("fecha") as string, ejercicios: p.get("ejercicios") as EjercicioGuardable[] };
  });
  if (!pendiente) return "boton_sin_pendiente";
  if (boton.accion === "corregir") return "corregido";

  const guardado = await guardarEnSesion(clienteId, pendiente.fecha, pendiente.ejercicios);
  await ref.update({ estado: guardado ? "guardado" : "error_al_guardar" });
  return guardado ? "guardado" : "error_al_guardar";
}

// ---------------------------------------------------------------------------------------------
// 3. Guardar

/**
 * Suma los ejercicios a la sesión de WhatsApp del día (una por día, `whatsapp-AAAA-MM-DD`).
 * Valida con `sesionValida`, igual que lo que guarda la web.
 */
async function guardarEnSesion(clienteId: string, fecha: string, nuevos: EjercicioGuardable[]): Promise<boolean> {
  const banco = new Map<string, DelBanco>();
  for (const e of await leerBancoCompleto()) if (e.tipo) banco.set(e.id, { nombre: e.nombre, tipo: e.tipo });

  const id = idSesionWhatsapp(fecha);
  const ref = db().collection("clientes").doc(clienteId).collection("sesiones").doc(id);
  const ok = await db().runTransaction(async (tx) => {
    const actual = await tx.get(ref);
    const existentes = (actual.get("ejercicios") as EjercicioGuardable[] | undefined) ?? [];
    const todos = unirEjercicios(existentes, nuevos);
    if (!todos) return false;
    const sesion = sesionValida({ id, ejercicios: todos }, banco);
    if (typeof sesion === "string") {
      logger.warn("registro por voz: sesión inválida", clienteId, sesion);
      return false;
    }
    if (actual.exists) {
      tx.update(ref, { ejercicios: sesion.ejercicios, editada: FieldValue.serverTimestamp() });
    } else {
      // `origen` solo conoce "manual" y "guiado" (`origenValido`); `via` dice de dónde vino.
      tx.set(ref, { fecha, creada: FieldValue.serverTimestamp(), origen: "manual", via: "whatsapp", ejercicios: sesion.ejercicios });
    }
    return true;
  });
  if (ok) {
    await marcarAsistenciaDelDia(clienteId, fecha).catch((e) => logger.error("voz: asistencia", clienteId, e));
    await actualizarDuracionDelDia(clienteId, fecha).catch((e) => logger.error("voz: duración", clienteId, e));
  }
  return ok;
}

// ---------------------------------------------------------------------------------------------
// Ligar el número

/** Callable de la web: un código de 6 números para mandar por WhatsApp. */
export const codigoWhatsapp = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  for (let intento = 0; intento < 5; intento++) {
    const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
    try {
      await db().collection("whatsappCodigos").doc(codigo).create({
        clienteId, vence: Timestamp.fromMillis(Date.now() + VIGENCIA_CODIGO_MS),
      });
      return { codigo, numeroBot: WHATSAPP_NUMERO_BOT.value() || null, minutos: VIGENCIA_CODIGO_MS / 60_000 };
    } catch (error) {
      if ((error as { code?: number })?.code !== 6) throw error;
    }
  }
  throw new HttpsError("unavailable", "sin_codigo");
});

/**
 * Callable de la web: si ya ligó su WhatsApp (con los últimos 4 números, para que lo reconozca)
 * y el número del bot, para la sección "Bot WhatsApp".
 */
export const miWhatsapp = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const numeros = await db().collection("whatsappNumeros").where("clienteId", "==", clienteId).limit(1).get();
  const numero = numeros.docs[0]?.id ?? null;
  return {
    ligado: numero !== null,
    terminaEn: numero && /^\d+$/.test(numero) ? numero.slice(-4) : null,
    numeroBot: WHATSAPP_NUMERO_BOT.value() || null,
  };
});

/** Liga el número con la clienta del código. Un número es de una sola clienta y una clienta tiene un solo número. */
async function ligarNumero(waId: string, codigo: string): Promise<boolean> {
  const refCodigo = db().collection("whatsappCodigos").doc(codigo);
  const clienteId = await db().runTransaction(async (tx) => {
    const c = await tx.get(refCodigo);
    if (!c.exists) return null;
    tx.delete(refCodigo);
    const vence = c.get("vence") as Timestamp | undefined;
    if (!vence || vence.toMillis() < Date.now()) return null;
    return c.get("clienteId") as string;
  });
  if (!clienteId) return false;
  const anteriores = await db().collection("whatsappNumeros").where("clienteId", "==", clienteId).get();
  const lote = db().batch();
  for (const d of anteriores.docs) if (d.id !== waId) lote.delete(d.ref);
  lote.set(db().collection("whatsappNumeros").doc(waId), { clienteId, ligado: FieldValue.serverTimestamp() });
  await lote.commit();
  return true;
}

async function clienteDelNumero(waId: string): Promise<string | null> {
  const d = await db().collection("whatsappNumeros").doc(waId).get();
  const clienteId = d.get("clienteId");
  const ligado = d.get("ligado") as Timestamp | undefined;
  if (typeof clienteId !== "string" || !ligado) return null;
  // Igual que una sesión: si el entrenador le quitó el acceso después de ligarlo, el número deja
  // de servir. `accesoRevocadoEn` se queda aunque luego le den un link nuevo, así que no basta
  // con ver si existe: cuenta solo si es posterior a cuando se ligó.
  const cliente = await db().collection("clientes").doc(clienteId).get();
  if (!cliente.exists) return null;
  const corte = cliente.get("accesoRevocadoEn") as Timestamp | undefined;
  return sesionVigente(ligado.seconds, corte ? corte.toMillis() : null) ? clienteId : null;
}

// ---------------------------------------------------------------------------------------------
// Lecturas

let bancoEnMemoria: { cuando: number; banco: EjercicioDelBanco[] } | null = null;

/** El banco completo (unos 150 ejercicios), guardado 10 minutos en la instancia. */
async function leerBancoCompleto(): Promise<EjercicioDelBanco[]> {
  if (bancoEnMemoria && Date.now() - bancoEnMemoria.cuando < 10 * 60_000) return bancoEnMemoria.banco;
  const snap = await db().collection("ejercicios").get();
  const banco = snap.docs.map((d) => ({
    id: d.id,
    nombre: d.get("nombre") as string,
    alias: (d.get("alias") as string[] | undefined) ?? [],
    grupo: d.get("grupo") as string | undefined,
    tipo: d.get("tipo") as TipoBanco | undefined,
  })).filter((e) => typeof e.nombre === "string");
  bancoEnMemoria = { cuando: Date.now(), banco };
  return banco;
}

/**
 * Los nombres de los ejercicios del día que le toca hoy en OSfit: el mismo cálculo que la
 * tarjeta del día de la web (`diaDeHoy` en `web/src/ui/tarjetaDia.ts`), con su variación.
 * Vacío si no tiene rutina o hoy descansa.
 */
async function rutinaDeHoy(clienteId: string, fecha: string): Promise<string[]> {
  const cliente = await db().collection("clientes").doc(clienteId).get();
  type Dia = { ejercicios?: { nombre?: string }[]; variaciones?: { ejercicios?: { nombre?: string }[] }[] };
  const dias = (cliente.get("rutinaAsignada.dias") as Dia[] | undefined) ?? [];
  if (dias.length === 0) return [];
  const indice = interpretar(
    {
      dia: cliente.get("ultimoDia") as number | null | undefined,
      fecha: cliente.get("ultimoDiaFecha") as string | null | undefined,
      esAncla: cliente.get("ultimoDiaEsAncla") as boolean | undefined,
    },
    dias.length, fecha, cliente.get("rutinaAsignada.reinicioSemanal") === true,
  );
  if (typeof indice !== "number") return [];
  const dia = dias[indice];
  if (!dia) return [];
  let ejercicios = dia.ejercicios ?? [];
  const variaciones = dia.variaciones ?? [];
  if (variaciones.length > 0) {
    const asistencias = await db().collection("asistencias").where("clienteId", "==", clienteId).get();
    const leidas: AsistenciaLeida[] = asistencias.docs.map((d) => ({
      fecha: String(d.get("fecha") ?? ""),
      asistio: d.get("asistio") === true,
      diaRutinaRealizado: typeof d.get("diaRutinaRealizado") === "number" ? d.get("diaRutinaRealizado") : null,
      variacionRealizada: typeof d.get("variacionRealizada") === "number" ? d.get("variacionRealizada") : null,
    }));
    ejercicios = variaciones[variacionQueToca(indice, leidas, fecha, variaciones.length)]?.ejercicios ?? [];
  }
  return ejercicios.map((e) => e.nombre ?? "").filter((n) => n.trim() !== "");
}

// ---------------------------------------------------------------------------------------------
// Red: Meta y Whisper

async function graph(ruta: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(ruta.startsWith("http") ? ruta : `${GRAPH}/${ruta}`, {
    ...init,
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN.value()}`, ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`Graph ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res;
}

/** El audio de la clienta: primero se pide su URL temporal y luego se baja con el mismo token. */
async function bajarAudio(mediaId: string): Promise<Buffer> {
  const info = (await (await graph(encodeURIComponent(mediaId))).json()) as { url?: string; file_size?: number };
  if (!info.url) throw new Error("audio_sin_url");
  if ((info.file_size ?? 0) > 5 * 1024 * 1024) throw new Error("audio_muy_grande");
  return Buffer.from(await (await graph(info.url)).arrayBuffer());
}

async function enviar(mensaje: Record<string, unknown>): Promise<void> {
  await graph(`${encodeURIComponent(WHATSAPP_PHONE_ID.value())}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mensaje),
  });
}

const auth = new GoogleAuth();

/** Whisper en Cloud Run, que solo acepta llamadas con un token de identidad del proyecto. */
async function transcribir(audio: Buffer, pista: PistaWhisper): Promise<string> {
  const url = WHISPER_URL.value();
  const cliente = await auth.getIdTokenClient(url);
  const res = await cliente.fetch<{ texto?: string }>(`${url.replace(/\/$/, "")}/transcribir`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audio: audio.toString("base64"), ...pista }),
  });
  const texto = res.data?.texto;
  if (typeof texto !== "string") throw new Error("whisper_sin_texto");
  return texto;
}
