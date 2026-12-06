import { describe, expect, it } from "vitest";
import { costoConSiames, devolucionGatoNegro, poderActivo, precioConGolden, siestaDisponible } from "./poderesMascota";

describe("poderes de las mascotas", () => {
  it("solo con la mascota puesta y racha de 3 o más", () => {
    const mascotas = [{ id: "pug001", raza: "pug" as const, nombre: "Gilberto" }, { id: "gold01", raza: "golden" as const, nombre: "Rex" }];
    expect(poderActivo({ mascotas, mascota: "pug001" }, 3, "pug")).toBe(true);
    expect(poderActivo({ mascotas, mascota: "pug001" }, 2, "pug")).toBe(false);
    expect(poderActivo({ mascotas, mascota: "gold01" }, 9, "pug")).toBe(false);
    expect(poderActivo({ mascotas, mascota: null }, 9, "pug")).toBe(false);
  });
  it("Siamés: 20% menos hacia abajo, nunca menos de 1", () => {
    expect(costoConSiames(10, true)).toBe(8);
    expect(costoConSiames(6, true)).toBe(4);
    expect(costoConSiames(1, true)).toBe(1);
    expect(costoConSiames(10, false)).toBe(10);
  });
  it("Gato negro: la mitad hacia abajo", () => {
    expect(devolucionGatoNegro(5, true)).toBe(2);
    expect(devolucionGatoNegro(1, true)).toBe(0);
    expect(devolucionGatoNegro(8, false)).toBe(0);
  });
  it("Golden: la sexta compra sale gratis y el contador vuelve a 0", () => {
    let c = { comprasGolden: 0 };
    const precios: number[] = [];
    for (let i = 0; i < 7; i++) {
      const r = precioConGolden(c, 3, true);
      precios.push(r.precio);
      c = { comprasGolden: r.comprasGolden };
    }
    expect(precios).toEqual([3, 3, 3, 3, 3, 0, 3]);
  });
  it("Golden apagado no cuenta ni regala", () => {
    expect(precioConGolden({ comprasGolden: 5 }, 3, false)).toEqual({ precio: 3, comprasGolden: 5 });
  });
  it("Pug: una al día", () => {
    expect(siestaDisponible({ siestaUsada: null }, "2026-12-07", true)).toBe(true);
    expect(siestaDisponible({ siestaUsada: "2026-12-07" }, "2026-12-07", true)).toBe(false);
    expect(siestaDisponible({ siestaUsada: "2026-12-06" }, "2026-12-07", true)).toBe(true);
    expect(siestaDisponible({ siestaUsada: null }, "2026-12-07", false)).toBe(false);
  });
});
