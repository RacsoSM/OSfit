import { describe, expect, it } from "vitest";
import { pareceAhorroEnergia, ventanaAvisoEnergia } from "./ahorroEnergia";

const cuadros = (ms: number, n = 60) => Array.from({ length: n }, () => ms);

describe("pareceAhorroEnergia", () => {
  it("a 30 cuadros por segundo avisa", () => expect(pareceAhorroEnergia(cuadros(33.3))).toBe(true));
  it("a 60 y a 120 no avisa", () => {
    expect(pareceAhorroEnergia(cuadros(16.7))).toBe(false);
    expect(pareceAhorroEnergia(cuadros(8.3))).toBe(false);
  });
  it("un teléfono muy lento no se confunde con el ahorro", () => expect(pareceAhorroEnergia(cuadros(80))).toBe(false));
  it("sin suficientes datos no avisa", () => expect(pareceAhorroEnergia(cuadros(33, 5))).toBe(false));
  it("unos tirones sueltos no cambian el resultado", () => {
    expect(pareceAhorroEnergia([...cuadros(16.7, 50), 120, 90, 100])).toBe(false);
    expect(pareceAhorroEnergia([...cuadros(33.3, 50), 120, 90, 100])).toBe(true);
  });
});

describe("ventanaAvisoEnergia", () => {
  it("explica el efecto y trae el botón para cerrar", () => {
    const h = ventanaAvisoEnergia();
    expect(h).toContain("ahorro de energía");
    expect(h).toContain("menos fluidez");
    expect(h).toContain("data-aviso-energia-cerrar");
  });
});
