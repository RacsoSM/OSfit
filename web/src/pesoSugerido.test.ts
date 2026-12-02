import { describe, expect, it } from "vitest";
import type { Sesion } from "./datos";
import { conMancuerna, mejorSerie, pesoParaRpe, redondearKg } from "./pesoSugerido";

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
  it("a RPE 8 ya no sugiere su propio récord", () => {
    expect(pesoParaRpe(curl.unoRm, curl.reps, { objetivo: 8 })).toBeLessThan(15);
    expect(redondearKg(pesoParaRpe(curl.unoRm, curl.reps, { objetivo: 8 }))).toBe(14);
  });
  it("con mancuernas de 2.5 en 2.5: una que exista y las repeticiones que tocan", () => {
    expect(conMancuerna(curl, { objetivo: 8 })).toEqual({ kg: 15, reps: 5 });
    expect(conMancuerna(curl, { objetivo: 5.5 })).toEqual({ kg: 12.5, reps: 9 });
    for (const objetivo of [7, 8, 8.5, 5.5]) expect(conMancuerna(curl, { objetivo })!.kg % 2.5).toBe(0);
  });
  it("más ligero en la descarga que en la de fuerza", () => {
    expect(pesoParaRpe(curl.unoRm, 7, { objetivo: 5.5 })).toBeLessThan(pesoParaRpe(curl.unoRm, 7, { objetivo: 8.5 }));
  });
});

it("redondea de medio en medio kilo", () => {
  expect(redondearKg(32.3)).toBe(32.5);
  expect(redondearKg(32.2)).toBe(32);
});
