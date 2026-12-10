import { describe, expect, it } from "vitest";
import { etapaDe, htmlBoxJump, htmlCapaBoxJump, nivelDePlataforma } from "./boxJump";
import { ventanaArcade } from "./arcade";

describe("Box Jump: la ventana", () => {
  it("toda la pestaña es el juego, con su marcador", () => {
    const html = htmlBoxJump();
    expect(html).toContain('id="bj-pantalla"');
    expect(html).toContain(">Marcador<");
  });
  it("al caer: metros, nivel alcanzado (de la Tierra a la galaxia), Reintentar y Ver marcador", () => {
    const fin = htmlCapaBoxJump("fin", 87, "nada", true, 3);
    expect(fin).toContain("¡Nuevo récord!");
    expect(fin).toContain("87 m");
    expect(fin).toContain("Nivel 3, Estratósfera");
    expect(fin).toMatch(/data-bj="jugar">Reintentar</);
    expect(fin).toMatch(/data-bj="marcador">Ver marcador</);
    expect(htmlCapaBoxJump("fin", 5, "error", false)).toContain('data-bj="reintentar-guardar"');
    expect(htmlCapaBoxJump("inicio", 0, "nada", false)).toContain("Jumper");
  });
  it("al caer pasando los 400 m dice Nivel 9, Nebulosa", () => {
    expect(htmlCapaBoxJump("fin", 412, "nada", false, 9)).toContain("Nivel 9, Nebulosa");
  });
  it("la Nebulosa: el cielo cambia en los últimos 14 m antes de 400 y las plataformas desde 400 m", () => {
    // La cámara va 60 unidades por debajo de la altura que decide el cielo.
    expect(etapaDe(3500 - 60)).toBe(7);
    expect(etapaDe(3860 - 60)).toBe(7);
    expect(etapaDe(3930 - 60)).toBeCloseTo(7.5, 5);
    expect(etapaDe(4000 - 60)).toBe(8);
    expect(etapaDe(9000)).toBe(8);
    expect(etapaDe(100)).toBe(0);
    expect(nivelDePlataforma(3999)).toBe(7);
    expect(nivelDePlataforma(4000)).toBe(8);
    expect(nivelDePlataforma(3300)).toBe(7);
    expect(nivelDePlataforma(1300)).toBe(3);
  });
  it("está en el Arcade, del más nuevo al más viejo (Jumper, Fit Bird, Torre) y como nuevo", () => {
    const html = ventanaArcade({});
    const torre = html.indexOf('data-arcade="juego"'), bird = html.indexOf('data-arcade="kettlebell"'), jumper = html.indexOf('data-arcade="boxjump"');
    expect(torre).toBeGreaterThan(-1);
    expect(jumper).toBeLessThan(bird);
    expect(bird).toBeLessThan(torre);
    expect(html).toMatch(/ar-maquina lima" data-arcade="boxjump"/);
  });
});
