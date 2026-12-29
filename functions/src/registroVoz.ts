/**
 * Registro por voz desde WhatsApp: la parte pura (sin Firestore ni red), para poder probarla.
 * Las funciones que la usan están en `registroVozFunciones.ts`. Diseño en
 * `docs/superpowers/specs/2026-12-15-registro-por-voz-design.md`.
 *
 * Una sola respuesta del bot por audio (decisión del entrenador, 2026-12-15): Meta cobra cada
 * mensaje del bot pasados los 1,000 gratis del mes, así que tocar "Guardar" o "Corregir" no
 * contesta nada.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { aKg } from "./barrasKg";
import type { EjercicioDictado, Interpretacion } from "./vozSeries";

// ---------------------------------------------------------------------------------------------
// Lo que llega de Meta

export type Entrante =
  | { id: string; de: string; tipo: "audio"; mediaId: string }
  | { id: string; de: string; tipo: "boton"; botonId: string }
  | { id: string; de: string; tipo: "texto"; texto: string };

/**
 * Los mensajes del cuerpo del webhook de WhatsApp Cloud API. Los avisos de estado (entregado,
 * leído) y los tipos que no usamos (fotos, ubicaciones) se ignoran.
 */
export function leerWebhook(cuerpo: unknown): Entrante[] {
  const salida: Entrante[] = [];
  const entradas = (cuerpo as { entry?: unknown } | null)?.entry;
  if (!Array.isArray(entradas)) return salida;
  for (const entrada of entradas) {
    const cambios = (entrada as { changes?: unknown })?.changes;
    if (!Array.isArray(cambios)) continue;
    for (const cambio of cambios) {
      const mensajes = (cambio as { value?: { messages?: unknown } })?.value?.messages;
      if (!Array.isArray(mensajes)) continue;
      for (const m of mensajes) {
        const e = entranteDe(m);
        if (e) salida.push(e);
      }
    }
  }
  return salida;
}

function entranteDe(m: unknown): Entrante | null {
  const { id, from, type } = (m ?? {}) as { id?: unknown; from?: unknown; type?: unknown };
  if (typeof id !== "string" || !/^[A-Za-z0-9._=:-]{1,200}$/.test(id)) return null;
  // Hoy es el número con lada; Meta anunció (nov 2026) un id por negocio que puede llegar en su lugar.
  if (typeof from !== "string" || !/^[A-Za-z0-9._-]{5,100}$/.test(from)) return null;
  const msg = m as Record<string, unknown>;
  if (type === "audio") {
    const mediaId = (msg.audio as { id?: unknown } | undefined)?.id;
    return typeof mediaId === "string" && mediaId ? { id, de: from, tipo: "audio", mediaId } : null;
  }
  if (type === "interactive") {
    const botonId = (msg.interactive as { button_reply?: { id?: unknown } } | undefined)?.button_reply?.id;
    return typeof botonId === "string" && botonId ? { id, de: from, tipo: "boton", botonId } : null;
  }
  if (type === "text") {
    const texto = (msg.text as { body?: unknown } | undefined)?.body;
    return typeof texto === "string" ? { id, de: from, tipo: "texto", texto: texto.slice(0, 500) } : null;
  }
  return null;
}

/**
 * Que el webhook lo mandó Meta: la firma `X-Hub-Signature-256` es el HMAC-SHA256 del cuerpo
 * tal cual llegó, con el secreto de la app. Sin esto cualquiera podría guardar series a nombre
 * de una clienta conociendo su número.
 */
export function firmaValida(cuerpoCrudo: Buffer, encabezado: string | undefined, secreto: string): boolean {
  if (!encabezado?.startsWith("sha256=") || !secreto) return false;
  const esperada = createHmac("sha256", secreto).update(cuerpoCrudo).digest();
  const recibida = Buffer.from(encabezado.slice("sha256=".length), "hex");
  return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
}

/** El código de 6 números con el que la clienta liga su WhatsApp, si lo trae el texto. */
export function codigoEnTexto(texto: string): string | null {
  return /(?:^|\D)(\d{6})(?:\D|$)/.exec(texto)?.[1] ?? null;
}

// ---------------------------------------------------------------------------------------------
// Botones

const GUARDAR = "guardar:";
const CORREGIR = "corregir:";

export function botonGuardar(pendienteId: string): string { return GUARDAR + pendienteId; }
export function botonCorregir(pendienteId: string): string { return CORREGIR + pendienteId; }

/** Qué botón tocó y de qué audio, o null si el id no es nuestro. */
export function leerBoton(botonId: string): { accion: "guardar" | "corregir"; pendienteId: string } | null {
  for (const [prefijo, accion] of [[GUARDAR, "guardar"], [CORREGIR, "corregir"]] as const) {
    if (botonId.startsWith(prefijo)) {
      const pendienteId = botonId.slice(prefijo.length);
      return /^[A-Za-z0-9_-]{1,100}$/.test(pendienteId) ? { accion, pendienteId } : null;
    }
  }
  return null;
}

/** Id de documento a partir del id de mensaje de Meta (trae "." y "=", que Firestore acepta pero los botones no). */
export function idPendiente(mensajeId: string): string {
  return mensajeId.replace(/[^A-Za-z0-9_-]/g, "_").slice(-100);
}

// ---------------------------------------------------------------------------------------------
// De lo dictado a lo que se guarda

export type TipoBanco = "peso" | "corporal" | "tiempo" | "cardio";

export interface SerieGuardable { reps: number; peso: number | null; }
export interface EjercicioGuardable { ejercicioId: string; nombre: string; series: SerieGuardable[]; }

/**
 * Lo dictado pasado a kg y a la forma de la sesión. Los de tiempo y cardio todavía no se
 * registran por voz (se dicen en segundos o minutos, no en peso por reps): quedan como duda.
 */
export function aGuardar(
  dictado: readonly EjercicioDictado[],
  tipos: ReadonlyMap<string, TipoBanco>,
): { ejercicios: EjercicioGuardable[]; dudas: string[] } {
  const ejercicios: EjercicioGuardable[] = [];
  const dudas: string[] = [];
  for (const e of dictado) {
    const tipo = tipos.get(e.ejercicioId);
    if (!tipo) { dudas.push(`no encontré "${e.nombre}" en el banco`); continue; }
    if (tipo === "tiempo" || tipo === "cardio") {
      dudas.push(`${e.nombre} todavía no se puede registrar por audio`);
      continue;
    }
    if (e.series.length === 0) { dudas.push(`no entendí las series de ${e.nombre}`); continue; }
    ejercicios.push({
      ejercicioId: e.ejercicioId,
      nombre: e.nombre,
      series: e.series.map((s) => ({
        reps: s.reps,
        // En los corporales el peso es lastre: 0 dicho es "sin peso".
        peso: tipo === "corporal" && s.peso === 0 ? null : aKg(s.peso, s.unidad, e.ejercicioId),
      })),
    });
  }
  return { ejercicios, dudas };
}

// ---------------------------------------------------------------------------------------------
// Lo que contesta el bot

/** "60 kg x 10, 65 kg x 8": como lo dijo, en su unidad (lo que se guarda va en kg). */
export function lineaDeSeries(e: EjercicioDictado): string {
  const series = e.series.map((s) => {
    const unidad = s.unidad === "barras" ? (s.peso === 1 ? "barra" : "barras") : s.unidad;
    return s.peso === 0 ? `${s.reps} reps` : `${s.peso} ${unidad} x ${s.reps}`;
  });
  return `${e.nombre}: ${series.join(", ")}`;
}

/** El cuerpo del mensaje con botones. WhatsApp acepta hasta 1024 caracteres. */
export function textoResumen(interpretado: Interpretacion, guardables: readonly EjercicioGuardable[], dudas: readonly string[]): string {
  const ids = new Set(guardables.map((g) => g.ejercicioId));
  const lineas = interpretado.ejercicios.filter((e) => ids.has(e.ejercicioId)).map(lineaDeSeries);
  const partes = ["Anoté esto:", ...lineas];
  const todas = [...interpretado.dudas, ...dudas];
  if (todas.length > 0) partes.push("", `No estoy seguro de: ${todas.map((d) => d.replace(/[.\s]+$/, "")).join("; ")}.`);
  partes.push("", "Si algo está mal, toca Corregir y mándame otro audio.");
  const texto = partes.join("\n");
  return texto.length <= 1024 ? texto : texto.slice(0, 1020) + "...";
}

export const NO_ENTENDI =
  "No entendí el audio. Mándalo otra vez, un poco más despacio, diciendo el ejercicio, el peso " +
  "y la palabra repeticiones, por ejemplo: press de banca, 60 kilos, 10 repeticiones.";

export const SIN_LIGAR =
  "Hola. Para registrar tus series por audio, primero liga tu número: en OSfit busca " +
  "\"Registrar por WhatsApp\" y mándame aquí el código de 6 números que te sale.";

export const LIGADO = "Listo, tu número quedó ligado a OSfit. Ya puedes mandarme tus audios.";

export const CODIGO_VENCIDO =
  "Ese código ya no sirve. Saca uno nuevo en OSfit, en \"Registrar por WhatsApp\", y mándamelo.";

/** El mensaje con los dos botones, en el formato de la Cloud API. */
export function mensajeConBotones(para: string, texto: string, pendienteId: string): Record<string, unknown> {
  return {
    messaging_product: "whatsapp",
    to: para,
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: texto },
      action: {
        buttons: [
          { type: "reply", reply: { id: botonGuardar(pendienteId), title: "Guardar" } },
          { type: "reply", reply: { id: botonCorregir(pendienteId), title: "Corregir" } },
        ],
      },
    },
  };
}

export function mensajeDeTexto(para: string, texto: string): Record<string, unknown> {
  return { messaging_product: "whatsapp", to: para, type: "text", text: { body: texto } };
}

// ---------------------------------------------------------------------------------------------
// La sesión del día

/** Una sesión por día para todo lo que llega por WhatsApp: cada audio suma ejercicios a la misma. */
export function idSesionWhatsapp(fecha: string): string {
  return `whatsapp-${fecha}`;
}

/** Lo que ya tenía la sesión de hoy más lo nuevo, sin pasar el máximo de ejercicios de una sesión. */
export function unirEjercicios<T>(existentes: readonly T[], nuevos: readonly T[], maximo = 30): T[] | null {
  const todos = [...existentes, ...nuevos];
  return todos.length <= maximo ? todos : null;
}

// ---------------------------------------------------------------------------------------------
// El día de hoy, para la pista

/** "Press de banca " y "press de banca" son el mismo; también sin acentos. */
export function claveNombre(nombre: string): string {
  return nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export interface EjercicioDelBanco { id: string; nombre: string; alias?: string[]; grupo?: string; tipo?: TipoBanco; }

/**
 * Los ejercicios de la rutina de hoy encontrados en el banco. La rutina guarda solo el nombre,
 * así que se buscan por nombre o alias; los que no están (escritos a mano por el entrenador)
 * igual van a la pista, pero no al desempate de las reglas.
 */
export function ejerciciosDeLaRutina(nombres: readonly string[], banco: readonly EjercicioDelBanco[]): {
  ids: string[]; grupos: string[]; nombres: string[];
} {
  const porClave = new Map<string, EjercicioDelBanco>();
  for (const e of banco) {
    porClave.set(claveNombre(e.nombre), e);
    for (const a of e.alias ?? []) if (!porClave.has(claveNombre(a))) porClave.set(claveNombre(a), e);
  }
  const ids: string[] = [], grupos: string[] = [], vistos: string[] = [];
  for (const n of nombres) {
    if (!n?.trim()) continue;
    const e = porClave.get(claveNombre(n));
    vistos.push(e?.nombre ?? n.trim());
    if (e && !ids.includes(e.id)) {
      ids.push(e.id);
      if (e.grupo) grupos.push(e.grupo);
    }
  }
  return { ids, grupos, nombres: vistos };
}
