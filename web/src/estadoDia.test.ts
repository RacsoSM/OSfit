import { beforeEach, describe, expect, it } from "vitest";
import {
  anotarEstado, esfuerzoCorregido, estadosPendientes, etiquetaEstado, objetivoDelDia, reenviarEstados, saltarHoy,
  semanaDelDia, TEXTO_AJUSTADO, TEXTO_SIN_CAMBIO, textoAvisoEstado, yaContestoHoy,
} from "./estadoDia";
import type { SemanaCiclo } from "./ciclo";

const carga: SemanaCiclo = { numero: 2, total: 4, fase: "carga", rpe: "8", objetivo: 8 };
const descarga: SemanaCiclo = { numero: 4, total: 4, fase: "descarga", rpe: "5–6", objetivo: 5.5 };

function memoria(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); },
  };
}

beforeEach(() => { (globalThis as { localStorage?: Storage }).localStorage = memoria(); });

describe("objetivoDelDia", () => {
  it("cansado baja 2 puntos sin pasar de 5; normal no cambia; con energía sube medio", () => {
    expect(objetivoDelDia(carga, "cansado")).toBe(6);
    expect(objetivoDelDia(descarga, "cansado")).toBe(5);
    expect(objetivoDelDia(carga, "normal")).toBe(8);
    expect(objetivoDelDia(carga, "energia")).toBe(8.5);
    expect(objetivoDelDia(carga, null)).toBe(8);
  });
  it("con energía no sube en la semana de descarga", () => {
    expect(objetivoDelDia(descarga, "energia")).toBe(5.5);
  });
});

describe("semanaDelDia", () => {
  it("solo cambia el objetivo, y sin cambio devuelve la misma semana", () => {
    expect(semanaDelDia(carga, "cansado")).toEqual({ ...carga, objetivo: 6 });
    expect(semanaDelDia(carga, "normal")).toBe(carga);
  });
});

describe("textoAvisoEstado", () => {
  it("ajustado si el RPE se movió; si no, el de sin cambio", () => {
    expect(textoAvisoEstado(carga, "cansado")).toBe(TEXTO_AJUSTADO);
    expect(textoAvisoEstado(carga, "energia")).toBe(TEXTO_AJUSTADO);
    expect(textoAvisoEstado(carga, "normal")).toBe(TEXTO_SIN_CAMBIO);
    expect(textoAvisoEstado(descarga, "energia")).toBe(TEXTO_SIN_CAMBIO);
  });
});

describe("etiquetaEstado", () => {
  it("Cansada para ellas, Cansado para los demás", () => {
    expect(etiquetaEstado("cansado", "M")).toBe("Cansada");
    expect(etiquetaEstado("cansado", "H")).toBe("Cansado");
    expect(etiquetaEstado("cansado", null)).toBe("Cansado");
    expect(etiquetaEstado("energia", "M")).toBe("Con energía");
  });
});

describe("esfuerzoCorregido", () => {
  it("un día cansado a RPE 6 cuenta como un 8 de la semana", () => {
    expect(esfuerzoCorregido(6, carga, "cansado")).toBe(8);
    expect(esfuerzoCorregido(7, carga, "normal")).toBe(7);
    expect(esfuerzoCorregido(9, carga, "energia")).toBe(8.5);
  });
});

describe("en el teléfono", () => {
  it("se borra al contestar el servidor y se queda si falla", async () => {
    await anotarEstado("2026-12-10", "cansado", async () => ({}));
    expect(estadosPendientes()).toEqual({});
    await anotarEstado("2026-12-10", "normal", async () => { throw new Error("sin red"); });
    expect(estadosPendientes()).toEqual({ "2026-12-10": "normal" });
    await reenviarEstados(async () => ({}));
    expect(estadosPendientes()).toEqual({});
  });
  it("lo que el servidor ya no acepta se tira", async () => {
    await anotarEstado("2026-12-01", "normal", async () => { throw new Error("estado_invalido"); });
    expect(estadosPendientes()).toEqual({});
  });
  it("ya contestó si hay carita de hoy o si saltó hoy", () => {
    expect(yaContestoHoy("2026-12-10", {})).toBe(false);
    expect(yaContestoHoy("2026-12-10", { "2026-12-10": "normal" })).toBe(true);
    expect(yaContestoHoy("2026-12-10", { "2026-12-09": "normal" })).toBe(false);
    saltarHoy("2026-12-10");
    expect(yaContestoHoy("2026-12-10", {})).toBe(true);
    expect(yaContestoHoy("2026-12-11", {})).toBe(false);
  });
});
