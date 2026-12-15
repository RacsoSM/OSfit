import { beforeEach, describe, expect, it } from "vitest";
import { enlaceWhatsapp, mensajeDeError, numeroLegible, reiniciarBotWhatsapp, ventanaBotWhatsapp } from "./botWhatsapp";

describe("ventanaBotWhatsapp", () => {
  beforeEach(() => reiniciarBotWhatsapp());

  it("mientras pregunta, dice que está revisando, y explica cómo funciona", () => {
    const html = ventanaBotWhatsapp();
    expect(html).toContain("Revisando si ya ligaste tu WhatsApp");
    expect(html).toContain('id="bw-ligar"');
    expect(html).toContain("Cómo funciona");
    expect(html).toContain("Corregir");
  });
});

describe("enlaces y números", () => {
  it("abre WhatsApp con el código escrito solo si hay número del bot", () => {
    expect(enlaceWhatsapp("+52 1 669 123 4567", "048291")).toBe("https://wa.me/5216691234567?text=048291");
    expect(enlaceWhatsapp(null, "048291")).toBeNull();
    expect(enlaceWhatsapp("", "048291")).toBeNull();
  });

  it("muestra el número del bot fácil de leer", () => {
    expect(numeroLegible("5216691234567")).toBe("+52 669 123 4567");
    expect(numeroLegible("526691234567")).toBe("+52 669 123 4567");
    expect(numeroLegible("15551234567")).toBe("+15551234567");
  });

  it("explica el error", () => {
    expect(mensajeDeError({ code: "functions/unauthenticated" })).toContain("sesión venció");
    expect(mensajeDeError(new Error("x"))).toContain("Revisa tu internet");
  });
});
