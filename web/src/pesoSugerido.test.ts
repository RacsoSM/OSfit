import { describe, expect, it } from "vitest";
import type { Sesion } from "./datos";
import { marcaRecord, metaRecord, tocaRecord, serieExagerada, REPS_TOPE, escalonesDe, mejorSerie, pesoSegunRpe, recomendacion, redondearKg } from "./pesoSugerido";
import { aKg, deKg } from "./barras";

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

describe("lo que le toca con el RPE de la semana: un peso y un rango de repeticiones", () => {
  const SEMANAS = { base: { objetivo: 7 }, carga: { objetivo: 8 }, fuerza: { objetivo: 8.5 }, descarga: { objetivo: 5.5 } };
  // Los casos del entrenador (2026-12-02): curl inclinado con mancuernas (mejor 15 kg × 7) y
  // extensión de tríceps con cuerda en la polea (mejor 59 kg × 6, 1RM de unos 70 kg).
  const curl = mejorSerie([sesion("a", [{ reps: 7, peso: 15 }], "curlInclinado")], "curlInclinado")!;
  const triceps = mejorSerie([sesion("a", [{ reps: 6, peso: 59 }], "extension-triceps-cuerda")], "extension-triceps-cuerda")!;
  const barras = { cerca: (kg: number) => aKg(Math.max(1, deKg(kg, "barras")), "barras"), arriba: (kg: number) => aKg(deKg(kg, "barras") + 1, "barras"), abajo: (kg: number) => (deKg(kg, "barras") > 1 ? aKg(deKg(kg, "barras") - 1, "barras") : null) };
  it("el peso de partida es el RPE como porcentaje de la mejor serie: RPE 8 = 80 %", () => {
    expect(pesoSegunRpe(curl, SEMANAS.carga)).toBeCloseTo(12);
    expect(pesoSegunRpe(triceps, SEMANAS.carga)).toBeCloseTo(47.2);
  });
  it("curl con mancuernas de 2.5 en 2.5", () => {
    const r = (s: { objetivo: number }) => recomendacion(curl, s, escalonesDe(2.5));
    expect(r(SEMANAS.carga)).toEqual({ kg: 12.5, repsMin: 9, repsMax: 12 });
    expect(r(SEMANAS.base)).toEqual({ kg: 12.5, repsMin: 8, repsMax: 11 });
    expect(r(SEMANAS.fuerza)).toEqual({ kg: 12.5, repsMin: 9, repsMax: 12 });
    expect(r(SEMANAS.descarga)).toEqual({ kg: 12.5, repsMin: 6, repsMax: 9 });
  });
  it("tríceps en barras de la polea: 11 barras × 7 a 10 a RPE 8", () => {
    const r = recomendacion(triceps, SEMANAS.carga, barras);
    expect(deKg(r.kg, "barras")).toBe(11);
    expect([r.repsMin, r.repsMax]).toEqual([7, 10]);
  });
  it("nunca menos de 3 repeticiones: con un peso en el piso que sale en 1, sugiere 3 a 4", () => {
    const chica = mejorSerie([sesion("a", [{ reps: 1, peso: 3 }], "elevacion")], "elevacion")!;
    const unEscalon = { cerca: (kg: number) => Math.max(3, kg), arriba: (kg: number) => kg + 1, abajo: () => null };
    const r = recomendacion(chica, SEMANAS.carga, unEscalon);
    expect(r.repsMin).toBeGreaterThanOrEqual(3);
    expect(r).toMatchObject({ repsMin: 3, repsMax: 4 });
  });
  it("nunca más de 12 repeticiones y el rango abarca 3", () => {
    for (const s of Object.values(SEMANAS)) for (const m of [curl, triceps]) {
      const r = recomendacion(m, s, escalonesDe(2.5));
      expect(r.repsMax).toBeLessThanOrEqual(REPS_TOPE);
      expect(r.repsMax - r.repsMin).toBe(3);
    }
  });
});

it("redondea de medio en medio kilo", () => {
  expect(redondearKg(32.3)).toBe(32.5);
  expect(redondearKg(32.2)).toBe(32);
});

describe("serie exagerada (más de 20 % sobre su máximo)", () => {
  const cuatro = [10, 11, 12, 13].map((d) => sesion(`s${d}`, [{ reps: 6, peso: 59 }], "extension-triceps-cuerda", `2026-11-${d}`));
  it("con más de 3 entrenamientos, avisa si su 1RM pasa en más de 20 % al mejor", () => {
    // Mejor: 59 × 6 = 70.8; el 20 % de más es 84.96.
    expect(serieExagerada(cuatro, "extension-triceps-cuerda", 90, 6)).toBe(true);
    expect(serieExagerada(cuatro, "extension-triceps-cuerda", 70, 6)).toBe(false);
    expect(serieExagerada(cuatro, "extension-triceps-cuerda", 59, 20)).toBe(true);
  });
  it("con 3 entrenamientos o menos, o sin historial del ejercicio, no avisa", () => {
    expect(serieExagerada(cuatro.slice(0, 3), "extension-triceps-cuerda", 200, 6)).toBe(false);
    expect(serieExagerada(cuatro, "sentadilla", 200, 6)).toBe(false);
  });
});

describe("intento de récord en la semana de fuerza", () => {
  const esc = escalonesDe(2.5);
  const unoRmTope = (kg: number, r: number) => (r <= 1 ? kg : kg * (1 + Math.min(r, 12) / 30));

  it("con el peso de su mejor serie, una repetición más; y sí es récord", () => {
    const marca = marcaRecord([sesion("a", [{ reps: 10, peso: 40 }, { reps: 8, peso: 40 }])], "sentadilla")!;
    expect(marca).toMatchObject({ peso: 40, reps: 10 });
    const r = metaRecord(marca, esc);
    expect(r).toEqual({ kg: 40, reps: 11 });
    expect(unoRmTope(r.kg, r.reps)).toBeGreaterThan(marca.valor + 0.01);
  });

  it("si su mejor ya era de 12 reps o más, un escalón arriba con las reps justas", () => {
    const marca = marcaRecord([sesion("a", [{ reps: 14, peso: 40 }])], "sentadilla")!;
    const r = metaRecord(marca, esc);
    expect(r.kg).toBe(42.5);
    expect(r.reps).toBeLessThanOrEqual(REPS_TOPE);
    expect(unoRmTope(r.kg, r.reps)).toBeGreaterThan(marca.valor + 0.01);
    // Una menos ya no alcanza: son las justas.
    expect(unoRmTope(r.kg, r.reps - 1)).toBeLessThanOrEqual(marca.valor + 0.01);
  });

  it("nunca menos de 3 reps: baja el peso y sube las reps", () => {
    // 100 kg × 1 rep (1RM 100): superarlo con 3 reps pide más de 90.9 kg, o sea 92.5 en escalones de 2.5.
    const marca = marcaRecord([sesion("a", [{ reps: 1, peso: 100 }])], "sentadilla")!;
    const r = metaRecord(marca, esc);
    expect(r).toEqual({ kg: 92.5, reps: 3 });
    expect(unoRmTope(r.kg, r.reps)).toBeGreaterThan(marca.valor + 0.01);
    // Un escalón menos ya no lo supera.
    expect(unoRmTope(r.kg - 2.5, r.reps)).toBeLessThanOrEqual(marca.valor + 0.01);
  });

  it("en barras: el siguiente escalón de la pila", () => {
    const pila = { cerca: (kg: number) => Math.max(5, Math.round(kg / 5) * 5), arriba: (kg: number) => kg + 5, abajo: () => null };
    const r = metaRecord({ peso: 50, valor: unoRmTope(50, 12) }, pila);
    expect(r.kg).toBe(55);
    expect(unoRmTope(r.kg, r.reps)).toBeGreaterThan(unoRmTope(50, 12));
  });

  it("solo en la semana de fuerza, con 3 veces antes y la primera vez de la semana", () => {
    const tres = [sesion("1", [{ reps: 10, peso: 40 }], "sentadilla", "2026-11-20"), sesion("2", [{ reps: 10, peso: 40 }], "sentadilla", "2026-11-25"), sesion("3", [{ reps: 10, peso: 40 }], "sentadilla", "2026-12-03")];
    const lunes = "2026-12-07", hoy = "2026-12-09";
    expect(tocaRecord(tres, "sentadilla", { fase: "fuerza" }, lunes, hoy)).toBe(true);
    expect(tocaRecord(tres, "sentadilla", { fase: "carga" }, lunes, hoy)).toBe(false);
    expect(tocaRecord(tres.slice(1), "sentadilla", { fase: "fuerza" }, lunes, hoy)).toBe(false);
    // Ya lo hizo el lunes: el miércoles ya no.
    expect(tocaRecord([...tres, sesion("4", [{ reps: 10, peso: 40 }], "sentadilla", "2026-12-07")], "sentadilla", { fase: "fuerza" }, lunes, hoy)).toBe(false);
    expect(tocaRecord(tres, "press", { fase: "fuerza" }, lunes, hoy)).toBe(false);
  });
});
