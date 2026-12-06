import { describe, expect, it } from "vitest";
import { _ponerRobos, htmlObjeto, htmlRobos, type ObjetoRobable } from "./robosArcade";

const gato: ObjetoRobable = { victima: "ana", dueno: "Ana López", tipo: "mascota", id: "gil001", nombre: "Gilberto", raza: "siames", cantidad: 1, precio: 1, costo: 1 };
const vidas: ObjetoRobable = { victima: "ana", dueno: "Ana López", tipo: "vida", id: "", nombre: "vida extra", cantidad: 3, precio: 1, costo: 1 };

describe("Robos", () => {
  it("cada renglón dice qué es, de quién y cuánto cuesta robarlo", () => {
    const h = htmlObjeto(gato, 0);
    expect(h).toContain("<b>Gilberto</b>");
    expect(h).toContain("Siamés de Ana López");
    expect(h).toContain('src="/mascotas/siames.webp"');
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
    expect(htmlRobos()).toContain("Gilberto");
  });

  it("la ruleta del atraco: sin elegir color, un solo botón y al caer se llenan todos los gajos", () => {
    _ponerRobos({ abierto: true, lista: { monedas: 4, objetos: [gato] }, objetivo: gato, fase: "listo", angulo: 0 });
    const h = htmlRobos();
    expect(h).toContain("Robar a Gilberto, el Siamés de Ana López");
    expect(h).toContain('data-robos="intentar"');
    expect(h).not.toContain("ruleta-ficha");
    expect(h).not.toContain("prueba");
    expect(h.match(/class="rb-casilla robo"/g)).toHaveLength(4);
    expect(h.match(/class="rb-casilla atrapado"/g)).toHaveLength(4);
    expect(h).not.toContain("rb-lleno");
    _ponerRobos({ fase: "perdio", resultado: { exito: false, monedas: 3, objeto: "Siamés" } });
    const p = htmlRobos();
    expect(p).toContain("ATRAPADO</b>");
    expect(p.match(/class="rb-lleno atrapado"/g)).toHaveLength(8);
    _ponerRobos({ fase: "gano", resultado: { exito: true, monedas: 3, objeto: "Gilberto" } });
    const g = htmlRobos();
    expect(g).toContain("Gilberto ahora es tuyo.");
    expect(g).toContain("ROBO</b>");
    expect(g.match(/class="rb-lleno robo"/g)).toHaveLength(8);
    _ponerRobos({ abierto: false, objetivo: null });
  });
});
