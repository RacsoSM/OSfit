import { afterEach, describe, expect, it } from "vitest";
import { _ponerMisiones, botonMisiones, etiquetaPremio, htmlMisiones } from "./misionesArcade";

const m = (campos: Record<string, unknown>) => ({
  id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 4, meta: 8, premio: { monedas: 1, vidas: 0 }, cumplida: false, reclamada: false, ...campos,
});
const datos = {
  hoy: [
    m({ id: "cincoJuegos", texto: "Juega los 5 juegos al menos una vez", avance: 3, meta: 5, premio: { monedas: 0, vidas: 1 } }),
    m({ id: "alcanzaX", texto: "Alcanza 320 puntos en Fit Bird", avance: 1, meta: 1, cumplida: true }),
  ],
  semana: [
    m({ id: "dosRobos", texto: "Logra 2 robos exitosos", avance: 2, meta: 2, premio: { monedas: 2, vidas: 0 }, cumplida: true, reclamada: true }),
  ],
  renuevaDia: "2026-12-09T07:00:00.000Z", renuevaSemana: "2026-12-14T07:00:00.000Z", porReclamar: 1,
};

afterEach(() => _ponerMisiones(null));

describe("pantalla de Misiones", () => {
  it("hoy y la semana, con su avance y su premio", () => {
    _ponerMisiones(datos as never, new Date("2026-12-08T20:00:00.000Z"));
    const h = htmlMisiones();
    expect(h).toContain("HOY");
    expect(h).toContain("ESTA SEMANA");
    expect(h).toContain("Juega los 5 juegos al menos una vez");
    expect(h).toContain("3/5");
    expect(h).toContain('style="--avance:60%"');
    expect(h).toContain("se renuevan en 11 h");
  });

  it("cumplida: Reclamar; reclamada: en gris y sin botón", () => {
    _ponerMisiones(datos as never);
    const h = htmlMisiones();
    expect(h).toContain('data-misiones="reclamar" data-id="alcanzaX"');
    expect(h).not.toContain('data-id="dosRobos"');
    expect(h).toMatch(/ms-mision reclamada[\s\S]*?Logra 2 robos exitosos[\s\S]*?Reclamada/);
  });

  it("los premios: 1 vida extra, 1 moneda, 2 monedas", () => {
    expect(etiquetaPremio({ monedas: 0, vidas: 1 })).toBe("1 vida extra");
    expect(etiquetaPremio({ monedas: 1, vidas: 0 })).toBe("1 moneda");
    expect(etiquetaPremio({ monedas: 2, vidas: 0 })).toBe("2 monedas");
  });

  it("cerrada no pinta nada", () => {
    _ponerMisiones(null);
    expect(htmlMisiones()).toBe("");
  });
});

describe("botón de la barra", () => {
  it("dice MISIONES y lleva su puntito si hay algo por reclamar", () => {
    expect(botonMisiones(0)).toContain("<small>MISIONES</small>");
    expect(botonMisiones(0)).not.toContain("con-premio");
    expect(botonMisiones(2)).toContain("ar-misiones-boton con-premio");
  });
});
