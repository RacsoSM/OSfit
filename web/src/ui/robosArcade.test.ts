import { describe, expect, it } from "vitest";
import { _ponerRobos, cuando, htmlHecho, htmlObjeto, htmlRecibido, htmlRobos, type ObjetoRobable } from "./robosArcade";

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

describe("historial de robos", () => {
  const ahora = new Date(2026, 11, 7, 18, 0);
  const hoy = new Date(2026, 11, 7, 14, 32).toISOString();

  it("cuándo fue: hoy, ayer o el día", () => {
    expect(cuando(hoy, ahora)).toBe("hoy 14:32");
    expect(cuando(new Date(2026, 11, 6, 9, 5).toISOString(), ahora)).toBe("ayer 09:05");
    expect(cuando(new Date(2026, 11, 3, 9, 5).toISOString(), ahora)).toBe("3 dic");
    expect(cuando("x", ahora)).toBe("");
  });

  it("mis robos: qué, a quién, cómo salió y lo que pagué", () => {
    const h = htmlHecho({ tipo: "banner", objeto: "banner Sakura", a: "Ana López", costo: 6, exito: true, devuelto: 0, fecha: hoy }, ahora);
    expect(h).toContain("<b>Banner Sakura</b>");
    expect(h).toContain("a Ana López · hoy 14:32");
    expect(h).toContain("ROBO");
    expect(h).toContain("-6");
    const p = htmlHecho({ tipo: "vida", objeto: "vida extra", a: "Ana", costo: 2, exito: false, devuelto: 1, fecha: hoy }, ahora);
    expect(p).toContain("ATRAPADO");
    expect(p).toContain("tu Gato negro recuperó 1");
    expect(p).toContain("-1");
  });

  it("me robaron: sin decir quién; el Doberman dice cuánto ganaste", () => {
    expect(htmlRecibido({ tipo: "mascota", objeto: "Gilberto", exito: true, ganaste: 0, fecha: hoy }, ahora)).toContain("Te robaron a Gilberto");
    const a = htmlRecibido({ tipo: "comodin", objeto: "comodín", exito: false, ganaste: 6, fecha: hoy }, ahora);
    expect(a).toContain("Intentaron robarte tu comodín");
    expect(a).toContain("A SALVO");
    expect(a).toContain("tu Doberman lo atrapó");
    expect(a).toContain("+6");
  });

  it("las sub pestañas y sus listas vacías", () => {
    _ponerRobos({ abierto: true, objetivo: null, lista: { monedas: 4, objetos: [] }, pestana: "robar", historial: null });
    const r = htmlRobos();
    expect(r).toContain("Mis robos");
    expect(r).toContain("Me robaron");
    expect(r).toMatch(/rb-tab activa"[^>]*data-pestana="robar"/);
    _ponerRobos({ pestana: "hechos", historial: { hechos: [], recibidos: [] } });
    expect(htmlRobos()).toContain("Todavía no has intentado robar nada.");
    _ponerRobos({ pestana: "recibidos" });
    expect(htmlRobos()).toContain("Nadie ha intentado robarte.");
    _ponerRobos({ abierto: false, pestana: "robar", historial: null });
  });
});
