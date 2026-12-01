import { describe, expect, it } from "vitest";
import { EDIFICIOS, motivoPosicion, type Edificio } from "./mapaEspacio";

describe("Acomodo de edificios", () => {
  const todos = Object.entries(EDIFICIOS).map(([id, e]) => ({ id: id as Edificio, i: e.inicio[0], j: e.inicio[1] }));
  it("cada edificio cabe donde va al principio, aunque estén todos", () => {
    for (const e of todos) expect([e.id, motivoPosicion(e.id, e.i, e.j, todos)]).toEqual([e.id, null]);
  });
  it("no se enciman, no pisan el camino ni el río, y el muelle va sobre el río", () => {
    expect(motivoPosicion("gimnasio", 2.8, 6.5, todos)).toBe("encima_de_otro");
    expect(motivoPosicion("casa", 20, 20, [])).toBe("sobre_el_camino");
    expect(motivoPosicion("casa", -5, 3, [])).toBe("sobre_el_rio");
    expect(motivoPosicion("muelle", 12, -6, [])).toBe("lejos_del_rio");
    expect(motivoPosicion("casa", 40, 0, [])).toBe("fuera_del_mapa");
    expect(motivoPosicion("casa", 12, -6, [], [{ i: 12.2, j: -6.3 }])).toBe("hay_cosas");
    expect(motivoPosicion("casa", 12, -6, [])).toBeNull();
    // La plaza puede quedar sobre el camino.
    expect(motivoPosicion("plaza", 6.2, 6.2, [])).toBeNull();
  });
});
