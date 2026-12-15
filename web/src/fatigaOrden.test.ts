import { describe, expect, it } from "vitest";
import type { Sesion } from "./datos";
import { factorAprendido, factorPorOrden, fatigaMusculo, parecido, TOPE_FATIGA } from "./fatigaOrden";

const PECHO = { pecho: 1, triceps: 0.5 };
const TRICEPS = { triceps: 1 };
const DORSAL = { dorsal: 1, biceps: 0.5 };
const BANCO: Record<string, Record<string, number>> = { press: PECHO, inclinado: PECHO, fondos: TRICEPS, remo: DORSAL };
const musculosDe = (id: string) => BANCO[id];
const serie = (peso: number, reps = 10) => ({ peso, reps });
const ej = (id: string, peso: number) => ({ ejercicioId: id, nombre: id, series: [serie(peso), serie(peso), serie(peso)] });
function sesion(id: string, ejercicios: Sesion["ejercicios"]): Sesion { return { id, fecha: "2026-12-01", origen: "manual", ejercicios }; }

describe("parecido", () => {
  it("principal con principal 1, con apoyo 0.5, sin relación 0", () => {
    expect(parecido(PECHO, PECHO)).toBe(1);
    expect(parecido(PECHO, TRICEPS)).toBe(0.5);
    expect(parecido(PECHO, DORSAL)).toBe(0);
  });
});

describe("B: fatiga del mismo músculo", () => {
  it("3 series de pecho y 3 de tríceps antes del press: 2 % por serie de pecho y 1 % por la de tríceps", () => {
    const f = fatigaMusculo([{ musculos: PECHO, series: 3 }, { musculos: TRICEPS, series: 3 }], PECHO);
    expect(f).toBeCloseTo(0.06 + 0.03);
  });
  it("otro músculo antes no lo cansa", () => {
    expect(fatigaMusculo([{ musculos: DORSAL, series: 4 }], PECHO)).toBe(0);
  });
  it("tiene tope", () => {
    expect(fatigaMusculo([{ musculos: PECHO, series: 5 }, { musculos: PECHO, series: 5 }], PECHO)).toBe(TOPE_FATIGA);
  });
});

describe("C: lo que aprendió de ella", () => {
  // Press descansada: 40 kg; tras 2 ejercicios de pecho (12 %... 6 series): 36 kg.
  const descansadas = ["a", "b", "c"].map((i) => sesion(i, [ej("press", 40)]));
  const cansadas = ["d", "e", "f"].map((i) => sesion(i, [ej("inclinado", 30), ej("fondos", 20), ej("press", 36)]));
  const todas = [...cansadas, ...descansadas];
  it("con 3 sesiones de cada caso usa su propia diferencia", () => {
    // Hoy: inclinado + fondos antes => 6 % + 3 % = 9 %, como en las cansadas.
    expect(factorAprendido(todas, "press", 0.09, musculosDe)).toBeCloseTo(0.9);
  });
  it("con menos de 3 sesiones de un caso no aprende todavía", () => {
    expect(factorAprendido([...cansadas.slice(0, 2), ...descansadas], "press", 0.09, musculosDe)).toBeNull();
    expect(factorAprendido(cansadas, "press", 0.09, musculosDe)).toBeNull();
  });
  it("nunca sube y no baja de 0.8", () => {
    const peor = ["d", "e", "f"].map((i) => sesion(i, [ej("inclinado", 30), ej("fondos", 20), ej("press", 10)]));
    expect(factorAprendido([...peor, ...descansadas], "press", 0.09, musculosDe)).toBe(0.8);
    const mejor = ["d", "e", "f"].map((i) => sesion(i, [ej("inclinado", 30), ej("fondos", 20), ej("press", 50)]));
    expect(factorAprendido([...mejor, ...descansadas], "press", 0.09, musculosDe)).toBe(1);
  });
});

describe("factorPorOrden", () => {
  const previos = [{ musculos: PECHO, series: 3 }, { musculos: TRICEPS, series: 3 }];
  it("primero en la rutina o sin músculo parecido antes: 1", () => {
    expect(factorPorOrden([], "press", [], PECHO, musculosDe)).toBe(1);
    expect(factorPorOrden([], "press", [{ musculos: DORSAL, series: 4 }], PECHO, musculosDe)).toBe(1);
  });
  it("con poco historial usa B: 1 menos la fatiga", () => {
    expect(factorPorOrden([], "press", previos, PECHO, musculosDe)).toBeCloseTo(0.91);
  });
  it("con historial suficiente usa lo aprendido", () => {
    const hist = [
      ...["d", "e", "f"].map((i) => sesion(i, [ej("inclinado", 30), ej("fondos", 20), ej("press", 38)])),
      ...["a", "b", "c"].map((i) => sesion(i, [ej("press", 40)])),
    ];
    expect(factorPorOrden(hist, "press", previos, PECHO, musculosDe)).toBeCloseTo(0.95);
  });
});
