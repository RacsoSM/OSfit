import { describe, expect, it } from "vitest";
import { faltaPara, semanaConPartida, tuLugarSemana, type TablaSemana } from "./semanaArcade";
import { conPartida, htmlLista, type TablaDiscos } from "./ui/juegoDiscos";

const semana: TablaSemana = {
  semana: "2026-12-07", cierra: "2026-12-14T07:00:00.000Z", tuMejor: 38,
  filas: [
    { puesto: 1, nombre: "Ana", puntos: 45, esTuyo: false },
    { puesto: 2, nombre: "Oscar", puntos: 38, esTuyo: true },
    { puesto: 2, nombre: "Luis", puntos: 38, esTuyo: false },
    { puesto: 3, nombre: "Carla", puntos: 31, esTuyo: false },
    { puesto: 4, nombre: "Said", puntos: 27, esTuyo: false },
    { puesto: 5, nombre: "Mónica", puntos: 19, esTuyo: false },
    { puesto: 6, nombre: "Pedro", puntos: 12, esTuyo: false },
  ],
};

describe("tabla semanal del Arcade", () => {
  it("cuánto falta para el cierre", () => {
    const cierra = "2026-12-14T07:00:00.000Z", t = Date.parse(cierra);
    expect(faltaPara(cierra, t - (4 * 24 + 11) * 3_600_000 - 5 * 60_000)).toBe("4d 11h");
    expect(faltaPara(cierra, t - 5 * 3_600_000 - 20 * 60_000)).toBe("5h 20m");
    expect(faltaPara(cierra, t - 12 * 60_000)).toBe("12m");
    expect(faltaPara(cierra, t + 1)).toBe("unos minutos");
  });

  it("su lugar: con empate y lo que va ganando", () => {
    expect(tuLugarSemana(semana)).toBe("Esta semana vas en el lugar #2 (empate). Vas por 6 monedas.");
    expect(tuLugarSemana({ ...semana, filas: semana.filas.filter((f) => !f.esTuyo) })).toBe("Juega esta semana para entrar al marcador.");
  });

  it("con la partida recién jugada sube antes de que conteste el servidor", () => {
    const s = semanaConPartida(semana, 50, "Oscar");
    expect(s.filas.map((f) => [f.nombre, f.puesto])).toEqual([["Oscar", 1], ["Ana", 2], ["Luis", 3], ["Carla", 4], ["Said", 5], ["Mónica", 6], ["Pedro", 7]]);
    expect(semanaConPartida(semana, 10, "Oscar")).toBe(semana);
  });

  it("conPartida pone al día la semana aunque no sea récord de siempre", () => {
    const t: TablaDiscos = { filas: [{ puesto: 1, nombre: "Oscar", puntos: 90, esTuyo: true }], tuMejor: 90, semana };
    const r = conPartida(t, 50, "Oscar");
    expect(r.record).toBe(false);
    expect(r.tabla.semana?.tuMejor).toBe(50);
  });

  it("el marcador trae las pestañas, el reloj, los premios y las dos listas", () => {
    const t: TablaDiscos = { filas: [{ puesto: 1, nombre: "Oscar", puntos: 90, esTuyo: true }], tuMejor: 90, semana };
    const html = htmlLista(t, false, Date.parse(semana.cierra) - 3_600_000);
    expect(html).toContain('data-marcador="semana"');
    expect(html).toContain('data-marcador="records"');
    expect(html).toContain("Cierra en <b>1h 0m</b>");
    expect(html).toMatch(/class="sem i0[^"]*podio p1[\s\S]*Ana[\s\S]*sem-premio"><i class="sem-moneda"[^>]*><\/i>10/);
    expect(html).toMatch(/Said[\s\S]*sem-premio vida/);
    expect(html).not.toMatch(/Pedro<\/span>[\s\S]{0,80}sem-premio/);
    expect(html).toMatch(/class="rec i0/);
  });

  it("sin partidas esta semana lo invita a jugar", () => {
    const html = htmlLista({ filas: [], tuMejor: 0, semana: { ...semana, filas: [], tuMejor: 0 } }, false);
    expect(html).toContain("Nadie ha jugado esta semana");
  });
});
