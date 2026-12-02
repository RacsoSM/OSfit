import { describe, expect, it } from "vitest";
import type { Sesion } from "./datos";
import { mejorSerie, pesoParaRpe, redondearKg } from "./pesoSugerido";

function sesion(id: string, series: { reps: number; peso: number | null }[], ejercicioId = "sentadilla", fecha = "2026-11-30"): Sesion {
  return { id, fecha, origen: "manual", ejercicios: [{ ejercicioId, nombre: "x", series }] };
}

describe("mejorSerie", () => {
  it("es la de 1RM estimado más alto, contando las reps en reserva de la calificación de ese día", () => {
    // A RPE 7 (3 en reserva): 60 × 10 = 86 gana a 65 × 5 = 82.3.
    const m = mejorSerie([sesion("a", [{ reps: 10, peso: 60 }, { reps: 5, peso: 65 }])], "sentadilla", { a: 7 });
    expect(m).toMatchObject({ peso: 60, reps: 10, rpe: 7 });
    expect(m!.unoRm).toBeCloseTo(86);
  });
  it("busca en todo el historial, no solo en lo último", () => {
    const sesiones = [
      sesion("1", [{ reps: 10, peso: 40 }], "sentadilla", "2026-11-30"),
      sesion("otra", [{ reps: 10, peso: 999 }], "press"),
      sesion("2", [{ reps: 10, peso: 42 }], "sentadilla", "2026-11-20"),
      sesion("3", [{ reps: 8, peso: 50 }], "sentadilla", "2026-10-01"),
    ];
    expect(mejorSerie(sesiones, "sentadilla")).toMatchObject({ peso: 50, reps: 8, rpe: null, fecha: "2026-10-01" });
  });
  it("null si nunca lo hizo con peso", () => {
    expect(mejorSerie([sesion("a", [{ reps: 10, peso: null }])], "sentadilla")).toBeNull();
    expect(mejorSerie([], "sentadilla")).toBeNull();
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
    const m = mejorSerie([sesion("a", [{ reps: 10, peso: 50 }])], "sentadilla", { a: 8 })!;
    expect(pesoParaRpe(m.unoRm, m.reps, { objetivo: 8 })).toBeCloseTo(50);
  });
});

it("redondea de medio en medio kilo", () => {
  expect(redondearKg(32.3)).toBe(32.5);
  expect(redondearKg(32.2)).toBe(32);
});
