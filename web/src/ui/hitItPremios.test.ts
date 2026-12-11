import { describe, expect, it } from "vitest";
import { pasosDePremios } from "./hitItPremios";
import type { PremioCofre } from "../acciones";

const premio = (x: Partial<PremioCofre>): PremioCofre => ({ id: "x", tipo: "jefe", texto: "t", monedas: 0, vidas: 0, ...x } as PremioCofre);

describe("pasosDePremios", () => {
  it("junta monedas, vidas y comodines y al final cada banner nuevo", () => {
    const pasos = pasosDePremios([
      premio({ monedas: 2, comodines: 1 }),
      premio({ monedas: 1, vidas: 1, bannersDados: ["tormenta"] }),
    ]);
    expect(pasos).toEqual([
      { tipo: "monedas", n: 3 }, { tipo: "vidas", n: 1 }, { tipo: "comodines", n: 1 }, { tipo: "banner", id: "tormenta" },
    ]);
  });
  it("sin premios no hay celebraciones", () => {
    expect(pasosDePremios([premio({})])).toEqual([]);
  });
});
