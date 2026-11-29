import { describe, expect, it } from "vitest";
import { IDS_WEB, OBJETOS } from "./espacioCatalogo";
import { lugarValido } from "./espacioTienda";
import { CASA, GIMNASIO } from "./pradera";

describe("Tienda de Mi espacio", () => {
  it("el catálogo no repite ids y cada objeto tiene su dibujo", () => {
    expect(new Set(IDS_WEB).size).toBe(IDS_WEB.length);
    for (const o of OBJETOS) expect(typeof o.dibuja).toBe("function");
  });

  it("no se puede dejar nada sobre la casa, el gimnasio ni el camino, ni fuera de la pradera", () => {
    expect(lugarValido("pino", (CASA[0] + CASA[1]) / 2, (CASA[2] + CASA[3]) / 2)).toBe(false);
    expect(lugarValido("pino", (GIMNASIO[0] + GIMNASIO[1]) / 2, (GIMNASIO[2] + GIMNASIO[3]) / 2)).toBe(false);
    expect(lugarValido("pino", 10, 10)).toBe(false); // sobre el camino (i = j)
    expect(lugarValido("pino", 30, 2)).toBe(false);
    expect(lugarValido("pino", 10, 2)).toBe(true);
  });
});
