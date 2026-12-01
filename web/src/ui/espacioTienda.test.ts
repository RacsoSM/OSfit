import { describe, expect, it } from "vitest";
import { IDS_WEB, OBJETOS } from "./espacioCatalogo";
import { MALEZA, MALEZA_RETIRADA } from "./espacioMaleza";
import { ARBOLES, ARBOLES_RETIRADOS, CASA } from "./pradera";
import { guardarCacheEspacio, leerCacheEspacio, lugarValido } from "./espacioTienda";
import type { EstadoEspacio } from "../acciones";

describe("Tienda de Mi espacio", () => {
  it("el catálogo no repite ids y cada objeto tiene su dibujo", () => {
    expect(new Set(IDS_WEB).size).toBe(IDS_WEB.length);
    for (const o of OBJETOS) expect(typeof o.dibuja).toBe("function");
  });

  it("no se puede dejar nada sobre la casa (que siempre está), el camino ni el río, ni fuera de la pradera", () => {
    expect(lugarValido("pino", (CASA[0] + CASA[1]) / 2, (CASA[2] + CASA[3]) / 2)).toBe(false);
    expect(lugarValido("pino", -5.6, 3.5)).toBe(false); // sobre el río
    expect(lugarValido("pino", 10, 10)).toBe(false); // sobre el camino (i = j)
    expect(lugarValido("pino", 40, 2)).toBe(false); // fuera del mapa
    // Sin maleza ni árboles de por medio, sí.
    const todoLimpio = { quitados: Array.from({ length: 120 }, (_, n) => n), limpios: Array.from({ length: 142 }, (_, n) => n) };
    expect(lugarValido("pino", 10, 2, todoLimpio)).toBe(true);
    // Las baldosas sí pueden ir junto al camino (para hacer senderos que salen de él).
    expect(lugarValido("baldosa", 11.4, 10.4, todoLimpio)).toBe(true);
    expect(lugarValido("pino", 11.4, 10.4, todoLimpio)).toBe(false);
    // Sobre la maleza sin limpiar, no.
    expect(lugarValido("pino", 10, 2, { quitados: todoLimpio.quitados, limpios: [] })).toBe(false);
  });

  it("los árboles de siempre y la maleza son los que el servidor sabe (120 y 142), con algunos retirados", () => {
    expect(ARBOLES.length).toBe(120);
    expect(MALEZA.length).toBe(142);
    const quedan = [...ARBOLES.filter((_, n) => !ARBOLES_RETIRADOS.has(n)), ...MALEZA.filter((_, n) => !MALEZA_RETIRADA.has(n))];
    expect(quedan.length).toBeLessThan(120 + 142);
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
