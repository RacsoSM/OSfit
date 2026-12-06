import { describe, expect, it } from "vitest";
import { armarLista, avisoRobo, costoRobo, moverObjeto, tieneObjeto, pagoDelRobo } from "./robos";
import type { Cartera } from "./tiendaArcade";

const vacia: Cartera = { monedas: 0, banners: [], banner: null, mascotas: [], mascota: null, vidas: 0, comodines: 0 };

describe("robos", () => {
  it("cuesta la mitad del precio más 1", () => {
    expect(costoRobo(50)).toBe(26);
    expect(costoRobo(1)).toBe(1);
    expect(costoRobo(10)).toBe(6);
  });

  it("la lista no trae lo del ladrón y va de lo más valioso a lo menos", () => {
    const lista = armarLista([
      { id: "yo", nombre: "Oscar", cartera: { ...vacia, mascotas: ["pug"] } },
      { id: "ana", nombre: "Ana", cartera: { ...vacia, vidas: 3, banners: ["sakura"], mascotas: ["siames"], comodines: 1 } },
    ], "yo");
    expect(lista.map((o) => o.tipo)).toEqual(["mascota", "banner", "comodin", "vida"]);
    expect(lista.every((o) => o.victima === "ana" && o.dueno === "Ana")).toBe(true);
    expect(lista.find((o) => o.tipo === "vida")).toMatchObject({ cantidad: 3, nombre: "vida extra", costo: 1 });
    expect(lista[0]).toMatchObject({ id: "siames", nombre: "Siamés" });
  });

  it("si sale bien, la víctima pierde la cosa (y deja de traerla puesta) y el ladrón la gana", () => {
    const v = { ...vacia, mascotas: ["siames", "pug"] as Cartera["mascotas"], mascota: "siames" as const, banners: ["dorado"] as Cartera["banners"], banner: "dorado" as const, vidas: 2 };
    const m = moverObjeto(vacia, v, "mascota", "siames");
    expect(m.victima.mascotas).toEqual(["pug"]);
    expect(m.victima.mascota).toBeNull();
    expect(m.ladron.mascotas).toEqual(["siames"]);
    const b = moverObjeto(vacia, v, "banner", "dorado");
    expect(b.victima).toMatchObject({ banners: [], banner: null });
    expect(b.ladron.banners).toEqual(["dorado"]);
    expect(moverObjeto(vacia, v, "vida", "")).toMatchObject({ ladron: { vidas: 1 }, victima: { vidas: 1 } });
  });

  it("si el ladrón ya la tenía, la víctima la pierde igual y al ladrón no se le repite", () => {
    const m = moverObjeto({ ...vacia, mascotas: ["pug"] }, { ...vacia, mascotas: ["pug"] }, "mascota", "pug");
    expect(m.ladron.mascotas).toEqual(["pug"]);
    expect(m.victima.mascotas).toEqual([]);
  });

  it("solo se roba lo que todavía tiene", () => {
    expect(tieneObjeto({ ...vacia, comodines: 1 }, "comodin", "")).toBe(true);
    expect(tieneObjeto(vacia, "vida", "")).toBe(false);
    expect(tieneObjeto({ ...vacia, banners: ["pixel"] }, "banner", "sakura")).toBe(false);
  });

  it("el aviso nunca dice quién fue", () => {
    const a = avisoRobo("ana", "mascota", "siames", true, "r1");
    expect(a.titulo).toBe("Te robaron tu Siamés");
    const f = avisoRobo("ana", "banner", "sakura", false, "r2");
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
    const a = avisoRobo("v", "banner", "sakura", false, "r1", 3);
    expect(a.titulo).toBe("Tu Doberman atrapó a alguien que te quiso robar");
    expect(a.texto).toContain("3 monedas");
  });
});
