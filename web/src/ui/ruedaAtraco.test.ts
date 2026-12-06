import { describe, expect, it } from "vitest";
import { gajoBajoElPuntero, retrasoDelGajo } from "./ruedaAtraco";
import { SECTORES, rotacionDestino } from "./ruletaGiro";

describe("ruleta del atraco", () => {
  it("es justa: 4 gajos de cada lado", () => {
    expect(SECTORES.filter((s) => s.color === "rojo")).toHaveLength(4);
    expect(SECTORES.filter((s) => s.color === "negro")).toHaveLength(4);
  });

  it("frena en un gajo del lado que decidió el servidor", () => {
    for (const azar of [0, 0.3, 0.6, 0.99]) {
      expect(SECTORES[gajoBajoElPuntero(rotacionDestino("rojo", azar))]!.color).toBe("rojo");
      expect(SECTORES[gajoBajoElPuntero(rotacionDestino("negro", azar))]!.color).toBe("negro");
    }
  });

  it("se llena primero el gajo que cayó y luego hacia los dos lados", () => {
    expect(retrasoDelGajo(3, 3)).toBe(0);
    expect(retrasoDelGajo(2, 3)).toBe(1);
    expect(retrasoDelGajo(4, 3)).toBe(1);
    expect(retrasoDelGajo(7, 0)).toBe(1);
    expect(retrasoDelGajo(4, 0)).toBe(4);
  });
});
