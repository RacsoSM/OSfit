import { describe, expect, it } from "vitest";
import { crearRespaldo, respaldoDeEnvio, type Respaldo } from "./respaldoEntrenamiento";

function almacen() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
}
const copia = (id: string, n = 0): Respaldo => ({ id, fecha: "2026-12-04", iniciado: 1000 + n, envio: null });
const tic = () => new Promise((r) => setTimeout(r, 0));

describe("respaldo del entrenamiento abierto", () => {
  it("la primera copia va al momento; las siguientes esperan y va solo la última", async () => {
    const a = almacen();
    const enviados: Respaldo[] = [];
    let pendiente: (() => void) | null = null;
    const r = crearRespaldo({ clienteId: "c1", almacen: a, enviar: async (x) => { enviados.push(x); }, puede: () => true, esperar: (f) => { pendiente = f; } });
    r.anotar(copia("entrenoAAA1"));
    await tic();
    expect(enviados).toHaveLength(1);
    r.anotar(copia("entrenoAAA1", 1));
    r.anotar(copia("entrenoAAA1", 2));
    expect(enviados).toHaveLength(1);
    pendiente!();
    await tic();
    expect(enviados.map((x) => "iniciado" in x && x.iniciado)).toEqual([1000, 1002]);
    expect(a.m.size).toBe(0);
  });

  it("sin señal se queda guardada y se manda después", async () => {
    const a = almacen();
    let hay = false;
    const enviados: Respaldo[] = [];
    const r = crearRespaldo({ clienteId: "c1", almacen: a, enviar: async (x) => { enviados.push(x); }, puede: () => hay });
    r.anotar({ borrar: true, id: "entrenoAAA1" });
    await tic();
    expect(enviados).toHaveLength(0);
    expect(a.m.get("osfit:respaldo-entrenamiento:c1")).toContain("borrar");
    hay = true;
    await r.mandar();
    expect(enviados).toHaveLength(1);
    expect(a.m.size).toBe(0);
  });

  it("si falla se reintenta; si la rechaza por datos, se descarta", async () => {
    const a = almacen();
    let error: unknown = new Error("red");
    const r = crearRespaldo({ clienteId: "c1", almacen: a, enviar: async () => { throw error; }, puede: () => true });
    r.anotar(copia("entrenoAAA1"));
    await tic();
    expect(a.m.size).toBe(1);
    error = { code: "functions/invalid-argument" };
    await r.mandar();
    expect(a.m.size).toBe(0);
  });

  it("uno terminado en la cola lleva su hora de fin", () => {
    expect(respaldoDeEnvio({ id: "entrenoAAA1", iniciadaEn: 5, fecha: "2026-12-04", terminadaEn: 9, ejercicios: [] }))
      .toMatchObject({ id: "entrenoAAA1", iniciado: 5, terminadaEn: 9 });
    expect(respaldoDeEnvio({ id: "entrenoAAA1", ejercicios: [] })).toBeNull();
  });
});
