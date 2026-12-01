import { describe, expect, it } from "vitest";
import { IDS_WEB, OBJETOS } from "./espacioCatalogo";
import { MALEZA, MALEZA_RETIRADA } from "./espacioMaleza";
import { ARBOLES, ARBOLES_RETIRADOS, CASA, GIMNASIO, LUGARES_CAJAS, MANSION, MUELLE, SPA, ZOOLOGICO } from "./pradera";
import { guardarCacheEspacio, leerCacheEspacio, lugarValido } from "./espacioTienda";
import type { EstadoEspacio } from "../acciones";

describe("Tienda de Mi espacio", () => {
  it("el catálogo no repite ids y cada objeto tiene su dibujo", () => {
    expect(new Set(IDS_WEB).size).toBe(IDS_WEB.length);
    for (const o of OBJETOS) expect(typeof o.dibuja).toBe("function");
  });

  it("no se puede dejar nada sobre la casa, el gimnasio ni el camino, ni fuera de la pradera", () => {
    expect(lugarValido("pino", (CASA[0] + CASA[1]) / 2, (CASA[2] + CASA[3]) / 2)).toBe(false);
    expect(lugarValido("pino", (GIMNASIO[0] + GIMNASIO[1]) / 2, (GIMNASIO[2] + GIMNASIO[3]) / 2)).toBe(false);
    expect(lugarValido("pino", 10, 10)).toBe(false); // sobre el camino (i = j)
    expect(lugarValido("pino", 30, 2)).toBe(false);
    // Sin maleza ni árboles de por medio, sí.
    const todoLimpio = { quitados: Array.from({ length: 120 }, (_, n) => n), limpios: Array.from({ length: 90 }, (_, n) => n) };
    expect(lugarValido("pino", 10, 2, todoLimpio)).toBe(true);
    // Tampoco sobre ninguno de los 4 lugares secundarios.
    for (const b of [MANSION, ZOOLOGICO, MUELLE, SPA]) {
      expect(lugarValido("pino", (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, todoLimpio)).toBe(false);
    }
    // Sobre la maleza sin limpiar, no.
    expect(lugarValido("pino", 10, 2, { quitados: todoLimpio.quitados, limpios: [] })).toBe(false);
  });

  it("los árboles de siempre y la maleza son los que el servidor sabe (120 y 142) y los que quedan no caen sobre edificios ni lugares", () => {
    expect(ARBOLES.length).toBe(120);
    expect(MALEZA.length).toBe(142);
    const quedan = [...ARBOLES.filter((_, n) => !ARBOLES_RETIRADOS.has(n)), ...MALEZA.filter((_, n) => !MALEZA_RETIRADA.has(n))];
    expect(quedan.length).toBeLessThan(120 + 142);
    for (const [i, j] of quedan) {
      for (const [i0, i1, j0, j1] of LUGARES_CAJAS) {
        expect(i >= i0 && i <= i1 && j >= j0 && j <= j1).toBe(false);
      }
    }
  });

  it("recuerda el estado guardado en caché junto con el desfase de reloj", () => {
    const datos = new Map<string, string>();
    const st = {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => { datos.set(k, v); },
    } as unknown as Storage;
    const estado = {
      saldo: 42, infinitas: false, inventario: {}, colocados: [{ item: "pino", i: 10, j: 2 }],
      suelo: null, ambiente: null, mascotas: [], precios: {}, quitados: [0, 3], limpios: [1],
      precioArbol: 1, precioMaleza: 2, obras: [], esperas: [], nombres: {}, ahora: 10_500,
    } as EstadoEspacio;
    guardarCacheEspacio(estado, st, 10_000);
    const leido = leerCacheEspacio(st);
    expect(leido?.estado.quitados).toEqual([0, 3]);
    expect(leido?.estado.limpios).toEqual([1]);
    expect(leido?.desfase).toBe(500);
  });
});
