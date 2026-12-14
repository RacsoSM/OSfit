import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { FASES_PASO, GESTOS_DE_PIE, ORDEN_CUELLO, PATAS, mezclar, posar, quieta } from "./gatoAnim";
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

  it("panza arriba o rodando, la cabeza se queda derecha", () => {
    for (const pose of ["panza", "rueda"]) for (let t = 1; t < 12; t += 0.1) {
      const p = posar(pose, t);
      const cuerpo = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, p.rodar));
      const cuello = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.cueX, p.cueY, p.cueZ, ORDEN_CUELLO));
      const arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(cuerpo.multiply(cuello));
      expect(arriba.y, `${pose} ${t}`).toBeGreaterThan(0.99);
    }
  });

  it("al cambiar de actividad no deshace las vueltas", () => {
    const a = { ...quieta(), giroY: Math.PI * 6 + 0.2 };
    expect(mezclar(a, quieta(), 0).giroY).toBeCloseTo(0.2);
  });
});
