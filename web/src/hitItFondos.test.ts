import { describe, expect, it } from "vitest";
import { FONDOS, fondoDeNivel } from "./ui/hitItEscena";

describe("fondos de Hit It", () => {
  it("hay 10 fondos distintos y cambia cada 10 niveles", () => {
    expect(FONDOS).toHaveLength(10);
    expect(new Set(FONDOS.map((f) => f.fondo.join())).size).toBe(10);
    expect(new Set(FONDOS.map((f) => f.nombre)).size).toBe(10);
    expect(fondoDeNivel(1)).toBe(FONDOS[0]);
    expect(fondoDeNivel(10)).toBe(FONDOS[0]);
    expect(fondoDeNivel(11)).toBe(FONDOS[1]);
    expect(fondoDeNivel(100)).toBe(FONDOS[9]);
  });
});
