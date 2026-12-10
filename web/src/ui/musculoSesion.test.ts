import { describe, expect, it } from "vitest";
import type { EjercicioBanco, Sesion } from "../datos";
import { musculoDeSesion } from "./musculoSesion";

const e = (id: string, grupo: string) => ({ id, nombre: id, tipo: "peso", grupo, musculos: {}, gifRuta: null }) as unknown as EjercicioBanco;
const banco = [e("banca", "pecho"), e("aperturas", "pecho"), e("militar", "hombro"), e("curl", "biceps"), e("copa", "triceps"), e("sentadilla", "cuadriceps")];
const sesion = (...ej: [string, number][]): Sesion => ({
  id: "s", fecha: "2026-12-09", origen: "manual",
  ejercicios: ej.map(([id, n]) => ({ ejercicioId: id, nombre: id, series: Array.from({ length: n }, () => ({ reps: 10, peso: 20 })) })),
});

describe("musculoDeSesion", () => {
  it("se nombra por el músculo con más series", () => {
    expect(musculoDeSesion(sesion(["banca", 4], ["aperturas", 3], ["militar", 1]), banco).titulo).toBe("Pecho");
  });

  it("junta bíceps y tríceps en brazo, y nombra al segundo si se lleva una buena parte", () => {
    expect(musculoDeSesion(sesion(["militar", 4], ["curl", 3], ["copa", 3]), banco).titulo).toBe("Brazo y hombro");
  });

  it("el color es el del primero", () => {
    const pierna = musculoDeSesion(sesion(["sentadilla", 4]), banco);
    expect(pierna.titulo).toBe("Pierna");
    expect(pierna.color).toMatch(/^#/);
  });

  it("sin ejercicios del banco se llama Entrenamiento", () => {
    expect(musculoDeSesion(sesion(["otro", 3]), banco).titulo).toBe("Entrenamiento");
  });
});
