import { describe, expect, it } from "vitest";
import { BANNERS, BANNER_ADMIN, ESPECIES, MASCOTAS, carteraDesdeDoc, comprar, comprarMascotaEn, nombrarMascotaEn, comprarComodinEn, comprarVidaEn, usarVidaEn, esBanner, exclusivosDe, puedePoner } from "./tiendaArcade";

describe("tienda del Arcade", () => {
  it("13 banners", () => expect(BANNERS).toHaveLength(13));

  it("lee la cartera sin creerle lo que no cuadra", () => {
    expect(carteraDesdeDoc(undefined)).toEqual({ monedas: 0, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0, comprasGolden: 0, siestaUsada: null });
    expect(carteraDesdeDoc({ monedas: 5000, banners: ["sakura", "x", "sakura"], banner: "dorado" }))
      .toEqual({ monedas: 5000, banners: ["sakura"], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0, comprasGolden: 0, siestaUsada: null });
  });

  it("comprar cobra una vez y no deja comprar sin monedas ni dos veces", () => {
    const c = { monedas: 1, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
    const r = comprar(c, "sakura");
    expect(r).toEqual({ monedas: 0, banners: ["sakura"], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 });
    expect(comprar(r as typeof c, "sakura")).toBe("ya_lo_tienes");
    expect(comprar(r as typeof c, "dorado")).toBe("sin_monedas");
  });

  it("el banner del administrador no se vende y solo él se lo puede poner", () => {
    expect(esBanner(BANNER_ADMIN)).toBe(false);
    const c = { monedas: 0, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
    expect(puedePoner(c, BANNER_ADMIN, true)).toBe(true);
    expect(puedePoner(c, BANNER_ADMIN, false)).toBe(false);
    expect(puedePoner(c, "sakura", true)).toBe(false);
    expect(puedePoner(c, null, false)).toBe(true);
    expect(carteraDesdeDoc({ banner: BANNER_ADMIN }).banner).toBe(BANNER_ADMIN);
    expect(exclusivosDe(true)).toEqual([BANNER_ADMIN]);
    expect(exclusivosDe(false)).toEqual([]);
  });

  it("6 mascotas; se compra por especie, toca una que no tenías y no se repite", () => {
    expect(MASCOTAS).toHaveLength(6);
    const c = { monedas: 10, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
    let cartera = c as Parameters<typeof comprarMascotaEn>[0];
    const tocaron: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = comprarMascotaEn(cartera, "perro", () => 0.99, 1, `perro${i}xx`);
      if (typeof r === "string") throw new Error(r);
      expect(ESPECIES.perro).toContain(r.nueva.raza);
      expect(r.nueva).toMatchObject({ id: `perro${i}xx`, nombre: null });
      expect(tocaron).not.toContain(r.nueva.raza);
      tocaron.push(r.nueva.raza); cartera = r.cartera;
    }
    expect(cartera.monedas).toBe(7);
    expect(comprarMascotaEn(cartera, "perro")).toBe("ya_las_tienes");
    const g = comprarMascotaEn(cartera, "gato", () => 0);
    expect(typeof g !== "string" && g.nueva.raza).toBe("naranja");
    expect(comprarMascotaEn({ ...cartera, monedas: 0 }, "gato")).toBe("sin_monedas");
  });

  it("las mascotas se leen con su id, raza y nombre; las de antes (solo la raza) ya no cuentan", () => {
    const d = { mascotas: ["pug", { id: "abc123", raza: "pug", nombre: "  Gilberto  " }, { id: "abc123", raza: "golden", nombre: "x" }, { id: "zz", raza: "pug" }, { id: "def456", raza: "dragon" }], mascota: "abc123" };
    expect(carteraDesdeDoc(d)).toMatchObject({ mascotas: [{ id: "abc123", raza: "pug", nombre: "Gilberto" }], mascota: "abc123" });
    expect(carteraDesdeDoc({ mascotas: [{ id: "abc123", raza: "pug", nombre: "G" }], mascota: "otra11" }).mascota).toBeNull();
  });

  it("el nombre se pone una vez y ya no se cambia", () => {
    const c = carteraDesdeDoc({ mascotas: [{ id: "abc123", raza: "pug", nombre: null }] });
    const r = nombrarMascotaEn(c, "abc123", " Gilberto ");
    expect(typeof r !== "string" && r.mascotas[0]!.nombre).toBe("Gilberto");
    if (typeof r === "string") throw new Error(r);
    expect(nombrarMascotaEn(r, "abc123", "Pancho")).toBe("ya_tiene_nombre");
    expect(nombrarMascotaEn(c, "abc123", "   ")).toBe("nombre_invalido");
    expect(nombrarMascotaEn(c, "abc123", "x".repeat(15))).toBe("nombre_invalido");
    expect(nombrarMascotaEn(c, "otra11", "Gilberto")).toBe("no_la_tienes");
  });

  it("las vidas: se leen del doc, se compran con monedas y se usan las guardadas antes de cobrar", () => {
    expect(carteraDesdeDoc({ vidas: 2.7 }).vidas).toBe(2);
    expect(carteraDesdeDoc({ vidas: -3 }).vidas).toBe(0);
    const c = { monedas: 2, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
    expect(comprarVidaEn(c)).toMatchObject({ monedas: 1, vidas: 1 });
    expect(comprarVidaEn({ ...c, monedas: 0 })).toBe("sin_monedas");
    // Con una guardada no se cobra aunque se pida comprar.
    expect(usarVidaEn({ ...c, vidas: 1 }, true)).toMatchObject({ monedas: 2, vidas: 0, comodines: 0 });
    expect(usarVidaEn(c, false)).toBe("sin_vidas");
    expect(usarVidaEn(c, true)).toMatchObject({ monedas: 1, vidas: 0, comodines: 0 });
    expect(usarVidaEn({ ...c, monedas: 0 }, true)).toBe("sin_monedas");
  });

  it("los comodines extra: se leen del doc y se compran con monedas", () => {
    expect(carteraDesdeDoc({ comodines: 3 }).comodines).toBe(3);
    expect(carteraDesdeDoc({ comodines: "x" }).comodines).toBe(0);
    const c = { monedas: 1, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
    expect(comprarComodinEn(c)).toMatchObject({ monedas: 0, comodines: 1 });
    expect(comprarComodinEn({ ...c, monedas: 0 })).toBe("sin_monedas");
  });
});

describe("usarVidaEn con la Siesta del Pug", () => {
  it("revive gratis sin tocar vidas ni monedas y anota el día", () => {
    const c = carteraDesdeDoc({ monedas: 3, vidas: 2 });
    expect(usarVidaEn(c, true, "2026-12-07")).toMatchObject({ monedas: 3, vidas: 2, siestaUsada: "2026-12-07" });
  });
  it("sin Siesta, gasta una vida como siempre", () => {
    expect(usarVidaEn(carteraDesdeDoc({ vidas: 2 }), false, null)).toMatchObject({ vidas: 1 });
  });
});

describe("compras con precio del Golden", () => {
  it("a precio 0 no cobra", () => {
    expect(comprar(carteraDesdeDoc({ monedas: 0 }), "sakura", 0)).toMatchObject({ monedas: 0, banners: ["sakura"] });
    expect(comprarVidaEn(carteraDesdeDoc({ monedas: 0 }), 0)).toMatchObject({ vidas: 1 });
    expect(comprarComodinEn(carteraDesdeDoc({ monedas: 0 }), 0)).toMatchObject({ comodines: 1 });
  });
});
