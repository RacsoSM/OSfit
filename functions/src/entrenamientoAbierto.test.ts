import { describe, expect, it } from "vitest";
import { finDelEntrenamiento, respaldoValido, venceEn } from "./entrenamientoAbierto";

const H = 3_600_000;
const ahora = Date.parse("2026-12-04T20:00:00Z");

describe("entrenamiento abierto respaldado", () => {
  it("acepta un respaldo razonable y rechaza lo que no cuadra", () => {
    const r = respaldoValido({ id: "abcdefgh12", fecha: "2026-12-04", iniciado: ahora - H, anotado: ahora - 10 * 60_000, envio: { origen: "guiado" } }, ahora, "2026-12-04");
    expect(r).toEqual({ id: "abcdefgh12", fecha: "2026-12-04", iniciado: ahora - H, anotado: ahora - 10 * 60_000, terminadaEn: null, origen: "guiado" });
    expect(respaldoValido({ id: "x", fecha: "2026-12-04", iniciado: ahora }, ahora, "2026-12-04")).toBeNull();
    expect(respaldoValido({ id: "abcdefgh12", fecha: "2026-12-05", iniciado: ahora }, ahora, "2026-12-04")).toBeNull();
    expect(respaldoValido({ id: "abcdefgh12", fecha: "2026-12-04" }, ahora, "2026-12-04")).toBeNull();
  });

  it("el fin: al tocar Terminar, o la última serie sin pasar de 4 horas", () => {
    const iniciado = ahora - 6 * H;
    expect(finDelEntrenamiento({ iniciado, anotado: iniciado + H, terminadaEn: null })).toBe(iniciado + H);
    expect(finDelEntrenamiento({ iniciado, anotado: iniciado + 5 * H, terminadaEn: null })).toBe(iniciado + 4 * H);
    expect(finDelEntrenamiento({ iniciado, anotado: null, terminadaEn: null })).toBe(iniciado + 4 * H);
    expect(finDelEntrenamiento({ iniciado, anotado: iniciado + H, terminadaEn: iniciado + 2 * H })).toBe(iniciado + 2 * H);
  });

  it("vence a las 4 horas, o poco después de terminar si no llegó", () => {
    expect(venceEn({ iniciado: 0, terminadaEn: null })).toBe(4 * H);
    expect(venceEn({ iniciado: 0, terminadaEn: H })).toBe(H + 20 * 60_000);
  });
});
