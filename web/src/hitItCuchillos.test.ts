import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASPECTOS, cuchilloDelJefe } from "./aspectosArcade";
import { CUCHILLOS, DEFECTO, svgCuchillo } from "./hitItCuchillos";
import { BANCOS_JEFES, JEFES } from "./hitItJefes";
import { htmlCapaHitIt, textoPremioJefe } from "./ui/hitIt";

describe("cuchillos de Hit It", () => {
  it("cada cuchillo del catalogo tiene su dibujo y el de serie existe", () => {
    expect(CUCHILLOS[DEFECTO]).toBeTruthy();
    const fichas = ASPECTOS.filter((a) => a.ranura === "cuchillo");
    expect(fichas).toHaveLength(45);
    for (const a of fichas) {
      expect(CUCHILLOS[a.id], a.id).toBeTruthy();
      expect(svgCuchillo(a.id)).toContain("<path");
    }
  });

  it("cada jefe suelta un cuchillo propio que no se vende", () => {
    const deJefe = ASPECTOS.filter((a) => a.ranura === "cuchillo" && a.soloJefe);
    expect(deJefe).toHaveLength(40);
    expect(new Set(deJefe.map((a) => a.soloJefe)).size).toBe(40);
    for (const j of JEFES) expect(deJefe.find((a) => a.soloJefe === j.id)?.id).toBe(cuchilloDelJefe(j.id));
    expect(ASPECTOS.filter((a) => a.ranura === "cuchillo" && !a.soloJefe)).toHaveLength(5);
  });

  it("el banco de jefes es el mismo en el servidor (ids, nombres y bancos)", () => {
    const src = readFileSync(new URL("../../functions/src/jefesHitIt.ts", import.meta.url), "utf8");
    const bancos = src.split("\n  [\n").slice(1).map((b) => [...b.matchAll(/\{ id: "([a-z0-9]+)", nombre: "([^"]+)" \}/g)].map((m) => [m[1], m[2]]));
    expect(bancos).toEqual(BANCOS_JEFES.map((b) => b.map((j) => [j.id, j.nombre])));
    const especial = /CUCHILLO_ESPECIAL[^=]*=\s*\{([^}]*)\}/.exec(src)![1]!;
    const dePrueba = [...especial.matchAll(/(\w+): "([\w-]+)"/g)].map((m) => [m[1], m[2]]);
    for (const [jefe, cuchillo] of dePrueba) expect(cuchilloDelJefe(jefe!)).toBe(cuchillo);
  });

  it("el premio del jefe nombra el cuchillo que dio", () => {
    expect(textoPremioJefe({ jefes: [2], monedas: 1, vidas: 0, comodines: 0, banners: [], cuchillos: ["ch-dorado"] })).toContain("Daga de torneo");
  });

  it("al perder se avisa del cuchillo ganado y se puede equipar ahí mismo", () => {
    const html = htmlCapaHitIt("choque", 7, 7, "nada", ["ch-dorado"], [], true);
    expect(html).toContain("Daga de torneo");
    expect(html).toContain('data-hi="equipar"');
    expect(htmlCapaHitIt("choque", 7, 7, "nada", ["ch-dorado"], ["ch-dorado"], true)).toContain("Equipado");
    expect(htmlCapaHitIt("choque", 7, 7, "nada", ["ch-dorado"])).toContain("Equípalo en la tienda");
    expect(htmlCapaHitIt("choque", 7, 7, "nada")).not.toContain("hi-ganado");
  });
});
