import { describe, expect, it } from "vitest";
import { CATALOGO, LIMITES, acomodoValido } from "./espacioTienda";

describe("Tienda de Mi espacio", () => {
  it("el catálogo tiene objetos, pastos, luces y mascotas, todos con precio", () => {
    const tipos = new Set(Object.values(CATALOGO).map((o) => o.tipo));
    expect([...tipos].sort()).toEqual(["ambiente", "mascota", "objeto", "suelo"]);
    for (const o of Object.values(CATALOGO)) expect(o.precio).toBeGreaterThan(0);
  });

  it("el acomodo solo coloca lo que se tiene, dentro de la pradera", () => {
    const inv = { pino: 2, banca: 1, pastoNieve: 1, noche: 1 };
    const ok = acomodoValido({ colocados: [{ item: "pino", i: 1.13, j: 2 }, { item: "pino", i: 3, j: 4 }, { item: "banca", i: 0, j: 0 }], suelo: "pastoNieve", ambiente: "noche" }, inv);
    expect(typeof ok).toBe("object");
    if (typeof ok === "object") { expect(ok.colocados[0]!.i).toBe(1.25); expect(ok.suelo).toBe("pastoNieve"); }
    expect(acomodoValido({ colocados: [{ item: "pino", i: 1, j: 1 }, { item: "pino", i: 2, j: 2 }, { item: "pino", i: 3, j: 3 }] }, inv)).toBe("no_lo_tienes");
    expect(acomodoValido({ colocados: [{ item: "cerezo", i: 1, j: 1 }] }, inv)).toBe("no_lo_tienes");
    expect(acomodoValido({ colocados: [{ item: "pino", i: LIMITES.max + 1, j: 1 }] }, inv)).toBe("fuera_de_la_pradera");
    expect(acomodoValido({ colocados: [{ item: "noche", i: 1, j: 1 }] }, inv)).toBe("objeto_desconocido");
    expect(acomodoValido({ colocados: [], suelo: "pastoOtono" }, inv)).toBe("no_lo_tienes");
    expect(acomodoValido({ colocados: [], suelo: null, ambiente: "" }, inv)).toEqual({ colocados: [], suelo: null, ambiente: null });
    // Mascotas: solo las que tienes; si no vienen, no se tocan.
    expect(acomodoValido({ colocados: [], mascotas: ["gato"] }, inv)).toBe("no_lo_tienes");
    expect(acomodoValido({ colocados: [], mascotas: ["pino"] }, inv)).toBe("objeto_desconocido");
    expect(acomodoValido({ colocados: [], mascotas: ["gato", "gato"] }, { ...inv, gato: 1 })).toEqual({ colocados: [], suelo: null, ambiente: null, mascotas: ["gato"] });
  });
});
