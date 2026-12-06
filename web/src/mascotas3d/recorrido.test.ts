import { describe, expect, it } from "vitest";
import { ORILLA, camino, zonas } from "./recorrido";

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
});
