/**
 * El respaldo con IA del registro por voz: cuando las reglas de `vozSeries.ts` no están
 * seguras, se le pregunta a Claude Haiku 5.5.
 *
 * Va solo en los casos dudosos porque las reglas resuelven casi todo gratis, y aun así Haiku
 * cuesta unos US$0.00025 por audio. Lo que devuelve pasa por las mismas revisiones que las
 * reglas, y de todos modos la clienta confirma el resumen antes de guardar.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import * as z from "zod/v4";
import { interpretarDictado, revisarSeries, type EjercicioBanco, type Interpretacion, type SerieDictada } from "./vozSeries";

export interface RespuestaHaiku {
  ejercicios: { nombre: string; series: SerieDictada[] }[];
  duda: string | null;
}

export type Preguntar = (texto: string, banco: EjercicioBanco[], delDia: string[]) => Promise<RespuestaHaiku | null>;

const INSTRUCCIONES = `Registras entrenamientos de gimnasio a partir de lo que una clienta dictó en un audio, ya pasado a texto.
El texto puede traer errores de transcripción en los nombres de los ejercicios. Para cada ejercicio que mencione, elige el nombre del banco que corresponde, copiado tal cual de la lista.
Cada serie lleva peso, repeticiones y unidad: "kg" si dice kilos o no dice unidad, "lb" si dice libras, "barras" si dice barras, barritas o placas.
Si corrige un número ("60, no, 75"), usa el último. "3 series de 15 por 8" son tres series iguales.
Si algo no se puede saber con seguridad, no lo inventes: deja fuera ese ejercicio y explica en "duda" qué faltó, en una frase corta en español. Si todo quedó claro, "duda" es null.`;

/** El texto que se le manda a Haiku. Los ejercicios de hoy van primero porque son los más probables. */
export function mensajeParaHaiku(texto: string, banco: EjercicioBanco[], delDia: string[]): { sistema: string; usuario: string } {
  const hoy = banco.filter((e) => delDia.includes(e.id)).map((e) => e.nombre);
  const resto = banco.filter((e) => !delDia.includes(e.id)).map((e) => e.nombre);
  const usuario = [
    hoy.length ? `Ejercicios de su rutina de hoy: ${hoy.join("; ")}.` : "",
    `Resto del banco: ${resto.join("; ")}.`,
    `Lo que dictó: "${texto}"`,
  ].filter(Boolean).join("\n\n");
  return { sistema: INSTRUCCIONES, usuario };
}

/** La respuesta de Haiku en el mismo formato que las reglas, con nombres traducidos a ids. */
export function desdeRespuestaHaiku(respuesta: RespuestaHaiku, banco: EjercicioBanco[]): Interpretacion {
  const dudas: string[] = respuesta.duda ? [respuesta.duda] : [];
  const ejercicios: Interpretacion["ejercicios"] = [];
  for (const e of respuesta.ejercicios) {
    const delBanco = banco.find((b) => b.nombre === e.nombre);
    if (!delBanco) {
      dudas.push(`"${e.nombre}" no está en el banco de ejercicios`);
      continue;
    }
    revisarSeries(e.series, delBanco.nombre, dudas);
    ejercicios.push({ ejercicioId: delBanco.id, nombre: delBanco.nombre, series: e.series });
  }
  if (ejercicios.length === 0 && dudas.length === 0) dudas.push("no se reconoció el ejercicio");
  return { ejercicios, dudas };
}

/**
 * Primero las reglas; solo si quedan dudas, Haiku. Si Haiku falla (red, límite, respuesta
 * rara) se devuelve lo de las reglas con sus dudas, para que el bot le pregunte a la clienta
 * en vez de quedarse callado.
 */
export async function interpretarConRespaldo(
  texto: string,
  banco: EjercicioBanco[],
  delDia: string[],
  preguntar: Preguntar,
): Promise<Interpretacion & { fuente: "reglas" | "haiku" }> {
  const reglas = interpretarDictado(texto, banco, delDia);
  if (reglas.dudas.length === 0) return { ...reglas, fuente: "reglas" };
  try {
    const respuesta = await preguntar(texto, banco, delDia);
    if (respuesta) return { ...desdeRespuestaHaiku(respuesta, banco), fuente: "haiku" };
  } catch (error) {
    console.warn("vozSeriesIA: Haiku no respondió, se usan las reglas", error);
  }
  return { ...reglas, fuente: "reglas" };
}

/**
 * La llamada real a Claude Haiku 5.5, con salida estructurada para que la respuesta siempre
 * tenga la forma de `RespuestaHaiku`. El nombre de cada ejercicio va restringido a la lista
 * del banco, así no puede inventar uno.
 *
 * `esfuerzo bajo`: es una extracción corta, pensar más solo agrega costo y espera.
 */
export function preguntarAHaiku(cliente: Anthropic = new Anthropic()): Preguntar {
  return async (texto, banco, delDia) => {
    const nombres = banco.map((e) => e.nombre);
    if (nombres.length === 0) return null;
    const esquema = z.object({
      ejercicios: z.array(z.object({
        nombre: z.enum(nombres as [string, ...string[]]),
        series: z.array(z.object({ peso: z.number(), reps: z.number().int(), unidad: z.enum(["kg", "lb", "barras"]) })),
      })),
      duda: z.string().nullable(),
    });
    const { sistema, usuario } = mensajeParaHaiku(texto, banco, delDia);
    const respuesta = await cliente.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 2000,
      system: sistema,
      messages: [{ role: "user", content: usuario }],
      output_config: { effort: "low", format: zodOutputFormat(esquema) },
    });
    if (respuesta.stop_reason === "refusal") return null;
    return respuesta.parsed_output ?? null;
  };
}
