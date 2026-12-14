import { Euler, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { PATAS } from "./gatoAnim";
import { clipSentado } from "./gatoClips";
import { MODELOS } from "./gatoModelos";
import { actividadesDe } from "./recorrido";
import { GESTOS_RENO, posar } from "./renoAnim";

describe("el reno de Blender", () => {
  it("tiene sus propios movimientos en la tabla de modelos", () => {
    expect(MODELOS.reno!.posar).toBe(posar);
  });

  it("toda actividad tiene su animación, sentada o de pie", () => {
    for (const pose of [...actividadesDe("perro"), "camina", "corre", "olfatea", "duerme", "reposo"].filter((p) => p !== "orilla")) {
      expect(clipSentado(pose) !== null || pose in GESTOS_RENO, pose).toBe(true);
    }
  });

  it("los números siempre salen y las patas no se salen de lo posible", () => {
    for (const pose of Object.keys(GESTOS_RENO)) for (let t = 0; t < 12; t += 0.05) {
      const p = posar(pose, t);
      for (const [canal, v] of Object.entries(p)) expect(Number.isFinite(v), `${pose} ${canal} ${t}`).toBe(true);
      for (const l of PATAS) expect(Math.abs(p[`${l}_x`]), `${pose} ${l} ${t}`).toBeLessThan(2.6);
    }
  });

  it("echado, la cabeza queda derecha: los ojos a nivel aunque el cuerpo esté de costado", () => {
    for (const pose of ["panza", "rueda"]) for (let t = 0; t < 14; t += 0.05) {
      const p = posar(pose, t);
      // La línea de los ojos, con el giro del cuello y encima la vuelta del cuerpo (como en gatoGlb.ts).
      const ojos = new Vector3(1, 0, 0).applyEuler(new Euler(p.cueX, p.cueY, p.cueZ, "ZYX")).applyAxisAngle(new Vector3(0, 0, 1), p.rodar);
      expect(Math.abs(ojos.y), `${pose} ${t}`).toBeLessThan(0.02);
    }
  });
});
