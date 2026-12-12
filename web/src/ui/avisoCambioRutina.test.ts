import { describe, expect, it } from "vitest";
import { avisoCambioRutina, cambioRutinaPorAvisar } from "./avisoCambioRutina";

describe("cambioRutinaPorAvisar", () => {
  it("avisa mientras la campaña esté encendida y no la haya contestado", () => {
    expect(cambioRutinaPorAvisar("2026-12", null)).toBe("2026-12");
    expect(cambioRutinaPorAvisar("2026-12", "2026-06")).toBe("2026-12");
  });
  it("no avisa si ya la contestó, si no hay campaña o viene vacía", () => {
    expect(cambioRutinaPorAvisar("2026-12", "2026-12")).toBeNull();
    expect(cambioRutinaPorAvisar(undefined, null)).toBeNull();
    expect(cambioRutinaPorAvisar("  ", null)).toBeNull();
  });
});

describe("avisoCambioRutina", () => {
  it("sin campaña no pinta nada", () => {
    expect(avisoCambioRutina(null)).toBe("");
  });
  it("trae el texto y los dos botones", () => {
    const html = avisoCambioRutina("2026-12");
    expect(html).toContain("misma estructura en tu rutina de entrenamiento");
    expect(html).toContain("Tomar test de recomendación");
    expect(html).toContain("Ignorar");
  });
});
