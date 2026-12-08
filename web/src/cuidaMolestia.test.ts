import { describe, expect, it } from "vitest";
import { avisoMolestia, cargaMolestia, molestiasQueCuida } from "./cuidaMolestia";

const ej = (id: string, musculos: Record<string, number> = {}) => ({ id, musculos });

describe("molestiasQueCuida", () => {
  it("reconoce la etiqueta que copia Mi rutina", () => {
    expect(molestiasQueCuida({ nombre: "B16 · Legs + Push/Pull R", etiquetas: { cuida: ["rodilla"] } })).toEqual(["rodilla"]);
    expect(molestiasQueCuida({ nombre: "B19 · Upper/Lower", etiquetas: { cuida: ["hombro"] } })).toEqual(["hombro"]);
    expect(molestiasQueCuida({ nombre: "B23", etiquetas: { cuida: ["espalda"] } })).toEqual(["espalda"]);
  });

  it("reconoce el nombre aunque no traiga etiqueta", () => {
    expect(molestiasQueCuida({ nombre: "B16 · Legs + Push/Pull cuida rodilla" })).toEqual(["rodilla"]);
    expect(molestiasQueCuida({ nombre: "B18 · Push/Pull/Legs cuida hombro" })).toEqual(["hombro"]);
    expect(molestiasQueCuida({ nombre: "B24 · Legs + Push/Pull cuida espalda baja" })).toEqual(["espalda"]);
  });

  it("reconoce la letra suelta al final del nombre que les pone el entrenador (R, H, E)", () => {
    expect(molestiasQueCuida({ nombre: "B16 Legs + Push/Pull R" })).toEqual(["rodilla"]);
    expect(molestiasQueCuida({ nombre: "B14 Push/Pull/Legs R " })).toEqual(["rodilla"]);
    expect(molestiasQueCuida({ nombre: "B18 · Push/Pull/Legs H" })).toEqual(["hombro"]);
    expect(molestiasQueCuida({ nombre: "B25 · Arnold Split E" })).toEqual(["espalda"]);
    // La letra dentro de una palabra no cuenta.
    expect(molestiasQueCuida({ nombre: "C8 · Arnold Split PR" })).toEqual([]);
    expect(molestiasQueCuida({ nombre: "Rutina de ARNE" })).toEqual([]);
  });

  it("una rutina que solo nombra el músculo no cuenta como que lo cuida", () => {
    expect(molestiasQueCuida({ nombre: "Espalda y hombro" })).toEqual([]);
    expect(molestiasQueCuida({ nombre: "B11 · Legs + Push/Pull", etiquetas: { cuida: [] } })).toEqual([]);
    expect(molestiasQueCuida(null)).toEqual([]);
  });
});

describe("cargaMolestia", () => {
  it("rodilla: los de cuádriceps de lleno sí, a medias no", () => {
    expect(cargaMolestia("rodilla", ej("prensa", { cuadriceps: 1 }))).toBe(true);
    expect(cargaMolestia("rodilla", ej("escaladora", { cuadriceps: 0.5 }))).toBe(false);
  });

  it("hombro: press y laterales sí; face pull y rear delt no", () => {
    expect(cargaMolestia("hombro", ej("press-militar-maquina", { hombro: 1 }))).toBe(true);
    expect(cargaMolestia("hombro", ej("elevaciones-laterales", { hombro: 1 }))).toBe(true);
    expect(cargaMolestia("hombro", ej("press-pecho-maquina", { pecho: 1, hombro: 0.5 }))).toBe(true);
    expect(cargaMolestia("hombro", ej("face-pull", { hombro: 1 }))).toBe(false);
    expect(cargaMolestia("hombro", ej("rear-delt-maquina", { hombro: 1 }))).toBe(false);
  });

  it("espalda baja: bisagras y sentadillas con peso sí; plancha y remo en máquina no", () => {
    expect(cargaMolestia("espalda", ej("peso-muerto-rumano-mancuernas"))).toBe(true);
    expect(cargaMolestia("espalda", ej("sentadilla-goblet"))).toBe(true);
    expect(cargaMolestia("espalda", ej("plancha", { lumbar: 0.5 }))).toBe(false);
    expect(cargaMolestia("espalda", ej("remo-maquina"))).toBe(false);
  });

  it("sin ejercicio del banco, nada", () => {
    expect(cargaMolestia("hombro", undefined)).toBe(false);
  });
});

describe("avisoMolestia", () => {
  it("nombra la molestia que el ejercicio carga", () => {
    expect(avisoMolestia(["hombro"], ej("press-mancuernas"))).toBe(
      "Haz este ejercicio con precaución, podría ser incómodo para tu hombro. Ante cualquier incomodidad, coméntalo con tu coach.",
    );
    expect(avisoMolestia(["espalda"], ej("sentadilla-goblet"))).toContain("para tu espalda baja.");
  });

  it("si carga dos de las que cuida, las nombra juntas", () => {
    expect(avisoMolestia(["rodilla", "espalda"], ej("sentadilla-goblet", { cuadriceps: 1 }))).toContain("para tu rodilla o tu espalda baja.");
  });

  it("vacío si no carga ninguna de las que cuida su rutina", () => {
    expect(avisoMolestia(["hombro"], ej("prensa", { cuadriceps: 1 }))).toBe("");
    expect(avisoMolestia([], ej("press-mancuernas"))).toBe("");
  });
});
