import { describe, expect, it } from "vitest";
import { ventanaConfirmar } from "./confirmar";

describe("confirmar", () => {
  it("usa el estilo de los pop-ups de la app y escapa el texto", () => {
    const html = ventanaConfirmar("¿Borrar <b>todo</b>?", { aceptar: "Eliminar", peligro: true });
    expect(html).toContain("logro-velo");
    expect(html).toContain("logro-aviso");
    expect(html).toContain("&lt;b&gt;");
    expect(html).toContain('class="boton peligro"');
    expect(html).toContain("Eliminar");
  });

  it("sin peligro, el botón de aceptar es el normal", () => {
    const html = ventanaConfirmar("¿Seguro?");
    expect(html).toContain('class="boton" data-confirmar="si"');
    expect(html).toContain("Aceptar");
    expect(html).toContain("Cancelar");
  });
});
