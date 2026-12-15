import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  aGuardar, codigoEnTexto, ejerciciosDeLaRutina, firmaValida, idPendiente, leerBoton, leerWebhook,
  mensajeConBotones, textoResumen, unirEjercicios, botonGuardar, botonCorregir, type TipoBanco,
} from "./registroVoz";

const webhook = (mensajes: unknown[]) => ({ object: "whatsapp_business_account", entry: [{ changes: [{ value: { messages: mensajes } }] }] });

describe("leerWebhook", () => {
  it("lee audios, botones y textos", () => {
    const e = leerWebhook(webhook([
      { id: "wamid.A1=", from: "5216691234567", type: "audio", audio: { id: "media1", mime_type: "audio/ogg; codecs=opus" } },
      { id: "wamid.B2", from: "5216691234567", type: "interactive", interactive: { type: "button_reply", button_reply: { id: "guardar:x", title: "Guardar" } } },
      { id: "wamid.C3", from: "5216691234567", type: "text", text: { body: "mi código 123456" } },
    ]));
    expect(e).toEqual([
      { id: "wamid.A1=", de: "5216691234567", tipo: "audio", mediaId: "media1" },
      { id: "wamid.B2", de: "5216691234567", tipo: "boton", botonId: "guardar:x" },
      { id: "wamid.C3", de: "5216691234567", tipo: "texto", texto: "mi código 123456" },
    ]);
  });

  it("ignora avisos de estado, fotos y basura", () => {
    expect(leerWebhook({ entry: [{ changes: [{ value: { statuses: [{ id: "x" }] } }] }] })).toEqual([]);
    expect(leerWebhook(webhook([{ id: "wamid.D", from: "5216691234567", type: "image", image: { id: "m" } }]))).toEqual([]);
    expect(leerWebhook(webhook([{ id: "wamid.E", from: "../x", type: "text", text: { body: "hola" } }]))).toEqual([]);
    expect(leerWebhook(null)).toEqual([]);
  });
});

describe("firmaValida", () => {
  const cuerpo = Buffer.from('{"entry":[]}');
  const firma = "sha256=" + createHmac("sha256", "secreto").update(cuerpo).digest("hex");
  it("acepta la firma de Meta y rechaza lo demás", () => {
    expect(firmaValida(cuerpo, firma, "secreto")).toBe(true);
    expect(firmaValida(cuerpo, firma, "otro")).toBe(false);
    expect(firmaValida(Buffer.from('{"entry":[1]}'), firma, "secreto")).toBe(false);
    expect(firmaValida(cuerpo, undefined, "secreto")).toBe(false);
    expect(firmaValida(cuerpo, "sha256=abc", "secreto")).toBe(false);
  });
});

describe("códigos y botones", () => {
  it("encuentra el código de 6 números y no uno más largo", () => {
    expect(codigoEnTexto("482913")).toBe("482913");
    expect(codigoEnTexto("hola, mi código es 048291.")).toBe("048291");
    expect(codigoEnTexto("5216691234567")).toBeNull();
    expect(codigoEnTexto("hola")).toBeNull();
  });

  it("lee el botón y su audio", () => {
    const id = idPendiente("wamid.HBgM=");
    expect(id).toBe("wamid_HBgM_");
    expect(leerBoton(botonGuardar(id))).toEqual({ accion: "guardar", pendienteId: id });
    expect(leerBoton(botonCorregir(id))).toEqual({ accion: "corregir", pendienteId: id });
    expect(leerBoton("otro:x")).toBeNull();
    expect(leerBoton("guardar:../x")).toBeNull();
  });

  it("el mensaje con botones respeta los límites de WhatsApp", () => {
    const m = mensajeConBotones("5216691234567", "Anoté esto", "abc") as { interactive: { action: { buttons: { reply: { id: string; title: string } }[] } } };
    for (const b of m.interactive.action.buttons) {
      expect(b.reply.title.length).toBeLessThanOrEqual(20);
      expect(b.reply.id.length).toBeLessThanOrEqual(256);
    }
  });
});

const tipos = new Map<string, TipoBanco>([
  ["press-banca", "peso"], ["jalon-agarre-abierto", "peso"], ["pec-deck", "peso"],
  ["dominadas", "corporal"], ["plancha", "tiempo"],
]);

describe("aGuardar", () => {
  it("pasa barras y libras a kg con la pila de cada máquina", () => {
    const { ejercicios, dudas } = aGuardar([
      { ejercicioId: "press-banca", nombre: "Press de banca", series: [{ peso: 135, reps: 8, unidad: "lb" }, { peso: 60, reps: 10, unidad: "kg" }] },
      { ejercicioId: "pec-deck", nombre: "Pec deck", series: [{ peso: 7, reps: 6, unidad: "barras" }] },
      { ejercicioId: "jalon-agarre-abierto", nombre: "Jalón con agarre abierto", series: [{ peso: 13, reps: 10, unidad: "barras" }] },
    ], tipos);
    expect(dudas).toEqual([]);
    expect(ejercicios.map((e) => e.series)).toEqual([
      [{ reps: 8, peso: 61.2 }, { reps: 10, peso: 60 }],
      [{ reps: 6, peso: 31.5 }],
      [{ reps: 10, peso: 63.5 }], // barra 13 de la pila de espalda = 140 lb
    ]);
  });

  it("corporales sin lastre quedan sin peso; tiempo y desconocidos son duda", () => {
    const { ejercicios, dudas } = aGuardar([
      { ejercicioId: "dominadas", nombre: "Dominadas", series: [{ peso: 0, reps: 8, unidad: "kg" }] },
      { ejercicioId: "plancha", nombre: "Plancha", series: [{ peso: 0, reps: 60, unidad: "kg" }] },
      { ejercicioId: "inventado", nombre: "Inventado", series: [{ peso: 10, reps: 10, unidad: "kg" }] },
    ], tipos);
    expect(ejercicios).toEqual([{ ejercicioId: "dominadas", nombre: "Dominadas", series: [{ reps: 8, peso: null }] }]);
    expect(dudas).toHaveLength(2);
  });
});

describe("textoResumen", () => {
  it("muestra lo entendido en su unidad y las dudas", () => {
    const interpretado = {
      ejercicios: [
        { ejercicioId: "pec-deck", nombre: "Pec deck", series: [{ peso: 7, reps: 6, unidad: "barras" as const }, { peso: 27.5, reps: 8, unidad: "kg" as const }] },
      ],
      dudas: ["sobra un número en Pec deck"],
    };
    const { ejercicios } = aGuardar(interpretado.ejercicios, tipos);
    const texto = textoResumen(interpretado, ejercicios, []);
    expect(texto).toBe(
      "Anoté esto:\nPec deck: 7 barras x 6, 27.5 kg x 8\n\nNo estoy seguro de: sobra un número en Pec deck.\n\n" +
      "Si algo está mal, toca Corregir y mándame otro audio.",
    );
  });
});

describe("sesión del día y rutina", () => {
  it("une ejercicios sin pasar el máximo", () => {
    expect(unirEjercicios([1, 2], [3])).toEqual([1, 2, 3]);
    expect(unirEjercicios(Array(29).fill(0), [1, 2])).toBeNull();
  });

  it("encuentra la rutina en el banco por nombre o alias, sin acentos", () => {
    const banco = [
      { id: "press-banca", nombre: "Press de banca", alias: ["press banca"], grupo: "pecho" },
      { id: "pec-deck", nombre: "Pec deck", alias: ["mariposa"], grupo: "pecho" },
    ];
    expect(ejerciciosDeLaRutina(["PRESS BANCA", "Mariposa ", "Fondos del coach", ""], banco)).toEqual({
      ids: ["press-banca", "pec-deck"],
      grupos: ["pecho", "pecho"],
      nombres: ["Press de banca", "Pec deck", "Fondos del coach"],
    });
  });
});
