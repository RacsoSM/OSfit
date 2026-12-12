import { describe, expect, it } from "vitest";
const pug = [{ id: "p1", raza: "pug", nombre: "Gilberto" }];
const golden = [{ id: "g1", raza: "golden", nombre: "Rex" }];
import { PODERES, estadoPoder, poderActivo, siestaDisponible, siguienteGratis } from "./poderesMascota";
import { htmlSeguir } from "./ui/vidasJuego";
import { perdida } from "./ui/robosArcade";

describe("poderes de las mascotas en la página", () => {
  it("hay un poder por raza", () => {
    expect(Object.keys(PODERES).sort()).toEqual(["doberman", "golden", "naranja", "negro", "pug", "reno", "siames"]);
  });
  it("activo solo con mascota y racha de 3", () => {
    expect(poderActivo({ mascota: "p1", rachaPoderes: 3 })).toBe(true);
    expect(poderActivo({ mascota: "p1", rachaPoderes: 2 })).toBe(false);
    expect(poderActivo({ mascota: null, rachaPoderes: 9 })).toBe(false);
  });
  it("el estado dice cuánto lleva", () => {
    expect(estadoPoder({ rachaPoderes: 4 })).toBe("Poder activo, racha de 4");
    expect(estadoPoder({ rachaPoderes: 1 })).toBe("Poder apagado: necesitas racha de 3, llevas 1");
  });
  it("Golden: la siguiente gratis con 5 compras", () => {
    expect(siguienteGratis({ mascotas: golden, mascota: "g1", rachaPoderes: 3, comprasGolden: 5 })).toBe(true);
    expect(siguienteGratis({ mascotas: golden, mascota: "g1", rachaPoderes: 3, comprasGolden: 4 })).toBe(false);
    expect(siguienteGratis({ mascotas: golden, mascota: "g1", rachaPoderes: 2, comprasGolden: 5 })).toBe(false);
  });
  it("Pug: la Siesta de hoy", () => {
    expect(siestaDisponible({ mascotas: pug, mascota: "p1", rachaPoderes: 3, siestaUsada: null, hoy: "2026-12-07" })).toBe(true);
    expect(siestaDisponible({ mascotas: pug, mascota: "p1", rachaPoderes: 3, siestaUsada: "2026-12-07", hoy: "2026-12-07" })).toBe(false);
  });
  it("el botón de la Siesta va antes que las vidas", () => {
    const h = htmlSeguir({ bolsa: { vidas: 2, monedas: 5, siesta: true }, usadas: 0, ocupado: false, error: "" }, "jd");
    expect(h).toContain("Revivir gratis (Siesta)");
    expect(h).toContain('data-jd="usar-vida"');
  });
  it("ATRAPADO con el Gato negro dice lo recuperado", () => {
    expect(perdida(5, 2)).toBe("Perdiste 3 monedas: tu Gato negro recuperó 2 monedas.");
    expect(perdida(1, 0)).toBe("Perdiste 1 moneda.");
  });
});
