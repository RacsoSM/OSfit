import { describe, expect, it } from "vitest";
import { JEFES } from "./hitItJefes";
import { FAMILIAS, FAMILIA_DE_JEFE, familiaDeBlanco, sonarChoque, sonarImpacto, sonarLanzamiento, sonarRotura, sonarAparicion, sonarMundoNuevo } from "./hitItSonido";

describe("sonido de Hit It", () => {
  it("cada jefe tiene una familia de sonido que existe", () => {
    for (const j of JEFES) expect(FAMILIAS[FAMILIA_DE_JEFE[j.id] ?? ""], j.id).toBeTypeOf("function");
  });
  it("ninguna familia sobra en el mapa de jefes y el tronco suena a madera", () => {
    for (const id of Object.keys(FAMILIA_DE_JEFE)) expect(JEFES.some((j) => j.id === id), id).toBe(true);
    expect(familiaDeBlanco("tronco")).toBe("madera");
  });
  it("sin audio disponible no truena", () => {
    expect(() => { sonarLanzamiento(0.1); sonarImpacto("tronco"); sonarChoque(); sonarRotura("tronco"); sonarAparicion(true); sonarAparicion(false); sonarMundoNuevo(); }).not.toThrow();
  });
});
