import { describe, expect, it } from "vitest";
import { htmlCapaHitIt, htmlCofreAbierto, htmlCofresPorAbrir, textoPremioJefe } from "./hitIt";

describe("Hit It: la pantalla", () => {
  it("la portada invita a jugar y dice dónde se sigue", () => {
    const sin = htmlCapaHitIt("inicio", 1, 0, 0, "nada");
    expect(sin).toContain("Hit It");
    expect(sin).toContain("Empiezas en el nivel 1");
    expect(sin).toContain("suma un punto");
    expect(sin).toContain('data-hi="jugar"');
    const con = htmlCapaHitIt("inicio", 1, 0, 120, "nada");
    expect(con).toContain("Tu mejor marca: 120 cuchillos");
    expect(con).toContain("Cada intento empieza en el nivel 1");
  });
  it("jugando y al pasar de nivel no hay capa; el choque deja intentar otra vez", () => {
    expect(htmlCapaHitIt("jugando", 3, 20, 0, "nada")).toBe("");
    expect(htmlCapaHitIt("superado", 3, 20, 0, "nada")).toBe("");
    const c = htmlCapaHitIt("choque", 3, 20, 50, "nada");
    expect(c).toContain("Chocaron");
    expect(c).toContain("Intentar otra vez");
    expect(c).not.toContain("reintentar-guardar");
    expect(c).toContain("20");
    expect(c).toContain("hasta el nivel 3");
    expect(c).toContain("Tu mejor marca: 50 cuchillos");
    expect(c).not.toContain("Nueva mejor marca");
    expect(htmlCapaHitIt("choque", 3, 60, 50, "nada")).toContain("Nueva mejor marca");
  });
  it("si no se pudo guardar, ofrece reintentar", () => {
    expect(htmlCapaHitIt("choque", 3, 20, 0, "error")).toContain('data-hi="reintentar-guardar"');
  });
  it("la pausa deja reanudar o salir", () => {
    const p = htmlCapaHitIt("pausa", 3, 20, 0, "nada");
    expect(p).toContain('data-hi="seguir"');
    expect(p).toContain('data-hi="salir"');
  });
});

describe("el premio del jefe", () => {
  it("dice lo que dio, en español", () => {
    expect(textoPremioJefe({ jefes: [1], monedas: 0, vidas: 1, comodines: 0, banners: 0 })).toBe("Premio en tu cofre: 1 vida extra");
    expect(textoPremioJefe({ jefes: [2], monedas: 1, vidas: 0, comodines: 0, banners: 0 })).toBe("Premio en tu cofre: 1 moneda");
    expect(textoPremioJefe({ jefes: [10], monedas: 10, vidas: 0, comodines: 0, banners: 0 })).toBe("Premio en tu cofre: 10 monedas");
    expect(textoPremioJefe({ jefes: [7], monedas: 0, vidas: 0, comodines: 1, banners: 0 })).toBe("Premio en tu cofre: 1 comodín");
    expect(textoPremioJefe({ jefes: [5], monedas: 0, vidas: 0, comodines: 0, banners: 1 })).toBe("Premio en tu cofre: un banner");
    expect(textoPremioJefe({ jefes: [], monedas: 0, vidas: 0, comodines: 0, banners: 0 })).toBe("");
  });
});

describe("los cofres de jefe al perder", () => {
  it("la pantalla de choque ofrece abrir los cofres que ganó", () => {
    expect(htmlCapaHitIt("choque", 6, 30, 20, "nada", "", 0)).not.toContain("abrir-cofre");
    const uno = htmlCapaHitIt("choque", 6, 30, 20, "nada", "", 1);
    expect(uno).toContain("Ganaste un cofre de jefe");
    expect(uno).toContain('data-hi="abrir-cofre"');
    expect(htmlCapaHitIt("choque", 6, 30, 20, "nada", "", 2)).toContain("Ganaste 2 cofres de jefe");
    expect(htmlCofresPorAbrir(1, true)).toContain("disabled");
    expect(htmlCofresPorAbrir(1, false, true)).toContain("No se pudo abrir");
  });
  it("al abrirlo muestra cada premio y el total", () => {
    const html = htmlCofreAbierto([
      { id: "hitit_jefe_1", tipo: "jefe", texto: "Jefe 1 de Hit It", monedas: 0, vidas: 1 },
      { id: "hitit_jefe_5", tipo: "jefe", texto: "Jefe 5 de Hit It", monedas: 0, vidas: 0, banners: 1, bannersDados: ["pixel"] },
    ]);
    expect(html).toContain("Cofre abierto");
    expect(html).toContain("Jefe 1 de Hit It");
    expect(html).toContain("+1 vida");
    expect(html).toContain("+1 banner nuevo");
    expect(html).toContain('data-hi="cofre-listo"');
  });
});
