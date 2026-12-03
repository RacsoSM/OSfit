import { describe, expect, it } from "vitest";
import { BANNERS, carteraDesdeDoc, comprar } from "./tiendaArcade";

describe("tienda del Arcade", () => {
  it("12 banners", () => expect(BANNERS).toHaveLength(12));

  it("lee la cartera sin creerle lo que no cuadra", () => {
    expect(carteraDesdeDoc(undefined)).toEqual({ monedas: 0, banners: [], banner: null });
    expect(carteraDesdeDoc({ monedas: 5000, banners: ["sakura", "x", "sakura"], banner: "dorado" }))
      .toEqual({ monedas: 5000, banners: ["sakura"], banner: null });
  });

  it("comprar cobra una vez y no deja comprar sin monedas ni dos veces", () => {
    const c = { monedas: 1, banners: [], banner: null };
    const r = comprar(c, "sakura");
    expect(r).toEqual({ monedas: 0, banners: ["sakura"], banner: null });
    expect(comprar(r as typeof c, "sakura")).toBe("ya_lo_tienes");
    expect(comprar(r as typeof c, "dorado")).toBe("sin_monedas");
  });
});
