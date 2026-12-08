import { afterEach, describe, expect, it, vi } from "vitest";
import { MS_AVISO_MISION, _avisosEnPantalla, avisarMisiones, textoAviso } from "./avisoMisiones";

const ocho = { id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 4, meta: 8, cumplida: false };

afterEach(() => { vi.useRealTimers(); });

describe("textoAviso", () => {
  it("en curso: la misión y su avance", () => {
    expect(textoAviso(ocho)).toBe("Juega 8 partidas en cualquier juego · 4/8");
  });

  it("cumplida: lo dice y a dónde ir a reclamarla", () => {
    expect(textoAviso({ ...ocho, avance: 8, cumplida: true })).toBe("¡Misión cumplida! Juega 8 partidas en cualquier juego · Reclámala en Misiones");
  });
});

describe("avisarMisiones: uno tras otro, unos 3 segundos cada uno", () => {
  it("dura 3 s", () => {
    expect(MS_AVISO_MISION).toBe(3000);
  });

  it("dos avances salen en orden, sin encimarse", () => {
    vi.useFakeTimers();
    const vistos: string[] = [];
    avisarMisiones([ocho, { ...ocho, id: "unRobo", texto: "Intenta un robo", avance: 1, meta: 1, cumplida: true }], (t) => vistos.push(t));
    expect(vistos).toEqual(["Juega 8 partidas en cualquier juego · 4/8"]);
    expect(_avisosEnPantalla()).toBe(1);
    vi.advanceTimersByTime(MS_AVISO_MISION);
    expect(vistos).toHaveLength(2);
    expect(vistos[1]).toContain("¡Misión cumplida! Intenta un robo");
    vi.advanceTimersByTime(MS_AVISO_MISION);
    expect(_avisosEnPantalla()).toBe(0);
  });

  it("sin avances no hace nada", () => {
    const vistos: string[] = [];
    avisarMisiones([], (t) => vistos.push(t));
    avisarMisiones(undefined, (t) => vistos.push(t));
    expect(vistos).toEqual([]);
  });
});
