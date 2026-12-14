import { describe, expect, it } from "vitest";
import { GESTOS_DE_PIE } from "./gatoAnim";
import { posarPug } from "./pugAnim";
import { posarPerro } from "./perroAnim";

describe("cómo se mueve el pug de pie", () => {
  it("no entierra la cara y los números siempre salen", () => {
    for (const pose of GESTOS_DE_PIE) for (let t = 0; t < 12; t += 0.05) {
      const p = posarPug(pose, t);
      expect(p.cuePy, `${pose} ${t}`).toBeGreaterThanOrEqual(-0.07);
      for (const [canal, v] of Object.entries(p)) expect(Number.isFinite(v), `${pose} ${canal} ${t}`).toBe(true);
    }
  });

  it("en lo demás se mueve como perro", () => {
    expect(posarPug("juega", 0.8).cadX).toBe(posarPerro("juega", 0.8).cadX);
  });
});
