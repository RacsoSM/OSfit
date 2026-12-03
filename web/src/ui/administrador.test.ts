import { describe, expect, it } from "vitest";
import { _ponerAdministrador, intentosPorFecha, juegoFavorito, ventanaAdministrador } from "./administrador";
import type { DatosAdministrador } from "../acciones";

const juegos = [{ clave: "torreDiscos", nombre: "Torre de discos" }, { clave: "kettlebellBird", nombre: "Fit Bird" }];
const datos: DatosAdministrador = {
  juegos,
  filas: [
    { id: "a", nombre: "Ana", app: { veces: 20, ultima: null }, arcade: { veces: 2, ultima: 1_764_800_000_000 }, miRutina: { veces: 0, ultima: null }, intentos: { torreDiscos: 3, kettlebellBird: 7 }, porDia: { "2026-12-02": { torreDiscos: 3 }, "2026-12-03": { kettlebellBird: 7 } } },
    { id: "b", nombre: "Beto", app: { veces: 4, ultima: null }, arcade: { veces: 5, ultima: null }, miRutina: { veces: 1, ultima: 1_764_800_000_000 }, intentos: {}, porDia: {} },
    { id: "c", nombre: "Carla", app: { veces: 0, ultima: null }, arcade: { veces: 0, ultima: null }, miRutina: { veces: 0, ultima: null }, intentos: {}, porDia: {} },
  ],
};

describe("ventanaAdministrador", () => {
  it("el juego con más intentos de cada quien", () => {
    expect(juegoFavorito(datos.filas[0], juegos)).toEqual({ nombre: "Fit Bird", intentos: 7 });
    expect(juegoFavorito(datos.filas[1], juegos)).toBeNull();
  });

  it("Arcade ordenado por entradas, juegos por intentos y quién entró a Mi rutina", () => {
    _ponerAdministrador({ estado: "listo", datos });
    const html = ventanaAdministrador();
    const arcade = html.slice(html.indexOf(">Arcade por persona<"), html.indexOf(">Intentos por juego<"));
    expect(arcade.indexOf("Beto")).toBeLessThan(arcade.indexOf("Ana"));
    expect(html).toContain("Más intentos: Fit Bird (7)");
    expect(html).toContain("<strong>7</strong><small>entradas al Arcade</small>");
    expect(html.indexOf("Fit Bird</b>")).toBeLessThan(html.indexOf("Torre de discos</b>"));
    const miRutina = html.slice(html.indexOf(">Mi rutina<"));
    expect(miRutina).toContain("Beto");
    expect(miRutina).not.toContain("Ana");
    expect(html.slice(html.indexOf(">Arcade por persona<"))).not.toContain("Carla");
  });

  it("por fecha, del día más reciente al más viejo", () => {
    const dias = intentosPorFecha(datos);
    expect(dias.map((d) => d.fecha)).toEqual(["2026-12-03", "2026-12-02"]);
    expect(dias[0]).toEqual({ fecha: "2026-12-03", total: 7, personas: [{ nombre: "Ana", total: 7, juegos: [{ nombre: "Fit Bird", intentos: 7 }] }] });
    _ponerAdministrador({ estado: "listo", datos });
    expect(ventanaAdministrador()).toContain("Fit Bird 7");
  });

  it("entradas a la app, de quien más entra a quien menos", () => {
    _ponerAdministrador({ estado: "listo", datos });
    const html = ventanaAdministrador();
    expect(html).toContain("<strong>24</strong><small>entradas a la app</small>");
    const seccion = html.slice(html.indexOf(">Entradas a la app<"), html.indexOf(">Arcade por persona<"));
    expect(seccion.indexOf("Ana")).toBeLessThan(seccion.indexOf("Beto"));
    expect(seccion).not.toContain("Carla");
  });

  it("mientras carga y si falla", () => {
    _ponerAdministrador({ estado: "cargando" });
    expect(ventanaAdministrador()).toContain("Cargando");
    _ponerAdministrador({ estado: "error" });
    expect(ventanaAdministrador()).toContain('id="adm-actualizar"');
  });
});
