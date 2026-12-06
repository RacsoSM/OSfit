import { describe, expect, it } from "vitest";
import { BANNERS, BANNER_ADMIN, MASCOTAS, carteraDesdeDoc, comprar, comprarMascotaEn, esBanner, exclusivosDe, puedePoner } from "./tiendaArcade";

describe("tienda del Arcade", () => {
  it("13 banners", () => expect(BANNERS).toHaveLength(13));

  it("lee la cartera sin creerle lo que no cuadra", () => {
    expect(carteraDesdeDoc(undefined)).toEqual({ monedas: 0, banners: [], banner: null, mascotas: [], mascota: null });
    expect(carteraDesdeDoc({ monedas: 5000, banners: ["sakura", "x", "sakura"], banner: "dorado" }))
      .toEqual({ monedas: 5000, banners: ["sakura"], banner: null, mascotas: [], mascota: null });
  });

  it("comprar cobra una vez y no deja comprar sin monedas ni dos veces", () => {
    const c = { monedas: 1, banners: [], banner: null, mascotas: [], mascota: null };
    const r = comprar(c, "sakura");
    expect(r).toEqual({ monedas: 0, banners: ["sakura"], banner: null, mascotas: [], mascota: null });
    expect(comprar(r as typeof c, "sakura")).toBe("ya_lo_tienes");
    expect(comprar(r as typeof c, "dorado")).toBe("sin_monedas");
  });

  it("el banner del administrador no se vende y solo él se lo puede poner", () => {
    expect(esBanner(BANNER_ADMIN)).toBe(false);
    const c = { monedas: 0, banners: [], banner: null, mascotas: [], mascota: null };
    expect(puedePoner(c, BANNER_ADMIN, true)).toBe(true);
    expect(puedePoner(c, BANNER_ADMIN, false)).toBe(false);
    expect(puedePoner(c, "sakura", true)).toBe(false);
    expect(puedePoner(c, null, false)).toBe(true);
    expect(carteraDesdeDoc({ banner: BANNER_ADMIN }).banner).toBe(BANNER_ADMIN);
    expect(exclusivosDe(true)).toEqual([BANNER_ADMIN]);
    expect(exclusivosDe(false)).toEqual([]);
  });

  it("6 mascotas; se compran una vez y solo se elige una que ya es tuya", () => {
    expect(MASCOTAS).toHaveLength(6);
    const c = { monedas: 1, banners: [], banner: null, mascotas: [], mascota: null };
    const r = comprarMascotaEn(c, "pug");
    expect(r).toEqual({ ...c, monedas: 0, mascotas: ["pug"] });
    expect(comprarMascotaEn(r as typeof c, "pug")).toBe("ya_lo_tienes");
    expect(comprarMascotaEn(r as typeof c, "golden")).toBe("sin_monedas");
    expect(carteraDesdeDoc({ mascotas: ["pug", "dragon", "pug"], mascota: "pug" })).toMatchObject({ mascotas: ["pug"], mascota: "pug" });
    expect(carteraDesdeDoc({ mascotas: ["pug"], mascota: "golden" }).mascota).toBeNull();
  });
});
