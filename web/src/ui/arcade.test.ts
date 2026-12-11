import { afterEach, describe, expect, it, vi } from "vitest";
import { hiScore, hiSemana, ventanaArcade } from "./arcade";
import type { TablaDiscos } from "./juegoDiscos";

const tabla = (filas: [number, string, number, boolean?][], tuMejor = 0): TablaDiscos =>
  ({ filas: filas.map(([puesto, nombre, puntos, esTuyo]) => ({ puesto, nombre, puntos, esTuyo: !!esTuyo })), tuMejor });

describe("Arcade", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("el HI-SCORE es el campeón (primer nombre e inicial) y su puntuación; empates como +n", () => {
    expect(hiScore(tabla([[1, "Jessica Morales Ibarra", 47], [2, "Said", 28]]))).toEqual({ quien: ["👑 Jessica Morales Ib"], puntos: "47" });
    expect(hiScore(tabla([[1, "Jose  Juan", 36]])).quien).toEqual(["👑 Jose Juan"]);
    expect(hiScore(tabla([]))).toEqual({ quien: ["¡Sé el primer campeón!"], puntos: "" });
    expect(hiScore(null).quien).toEqual(["Cargando…"]);
  });

  it("los juegos salen del más nuevo al más viejo", () => {
    const orden = [...ventanaArcade().matchAll(/data-arcade="(\w+)"/g)].map((m) => m[1]);
    expect(orden).toEqual(["turboshake", "pesarun", "boxjump", "kettlebell", "juego"]);
  });
  it("Hit It, en pruebas, solo sale para quien es administrador", () => {
    expect(ventanaArcade({}, null, false)).not.toContain('data-arcade="hitit"');
    const orden = [...ventanaArcade({}, null, true).matchAll(/data-arcade="(\w+)"/g)].map((m) => m[1]);
    expect(orden).toEqual(["hitit", "turboshake", "pesarun", "boxjump", "kettlebell", "juego"]);
  });

  it("con empate en el primer lugar salen los dos campeones, cada uno hasta 18 letras", () => {
    expect(hiScore(tabla([[1, "Said", 31], [1, "Ana Soto", 31], [3, "Bogue", 20]]))).toEqual({ quien: ["👑 Said", "👑 Ana Soto"], puntos: "31" });
    expect(hiScore(tabla([[1, "Jessica Morales Ibarra", 47], [1, "Brianda Torres Quintero", 47]])).quien)
      .toEqual(["👑 Jessica Morales Ib", "👑 Brianda Torres Qui"]);
    // Más de dos empatados: los dos primeros, y el segundo dice cuántos más.
    expect(hiScore(tabla([[1, "Said", 31], [1, "Ana", 31], [1, "Bogue", 31], [1, "Luz", 31]])).quien).toEqual(["👑 Said", "👑 Ana +2"]);
    const html = ventanaArcade({ "osfit:torre-tabla": tabla([[1, "Said", 31], [1, "Ana Soto", 31]]) });
    expect(html).toContain("<span>👑 Said</span><span>👑 Ana Soto</span>");
  });

  it("una maquinita por juego que abre su ventana, con su campeón y tu récord", () => {
    const html = ventanaArcade({
      "osfit:torre-tabla": tabla([[1, "Jessica Morales Ibarra", 47], [3, "Said", 28, true]], 28),
      "osfit:kettlebell-tabla": tabla([]),
    });
    expect(html).toContain('data-arcade="juego"');
    expect(html).toContain('data-arcade="kettlebell"');
    expect(html).toContain("Fit Bird");
    expect(html).toContain("👑 Jessica Morales Ib");
    expect(html).toContain("Tu récord 28 · #3");
    expect(html).toContain("¡Sé el primer campeón!");
    expect(html).toContain(">ARCADE<");
    expect(html).toContain(">CAMPEÓN<");
    expect(html).not.toContain("HI-SCORE");
  });

  it("escapa los nombres", () => {
    const html = ventanaArcade({ "osfit:torre-tabla": tabla([[1, "<b>Hack</b> X", 9]]), "osfit:kettlebell-tabla": null });
    expect(html).not.toContain("<b>Hack");
    expect(html).toContain("&lt;b&gt;Hack");
  });

  it("el campeón de la semana sale debajo del de siempre, con corona azul", () => {
    const semana = (filas: [number, string, number][]) =>
      ({ ...tabla([[1, "Jessica Morales Ibarra", 47]]), semana: { semana: "2026-12-07", cierra: "2026-12-14T07:00:00Z", tuMejor: 0, filas: tabla(filas).filas } });
    expect(hiSemana(tabla([[1, "Said", 3]]))).toBeNull();
    expect(hiSemana(semana([]))).toEqual({ quien: ["Nadie esta semana"], puntos: "" });
    expect(hiSemana(semana([[1, "Said", 12], [1, "Ana", 12], [1, "Luz", 12]]))).toEqual({ quien: ["Said", "Ana +1"], puntos: "12" });
    const html = ventanaArcade({ "osfit:torre-tabla": semana([[1, "Bogue <x>", 20], [2, "Said", 9]]) });
    const hist = html.indexOf("👑 Jessica"), sem = html.indexOf("ar-semana");
    expect(hist).toBeGreaterThan(0);
    expect(sem).toBeGreaterThan(hist);
    expect(html).toContain("ar-corona-azul");
    expect(html).toContain("Bogue &lt;x&gt;");
    expect(html).toContain("<b>20</b>");
  });
});
