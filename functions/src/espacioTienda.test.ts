import { describe, expect, it } from "vitest";
import { motivoAcomodo, MEJORAS_LUGARES, mejoraPermitida, CATALOGO, LIMITES, NUM_ARBOLES, NUM_MALEZA, PRECIOS_LUGARES, PRECIO_MAX_REGALO, PRECIO_QUITAR_ARBOL, PROBABILIDAD_DOS, PROBABILIDAD_REGALO, PROBABILIDAD_UNA, REGALOS_LIMPIEZA, acomodoValido, limpiarNombre, monedasQueSuelta, nuevasObras, regaloQueSuelta } from "./espacioTienda";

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
    expect(Object.keys(PRECIOS_LUGARES).sort()).toEqual(["alumbrado", "casaArreglada", "gimnasio", "mansion", "muelle", "plaza", "puentes", "spa", "zoologico"]);
    // El gimnasio es barato, pero no gratis.
    expect(PRECIOS_LUGARES.gimnasio).toBeGreaterThan(0);
    expect(PRECIOS_LUGARES.gimnasio).toBeLessThan(PRECIOS_LUGARES.muelle!);
    for (const p of Object.values(PRECIOS_LUGARES)) expect(p).toBeGreaterThan(0);
    expect(NUM_ARBOLES).toBe(120);
    expect(NUM_MALEZA).toBe(142);
  });
});

describe("Monedas sueltas al limpiar", () => {
  const dados = (...xs: number[]) => () => xs.shift() ?? 0.99;
  it("10% una moneda, 10% dos y el resto nada", () => {
    expect(monedasQueSuelta(dados(0.05))).toBe(1);
    expect(monedasQueSuelta(dados(0.15))).toBe(2);
    expect(monedasQueSuelta(dados(0.2))).toBe(0);
    expect(monedasQueSuelta(dados(0.95))).toBe(0);
  });
  it("en promedio suelta menos de lo que cuesta limpiar", () => {
    expect(PROBABILIDAD_UNA * 1 + PROBABILIDAD_DOS * 2).toBeLessThan(PRECIO_QUITAR_ARBOL);
  });
  it("regalo: 5% de probabilidad y solo objetos de menos de 50 monedas", () => {
    expect(PROBABILIDAD_REGALO).toBe(0.05);
    expect(regaloQueSuelta(dados(0.06))).toBeUndefined();
    expect(REGALOS_LIMPIEZA.length).toBeGreaterThan(0);
    for (const id of REGALOS_LIMPIEZA) { expect(CATALOGO[id]!.tipo).toBe("objeto"); expect(CATALOGO[id]!.precio).toBeLessThan(PRECIO_MAX_REGALO); }
    expect(REGALOS_LIMPIEZA).not.toContain("estatuaKettlebell");
    expect(REGALOS_LIMPIEZA).toContain(regaloQueSuelta(dados(0.01, 0.999)));
  });
});

describe("Mejoras de los lugares", () => {
  it("cada lugar tiene 6 mejoras con precio", () => {
    for (const l of ["mansion", "zoologico", "muelle", "spa"]) {
      expect(Object.keys(MEJORAS_LUGARES[l]!)).toHaveLength(6);
      for (const m of Object.values(MEJORAS_LUGARES[l]!)) expect(m.precio).toBeGreaterThan(0);
    }
  });
  it("solo con el lugar abierto, una vez, y con lo que requiere", () => {
    expect(mejoraPermitida("muelle", "velero", [], {})).toBe("lugar_cerrado");
    expect(mejoraPermitida("muelle", "velero", ["muelle"], {})).toBeNull();
    expect(mejoraPermitida("muelle", "velero", ["muelle"], { muelle: ["velero"] })).toBe("ya_la_tienes");
    expect(mejoraPermitida("muelle", "luces", ["muelle"], {})).toBe("requiere_otra");
    expect(mejoraPermitida("muelle", "luces", ["muelle"], { muelle: ["pasarela"] })).toBeNull();
    expect(mejoraPermitida("muelle", "tiburon", ["muelle"], {})).toBe("mejora_desconocida");
    expect(mejoraPermitida("casa", "velero", ["casa"], {})).toBe("mejora_desconocida");
  });
});

describe("Acomodo con edificios", () => {
  it("revisa los edificios entre sí y contra lo colocado", () => {
    expect(motivoAcomodo({ casa: { i: 2.8, j: 6.5 }, gimnasio: { i: 6.9, j: 2.5 } }, [])).toBeNull();
    expect(motivoAcomodo({ casa: { i: 2.8, j: 6.5 }, gimnasio: { i: 3.5, j: 6.5 } }, [])).toBe("encima_de_otro");
    expect(motivoAcomodo({ casa: { i: 2.8, j: 6.5 } }, [{ i: 2.8, j: 6.5 }])).toBe("hay_cosas");
  });
});
