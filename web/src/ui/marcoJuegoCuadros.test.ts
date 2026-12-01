import { describe, expect, it } from "vitest";
import { evaluarCuadros } from "./marcoJuego";

describe("evaluarCuadros", () => {
  it("60 cuadros parejos no son lentos", () => {
    expect(evaluarCuadros(Array(120).fill(16.7))).toBe(false);
  });

  it("el modo de bajo consumo (30 parejos) no se confunde con un teléfono lento", () => {
    expect(evaluarCuadros(Array(120).fill(33.3))).toBe(false);
  });

  it("con muchos cuadros saltados sí baja la calidad", () => {
    const muestras = Array.from({ length: 120 }, (_, k) => (k % 6 === 0 ? 33.4 : 16.7));
    expect(evaluarCuadros(muestras)).toBe(true);
  });

  it("un tirón suelto no basta", () => {
    const muestras = Array.from({ length: 120 }, (_, k) => (k === 50 ? 50 : 16.7));
    expect(evaluarCuadros(muestras)).toBe(false);
  });
});
