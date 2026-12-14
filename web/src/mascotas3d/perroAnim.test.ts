import { describe, expect, it } from "vitest";
import { posarPerro } from "./perroAnim";

/** Cuánto queda ladeada la cabeza respecto al piso: lo que rueda el cuerpo más lo que gira el cuello. */
const ladeo = (rodar: number, cueZ: number): number => Math.atan2(Math.sin(rodar + cueZ), Math.cos(rodar + cueZ));

describe("panza arriba del perro", () => {
  it("la cabeza queda derecha mientras el cuerpo está volteado", () => {
    for (const pose of ["panza", "rueda"]) for (let t = 0; t < 20; t += 0.02) {
      const p = posarPerro(pose, t);
      expect(Math.abs(ladeo(p.rodar, p.cueZ)), `${pose} ladeo ${t}`).toBeLessThan(0.12);
    }
  });
});
