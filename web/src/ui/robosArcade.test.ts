import { describe, expect, it } from "vitest";
import { _ponerRobos, htmlObjeto, htmlRobos, type ObjetoRobable } from "./robosArcade";

const gato: ObjetoRobable = { victima: "ana", dueno: "Ana López", tipo: "mascota", id: "siames", nombre: "Siamés", cantidad: 1, precio: 1, costo: 1 };
const vidas: ObjetoRobable = { victima: "ana", dueno: "Ana López", tipo: "vida", id: "", nombre: "vida extra", cantidad: 3, precio: 1, costo: 1 };

describe("Robos", () => {
  it("cada renglón dice qué es, de quién y cuánto cuesta robarlo", () => {
    const h = htmlObjeto(gato, 0);
    expect(h).toContain("Siamés");
    expect(h).toContain("De Ana López");
    expect(h).toContain("Robar · 🪙 1");
    expect(h).toContain('data-i="0"');
    expect(htmlObjeto(vidas, 1)).toContain("De Ana López · tiene 3");
  });

  it("cerrado no pinta nada; abierto muestra la lista o que no hay nada", () => {
    _ponerRobos({ abierto: false });
    expect(htmlRobos()).toBe("");
    _ponerRobos({ abierto: true, lista: { monedas: 4, objetos: [] }, objetivo: null });
    expect(htmlRobos()).toContain("Nadie tiene nada que robar");
    _ponerRobos({ lista: { monedas: 4, objetos: [gato, vidas] } });
    expect(htmlRobos()).toContain("Siamés");
  });

  it("al intentar, la ruleta pide color y avisa cuánto se pierde", () => {
    _ponerRobos({ abierto: true, lista: { monedas: 4, objetos: [gato] }, objetivo: gato, color: null, fase: "eligiendo" });
    const h = htmlRobos();
    expect(h).toContain("Robar Siamés a Ana López");
    expect(h).toMatch(/data-robos="intentar" disabled/);
    _ponerRobos({ fase: "perdio", resultado: { exito: false, color: "negro", monedas: 3, objeto: "Siamés" } });
    expect(htmlRobos()).toContain("Te atraparon");
    _ponerRobos({ fase: "gano", resultado: { exito: true, color: "rojo", monedas: 3, objeto: "Siamés" } });
    expect(htmlRobos()).toContain("¡Te lo llevaste!");
    _ponerRobos({ abierto: false, objetivo: null });
  });
});
