import { describe, expect, it } from "vitest";
import { FASES_PASO, GESTOS_DE_PIE, PATAS, mezclar, posar, quieta } from "./gatoAnim";
import { clipSentado } from "./gatoClips";
import { actividadesDe } from "./recorrido";

describe("cómo se mueve el gato de pie", () => {
  it("toda actividad de gato o de perro tiene su animación, sentada o de pie", () => {
    const todas = [...actividadesDe("gato"), ...actividadesDe("perro"), "camina", "corre", "olfatea", "duerme", "reposo"];
    for (const pose of todas.filter((p) => p !== "orilla")) {
      expect(clipSentado(pose) !== null || GESTOS_DE_PIE.includes(pose), pose).toBe(true);
    }
  });

  it("los números siempre salen y las patas no se salen de lo posible", () => {
    for (const pose of GESTOS_DE_PIE) for (let t = 0; t < 12; t += 0.05) {
      const p = posar(pose, t);
      for (const [canal, v] of Object.entries(p)) expect(Number.isFinite(v), `${pose} ${canal} ${t}`).toBe(true);
      for (const l of PATAS) expect(Math.abs(p[`${l}_x`]), `${pose} ${l} ${t}`).toBeLessThan(2.6);
    }
  });

  it("camina en cuatro tiempos, con tres patas en el piso casi siempre", () => {
    expect(new Set(Object.values(FASES_PASO)).size).toBe(4);
    for (let t = 0; t < 3; t += 0.01) {
      const p = posar("camina", t);
      expect(PATAS.filter((l) => p[`${l}_py`] > 0.001).length).toBeLessThanOrEqual(2);
    }
  });

  it("al cambiar de actividad no deshace las vueltas", () => {
    const a = { ...quieta(), giroY: Math.PI * 6 + 0.2 };
    expect(mezclar(a, quieta(), 0).giroY).toBeCloseTo(0.2);
  });
});
