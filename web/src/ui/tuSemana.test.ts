import { describe, expect, it } from "vitest";
import type { Asistencia } from "../datos";
import { fechasDeLaSemana, rachaCabecera, tarjetaSemana } from "./tuSemana";

const a = (fecha: string, campos: Partial<Asistencia> = {}): Asistencia => ({ fecha, asistio: true, justificada: false, ...campos });
// 2026-12-10 es jueves: la semana va del lunes 7 al domingo 13.
const HOY = "2026-12-10";

describe("fechasDeLaSemana", () => {
  it("va de lunes a domingo de la semana de hoy", () => {
    expect(fechasDeLaSemana(HOY)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
    expect(fechasDeLaSemana("2026-12-13")[0]).toBe("2026-12-07");
    expect(fechasDeLaSemana("2026-12-07")[6]).toBe("2026-12-13");
  });
});

describe("tarjetaSemana", () => {
  const asist = [a("2026-12-08"), a("2026-12-09"), a("2026-12-07", { asistio: false })];

  it("pone palomita en los días que vino, marca hoy y dice n de 5", () => {
    const html = tarjetaSemana(asist, HOY, 2, false, "2026-12");
    expect(html.match(/semana-circulo ok"/g)).toHaveLength(2);
    expect(html).toContain('semana-circulo no"');
    expect(html).toContain('semana-circulo hoy"');
    expect(html).toContain("martes 8, viniste");
    expect(html).toMatch(/<strong>2<\/strong> de 5/);
  });

  it("cerrada no trae el mes; abierta sí, con sus flechas", () => {
    const cerrada = tarjetaSemana(asist, HOY, 2, false, "2026-12");
    expect(cerrada).toContain('aria-expanded="false"');
    expect(cerrada).not.toContain("mes-anterior");
    const abierta = tarjetaSemana(asist, HOY, 2, true, "2026-11");
    expect(abierta).toContain('aria-expanded="true"');
    expect(abierta).toContain("Noviembre 2026");
  });

  it("mientras no llegan sus sesiones dice —", () => {
    expect(tarjetaSemana(asist, HOY, null, false, "2026-12")).toMatch(/<strong>—<\/strong> de 5/);
  });

  it("sin asistencias dice que falta historial y quién lo llena", () => {
    const html = tarjetaSemana([], HOY, 0, false, "2026-12");
    expect(html).toContain("Todavía no tienes asistencias");
    expect(html).toContain("tu entrenador");
    expect(tarjetaSemana(asist, HOY, 0, false, "2026-12")).not.toContain("Todavía no tienes asistencias");
  });
});

describe("rachaCabecera", () => {
  it("dice el número de días y en singular con uno", () => {
    expect(rachaCabecera([a("2026-12-08"), a("2026-12-09")], "2026-12-09")).toContain('racha-numero">2<');
    expect(rachaCabecera([a("2026-12-09")], "2026-12-09")).toContain("Racha de 1 día seguido sin faltar");
  });

  it("con 0 la llama se apaga en vez de desaparecer", () => {
    const html = rachaCabecera([], HOY);
    expect(html).toContain("apagada");
    expect(html).toContain('racha-numero">0<');
  });
});
