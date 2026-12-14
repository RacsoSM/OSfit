import { describe, expect, it } from "vitest";
import { GESTOS_DE_PIE } from "./gatoAnim";
import { posarGolden } from "./goldenAnim";
import { posarPerro } from "./perroAnim";

describe("cómo se mueve el golden de pie", () => {
  it("las orejas caídas nunca se meten en la cabeza y los números siempre salen", () => {
    for (const pose of GESTOS_DE_PIE) for (let t = 0; t < 12; t += 0.05) {
      const p = posarGolden(pose, t);
      expect(p.orejas, `${pose} ${t}`).toBeLessThanOrEqual(0);
      for (const [canal, v] of Object.entries(p)) expect(Number.isFinite(v), `${pose} ${canal} ${t}`).toBe(true);
    }
  });

  it("en lo demás se mueve como perro", () => {
    const perro = posarPerro("juega", 0.8), golden = posarGolden("juega", 0.8);
    expect(golden.cadX).toBe(perro.cadX);
    expect(golden.colaY).toBeCloseTo(perro.colaY * 1.2);
  });
});
