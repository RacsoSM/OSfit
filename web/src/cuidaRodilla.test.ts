import { describe, expect, it } from "vitest";
import { cargaRodilla, rutinaCuidaRodilla } from "./cuidaRodilla";

describe("rutinaCuidaRodilla", () => {
  it("reconoce la etiqueta que copia Mi rutina", () => {
    expect(rutinaCuidaRodilla({ nombre: "B16 · Legs + Push/Pull R", etiquetas: { cuida: ["rodilla"] } })).toBe(true);
  });

  it("reconoce el nombre aunque no traiga etiqueta", () => {
    expect(rutinaCuidaRodilla({ nombre: "B16 · Legs + Push/Pull cuida rodilla" })).toBe(true);
  });

  it("reconoce la R suelta al final del nombre que les pone el entrenador", () => {
    expect(rutinaCuidaRodilla({ nombre: "B16 Legs + Push/Pull R" })).toBe(true);
    expect(rutinaCuidaRodilla({ nombre: "B14 Push/Pull/Legs R " })).toBe(true);
    // Una R dentro de una palabra no cuenta.
    expect(rutinaCuidaRodilla({ nombre: "C8 · Arnold Split PR" })).toBe(false);
  });

  it("las demás rutinas, o sin rutina, no", () => {
    expect(rutinaCuidaRodilla({ nombre: "B11 · Legs + Push/Pull", etiquetas: { cuida: ["hombro"] } })).toBe(false);
    expect(rutinaCuidaRodilla(null)).toBe(false);
  });
});

describe("cargaRodilla", () => {
  it("los de cuádriceps de lleno sí: prensa, extensión, búlgara", () => {
    expect(cargaRodilla({ musculos: { cuadriceps: 1 } })).toBe(true);
    expect(cargaRodilla({ musculos: { cuadriceps: 1, gluteo: 1, isquiotibiales: 0.5 } })).toBe(true);
  });

  it("con cuádriceps a medias o sin él, no", () => {
    expect(cargaRodilla({ musculos: { cuadriceps: 0.5, gluteo: 0.5 } })).toBe(false);
    expect(cargaRodilla({ musculos: { pantorrilla: 1 } })).toBe(false);
    expect(cargaRodilla(undefined)).toBe(false);
  });
});
