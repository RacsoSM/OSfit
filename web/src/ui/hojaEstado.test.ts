import { describe, expect, it } from "vitest";
import { htmlHojaEstado } from "./hojaEstado";
import { htmlAvisoEstado } from "./avisoEstado";

describe("htmlHojaEstado", () => {
  it("tres caritas en orden, con Cansada para ellas, y sin Saltar", () => {
    const h = htmlHojaEstado("M");
    expect([...h.matchAll(/data-estado="(\w+)"/g)].map((m) => m[1])).toEqual(["cerrar", "cansado", "normal", "energia"]);
    expect(h).toContain("Cansada");
    expect(h).toContain("Con energía");
    expect(h).not.toContain("Saltar");
    expect(htmlHojaEstado("H")).toContain("Cansado");
  });
});

describe("htmlAvisoEstado", () => {
  it("lleva la carita y el texto escapado", () => {
    const h = htmlAvisoEstado("normal", "Tu rutina se ha ajustado a tu estado actual");
    expect(h).toContain("carita-normal");
    expect(h).toContain("Tu rutina se ha ajustado a tu estado actual");
  });
});
