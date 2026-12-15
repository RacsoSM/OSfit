import { describe, expect, it, vi } from "vitest";
import type { EjercicioBanco } from "./vozSeries";
import { desdeRespuestaHaiku, interpretarConRespaldo, mensajeParaHaiku, type RespuestaHaiku } from "./vozSeriesIA";

const BANCO: EjercicioBanco[] = [
  { id: "press-banca", nombre: "Press de banca", alias: ["press banca"] },
  { id: "pec-deck", nombre: "Pec deck", alias: ["mariposa"] },
  { id: "jalon-pecho", nombre: "Jalón al pecho" },
];

describe("mensajeParaHaiku", () => {
  it("le da el texto, los ejercicios de hoy primero y el resto del banco", () => {
    const { usuario } = mensajeParaHaiku("hice mariposa 7 barras por 6", BANCO, ["pec-deck"]);
    expect(usuario).toContain("hice mariposa 7 barras por 6");
    expect(usuario.indexOf("Pec deck")).toBeLessThan(usuario.indexOf("Press de banca"));
    expect(usuario).toContain("Jalón al pecho");
  });
});

describe("desdeRespuestaHaiku", () => {
  it("traduce los nombres al id del banco y conserva las series", () => {
    const r = desdeRespuestaHaiku({ ejercicios: [{ nombre: "Pec deck", series: [{ peso: 7, reps: 6, unidad: "barras" }] }], duda: null }, BANCO);
    expect(r).toEqual({ ejercicios: [{ ejercicioId: "pec-deck", nombre: "Pec deck", series: [{ peso: 7, reps: 6, unidad: "barras" }] }], dudas: [] });
  });
  it("lo que Haiku no supo, o un nombre fuera del banco, queda como duda", () => {
    expect(desdeRespuestaHaiku({ ejercicios: [], duda: "no dijo el ejercicio" }, BANCO).dudas).toEqual(["no dijo el ejercicio"]);
    expect(desdeRespuestaHaiku({ ejercicios: [{ nombre: "Remo raro", series: [{ peso: 20, reps: 10, unidad: "kg" }] }], duda: null }, BANCO).dudas.length)
      .toBeGreaterThan(0);
  });
  it("tambien revisa que las series sean creibles", () => {
    expect(desdeRespuestaHaiku({ ejercicios: [{ nombre: "Press de banca", series: [{ peso: 900, reps: 10, unidad: "kg" }] }], duda: null }, BANCO).dudas.length)
      .toBeGreaterThan(0);
  });
});

describe("interpretarConRespaldo", () => {
  const respuesta: RespuestaHaiku = { ejercicios: [{ nombre: "Pec deck", series: [{ peso: 7, reps: 6, unidad: "barras" }] }], duda: null };

  it("si las reglas lo entienden todo, no gasta en Haiku", async () => {
    const preguntar = vi.fn();
    const r = await interpretarConRespaldo("press banca 60 por 10", BANCO, [], preguntar);
    expect(preguntar).not.toHaveBeenCalled();
    expect(r).toMatchObject({ fuente: "reglas", dudas: [] });
  });
  it("si las reglas tienen dudas, usa lo que entendio Haiku", async () => {
    const preguntar = vi.fn().mockResolvedValue(respuesta);
    const r = await interpretarConRespaldo("hice la maquinita de pecho con 7 barras por 6", BANCO, ["pec-deck"], preguntar);
    expect(preguntar).toHaveBeenCalledOnce();
    expect(r).toMatchObject({ fuente: "haiku", dudas: [], ejercicios: [{ ejercicioId: "pec-deck" }] });
  });
  it("si Haiku falla, se queda con las dudas de las reglas para preguntarle a la clienta", async () => {
    const preguntar = vi.fn().mockRejectedValue(new Error("sin red"));
    const r = await interpretarConRespaldo("hice la maquinita de pecho con 7 barras por 6", BANCO, [], preguntar);
    expect(r.fuente).toBe("reglas");
    expect(r.dudas.length).toBeGreaterThan(0);
  });
});
