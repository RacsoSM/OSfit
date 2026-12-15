import { describe, expect, it } from "vitest";
import { PISTAS, TIPOS_DE_DIA, pistaDelDia, tipoDeDia } from "./pistaVoz";

describe("tipoDeDia", () => {
  it("pierna con casi todo cuádriceps, con casi todo glúteo o repartida", () => {
    expect(tipoDeDia(["cuadriceps", "cuadriceps", "cuadriceps", "pantorrilla"])).toBe("Pierna (Cuádriceps)");
    expect(tipoDeDia(["gluteo", "femoral", "gluteo", "abdomen"])).toBe("Pierna (Glúteo)");
    expect(tipoDeDia(["cuadriceps", "cuadriceps", "gluteo", "femoral"])).toBe("Pierna completa");
  });

  it("los días de tren superior", () => {
    expect(tipoDeDia(["pecho", "pecho", "hombro", "triceps"])).toBe("Pecho, hombro y tríceps");
    expect(tipoDeDia(["espalda", "espalda", "biceps", "trapecio"])).toBe("Espalda y bíceps");
    expect(tipoDeDia(["pecho", "pecho", "espalda", "espalda", "biceps"])).toBe("Pecho y espalda");
    expect(tipoDeDia(["hombro", "biceps", "triceps", "biceps"])).toBe("Hombro, bíceps y tríceps");
    expect(tipoDeDia(["pecho", "espalda", "hombro", "biceps", "triceps", "pecho"])).toBe("Superior completo");
  });

  it("sin grupos útiles o mezclando pierna y superior no hay tipo", () => {
    expect(tipoDeDia([])).toBeNull();
    expect(tipoDeDia(["cardio", "abdomen"])).toBeNull();
    expect(tipoDeDia(["pecho", "espalda", "cuadriceps", "gluteo"])).toBeNull();
  });
});

describe("pistaDelDia", () => {
  it("la rutina de hoy va primero y no se repite lo que ya trae la lista", () => {
    const p = pistaDelDia("Hombro, bíceps y tríceps", ["Curl martillo", "Ejercicio raro del coach"]);
    expect(p.cabecera).toBe("Registro de gimnasio, día de hombro, bíceps y tríceps.");
    expect(p.terminos.slice(0, 2)).toEqual(["Curl martillo", "Ejercicio raro del coach"]);
    expect(p.terminos.filter((t) => t === "Curl martillo")).toHaveLength(1);
    expect(p.terminos).toContain("Press militar en máquina");
  });

  it("sin tipo usa lo más común de cada lista", () => {
    const p = pistaDelDia(null, []);
    expect(p.cabecera).toBe("Registro de gimnasio.");
    const primeros = [...new Set(TIPOS_DE_DIA.map((t) => PISTAS[t][0]))];
    expect(p.terminos.slice(0, primeros.length)).toEqual(primeros);
  });

  it("hay lista para los 8 días del gimnasio", () => {
    for (const t of TIPOS_DE_DIA) expect(PISTAS[t].length).toBeGreaterThan(10);
  });
});
