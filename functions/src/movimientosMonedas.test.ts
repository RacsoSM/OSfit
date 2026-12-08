import { describe, expect, it } from "vitest";
import { movimientoDe } from "./movimientosMonedas";

describe("movimientoDe: el renglón del historial", () => {
  it("un movimiento de 0 no se anota", () => {
    expect(movimientoDe(0, "x")).toBeNull();
  });

  it("guarda lo que entra o sale con su texto", () => {
    expect(movimientoDe(-3, "Banner")).toEqual({ monedas: -3, texto: "Banner" });
    expect(movimientoDe(10, "1er lugar semanal")).toEqual({ monedas: 10, texto: "1er lugar semanal" });
  });

  it("redondea a monedas enteras", () => {
    expect(movimientoDe(2.7, "x")!.monedas).toBe(3);
  });

  it("un número raro no se anota", () => {
    expect(movimientoDe(Number.NaN, "x")).toBeNull();
    expect(movimientoDe(Number.POSITIVE_INFINITY, "x")).toBeNull();
  });
});
