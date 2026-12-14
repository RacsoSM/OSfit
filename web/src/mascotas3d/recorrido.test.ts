import { describe, expect, it } from "vitest";
import { ORILLA, camino, esquinaLibre, esquinas, otraEsquina, PROB_CORRE, PROB_JUEGA, puntosDeCarrera, rutinaAlDespertar, rutinaAlFestejar, rutinaAlTocar, zonas, type Paso } from "./recorrido";

describe("por dónde anda la mascota", () => {
  const W = 390, ABAJO = 760;
  it("va pegada a las orillas de los lados", () => {
    const z = zonas(W, 844, ABAJO);
    expect(z.izq).toBe(ORILLA);
    expect(z.der).toBe(W - ORILLA);
    expect(ORILLA).toBeLessThan(40);
    expect(z.arriba).toBeGreaterThan(0);
  });

  it("en la misma orilla va directo", () => {
    expect(camino({ x: 40, y: 300 }, { x: 60, y: 600 }, W, ABAJO)).toEqual([{ x: 60, y: 600 }]);
  });

  it("de un lado al otro baja, cruza por abajo y sube: nunca pasa por en medio arriba", () => {
    const r = camino({ x: 40, y: 300 }, { x: 350, y: 400 }, W, ABAJO);
    expect(r).toEqual([{ x: 40, y: ABAJO }, { x: 350, y: ABAJO }, { x: 350, y: 400 }]);
    let antes = { x: 40, y: 300 };
    for (const p of r) {
      // Cada tramo es vertical en una orilla, o va por la franja de abajo.
      expect(p.x === antes.x || (p.y === ABAJO && antes.y === ABAJO)).toBe(true);
      antes = p;
    }
  });

  it("desde abajo sube por la orilla de destino", () => {
    expect(camino({ x: 200, y: ABAJO }, { x: 30, y: 500 }, W, ABAJO)).toEqual([{ x: 30, y: ABAJO }, { x: 30, y: 500 }]);
    expect(camino({ x: 200, y: ABAJO }, { x: 120, y: ABAJO }, W, ABAJO)).toEqual([{ x: 120, y: ABAJO }]);
  });

  const duracion = (ps: Paso[]) => ps.reduce((t, p) => t + ("dur" in p ? p.dur : 0), 0);
  const dormido = (ps: Paso[]) => ps.reduce((t, p) => t + ("pose" in p && p.pose === "duerme" ? p.dur : 0), 0);

  it("casi siempre duerme: cada rutina termina durmiendo y el sueño pesa mucho más que lo demás", () => {
    for (let i = 0; i < 50; i++) {
      for (const r of [rutinaAlDespertar(), rutinaAlTocar(), rutinaAlFestejar()]) {
        expect(r[r.length - 1]).toMatchObject({ pose: "duerme" });
        expect(dormido(r) / duracion(r)).toBeGreaterThan(0.75);
      }
    }
  });

  it("al tocarla se pone contenta y se va a otra esquina", () => {
    expect(rutinaAlTocar().slice(0, 2)).toEqual([{ pose: "caricia", dur: 2 }, { ir: "otraEsquina" }]);
    const esq = esquinas(W, 844, ABAJO);
    expect(esq).toHaveLength(4);
    for (let i = 0; i < 20; i++) expect(otraEsquina(esq[0]!, esq)).not.toBe(esq[0]);
  });

  it("al despertar sola alterna: no repite la misma cosa dos veces seguidas", () => {
    let k = 0;
    const azar = () => [0.99, 0.1, 0.1, 0.6, 0.6, 0.3][k++ % 6]!;
    const r = rutinaAlDespertar(azar);
    for (let i = 1; i < r.length; i++) expect(JSON.stringify(r[i])).not.toBe(JSON.stringify(r[i - 1]));
    expect(r).toContainEqual({ ir: "otraEsquina" });
  });
});

describe("animaciones raras", () => {
  it("jugar y correr ocurren de vez en cuando, no siempre", () => {
    let juega = 0, corre = 0;
    const N = 4000;
    // Un azar con semilla fija (mulberry32), para contar las veces sin depender de la suerte.
    let sem = 12345;
    const azar = () => { sem = (sem + 0x6d2b79f5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < N; i++) {
      const r = rutinaAlDespertar(azar);
      if (r.some((p) => "pose" in p && p.pose === "juega")) juega++;
      if (r.some((p) => "ir" in p && p.ir === "corre")) corre++;
    }
    expect(juega / N).toBeGreaterThan(PROB_JUEGA * 0.6);
    expect(juega / N).toBeLessThan(PROB_JUEGA * 1.5);
    expect(corre / N).toBeGreaterThan(PROB_CORRE * 0.6);
    expect(corre / N).toBeLessThan(PROB_CORRE * 1.5);
  });
  it("con la suerte en contra no juega ni corre", () => {
    // Las primeras tiradas varían (para no repetir cosas); la de "algo raro" sale alta.
    let k = 0;
    const r = rutinaAlDespertar(() => [0.99, 0.1, 0.1, 0.6, 0.6, 0.3, 0.99, 0.99, 0.99][k++ % 9]!);
    expect(r.some((p) => ("pose" in p && p.pose === "juega") || ("ir" in p && p.ir === "corre"))).toBe(false);
  });
  it("al correr pasa por tres esquinas distintas seguidas", () => {
    for (const azar of [() => 0, () => 0.99, Math.random]) {
      const p = puntosDeCarrera(390, 844, 760, azar);
      expect(p).toHaveLength(3);
      expect(p[0]).not.toEqual(p[1]);
      expect(p[1]).not.toEqual(p[2]);
    }
  });
});

describe("varias mascotas a la vez", () => {
  const esq = [{ x: 34, y: 700 }, { x: 356, y: 700 }, { x: 34, y: 170 }, { x: 356, y: 170 }];
  it("no va a la esquina que ya apartó otra", () => {
    for (let i = 0; i < 20; i++) {
      const d = esquinaLibre({ x: 34, y: 700 }, esq, [{ x: 356, y: 700 }, { x: 34, y: 170 }], () => i / 20);
      expect(d).toEqual({ x: 356, y: 170 });
    }
  });
  it("si todas están apartadas, va a cualquier otra", () => {
    const d = esquinaLibre({ x: 34, y: 700 }, esq, esq.slice(1), () => 0);
    expect(d).not.toEqual({ x: 34, y: 700 });
  });
});
