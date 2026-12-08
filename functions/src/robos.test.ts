import { describe, expect, it } from "vitest";
import { armarLista, avisoRobo, costoRobo, moverBotin, moverObjeto, tieneObjeto, tieneParte, tokenBotin, pagoDelRobo } from "./robos";
import type { Cartera } from "./tiendaArcade";

const pugPancho = { id: "pancho01", raza: "pug" as const, nombre: "Pancho" };
const siamesGil = { id: "gilberto1", raza: "siames" as const, nombre: "Gilberto" };
const pugGil = { id: "gilberto2", raza: "pug" as const, nombre: "Gilberto" };
const vacia: Cartera = { monedas: 0, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };

describe("robos", () => {
  it("cuesta la mitad del precio más 1", () => {
    expect(costoRobo(50)).toBe(26);
    expect(costoRobo(1)).toBe(1);
    expect(costoRobo(10)).toBe(6);
  });

  it("la lista no trae lo del ladrón y va de lo más valioso a lo menos", () => {
    const lista = armarLista([
      { id: "yo", nombre: "Oscar", cartera: { ...vacia, mascotas: [pugPancho] } },
      { id: "ana", nombre: "Ana", cartera: { ...vacia, vidas: 3, banners: ["sakura"], mascotas: [siamesGil], comodines: 1 } },
    ], "yo");
    expect(lista.map((o) => o.tipo)).toEqual(["mascota", "banner", "comodin", "vida"]);
    expect(lista.every((o) => o.victima === "ana" && o.dueno === "Ana")).toBe(true);
    expect(lista.find((o) => o.tipo === "vida")).toMatchObject({ cantidad: 3, nombre: "vida extra", costo: 2 });
    expect(lista[0]).toMatchObject({ id: "gilberto1", nombre: "Gilberto", raza: "siames" });
  });

  it("si sale bien, la víctima pierde la cosa (y deja de traerla puesta) y el ladrón la gana", () => {
    const v = { ...vacia, mascotas: [siamesGil, pugPancho], mascota: "gilberto1", banners: ["dorado"] as Cartera["banners"], banner: "dorado" as const, vidas: 2 };
    const m = moverObjeto(vacia, v, "mascota", "gilberto1");
    expect(m.victima.mascotas).toEqual([pugPancho]);
    expect(m.victima.mascota).toBeNull();
    expect(m.ladron.mascotas).toEqual([siamesGil]);
    const b = moverObjeto(vacia, v, "banner", "dorado");
    expect(b.victima).toMatchObject({ banners: [], banner: null });
    expect(b.ladron.banners).toEqual(["dorado"]);
    expect(moverObjeto(vacia, v, "vida", "")).toMatchObject({ ladron: { vidas: 1 }, victima: { vidas: 1 } });
  });

  it("si el ladrón ya tenía esa raza, se queda con las dos, cada una con su nombre", () => {
    const m = moverObjeto({ ...vacia, mascotas: [pugPancho] }, { ...vacia, mascotas: [pugGil] }, "mascota", "gilberto2");
    expect(m.ladron.mascotas).toEqual([pugPancho, pugGil]);
    expect(m.victima.mascotas).toEqual([]);
  });

  it("solo se roba lo que todavía tiene", () => {
    expect(tieneObjeto({ ...vacia, comodines: 1 }, "comodin", "")).toBe(true);
    expect(tieneObjeto(vacia, "vida", "")).toBe(false);
    expect(tieneObjeto({ ...vacia, banners: ["pixel"] }, "banner", "sakura")).toBe(false);
  });

  it("el aviso nunca dice quién fue", () => {
    const a = avisoRobo("ana", "mascota", "Gilberto", true, "r1");
    expect(a.titulo).toBe("Te robaron a Gilberto");
    expect(avisoRobo("ana", "mascota", "Gilberto", false, "r3").titulo).toBe("Alguien intentó robarte a Gilberto");
    expect(avisoRobo("ana", "mascota", "Gilberto", false, "r4", 2).texto).toBe("Te quedaste con 2 monedas. Gilberto sigue contigo.");
    const f = avisoRobo("ana", "banner", "banner Sakura", false, "r2");
    expect(f.titulo).toBe("Alguien intentó robarte tu banner Sakura");
    expect(JSON.stringify([a, f])).not.toMatch(/Oscar/);
  });
});

describe("poderes en los robos", () => {
  it("si sale ROBO no hay devolución ni pago a la víctima", () => {
    expect(pagoDelRobo(5, true, true, true)).toEqual({ devuelto: 0, paraLaVictima: 0 });
  });
  it("Gato negro: devuelve la mitad hacia abajo", () => {
    expect(pagoDelRobo(5, false, true, false)).toEqual({ devuelto: 2, paraLaVictima: 0 });
  });
  it("Doberman: la víctima recibe lo que el ladrón perdió", () => {
    expect(pagoDelRobo(5, false, false, true)).toEqual({ devuelto: 0, paraLaVictima: 5 });
  });
  it("los dos: no se crean monedas", () => {
    const p = pagoDelRobo(5, false, true, true);
    expect(p).toEqual({ devuelto: 2, paraLaVictima: 3 });
    expect(p.devuelto + p.paraLaVictima).toBe(5);
  });
  it("el aviso del Doberman es anónimo y dice cuánto", () => {
    const a = avisoRobo("v", "banner", "banner Sakura", false, "r1", 3);
    expect(a.titulo).toBe("Tu Doberman atrapó a alguien que te quiso robar");
    expect(a.texto).toContain("3 monedas");
  });
});

describe("robar a una de la manada", () => {
  it("si era la líder, la siguiente toma su lugar; las demás siguen acompañando", () => {
    const a = { id: "aaa111", raza: "pug" as const, nombre: "Pancho" }, b = { id: "bbb222", raza: "siames" as const, nombre: "Gil" };
    const v = { ...vacia, mascotas: [a, b], mascota: "aaa111", manada: ["aaa111", "bbb222"] };
    expect(moverObjeto(vacia, v, "mascota", "aaa111").victima).toMatchObject({ mascotas: [b], mascota: "bbb222", manada: ["bbb222"] });
    expect(moverObjeto(vacia, v, "mascota", "bbb222").victima).toMatchObject({ mascotas: [a], mascota: "aaa111", manada: ["aaa111"] });
  });
});


describe("el botín (lo robado sale sin dueño)", () => {
  const ana = { ...vacia, mascotas: [siamesGil, pugPancho], banners: ["sakura", "dorado"] as Cartera["banners"], vidas: 3, comodines: 1,
    botin: { mascotas: ["pancho01"], banners: ["sakura"] as Cartera["banners"], vidas: 1, comodines: 0 } };

  it("en la lista, lo robado dice 'alguien' y no trae el id del dueño", () => {
    const lista = armarLista([{ id: "ana", nombre: "Ana", cartera: ana }], "yo");
    const pancho = lista.find((o) => o.id === "pancho01")!;
    expect(pancho).toMatchObject({ dueno: "alguien", botin: true, victima: tokenBotin("yo", "ana") });
    expect(lista.find((o) => o.id === "gilberto1")).toMatchObject({ dueno: "Ana", victima: "ana" });
    expect(lista.find((o) => o.id === "sakura")).toMatchObject({ dueno: "alguien" });
    expect(lista.filter((o) => o.tipo === "vida").map((o) => [o.cantidad, o.dueno])).toEqual([[1, "alguien"], [2, "Ana"]]);
    expect(lista.filter((o) => o.botin).every((o) => o.victima !== "ana")).toBe(true);
  });

  it("el código cambia según quién mira", () => {
    expect(tokenBotin("yo", "ana")).not.toBe(tokenBotin("luis", "ana"));
    expect(tokenBotin("yo", "ana")).toMatch(/^b_[0-9a-f]{24}$/);
  });

  it("se pide la parte que era: botín o comprado", () => {
    expect(tieneParte(ana, "mascota", "pancho01", true)).toBe(true);
    expect(tieneParte(ana, "mascota", "pancho01", false)).toBe(false);
    expect(tieneParte(ana, "vida", "", true)).toBe(true);
    expect(tieneParte({ ...ana, vidas: 1 }, "vida", "", false)).toBe(false);
  });

  it("lo robado entra al botín del ladrón y sale del de la víctima", () => {
    expect(moverBotin(vacia, ana, "mascota", "pancho01", true)).toEqual({
      ladron: { mascotas: ["pancho01"], banners: [], vidas: 0, comodines: 0, aspectos: [] },
      victima: { mascotas: [], banners: ["sakura"], vidas: 1, comodines: 0 },
    });
    expect(moverBotin(vacia, ana, "vida", "", false).victima.vidas).toBe(1);
    expect(moverBotin(vacia, ana, "vida", "", true)).toMatchObject({ ladron: { vidas: 1 }, victima: { vidas: 0 } });
    // Si el ladrón ya tenía ese banner comprado, sigue siendo suyo.
    expect(moverBotin({ ...vacia, banners: ["dorado"] }, ana, "banner", "dorado", false).ladron.banners).toEqual([]);
  });
});
