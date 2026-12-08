import { describe, expect, it } from "vitest";
import { ventanaArcade } from "./arcade";
import { htmlCapaTurboShake, htmlTurboShake } from "./turboShake";

describe("turboShake UI", () => {
  it("pinta el contenedor y sus capas de inicio y fin", () => {
    const html = htmlTurboShake();
    expect(html).toContain('id="ts-pantalla"');
    expect(html).toContain('id="ts-canvas"');

    const inicio = htmlCapaTurboShake("inicio", 0, 0, 0, "nada", false);
    expect(inicio).toContain("Turbo Shake");
    expect(inicio).toContain('data-ts="jugar"');

    const fin = htmlCapaTurboShake("fin", 520, 495, 5, "error", true, 3);
    expect(fin).toContain("¡Nuevo récord!");
    expect(fin).toContain("5 scoops");
    expect(fin).toContain("Nivel 3, Terminal CRT");
    expect(fin).toContain('data-ts="reintentar-guardar"');
  });

  it("aparece en el menú del Arcade para todos los usuarios", () => {
    const html = ventanaArcade({});
    expect(html).toMatch(/ar-maquina morado" data-arcade="turboshake"/);
    expect(html).toContain("Turbo Shake");
    expect(html).toContain("¡NUEVO!");
  });
});
