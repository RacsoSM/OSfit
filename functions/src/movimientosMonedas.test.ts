import { describe, expect, it } from "vitest";
import { TEXTOS_MOVIMIENTO, movimientoDe, movimientosDelCofre } from "./movimientosMonedas";

describe("movimientosDelCofre: un renglón por premio, los entrenamientos juntos", () => {
  it("junta los entrenamientos en uno y deja los demás premios aparte", () => {
    expect(movimientosDelCofre([
      { id: "entreno_2026-12-01", tipo: "entreno", texto: "Entrenamiento", monedas: 1, vidas: 0 },
      { id: "entreno_2026-12-02", tipo: "entreno", texto: "Entrenamiento", monedas: 1, vidas: 0 },
      { id: "sem_x", tipo: "semanaArcade", texto: "3er lugar semanal en Fit Bird", monedas: 3, vidas: 0 },
    ] as never)).toEqual([
      { monedas: 3, texto: "3er lugar semanal en Fit Bird" },
      { monedas: 2, texto: "2 entrenamientos" },
    ]);
  });

  it("un solo entrenamiento en singular, y los premios sin monedas no se anotan", () => {
    expect(movimientosDelCofre([
      { id: "entreno_2026-12-01", tipo: "entreno", texto: "Entrenamiento", monedas: 1, vidas: 0 },
      { id: "sem_y", tipo: "semanaArcade", texto: "4º lugar semanal", monedas: 0, vidas: 1 },
    ] as never)).toEqual([{ monedas: 1, texto: "1 entrenamiento" }]);
  });
});

describe("TEXTOS_MOVIMIENTO: lo que dice cada renglón", () => {
  it("a quien le intentaron robar no se le dice quién fue", () => {
    expect(TEXTOS_MOVIMIENTO.roboVictima()).toBe("Alguien intentó robarte");
  });

  it("nombra el juego del récord del Glotón y lo robado", () => {
    expect(TEXTOS_MOVIMIENTO.gloton("Fit Bird")).toBe("Glotón: récord en Fit Bird");
    expect(TEXTOS_MOVIMIENTO.roboLadron("Banner Neón")).toBe("Robo: Banner Neón");
    expect(TEXTOS_MOVIMIENTO.rescatePagado("Gilberto")).toBe("Rescate de Gilberto");
    expect(TEXTOS_MOVIMIENTO.premioPartida()).toBe("Moneda en partida");
    expect(TEXTOS_MOVIMIENTO.revivir()).toBe("Revivir en partida");
  });
});

describe("movimientoDe: el renglón del historial", () => {
  it("un movimiento de 0 no se anota", () => {
    expect(movimientoDe(0, "x")).toBeNull();
  });

  it("guarda lo que entra o sale con su texto", () => {
    expect(movimientoDe(-3, "Banner")).toEqual({ monedas: -3, texto: "Banner" });
    expect(movimientoDe(10, "1er lugar semanal")).toEqual({ monedas: 10, texto: "1er lugar semanal" });
  });

  it("redondea a monedas enteras", () => {
    expect(movimientoDe(2.7, "x")!.monedas).toBe(3);
  });

  it("un número raro no se anota", () => {
    expect(movimientoDe(Number.NaN, "x")).toBeNull();
    expect(movimientoDe(Number.POSITIVE_INFINITY, "x")).toBeNull();
  });
});
