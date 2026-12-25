import { describe, expect, it } from "vitest";
import { avisoFelizNavidad, navidadActiva } from "./navidadInicio";

describe("navidadActiva", () => {
  it("cubre del 24 al 31 de diciembre de 2026", () => {
    expect(navidadActiva("2026-12-23")).toBe(false);
    expect(navidadActiva("2026-12-24")).toBe(true);
    expect(navidadActiva("2026-12-25")).toBe(true);
    expect(navidadActiva("2026-12-31")).toBe(true);
    expect(navidadActiva("2027-01-01")).toBe(false);
  });
});

describe("avisoFelizNavidad", () => {
  it("sale en temporada si no lo ha visto", () => {
    const html = avisoFelizNavidad("2026-12-25", false);
    expect(html).toContain("¡Feliz Navidad!");
    expect(html).toContain('id="navidad-visto"');
  });
  it("no sale si ya lo vio ni fuera de temporada", () => {
    expect(avisoFelizNavidad("2026-12-25", true)).toBe("");
    expect(avisoFelizNavidad("2027-01-02", false)).toBe("");
  });
});
