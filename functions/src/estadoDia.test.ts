import { describe, expect, it } from "vitest";
import { ayerDe, cuerpoAvisoCansancio, estadoDiaValido, tocaAvisoCansancio } from "./estadoDia";

describe("estadoDiaValido", () => {
  it("acepta las tres caritas con la fecha de hoy o de ayer", () => {
    expect(estadoDiaValido({ fecha: "2026-12-10", estado: "cansado" }, "2026-12-10")).toEqual({ fecha: "2026-12-10", estado: "cansado" });
    expect(estadoDiaValido({ fecha: "2026-12-09", estado: "normal" }, "2026-12-10")?.estado).toBe("normal");
    expect(estadoDiaValido({ fecha: "2026-12-10", estado: "energia" }, "2026-12-10")?.estado).toBe("energia");
  });
  it("rechaza otro estado, fechas viejas o futuras y datos vacíos", () => {
    for (const d of [{ fecha: "2026-12-10", estado: "feliz" }, { fecha: "2026-12-08", estado: "normal" },
      { fecha: "2026-12-11", estado: "normal" }, { fecha: "10/12/2026", estado: "normal" }, { estado: "normal" }, null, undefined]) {
      expect(estadoDiaValido(d, "2026-12-10")).toBeNull();
    }
  });
});

describe("ayerDe", () => {
  it("cruza meses y años", () => {
    expect(ayerDe("2026-12-10")).toBe("2026-12-09");
    expect(ayerDe("2027-01-01")).toBe("2026-12-31");
  });
});

describe("tocaAvisoCansancio", () => {
  const previos = (...xs: [string, string][]) => xs.map(([fecha, estado]) => ({ fecha, estado }));
  it("avisa si hoy es cansado y su check-in anterior también, aunque haya días de descanso en medio", () => {
    expect(tocaAvisoCansancio("cansado", previos(["2026-12-08", "cansado"]), false)).toBe(true);
    expect(tocaAvisoCansancio("cansado", previos(["2026-12-05", "normal"], ["2026-12-08", "cansado"]), false)).toBe(true);
  });
  it("no avisa si el anterior no fue cansado, si no hay anterior, si hoy no es cansado o si ya avisó hoy", () => {
    expect(tocaAvisoCansancio("cansado", previos(["2026-12-05", "cansado"], ["2026-12-08", "normal"]), false)).toBe(false);
    expect(tocaAvisoCansancio("cansado", [], false)).toBe(false);
    expect(tocaAvisoCansancio("normal", previos(["2026-12-08", "cansado"]), false)).toBe(false);
    expect(tocaAvisoCansancio("cansado", previos(["2026-12-08", "cansado"]), true)).toBe(false);
  });
});

describe("cuerpoAvisoCansancio", () => {
  it("dice quién y qué pasó", () => {
    expect(cuerpoAvisoCansancio("Valeria")).toBe("Valeria marcó Cansado dos entrenamientos seguidos. Su peso sugerido de hoy ya bajó.");
  });
});
