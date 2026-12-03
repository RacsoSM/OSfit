import { describe, expect, it } from "vitest";
import { _ponerAdministrador, juegoFavorito, ventanaAdministrador } from "./administrador";
import type { DatosAdministrador } from "../acciones";

const juegos = [{ clave: "torreDiscos", nombre: "Torre de discos" }, { clave: "kettlebellBird", nombre: "Fit Bird" }];
const datos: DatosAdministrador = {
  juegos,
  filas: [
    { id: "a", nombre: "Ana", arcade: { veces: 2, ultima: 1_764_800_000_000 }, miRutina: { veces: 0, ultima: null }, intentos: { torreDiscos: 3, kettlebellBird: 7 } },
    { id: "b", nombre: "Beto", arcade: { veces: 5, ultima: null }, miRutina: { veces: 1, ultima: 1_764_800_000_000 }, intentos: {} },
    { id: "c", nombre: "Carla", arcade: { veces: 0, ultima: null }, miRutina: { veces: 0, ultima: null }, intentos: {} },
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
    expect(html.indexOf("Beto")).toBeLessThan(html.indexOf("Ana"));
    expect(html).toContain("Más intentos: Fit Bird (7)");
    expect(html).toContain("<strong>7</strong><small>entradas al Arcade</small>");
    expect(html.indexOf("Fit Bird</b>")).toBeLessThan(html.indexOf("Torre de discos</b>"));
    const miRutina = html.slice(html.indexOf(">Mi rutina<"));
    expect(miRutina).toContain("Beto");
    expect(miRutina).not.toContain("Ana");
    expect(html).not.toContain("Carla");
  });

  it("mientras carga y si falla", () => {
    _ponerAdministrador({ estado: "cargando" });
    expect(ventanaAdministrador()).toContain("Cargando");
    _ponerAdministrador({ estado: "error" });
    expect(ventanaAdministrador()).toContain('id="adm-actualizar"');
  });
});
