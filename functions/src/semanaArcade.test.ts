import { describe, expect, it } from "vitest";
import { armarSemana } from "./juegoDiscos";
import { cierreDe, lugares, lunesDe, premiosDeLaSemana, semanaAnterior, semanasViejas } from "./semanaArcade";

describe("semana del Arcade", () => {
  it("la semana se nombra por su lunes", () => {
    expect(lunesDe("2026-12-07")).toBe("2026-12-07");
    expect(lunesDe("2026-12-09")).toBe("2026-12-07");
    expect(lunesDe("2026-12-13")).toBe("2026-12-07");
    expect(lunesDe("2026-12-14")).toBe("2026-12-14");
    expect(lunesDe("2027-01-01")).toBe("2026-12-28");
    expect(semanaAnterior("2026-12-14")).toBe("2026-12-07");
  });

  it("cierra el lunes siguiente a las 00:00 de Mazatlán", () => {
    expect(cierreDe("2026-12-07")).toBe("2026-12-14T07:00:00.000Z");
  });

  it("borra solo las semanas que ya no se guardan", () => {
    expect(semanasViejas({ "2026-12-07": 5, "2026-11-02": 3, "2026-10-26": 2, "2026-11-30": 1 }, "2026-12-07")).toEqual(["2026-10-26"]);
  });

  it("empates: comparten lugar y el siguiente es el que sigue", () => {
    const l = lugares([{ clienteId: "a", puntos: 45 }, { clienteId: "b", puntos: 38 }, { clienteId: "c", puntos: 38 }, { clienteId: "d", puntos: 31 }, { clienteId: "e", puntos: 0 }]);
    expect(l.map((x) => [x.clienteId, x.puesto])).toEqual([["a", 1], ["b", 2], ["c", 2], ["d", 3]]);
  });

  it("premios: 10, 6, 3 monedas y una vida al 4º y 5º; empatados cobran completo", () => {
    const p = premiosDeLaSemana([
      { clienteId: "a", puntos: 50 }, { clienteId: "b", puntos: 40 }, { clienteId: "c", puntos: 40 }, { clienteId: "d", puntos: 30 },
      { clienteId: "e", puntos: 20 }, { clienteId: "f", puntos: 10 }, { clienteId: "g", puntos: 10 }, { clienteId: "h", puntos: 5 },
    ]);
    expect(p).toEqual([
      { clienteId: "a", puesto: 1, premio: { monedas: 10, vidas: 0 } },
      { clienteId: "b", puesto: 2, premio: { monedas: 6, vidas: 0 } },
      { clienteId: "c", puesto: 2, premio: { monedas: 6, vidas: 0 } },
      { clienteId: "d", puesto: 3, premio: { monedas: 3, vidas: 0 } },
      { clienteId: "e", puesto: 4, premio: { monedas: 0, vidas: 1 } },
      { clienteId: "f", puesto: 5, premio: { monedas: 0, vidas: 1 } },
      { clienteId: "g", puesto: 5, premio: { monedas: 0, vidas: 1 } },
    ]);
  });

  it("sin partidas en la semana, nadie gana", () => {
    expect(premiosDeLaSemana([{ clienteId: "a", puntos: 0 }])).toEqual([]);
  });

  it("la tabla de la semana usa solo la mejor partida de esa semana", () => {
    const t = armarSemana([
      { clienteId: "a", nombre: "Ana", mejor: 90, semanal: { "2026-12-07": 20, "2026-11-30": 90 } },
      { clienteId: "b", nombre: "Beto", mejor: 30, semanal: { "2026-12-07": 30 } },
      { clienteId: "c", nombre: "Caro", mejor: 50 },
    ], "a", "2026-12-07");
    expect(t.filas.map((f) => [f.nombre, f.puesto, f.puntos, f.esTuyo])).toEqual([["Beto", 1, 30, false], ["Ana", 2, 20, true]]);
    expect(t.tuMejor).toBe(20);
    expect(t.cierra).toBe("2026-12-14T07:00:00.000Z");
  });
});
