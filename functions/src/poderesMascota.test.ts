import { describe, expect, it } from "vitest";
import { comodinDeNavidad, costoConSiames, devolucionGatoNegro, poderActivo, precioConGolden, siestaDisponible } from "./poderesMascota";

describe("Reno: comodín gratis a la semana", () => {
  const mascotas = [{ id: "reno01", raza: "reno" as const, nombre: "Rufo" }];
  const c = { mascotas, mascota: "reno01", comodines: 0 } as { mascotas: typeof mascotas; mascota: string | null; comodines: number; renoComodin?: string };
  const jueves = "2026-12-17", viernes = "2026-12-18", lunesSig = "2026-12-21";
  it("da 1 al activarse y no repite en la misma semana", () => {
    const r = comodinDeNavidad(c, 3, jueves);
    expect(r.otorgado).toBe(true);
    expect(r.cartera).toMatchObject({ comodines: 1, renoComodin: "2026-12-14" });
    expect(comodinDeNavidad(r.cartera, 3, viernes).otorgado).toBe(false);
  });
  it("vuelve a dar al empezar otra semana", () => {
    const r = comodinDeNavidad(c, 3, jueves);
    expect(comodinDeNavidad(r.cartera, 3, lunesSig)).toMatchObject({ otorgado: true, cartera: { comodines: 2, renoComodin: "2026-12-21" } });
  });
  it("no da sin racha, sin ser la líder o con 2 comodines guardados", () => {
    expect(comodinDeNavidad(c, 2, jueves).otorgado).toBe(false);
    expect(comodinDeNavidad({ ...c, mascota: null }, 9, jueves).otorgado).toBe(false);
    expect(comodinDeNavidad({ ...c, comodines: 2 }, 9, jueves).otorgado).toBe(false);
  });
});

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
