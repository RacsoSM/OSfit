import { describe, expect, it } from "vitest";
import {
  PROB_MONEDA_PARTIDA,
  PROB_VIDA_PARTIDA,
  TOPE_MONEDAS_PARTIDA_DIA,
  TOPE_VIDAS_PARTIDA_DIA,
  monedasPartidaHoy,
  registrarMonedaPartidaHoy,
  registrarPremioPartidaHoy,
  sortearMonedaPartida,
  sortearPremioPartida,
  vidasPartidaHoy,
} from "./monedaPartida";

describe("monedaPartida y vida extra", () => {
  it("sortea con 3% de probabilidad y respeta el tope de 2 monedas y 1 vida extra por día", () => {
    const mapa = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => mapa.get(k) ?? null,
        setItem: (k: string, v: string) => { mapa.set(k, v); },
      },
      configurable: true,
    });
    const hoy = new Date(2026, 11, 7, 12, 0);
    expect(PROB_MONEDA_PARTIDA).toBe(0.03);
    expect(PROB_VIDA_PARTIDA).toBe(0.03);
    expect(TOPE_MONEDAS_PARTIDA_DIA).toBe(2);
    expect(TOPE_VIDAS_PARTIDA_DIA).toBe(1);
    expect(monedasPartidaHoy(hoy)).toBe(0);
    expect(vidasPartidaHoy(hoy)).toBe(0);
    expect(sortearMonedaPartida(() => 0.02, hoy)).toBe(true);
    expect(sortearMonedaPartida(() => 0.05, hoy)).toBe(false);

    registrarMonedaPartidaHoy(hoy);
    registrarMonedaPartidaHoy(hoy);
    expect(monedasPartidaHoy(hoy)).toBe(2);
    expect(sortearMonedaPartida(() => 0.0, hoy)).toBe(false);

    // Ya agotadas las 2 monedas, puede salir vida extra (3%, máx 1/día).
    expect(sortearPremioPartida(() => 0.02, hoy)).toBe("vida");
    registrarPremioPartidaHoy("vida", hoy);
    expect(vidasPartidaHoy(hoy)).toBe(1);
    expect(sortearPremioPartida(() => 0.0, hoy)).toBeNull();

    // Al día siguiente vuelven a estar disponibles ambos.
    const manana = new Date(2026, 11, 8, 9, 0);
    expect(monedasPartidaHoy(manana)).toBe(0);
    expect(vidasPartidaHoy(manana)).toBe(0);
    expect(sortearPremioPartida(() => 0.01, manana)).toBe("moneda");
  });
});
