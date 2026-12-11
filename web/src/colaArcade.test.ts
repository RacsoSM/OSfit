import { describe, expect, it, vi } from "vitest";
import {
  enviarColaArcade, enviarOGuardar, estaEnCola, leerColaArcade, rechazoDefinitivoArcade, almacenColaArcade, MAX_PENDIENTES,
  type AlmacenArcade, type Pendiente, type Tarea,
} from "./colaArcade";

const partida = (n: number): Tarea => ({ tipo: "partida", juego: "discos", envio: { puntos: n, apilados: n, duracionMs: 1000 } });
const de = (clienteId: string, tarea: Tarea): Pendiente => ({ clienteId, tarea });
function enMemoria(inicial: Pendiente[] = []): AlmacenArcade {
  let cola = inicial;
  return { leer: () => cola, guardar: (c) => { cola = c; } };
}
const sinRed = () => Object.assign(new Error("red"), { code: "functions/internal" });

describe("leerColaArcade", () => {
  it("vacía si no hay nada o está dañada", () => {
    expect(leerColaArcade(null)).toEqual([]);
    expect(leerColaArcade("{roto")).toEqual([]);
  });
  it("descarta lo que no tiene forma de pendiente", () => {
    const texto = JSON.stringify([de("c1", partida(3)), { clienteId: "c1", tarea: { tipo: "otra" } }, de("c1", { tipo: "jefe", jefe: "manzana", nivel: 5 }), 7]);
    expect(leerColaArcade(texto)).toHaveLength(2);
  });
});

describe("almacenColaArcade", () => {
  it("guarda como máximo los más nuevos", () => {
    const datos = new Map<string, string>();
    const almacen = almacenColaArcade({ getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k) } as unknown as Storage);
    almacen.guardar(Array.from({ length: MAX_PENDIENTES + 5 }, (_, i) => de("c1", partida(i + 1))));
    const leida = almacen.leer();
    expect(leida).toHaveLength(MAX_PENDIENTES);
    expect((leida[leida.length - 1]!.tarea as { envio: { puntos: number } }).envio.puntos).toBe(MAX_PENDIENTES + 5);
  });
});

describe("enviarOGuardar", () => {
  it("sin red guarda y avisa al juego", async () => {
    const almacen = enMemoria();
    const enviar = vi.fn();
    const error = await enviarOGuardar(almacen, "c1", partida(4), enviar, () => true).catch((e) => e);
    expect(estaEnCola(error)).toBe(true);
    expect(enviar).not.toHaveBeenCalled();
    expect(almacen.leer()).toEqual([de("c1", partida(4))]);
  });
  it("con red manda y no guarda", async () => {
    const almacen = enMemoria();
    expect(await enviarOGuardar(almacen, "c1", partida(4), async () => "ok", () => false)).toBe("ok");
    expect(almacen.leer()).toEqual([]);
  });
  it("si falla por la red, guarda", async () => {
    const almacen = enMemoria();
    const error = await enviarOGuardar(almacen, "c1", partida(4), async () => { throw sinRed(); }, () => false).catch((e) => e);
    expect(estaEnCola(error)).toBe(true);
    expect(almacen.leer()).toHaveLength(1);
  });
  it("si el servidor la rechaza, no guarda y deja pasar el error", async () => {
    const almacen = enMemoria();
    const rechazo = Object.assign(new Error("x"), { code: "functions/invalid-argument" });
    await expect(enviarOGuardar(almacen, "c1", partida(4), async () => { throw rechazo; }, () => false)).rejects.toBe(rechazo);
    expect(almacen.leer()).toEqual([]);
  });
  it("si ya hay algo esperando, se pone detrás para respetar el orden", async () => {
    const almacen = enMemoria([de("c1", partida(2))]);
    const enviar = vi.fn();
    await enviarOGuardar(almacen, "c1", partida(5), enviar, () => false).catch(() => {});
    expect(enviar).not.toHaveBeenCalled();
    expect(almacen.leer()).toHaveLength(2);
  });
  it("lo pendiente de otra clienta no frena a esta", async () => {
    const almacen = enMemoria([de("c2", partida(2))]);
    expect(await enviarOGuardar(almacen, "c1", partida(5), async () => "ok", () => false)).toBe("ok");
  });
});

describe("enviarColaArcade", () => {
  it("manda en orden, solo lo de esta clienta, y vacía la cola", async () => {
    const almacen = enMemoria([de("c1", partida(1)), de("c2", partida(9)), de("c1", { tipo: "jefe", jefe: "manzana", nivel: 5 })]);
    const vistos: Tarea[] = [];
    const quedan = await enviarColaArcade(almacen, "c1", async (t) => { vistos.push(t); });
    expect(quedan).toBe(0);
    expect(vistos.map((t) => t.tipo)).toEqual(["partida", "jefe"]);
    expect(almacen.leer()).toEqual([de("c2", partida(9))]);
  });
  it("se detiene en el primero que falla por la red", async () => {
    const almacen = enMemoria([de("c1", partida(1)), de("c1", partida(2))]);
    const enviar = vi.fn().mockRejectedValue(sinRed());
    expect(await enviarColaArcade(almacen, "c1", enviar)).toBe(2);
    expect(enviar).toHaveBeenCalledTimes(1);
  });
  it("quita el que el servidor rechaza para siempre y sigue con el resto", async () => {
    const almacen = enMemoria([de("c1", partida(1)), de("c1", partida(2))]);
    const rechazo = Object.assign(new Error("x"), { code: "functions/invalid-argument" });
    const enviar = vi.fn().mockRejectedValueOnce(rechazo).mockResolvedValue(undefined);
    expect(await enviarColaArcade(almacen, "c1", enviar)).toBe(0);
    expect(enviar).toHaveBeenCalledTimes(2);
  });
  it("no pierde lo que llega a la cola mientras se manda", async () => {
    const almacen = enMemoria([de("c1", partida(1))]);
    await enviarColaArcade(almacen, "c1", async () => { almacen.guardar([...almacen.leer(), de("c2", partida(8))]); });
    expect(almacen.leer()).toEqual([de("c2", partida(8))]);
  });
});

describe("rechazoDefinitivoArcade", () => {
  it("solo invalid-argument y permission-denied", () => {
    expect(rechazoDefinitivoArcade({ code: "functions/invalid-argument" })).toBe(true);
    expect(rechazoDefinitivoArcade({ code: "functions/internal" })).toBe(false);
    expect(rechazoDefinitivoArcade(null)).toBe(false);
  });
});
