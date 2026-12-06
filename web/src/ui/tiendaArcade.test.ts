import { describe, expect, it } from "vitest";
import { _ponerTienda, htmlLeyenda, htmlTiendaArcade, siguienteLeyenda } from "./tiendaArcade";
import { htmlLista } from "./juegoDiscos";
import { ventanaArcade } from "./arcade";
import { claseBanner } from "./bannersArcade";

describe("tienda del Arcade", () => {
  it("cerrada: solo las monedas y el cuadrito", () => {
    _ponerTienda({ monedas: 5000, banners: [], banner: null });
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain("🪙 <b>5000</b>");
    expect(html).toContain("ar-tienda-boton");
    expect(html).not.toContain("ar-tienda-cabeza");
  });

  it("abierta: comprar, usar y el que trae puesto", () => {
    _ponerTienda({ monedas: 3, banners: ["sakura", "dorado"], banner: "dorado" }, true);
    const html = htmlTiendaArcade("Oscar");
    expect(html.match(/class="ar-tienda-item/g)).toHaveLength(14);
    expect(html).toContain('data-tienda-ar="poner" data-banner="sakura"');
    expect(html).toContain('data-tienda-ar="comprar" data-banner="llamarada"');
    expect(html).toMatch(/b-dorado[\s\S]*?En uso/);
    expect(html).toContain('data-tienda-ar="poner" data-banner=""');
  });

  it("a pantalla completa, con la pestaña de Banners y sin nombres", () => {
    _ponerTienda({ monedas: 3, banners: [], banner: null }, true);
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain('class="ar-tienda"');
    expect(html).toMatch(/ar-tienda-seccion activa[\s\S]*?<small>Banners<\/small>/);
    for (const nombre of ["Campeón dorado", "Sakura", "Sin banner", "Llamarada"]) expect(html).not.toContain(nombre);
  });

  it("mascotas: cajas de perro y gato sin ver las razas; solo se ven las que ya tienes", () => {
    _ponerTienda({ monedas: 1, banners: [], banner: null, mascotas: ["pug", "negro"], mascota: "negro" }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toMatch(/ar-tienda-seccion activa[\s\S]*?<small>Mascotas<\/small>/);
    expect(html).toContain('data-tienda-ar="comprar-mascota" data-especie="perro"');
    expect(html).toContain('data-tienda-ar="comprar-mascota" data-especie="gato"');
    expect(html).toContain("Tienes 1 de 3");
    // No se escoge ni se ve la raza que no tienes.
    for (const no of ["golden", "doberman", "naranja", "siames"]) expect(html).not.toContain(`/mascotas/${no}.webp`);
    expect(html).not.toContain("Doberman");
    expect(html).toContain('src="/mascotas/pug.webp"');
    expect(html).toContain('data-tienda-ar="poner-mascota" data-mascota="pug"');
    expect(html).toMatch(/ar-mascota puesta[\s\S]*?Gato negro[\s\S]*?Te acompaña/);
    expect(html).toContain('data-tienda-ar="poner-mascota" data-mascota=""');
    expect(html).not.toContain("ar-mascota-revela");
  });

  it("al comprar se revela la que tocó; con todas las de una caja, ya no se vende", () => {
    _ponerTienda({ monedas: 5, banners: [], banner: null, mascotas: ["pug", "golden", "doberman", "siames"], mascota: null, nueva: "siames" }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toMatch(/ar-leyenda[\s\S]*?¡Te tocó <b>Siamés<\/b>![\s\S]*?Sigiloso/);
    expect(html).toContain('data-tienda-ar="leyenda-siguiente"');
    expect(html).not.toContain('data-especie="perro"');
    expect(html).toContain("¡Completo!");
    expect(html).toContain('data-especie="gato"');
    expect(html).not.toContain("Que no me acompañe");
    _ponerTienda({ monedas: 0, banners: [], banner: null }, true, "mascotas");
    expect(htmlTiendaArcade("Oscar")).toMatch(/data-especie="perro" disabled/);
    _ponerTienda(null);
  });

  it("la segunda leyenda explica la racha de 3 y dice cuánto lleva", () => {
    _ponerTienda({ monedas: 5, banners: [], banner: null, mascotas: ["pug"], mascota: null, nueva: "pug", rachaPoderes: 1 }, true, "mascotas");
    expect(htmlLeyenda()).toContain("Siesta");
    siguienteLeyenda();
    expect(htmlLeyenda()).toContain("3 asistencias seguidas");
    expect(htmlLeyenda()).toContain("Llevas 1 de 3.");
    expect(htmlLeyenda()).toContain('data-tienda-ar="leyenda-cerrar"');
    siguienteLeyenda();
    expect(htmlLeyenda()).toBe("");
    _ponerTienda(null);
  });

  it("sin monedas no deja comprar", () => {
    _ponerTienda({ monedas: 0, banners: [], banner: null }, true);
    expect(htmlTiendaArcade("Oscar")).toMatch(/data-banner="llamarada" disabled/);
  });
});

describe("banners en el marcador", () => {
  it("el renglón trae la clase de su banner; uno desconocido no", () => {
    const html = htmlLista({ tuMejor: 5, filas: [
      { puesto: 1, nombre: "Ana", puntos: 9, esTuyo: false, banner: "llamarada" },
      { puesto: 2, nombre: "Beto", puntos: 5, esTuyo: true, banner: "inventado" },
    ] }, false);
    expect(html).toContain("banner b-llamarada");
    expect(html).not.toContain("b-inventado");
    expect(claseBanner(null)).toBe("");
  });

  it("el Arcade con tienda la trae; sin ella, no", () => {
    _ponerTienda(null);
    expect(ventanaArcade({}, "Oscar")).toContain("arcade con-tienda");
    expect(ventanaArcade({}, null)).not.toContain("ar-monedas");
  });

  it("el exclusivo del administrador sale solo si la cartera lo trae", () => {
    _ponerTienda({ monedas: 0, banners: [], banner: null }, true);
    expect(htmlTiendaArcade("Oscar")).not.toContain("b-adm");
    _ponerTienda({ monedas: 0, banners: [], banner: null, exclusivos: ["admin"] }, true);
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain("ar-tienda-item exclusivo");
    expect(html).toContain('data-tienda-ar="poner" data-banner="admin"');
    expect(html).toContain('<span class="adm-sello">ADMIN</span>');
    _ponerTienda({ monedas: 0, banners: [], banner: "admin", exclusivos: ["admin"] }, true);
    expect(htmlTiendaArcade("Oscar")).toMatch(/exclusivo puesto[\s\S]*?En uso/);
  });

  it("en el marcador, el del administrador trae su sello y su calavera", () => {
    expect(claseBanner("admin")).toBe(" banner b-adm");
    const html = htmlLista({ filas: [{ puesto: 1, nombre: "Oscar", puntos: 9, esTuyo: true, banner: "admin" }] } as never, false);
    expect(html).toContain("b-adm");
    expect(html).toContain("adm-simbolo");
  });
});
