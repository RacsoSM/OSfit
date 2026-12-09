import { describe, expect, it } from "vitest";
import { DURACION_JETPACK, DURACION_X2, SUBIDA_JETPACK, nuevaCarrera } from "../pesaRun";
import { fuerzaPropulsores, htmlPoderes, monedaPerdidaVolando, poderesActivos, puedeColocarMoneda } from "./pesaRunPoderes";

describe("Correle pa: el marcador de poderes", () => {
  it("lista los encendidos con lo que les queda (de 1 a 0)", () => {
    const c = nuevaCarrera(() => 0.5);
    expect(poderesActivos(c)).toEqual([]);
    c.x2 = DURACION_X2 / 2; c.iman = 2;
    expect(poderesActivos(c)).toEqual([{ tipo: "x2", queda: 0.5 }, { tipo: "iman", queda: 0.2 }]);
    c.x2 = 0; c.iman = 0; c.jetpack = 4;
    expect(poderesActivos(c)).toEqual([{ tipo: "jetpack", queda: 0.5 }]);
  });

  it("la ficha dorada x2 y el imán, cada uno con su barrita; sin poderes, nada", () => {
    const h = htmlPoderes([{ tipo: "x2", queda: 0.5 }, { tipo: "iman", queda: 0.2 }]);
    expect(h).toContain('class="pr-poder pr-poder-x2"');
    expect(h).toContain(">x2<");
    expect(h).toContain('class="pr-poder pr-poder-iman"');
    expect(h).toContain('data-poder="iman"');
    expect(h).toContain("--queda:20%");
    expect(htmlPoderes([])).toBe("");
  });
});

describe("Correle pa: la moneda de la partida con los poderes", () => {
  it("no se coloca mientras vuela con el jetpack o en el arco del resorte", () => {
    const c = nuevaCarrera(() => 0.5);
    expect(puedeColocarMoneda(c)).toBe(true);
    c.jetpack = 3; expect(puedeColocarMoneda(c)).toBe(false);
    c.jetpack = 0; c.resorte = 1; expect(puedeColocarMoneda(c)).toBe(false);
  });
  it("si la pasó volando (o en el segundo de gracia) sin poder tomarla, se vuelve a colocar", () => {
    const c = nuevaCarrera(() => 0.5);
    c.z = 100; c.jetpack = 3;
    expect(monedaPerdidaVolando(c, { z: 90 })).toBe(true);
    expect(monedaPerdidaVolando(c, { z: 99 })).toBe(false);
    c.jetpack = 0; c.gracia = 0.5;
    expect(monedaPerdidaVolando(c, { z: 90 })).toBe(true);
    // Corriendo normal, si la deja pasar se pierde como siempre.
    c.gracia = 0;
    expect(monedaPerdidaVolando(c, { z: 90 })).toBe(false);
  });
});

describe("fuerzaPropulsores", () => {
  it("a todo al despegar, normal volando, fuerte al bajar frenando y nada sin jetpack", () => {
    const c = nuevaCarrera(() => 0.5);
    expect(fuerzaPropulsores(c)).toBe(0);
    c.jetpack = DURACION_JETPACK;
    const despega = fuerzaPropulsores(c);
    c.jetpack = DURACION_JETPACK - SUBIDA_JETPACK - 1;
    const vuela = fuerzaPropulsores(c);
    c.jetpack = 0; c.bajada = 0.5;
    const baja = fuerzaPropulsores(c);
    expect(despega).toBeGreaterThan(baja);
    expect(baja).toBeGreaterThan(vuela);
    expect(vuela).toBeGreaterThan(0);
  });
});
