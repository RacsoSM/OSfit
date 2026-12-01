import { describe, expect, it } from "vitest";
import type { Sesion } from "./datos";
import { pesoParaRpe, redondearKg, repsObjetivo, unoRmReciente } from "./pesoSugerido";

function sesion(id: string, series: { reps: number; peso: number | null }[], ejercicioId = "sentadilla"): Sesion {
  return { id, fecha: "2026-11-30", origen: "manual", ejercicios: [{ ejercicioId, nombre: "x", series }] };
}

describe("unoRmReciente", () => {
  it("usa Epley contando las reps en reserva de la calificación de ese día", () => {
    // 60 kg × 10 a RPE 7 (3 en reserva): 60 × (1 + 13/30) = 86.
    expect(unoRmReciente([sesion("a", [{ reps: 10, peso: 60 }])], "sentadilla", { a: 7 })).toBeCloseTo(86);
  });

  it("sin calificación supone 2 en reserva", () => {
    expect(unoRmReciente([sesion("a", [{ reps: 8, peso: 30 }])], "sentadilla")).toBeCloseTo(30 * (1 + 10 / 30));
  });

  it("toma la mejor serie de las últimas 3 sesiones con el ejercicio, no las viejas", () => {
    const sesiones = [
      sesion("1", [{ reps: 10, peso: 40 }]),
      sesion("2", [{ reps: 10, peso: 45 }]),
      sesion("otra", [{ reps: 10, peso: 999 }], "press"),
      sesion("3", [{ reps: 10, peso: 42 }]),
      sesion("4", [{ reps: 10, peso: 100 }]),
    ];
    expect(unoRmReciente(sesiones, "sentadilla")).toBeCloseTo(45 * (1 + 12 / 30));
  });

  it("null si nunca lo hizo con peso", () => {
    expect(unoRmReciente([sesion("a", [{ reps: 10, peso: null }])], "sentadilla")).toBeNull();
    expect(unoRmReciente([], "sentadilla")).toBeNull();
  });
});

describe("pesoParaRpe", () => {
  it("baja el peso en la descarga y lo sube en la de fuerza", () => {
    const rm = 100;
    const carga = pesoParaRpe(rm, 10, { objetivo: 8 });
    expect(carga).toBeCloseTo(100 / (1 + 12 / 30));
    expect(pesoParaRpe(rm, 10, { objetivo: 8.5 })).toBeGreaterThan(carga);
    expect(pesoParaRpe(rm, 10, { objetivo: 5.5 })).toBeLessThan(carga);
  });

  it("con las mismas reps y RPE que la vez pasada da el mismo peso", () => {
    const rm = unoRmReciente([sesion("a", [{ reps: 10, peso: 50 }])], "sentadilla", { a: 8 })!;
    expect(pesoParaRpe(rm, 10, { objetivo: 8 })).toBeCloseTo(50);
  });
});

describe("repsObjetivo", () => {
  it("prefiere lo escrito, luego la rutina, luego la vez pasada", () => {
    expect(repsObjetivo("8", "4 × 10-12", 12)).toBe(8);
    expect(repsObjetivo("", "4 × 10-12 · 30 kg", 12)).toBe(10);
    expect(repsObjetivo("", undefined, 12)).toBe(12);
    expect(repsObjetivo("", undefined, undefined)).toBe(10);
  });
});

it("redondea de medio en medio kilo", () => {
  expect(redondearKg(32.3)).toBe(32.5);
  expect(redondearKg(32.2)).toBe(32);
});
