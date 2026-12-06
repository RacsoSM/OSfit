import { describe, expect, it } from "vitest";
import { mascotaGuardada } from "./companero";

describe("mascota que acompaña", () => {
  it("solo cree en una raza de la tienda guardada en el teléfono", () => {
    const con = (v: string | null) => ({ getItem: () => v });
    expect(mascotaGuardada(con("siames"))).toBe("siames");
    expect(mascotaGuardada(con("dragon"))).toBeNull();
    expect(mascotaGuardada(con(null))).toBeNull();
    expect(mascotaGuardada(null)).toBeNull();
  });
});
