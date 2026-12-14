import { describe, expect, it } from "vitest";
import { tarjetaAutollenado, tarjetaDescanso } from "./tarjetaUnidadPeso";

describe("tarjetaAutollenado", () => {
  it("interruptor apagado de entrada y su explicación", () => {
    const apagado = tarjetaAutollenado(false);
    expect(apagado).toContain("Autollenar con lo de la vez pasada");
    expect(apagado).toContain('aria-checked="false"');
    expect(apagado).toContain("aparece sin series");
    expect(tarjetaAutollenado(true)).toContain("tus series de la última vez");
  });
});

describe("tarjetaDescanso", () => {
  it("interruptor apagado de entrada, sin duración fija, y avisa que se borra al terminar", () => {
    const apagado = tarjetaDescanso(false);
    expect(apagado).toContain("Cronómetro de descanso");
    expect(apagado).toContain('aria-checked="false"');
    expect(apagado).toContain("sin tiempo fijo");
    expect(tarjetaDescanso(true)).toContain("se borran");
  });
});
