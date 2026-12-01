import { describe, expect, it } from "vitest";
import { CATALOGO, LIMITES, NUM_ARBOLES, NUM_MALEZA, PRECIOS_LUGARES, PRECIO_QUITAR_ARBOL, PROBABILIDAD_DOS, PROBABILIDAD_MONEDA, acomodoValido, limpiarNombre, monedasQueSuelta, nuevasObras } from "./espacioTienda";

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

  it("el nombre de la mascota: sin espacios de más, de 1 a 14 letras", () => {
    expect(limpiarNombre("  Michi   Gordo ")).toBe("Michi Gordo");
    expect(limpiarNombre("")).toBeNull();
    expect(limpiarNombre("   ")).toBeNull();
    expect(limpiarNombre("<b>Rex</b>")).toBe("bRex/b");
    expect(limpiarNombre("Ñoño 🐶")).toBe("Ñoño 🐶");
    expect(limpiarNombre("a".repeat(15))).toBeNull();
    expect(limpiarNombre(3)).toBeNull();
  });

  it("cada pieza se construye una vez, la primera vez que se coloca", () => {
    const ahora = 1_000_000;
    const f1 = { item: "fuentePiedra", i: 1, j: 1 }, f2 = { item: "fuentePiedra", i: 3, j: 1 }, pino = { item: "pino", i: 2, j: 2 };
    // Lo que ya estaba (sin `construidos`) cuenta como hecho; el pino no tarda.
    const a = nuevasObras([f1, pino], [f1], {}, [], ahora);
    expect(a.obras).toEqual([]);
    // Una fuente nueva: se construye 90 s.
    const b = nuevasObras([f1, f2], [f1], a.construidos, [], ahora);
    expect(b.obras).toEqual([{ item: "fuentePiedra", termina: ahora + 90_000 }]);
    // Guardarla en el inventario y volverla a poner: ya no se construye otra vez.
    const c = nuevasObras([f1], [f1, f2], b.construidos, b.obras, ahora + 1000);
    const d = nuevasObras([f1, f2], [f1], c.construidos, c.obras, ahora + 2000);
    expect(d.obras).toEqual(b.obras);
    // Cuando pasa el tiempo, la obra se va.
    expect(nuevasObras([f1, f2], [f1, f2], d.construidos, d.obras, ahora + 91_000).obras).toEqual([]);
  });

  it("hay lugares secundarios y restauraciones con precio y los conteos coinciden con la pradera", () => {
    expect(Object.keys(PRECIOS_LUGARES).sort()).toEqual(["alumbrado", "casaArreglada", "gimnasioArreglado", "mansion", "muelle", "plaza", "puentes", "spa", "zoologico"]);
    for (const p of Object.values(PRECIOS_LUGARES)) expect(p).toBeGreaterThan(0);
    expect(NUM_ARBOLES).toBe(120);
    expect(NUM_MALEZA).toBe(90);
  });
});

describe("Monedas sueltas al limpiar", () => {
  const dados = (...xs: number[]) => () => xs.shift() ?? 0.99;
  it("sin suerte no suelta nada; con suerte, una o dos", () => {
    expect(monedasQueSuelta(dados(0.95))).toBe(0);
    expect(monedasQueSuelta(dados(0.1, 0.9))).toBe(1);
    expect(monedasQueSuelta(dados(0.1, 0.1))).toBe(2);
  });
  it("en promedio suelta menos de lo que cuesta limpiar", () => {
    const promedio = PROBABILIDAD_MONEDA * (1 + PROBABILIDAD_DOS);
    expect(promedio).toBeLessThan(PRECIO_QUITAR_ARBOL);
  });
});
