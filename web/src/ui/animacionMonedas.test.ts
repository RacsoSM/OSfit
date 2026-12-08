import { afterEach, describe, expect, it, vi } from "vitest";
import { celebracionPendiente, htmlAnimacionMonedas } from "./animacionMonedas";

afterEach(() => { vi.unstubAllGlobals(); });

const dado = { para: "a", nombre: "Andrea", cuantas: 5, estado: "dado" as const, dadas: 3, gracias: false, creado: "2026-12-08T10:00:00Z", mensaje: "ahí te va" };

describe("celebracionPendiente: a quien le dieron, se le celebra una vez", () => {
  it("el primero dado sin celebrar; luego ya no; los rechazados o pendientes no", () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } });
    const mios = [
      { ...dado, para: "x", estado: "rechazado" as const, dadas: 0 },
      { ...dado, para: "y", estado: "pendiente" as const, dadas: 0 },
      dado,
    ];
    expect(celebracionPendiente(mios)?.para).toBe("a");
    expect(celebracionPendiente(mios)).toBeNull();
    // Un pedido nuevo a la misma persona, ya dado, sí se celebra.
    expect(celebracionPendiente([{ ...dado, creado: "2026-12-09T10:00:00Z" }])?.para).toBe("a");
  });
});

describe("htmlAnimacionMonedas", () => {
  it("al dar: se nota que perdiste monedas", () => {
    const h = htmlAnimacionMonedas({ tipo: "diste", monedas: 3, nombre: "Said" });
    expect(h).toContain("am-diste");
    expect(h).toContain("−3");
    expect(h).toContain("Le diste 3 monedas a <b>Said</b>");
    expect(h.match(/class="am-moneda/g)!.length).toBeGreaterThanOrEqual(3);
  });

  it("al recibir: ganaste monedas y te aceptaron el pedido, con su mensaje", () => {
    const h = htmlAnimacionMonedas({ tipo: "recibiste", monedas: 1, nombre: "Andrea", mensaje: "suerte <3" });
    expect(h).toContain("am-recibiste");
    expect(h).toContain("+1");
    expect(h).toContain("<b>Andrea</b> aceptó tu pedido");
    expect(h).toContain("Ganaste 1 moneda");
    expect(h).toContain("«suerte &lt;3»");
  });
});
