import { describe, expect, it } from "vitest";
import { abrirEn, cargaDe, pasoMancuerna, valoresPeso, valoresReps } from "./selectorSerie";

describe("pasoMancuerna", () => {
  it("2.5 en Focus Novum y sin sede, 2 en Smart Fit", () => {
    expect(pasoMancuerna(null)).toBe(2.5);
    expect(pasoMancuerna("focus-novum")).toBe(2.5);
    expect(pasoMancuerna("smart-fit-barrancos")).toBe(2);
  });
});

describe("cargaDe", () => {
  it("deduce la carga por el nombre", () => {
    expect(cargaDe({ nombre: "Press con mancuernas" })).toBe("mancuerna");
    expect(cargaDe({ nombre: "Curl", pesoPorMancuerna: true })).toBe("mancuerna");
    expect(cargaDe({ nombre: "Prensa 45" })).toBe("prensa");
    expect(cargaDe({ nombre: "Sentadilla hack" })).toBe("prensa");
    expect(cargaDe({ nombre: "Press de banca" })).toBe("barra");
  });
});

describe("valoresPeso", () => {
  const base = { ejercicioId: "x", sede: null };
  it("mancuernas: de 2.5 en 2.5 hasta 70, o de 2 en 2 en Smart Fit", () => {
    const f = valoresPeso({ ...base, unidad: "kg", carga: "mancuerna" });
    expect(f.slice(0, 3)).toEqual([0, 2.5, 5]); expect(f.at(-1)).toBe(70);
    const s = valoresPeso({ ...base, unidad: "kg", carga: "mancuerna", sede: "smart-fit-barrancos" });
    expect(s.slice(0, 4)).toEqual([0, 2, 4, 6]); expect(s.at(-1)).toBe(70);
  });
  it("barra hasta 250 de 2.5 y prensa hasta 400 de 5", () => {
    expect(valoresPeso({ ...base, unidad: "kg", carga: "barra" }).at(-1)).toBe(250);
    const p = valoresPeso({ ...base, unidad: "kg", carga: "prensa" });
    expect(p.slice(0, 3)).toEqual([0, 5, 10]); expect(p.at(-1)).toBe(400);
  });
  it("barras: la pila de la máquina o 20", () => {
    expect(valoresPeso({ ...base, ejercicioId: "prensa-maquina", unidad: "barras", carga: "prensa" }).at(-1)).toBe(17);
    expect(valoresPeso({ ...base, unidad: "barras", carga: "barra" }).at(-1)).toBe(20);
  });
  it("libras de 5 en 5 y el peso extra de 2.5 hasta 100 kg", () => {
    const lb = valoresPeso({ ...base, unidad: "lb", carga: "mancuerna" });
    expect(lb.slice(0, 3)).toEqual([0, 5, 10]); expect(lb.at(-1)).toBeGreaterThanOrEqual(154);
    const ex = valoresPeso({ ...base, unidad: "kg", carga: "barra", extra: true });
    expect(ex.slice(0, 2)).toEqual([0, 2.5]); expect(ex.at(-1)).toBe(100);
  });
});

describe("valoresReps", () => {
  it("1 a 50, o segundos de 5 en 5 hasta 300", () => {
    const r = valoresReps(false);
    expect(r[0]).toBe(1); expect(r.at(-1)).toBe(50);
    const t = valoresReps(true);
    expect(t[0]).toBe(5); expect(t.at(-1)).toBe(300);
  });
});

describe("abrirEn", () => {
  const v = [2.5, 5, 7.5, 10];
  it("abre en lo escrito, si no en lo recomendado, si no en el respaldo", () => {
    expect(abrirEn(v, "7.5", 10).indice).toBe(2);
    expect(abrirEn(v, "", 10).indice).toBe(3);
    expect(abrirEn(v, "", null, 5).indice).toBe(1);
  });
  it("agrega el valor escrito que no está en la rueda", () => {
    const r = abrirEn(v, "6", null);
    expect(r.valores).toEqual([2.5, 5, 6, 7.5, 10]);
    expect(r.valores[r.indice]).toBe(6);
  });
  it("acepta coma decimal", () => {
    expect(abrirEn(v, "7,5").valores[abrirEn(v, "7,5").indice]).toBe(7.5);
  });
});

describe("pilas conocidas en kg y lb", () => {
  it("el jalón al pecho en lb: de 10 en 10 hasta 120 y desde la barra 13 de 20 en 20", () => {
    const v = valoresPeso({ unidad: "lb", ejercicioId: "jalon-al-pecho", carga: "barra", sede: null });
    expect(v.slice(0, 4)).toEqual([0, 10, 20, 30]);
    expect(v[12]).toBe(120);
    expect(v.slice(13, 16)).toEqual([140, 160, 180]);
    expect(v.at(-1)).toBe(220);
    expect(v).toHaveLength(18);
  });
  it("en kg trae el peso de cada barra de la pila, no un salto parejo", () => {
    const v = valoresPeso({ unidad: "kg", ejercicioId: "jalon-al-pecho", carga: "barra", sede: null });
    expect(v).toHaveLength(18);
    expect(v.slice(0, 2)).toEqual([0, 4.5]);
    expect(v[13] - v[12]).toBeCloseTo(9.1, 0);
  });
});

describe("peso en cero", () => {
  it("todas las ruedas de peso traen el 0 y un 0 escrito se respeta", () => {
    for (const unidad of ["kg", "lb", "barras"] as const) {
      expect(valoresPeso({ unidad, ejercicioId: "x", carga: "barra" })[0]).toBe(0);
    }
    const v = valoresPeso({ unidad: "kg", ejercicioId: "x", carga: "barra" });
    const r = abrirEn(v, "0", 20);
    expect(r.valores[r.indice]).toBe(0);
  });
});
