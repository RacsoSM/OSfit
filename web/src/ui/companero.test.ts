import { describe, expect, it } from "vitest";
import { limpiarManada, manadaGuardada } from "./companero";

describe("mascotas que acompañan", () => {
  it("solo cree en razas de la tienda guardadas en el teléfono", () => {
    const con = (v: string | null) => ({ getItem: () => v });
    const pancho = { id: "aaa111", raza: "pug", nombre: "Pancho", lider: true };
    expect(manadaGuardada(con(JSON.stringify([pancho, { id: "x", raza: "dragon", nombre: "D", lider: false }])))).toEqual([pancho]);
    expect(manadaGuardada(con("no es json"))).toEqual([]);
    expect(manadaGuardada(con("siames"))).toEqual([]);
    expect(manadaGuardada(con(null))).toEqual([]);
    expect(manadaGuardada(null)).toEqual([]);
  });

  it("máximo tres, sin repetidas y una sola líder", () => {
    const m = (id: string, lider = false) => ({ id, raza: "pug", nombre: id, lider });
    expect(limpiarManada([m("a", true), m("a"), m("b", true), m("c"), m("d")])).toEqual([m("a", true), m("b"), m("c")]);
  });
});
