import { describe, expect, it } from "vitest";
import type { Asistencia } from "../datos";
import { mesDelCalendario, moverMes } from "./calendario";

function asistencia(campos: Partial<Asistencia> = {}): Asistencia {
  return {
    fecha: "2026-09-08",
    asistio: true,
    justificada: false,
    duracionMinutos: 45,
    ...campos,
  };
}

describe("mesDelCalendario", () => {
  it("pinta la rejilla del mes con sus flechas aunque no haya asistencias", () => {
    const html = mesDelCalendario([], "2026-09", "2026-09-13");
    expect(html).toContain("Septiembre 2026");
    expect(html).toContain('id="mes-anterior"');
  });

  it("marca los días que vino y no deja avanzar más allá del mes actual", () => {
    const html = mesDelCalendario([asistencia()], "2026-09", "2026-09-13");
    expect(html).toContain('<span class="ok">8</span>');
    expect(html).toMatch(/id="mes-siguiente"[^>]*disabled/);
  });
});

describe("moverMes", () => {
  it("retrocede de enero al diciembre del año anterior", () => {
    expect(moverMes("2026-01", -1)).toBe("2025-12");
  });

  it("avanza de diciembre a enero del año siguiente", () => {
    expect(moverMes("2026-12", 1)).toBe("2027-01");
  });
});
