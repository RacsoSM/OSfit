import { describe, expect, it } from "vitest";
import { ASPECTOS } from "./aspectosArcade";
import { CUCHILLOS, DEFECTO, svgCuchillo } from "./hitItCuchillos";
import { textoPremioJefe } from "./ui/hitIt";

describe("cuchillos de Hit It", () => {
  it("cada cuchillo del catalogo tiene su dibujo y el de serie existe", () => {
    expect(CUCHILLOS[DEFECTO]).toBeTruthy();
    const fichas = ASPECTOS.filter((a) => a.ranura === "cuchillo");
    expect(fichas).toHaveLength(10);
    for (const a of fichas) {
      expect(CUCHILLOS[a.id], a.id).toBeTruthy();
      expect(svgCuchillo(a.id)).toContain("<path");
    }
  });

  it("los cuchillos de jefe no se venden: cada jefe 1 a 10 aparece una sola vez", () => {
    const jefes = ASPECTOS.filter((a) => a.ranura === "cuchillo" && a.soloJefe).map((a) => a.soloJefe!);
    expect(new Set(jefes).size).toBe(jefes.length);
    expect(jefes.every((j) => j >= 1 && j <= 10)).toBe(true);
  });

  it("el premio del jefe nombra el cuchillo que dio", () => {
    expect(textoPremioJefe({ jefes: [2], monedas: 1, vidas: 0, comodines: 0, banners: [], cuchillos: ["ch-dorado"] })).toContain("Daga de torneo");
  });
});
