import { describe, expect, it } from "vitest";
import type { Sesion } from "./datos";
import { aMancuerna, mejorSerie, pesoSegunRpe, redondearKg, repsEquivalentes } from "./pesoSugerido";

function sesion(id: string, series: { reps: number; peso: number | null }[], ejercicioId = "sentadilla", fecha = "2026-11-30"): Sesion {
  return { id, fecha, origen: "manual", ejercicios: [{ ejercicioId, nombre: "x", series }] };
}

describe("mejorSerie", () => {
  it("es la de 1RM estimado más alto, tomándola como hecha al máximo", () => {
    // 60 × 10 = 80 gana a 65 × 5 = 75.8.
    const m = mejorSerie([sesion("a", [{ reps: 10, peso: 60 }, { reps: 5, peso: 65 }])], "sentadilla");
    expect(m).toMatchObject({ peso: 60, reps: 10 });
    expect(m!.unoRm).toBeCloseTo(80);
  });
  it("busca en todo el historial, no solo en lo último", () => {
    const sesiones = [
      sesion("1", [{ reps: 10, peso: 40 }], "sentadilla", "2026-11-30"),
      sesion("otra", [{ reps: 10, peso: 999 }], "press"),
      sesion("2", [{ reps: 10, peso: 42 }], "sentadilla", "2026-11-20"),
      sesion("3", [{ reps: 8, peso: 50 }], "sentadilla", "2026-10-01"),
    ];
    expect(mejorSerie(sesiones, "sentadilla")).toMatchObject({ peso: 50, reps: 8, fecha: "2026-10-01" });
  });
  it("null si nunca lo hizo con peso", () => {
    expect(mejorSerie([sesion("a", [{ reps: 10, peso: null }])], "sentadilla")).toBeNull();
    expect(mejorSerie([], "sentadilla")).toBeNull();
  });
});

describe("lo que le toca con el RPE de la semana", () => {
  // El caso del entrenador (2026-12-02): curl inclinado con mancuernas, mejor serie 15 kg × 7.
  const curl = mejorSerie([sesion("a", [{ reps: 7, peso: 15 }], "curlInclinado")], "curlInclinado")!;
  it("el RPE es el porcentaje del peso de su mejor serie: RPE 8 = 80 %", () => {
    expect(pesoSegunRpe(curl, { objetivo: 8 })).toBeCloseTo(12);
    expect(pesoSegunRpe(curl, { objetivo: 7 })).toBeCloseTo(10.5);
    expect(pesoSegunRpe(curl, { objetivo: 8.5 })).toBeCloseTo(12.75);
    expect(pesoSegunRpe(curl, { objetivo: 5.5 })).toBeCloseTo(8.25);
  });
  it("con mancuernas, la más cercana de 2.5 en 2.5", () => {
    expect(aMancuerna(pesoSegunRpe(curl, { objetivo: 8 }))).toBe(12.5);
    expect(aMancuerna(pesoSegunRpe(curl, { objetivo: 7 }))).toBe(10);
    expect(aMancuerna(pesoSegunRpe(curl, { objetivo: 8.5 }))).toBe(12.5);
    expect(aMancuerna(pesoSegunRpe(curl, { objetivo: 5.5 }))).toBe(7.5);
    expect(aMancuerna(0.4)).toBe(2.5);
  });
  it("si la mancuerna no da justo el peso, cambian las repeticiones para llegar a lo mismo", () => {
    const serie = (objetivo: number) => { const kg = pesoSegunRpe(curl, { objetivo }); const m = aMancuerna(kg); return [m, repsEquivalentes(kg, curl.reps, m)]; };
    expect(serie(7)).toEqual([10, 9]); // 10.5 kg × 7 → 10 kg × 9
    expect(serie(8)).toEqual([12.5, 6]); // 12 kg × 7 → 12.5 kg × 6
    expect(serie(8.5)).toEqual([12.5, 8]); // 12.75 kg × 7 → 12.5 kg × 8
    expect(serie(5.5)).toEqual([7.5, 11]); // 8.25 kg × 7 → 7.5 kg × 11
    // Con el peso justo, las mismas repeticiones.
    expect(repsEquivalentes(12, 7, 12)).toBe(7);
  });
});

it("redondea de medio en medio kilo", () => {
  expect(redondearKg(32.3)).toBe(32.5);
  expect(redondearKg(32.2)).toBe(32);
});
