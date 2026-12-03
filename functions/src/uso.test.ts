import { describe, expect, it } from "vitest";
import { armarDatos, ventanaValida } from "./uso";

const ts = (ms: number) => ({ toMillis: () => ms });

describe("ventanaValida", () => {
  it("solo Arcade y Mi rutina", () => {
    expect(ventanaValida({ ventana: "arcade" })).toBe("arcade");
    expect(ventanaValida({ ventana: "miRutina" })).toBe("miRutina");
    expect(() => ventanaValida({ ventana: "ranking" })).toThrow();
    expect(() => ventanaValida(null)).toThrow();
  });
});

describe("armarDatos", () => {
  it("junta visitas e intentos por cliente, con el nombre de su perfil", () => {
    const datos = armarDatos(
      new Map([["a", "Ana"], ["b", "Beto"]]),
      [{ id: "a", data: { nombre: "Ana vieja", arcade: { veces: 3, ultima: ts(1000) } } }],
      new Map([
        ["torreDiscos", [{ id: "a", data: { partidas: 5 } }, { id: "b", data: { partidas: 2 } }]],
        ["kettlebellBird", [{ id: "a", data: { partidas: 0 } }]],
      ]),
    );
    expect(datos.juegos.map((j) => j.clave)).toEqual(["torreDiscos", "kettlebellBird", "boxJump", "pesaRun"]);
    expect(datos.filas).toEqual([
      { id: "a", nombre: "Ana", app: { veces: 0, ultima: null }, arcade: { veces: 3, ultima: 1000 }, miRutina: { veces: 0, ultima: null }, intentos: { torreDiscos: 5 }, porDia: {} },
      { id: "b", nombre: "Beto", app: { veces: 0, ultima: null }, arcade: { veces: 0, ultima: null }, miRutina: { veces: 0, ultima: null }, intentos: { torreDiscos: 2 }, porDia: {} },
    ]);
  });

  it("sin perfil usa el nombre del registro", () => {
    const datos = armarDatos(new Map(), [{ id: "x", data: { nombre: "Carla", miRutina: { veces: 1, ultima: ts(5) } } }], new Map());
    expect(datos.filas[0].nombre).toBe("Carla");
    expect(datos.filas[0].miRutina).toEqual({ veces: 1, ultima: 5 });
  });

  it("los intentos por fecha, sin lo que no es fecha ni número", () => {
    const datos = armarDatos(new Map([["a", "Ana"]]), [{ id: "a", data: { diario: { "2026-12-03": { torreDiscos: 4, pesaRun: 0 }, otra: { x: 1 } } } }], new Map());
    expect(datos.filas[0].porDia).toEqual({ "2026-12-03": { torreDiscos: 4 } });
  });

  it("las entradas a la app salen de accesosWeb", () => {
    const datos = armarDatos(new Map([["a", "Ana"]]), [], new Map(), [{ clienteId: "a", entradas: 12, ultimoAcceso: ts(9) }, { clienteId: "z", entradas: 0 }]);
    expect(datos.filas).toHaveLength(1);
    expect(datos.filas[0].app).toEqual({ veces: 12, ultima: 9 });
  });
});
