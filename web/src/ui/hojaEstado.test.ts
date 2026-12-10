import { describe, expect, it } from "vitest";
import { htmlHojaEstado } from "./hojaEstado";
import { htmlAvisoEstado } from "./avisoEstado";

describe("htmlHojaEstado", () => {
  it("tres caritas en orden, con Cansada para ellas, y Saltar por hoy", () => {
    const h = htmlHojaEstado("M");
    expect([...h.matchAll(/data-estado="(\w+)"/g)].map((m) => m[1])).toEqual(["cerrar", "cansado", "normal", "energia", "saltar"]);
    expect(h).toContain("Cansada");
    expect(h).toContain("Con energía");
    expect(h).toContain("Saltar por hoy");
    expect(htmlHojaEstado("H")).toContain("Cansado");
  });
});

describe("htmlAvisoEstado", () => {
  it("lleva la carita y el texto escapado", () => {
    const h = htmlAvisoEstado("normal", "Tu rutina permanecerá como estaba planeada");
    expect(h).toContain("carita-normal");
    expect(h).toContain("Tu rutina permanecerá como estaba planeada");
  });
});
