import { describe, expect, it } from "vitest";
import { BANNERS, PREMIO_BIENVENIDA, cofreConBienvenida, BANNER_ADMIN, ESPECIES, MASCOTAS, MAX_MANADA, acompanarEn, carteraDesdeDoc, comprar, liderEn, comprarMascotaEn, comprarRenoEn, nombrarMascotaEn, comprarComodinEn, comprarVidaEn, usarVidaEn, esBanner, exclusivosDe, puedePoner } from "./tiendaArcade";

describe("reno navideño", () => {
  const base = { monedas: 60, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 } as unknown as Parameters<typeof comprarRenoEn>[0];
  const dentro = Date.parse("2026-12-20T12:00:00Z"), fuera = Date.parse("2027-01-02T12:00:00Z");
  it("se compra en temporada, cuesta 50 y llega sin nombre", () => {
    const r = comprarRenoEn(base, dentro, 50, "reno01xx");
    expect(r).not.toBeTypeOf("string");
    if (typeof r === "string") return;
    expect(r.cartera.monedas).toBe(10);
    expect(r.cartera.mascotas).toEqual([{ id: "reno01xx", raza: "reno", nombre: null }]);
  });
  it("no se compra fuera de temporada, sin monedas ni dos veces", () => {
    expect(comprarRenoEn(base, fuera)).toBe("temporada_terminada");
    expect(comprarRenoEn({ ...base, monedas: 49 }, dentro)).toBe("sin_monedas");
    const r = comprarRenoEn(base, dentro, 50, "reno01xx");
    if (typeof r !== "string") expect(comprarRenoEn(r.cartera, dentro)).toBe("ya_las_tienes");
  });
});

describe("tienda del Arcade", () => {
  it("16 banners (13 base + 3 de Navidad)", () => expect(BANNERS).toHaveLength(16));

  it("lee la cartera sin creerle lo que no cuadra", () => {
    expect(carteraDesdeDoc(undefined)).toEqual({ monedas: 0, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0, comprasGolden: 0, siestaUsada: null, manada: [], cofre: [], cobrados: [], botin: { mascotas: [], banners: [], vidas: 0, comodines: 0, aspectos: [] }, aspectos: [], aspectoPuesto: {} });
    expect(carteraDesdeDoc({ monedas: 5000, banners: ["sakura", "x", "sakura"], banner: "dorado" }))
      .toEqual({ monedas: 5000, banners: ["sakura"], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0, comprasGolden: 0, siestaUsada: null, manada: [], cofre: [], cobrados: [], botin: { mascotas: [], banners: [], vidas: 0, comodines: 0, aspectos: [] }, aspectos: [], aspectoPuesto: {} });
  });

  it("comprar cobra una vez y no deja comprar sin monedas ni dos veces", () => {
    const c = { monedas: 10, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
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

  it("7 mascotas (6 en las cajas y el reno de Navidad); se compra por especie, toca una que no tenías y no se repite", () => {
    expect(MASCOTAS).toHaveLength(7);
    expect([...ESPECIES.perro, ...ESPECIES.gato]).not.toContain("reno");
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
    const g = comprarMascotaEn(cartera, "gato", () => 0, 1);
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
    const c = { monedas: 6, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
    expect(comprarVidaEn(c)).toMatchObject({ monedas: 3, vidas: 1 });
    expect(comprarVidaEn({ ...c, monedas: 0 })).toBe("sin_monedas");
    // Con una guardada no se cobra aunque se pida comprar.
    expect(usarVidaEn({ ...c, vidas: 1 }, true)).toMatchObject({ monedas: 6, vidas: 0, comodines: 0 });
    expect(usarVidaEn(c, false)).toBe("sin_vidas");
    expect(usarVidaEn(c, true)).toMatchObject({ monedas: 3, vidas: 0, comodines: 0 });
    expect(usarVidaEn({ ...c, monedas: 0 }, true)).toBe("sin_monedas");
  });

  it("los comodines extra: se leen del doc y se compran con monedas", () => {
    expect(carteraDesdeDoc({ comodines: 3 }).comodines).toBe(3);
    expect(carteraDesdeDoc({ comodines: "x" }).comodines).toBe(0);
    const c = { monedas: 8, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };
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

describe("la manada (varias mascotas que acompañan)", () => {
  const con = (n: number) => carteraDesdeDoc({ mascotas: [
    { id: "aaa111", raza: "pug", nombre: "Pancho" }, { id: "bbb222", raza: "siames", nombre: "Gilberto" },
    { id: "ccc333", raza: "negro", nombre: "Luna" }, { id: "ddd444", raza: "golden", nombre: "Toby" },
    { id: "eee555", raza: "doberman", nombre: null },
  ].slice(0, n) });

  it("la primera que entra queda de líder; las demás se suman sin cambiarla", () => {
    let c = acompanarEn(con(4), "bbb222", true);
    expect(c).toMatchObject({ mascota: "bbb222", manada: ["bbb222"] });
    c = acompanarEn(c as ReturnType<typeof con>, "aaa111", true);
    expect(c).toMatchObject({ mascota: "bbb222", manada: ["bbb222", "aaa111"] });
  });

  it("hasta tres; la cuarta no cabe", () => {
    let c = con(4);
    for (const id of ["aaa111", "bbb222", "ccc333"]) c = acompanarEn(c, id, true) as typeof c;
    expect(c.manada).toHaveLength(MAX_MANADA);
    expect(acompanarEn(c, "ddd444", true)).toBe("manada_llena");
    expect(liderEn(c, "ddd444")).toBe("manada_llena");
  });

  it("sin nombre no acompaña; la que no es suya tampoco", () => {
    const c = carteraDesdeDoc({ mascotas: [{ id: "eee555", raza: "doberman", nombre: null }] });
    expect(acompanarEn(c, "eee555", true)).toBe("sin_nombre");
    expect(acompanarEn(c, "zzz999", true)).toBe("no_la_tienes");
  });

  it("guardar a la líder deja de líder a la siguiente", () => {
    let c = con(3);
    for (const id of ["aaa111", "bbb222", "ccc333"]) c = acompanarEn(c, id, true) as typeof c;
    expect(acompanarEn(c, "aaa111", false)).toMatchObject({ mascota: "bbb222", manada: ["bbb222", "ccc333"] });
    expect(acompanarEn(c, "ccc333", false)).toMatchObject({ mascota: "aaa111", manada: ["aaa111", "bbb222"] });
  });

  it("hacer líder a una de la manada o a una nueva si cabe", () => {
    let c = acompanarEn(con(4), "aaa111", true) as ReturnType<typeof con>;
    expect(liderEn(c, "ccc333")).toMatchObject({ mascota: "ccc333", manada: ["aaa111", "ccc333"] });
    c = acompanarEn(c, "bbb222", true) as typeof c;
    expect(liderEn(c, "bbb222")).toMatchObject({ mascota: "bbb222", manada: ["aaa111", "bbb222"] });
  });

  it("del documento: la líder entra a la manada, sin repetidas, sin las que ya no tiene, máximo tres", () => {
    const d = { mascota: "ddd444", manada: ["aaa111", "aaa111", "zzz999", "eee555", "bbb222", "ccc333"], mascotas: [
      { id: "aaa111", raza: "pug", nombre: "Pancho" }, { id: "bbb222", raza: "siames", nombre: "Gilberto" },
      { id: "ccc333", raza: "negro", nombre: "Luna" }, { id: "ddd444", raza: "golden", nombre: "Toby" }, { id: "eee555", raza: "doberman", nombre: null },
    ] };
    expect(carteraDesdeDoc(d)).toMatchObject({ mascota: "ddd444", manada: ["ddd444", "aaa111", "bbb222"] });
  });
});

describe("regalo de bienvenida", () => {
  it("entra al cofre una sola vez, delante de lo demás", () => {
    const premio = { id: "entreno_2026-12-07", tipo: "entreno" as const, texto: "Entrenamiento", monedas: 1, vidas: 0 };
    expect(cofreConBienvenida(carteraDesdeDoc({ cofre: [premio] }), false)).toEqual([PREMIO_BIENVENIDA, premio]);
    expect(PREMIO_BIENVENIDA).toMatchObject({ monedas: 10, tipo: "regalo" });
    expect(cofreConBienvenida(carteraDesdeDoc({}), true)).toBeNull();
    expect(cofreConBienvenida(carteraDesdeDoc({ cobrados: ["bienvenida"] }), false)).toBeNull();
    expect(cofreConBienvenida(carteraDesdeDoc({ cofre: [PREMIO_BIENVENIDA] }), false)).toBeNull();
  });
});
