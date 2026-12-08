import { afterEach, describe, expect, it, vi } from "vitest";
import { MS_AVISO_MISION, _avisosEnPantalla, avisarMisiones, htmlAviso, textoAviso } from "./avisoMisiones";

const ocho = { id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 5, meta: 8, cumplida: false };

afterEach(() => { vi.useRealTimers(); });

describe("textoAviso (para lectores de pantalla)", () => {
  it("en curso: la misión y su avance", () => {
    expect(textoAviso(ocho)).toBe("Juega 8 partidas en cualquier juego · 5/8");
  });

  it("cumplida: lo dice y a dónde ir a reclamarla", () => {
    expect(textoAviso({ ...ocho, avance: 8, cumplida: true })).toBe("¡Misión cumplida! Juega 8 partidas en cualquier juego · Reclámala en Misiones");
  });
});

describe("htmlAviso: una barra al lado del 5/8 que se va llenando", () => {
  it("la barra va de donde estabas (4/8) a donde llegaste (5/8)", () => {
    const h = htmlAviso(ocho);
    expect(h).toContain('class="av-barra"');
    expect(h).toContain("--de:50%");
    expect(h).toContain("--a:62.5%");
    expect(h).toContain("<b>5/8</b>");
    expect(h).toContain("Juega 8 partidas en cualquier juego");
  });

  it("cumplida: la barra se llena y dice dónde reclamarla", () => {
    const h = htmlAviso({ ...ocho, avance: 8, cumplida: true });
    expect(h).toContain("--a:100%");
    expect(h).toContain("¡Misión cumplida!");
    expect(h).toContain("Reclámala en Misiones");
  });

  it("escapa el texto que manda el servidor", () => {
    expect(htmlAviso({ ...ocho, texto: "<b>x</b>" })).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

describe("avisarMisiones: uno tras otro, unos 3 segundos cada uno", () => {
  it("dura 3 s", () => {
    expect(MS_AVISO_MISION).toBe(3000);
  });

  it("dos avances salen en orden, sin encimarse", () => {
    vi.useFakeTimers();
    const vistos: string[] = [];
    avisarMisiones([ocho, { ...ocho, id: "unRobo", texto: "Intenta un robo", avance: 1, meta: 1, cumplida: true }], (a) => vistos.push(textoAviso(a)));
    expect(vistos).toEqual(["Juega 8 partidas en cualquier juego · 5/8"]);
    expect(_avisosEnPantalla()).toBe(1);
    vi.advanceTimersByTime(MS_AVISO_MISION);
    expect(vistos).toHaveLength(2);
    expect(vistos[1]).toContain("¡Misión cumplida! Intenta un robo");
    vi.advanceTimersByTime(MS_AVISO_MISION);
    expect(_avisosEnPantalla()).toBe(0);
  });

  it("sin avances no hace nada", () => {
    const vistos: string[] = [];
    avisarMisiones([], (a) => vistos.push(textoAviso(a)));
    avisarMisiones(undefined, (a) => vistos.push(textoAviso(a)));
    expect(vistos).toEqual([]);
  });
});
