import { describe, expect, it } from "vitest";
import { ESTILOS_VALIDOS, esEstiloValido } from "./guardarEstilo";

describe("esEstiloValido", () => {
  it("acepta cada estilo del catálogo", () => {
    for (const id of ESTILOS_VALIDOS) expect(esEstiloValido(id)).toBe(true);
  });

  // Lo que manda la página no es de fiar: una llamada desde la consola puede traer cualquier
  // cosa, y lo que pase de acá se escribe en el documento de la clienta.
  it("rechaza lo que no está en el catálogo", () => {
    for (const valor of ["", "Pixel", "rosa", null, undefined, 3, { id: "pixel" }]) {
      expect(esEstiloValido(valor)).toBe(false);
    }
  });
});
