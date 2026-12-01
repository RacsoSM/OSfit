import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CAMINOS, RIO } from "./edificios";
import { RIO_PUNTOS, TRAMOS } from "./pradera";

describe("Geometría de los edificios", () => {
  it("es la misma que valida el servidor (copia idéntica de functions/src/mapaEspacio.ts)", () => {
    const aqui = readFileSync(fileURLToPath(new URL("./edificios.ts", import.meta.url)), "utf8");
    const servidor = readFileSync(fileURLToPath(new URL("../../../functions/src/mapaEspacio.ts", import.meta.url)), "utf8");
    expect(aqui).toBe(servidor);
  });
  it("el río y el camino son los mismos que se dibujan", () => {
    expect(RIO).toEqual(RIO_PUNTOS);
    expect(CAMINOS).toEqual(TRAMOS);
  });
});
