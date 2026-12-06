import { describe, expect, it, vi } from "vitest";
import { MAX_CONTINUAR, crearVidas, htmlSeguir } from "./vidasJuego";

const base = { usadas: 0, ocupado: false, error: "" };

describe("vidas en la pantalla de fin", () => {
  it("usa una guardada si tiene, si no ofrece comprarla, y si no le alcanza lo dice", () => {
    expect(htmlSeguir({ ...base, bolsa: null }, "kb")).toBe("");
    expect(htmlSeguir({ ...base, bolsa: { vidas: 2, monedas: 0 } }, "kb")).toContain('data-kb="usar-vida"');
    expect(htmlSeguir({ ...base, bolsa: { vidas: 0, monedas: 3 } }, "kb")).toContain('data-kb="comprar-vida"');
    expect(htmlSeguir({ ...base, bolsa: { vidas: 0, monedas: 0 } }, "kb")).not.toContain("<button");
    expect(htmlSeguir({ ...base, usadas: MAX_CONTINUAR, bolsa: { vidas: 5, monedas: 5 } }, "kb")).not.toContain("<button");
  });

  it("sin la tienda no sale nada; al usarla revive solo si sigue siendo la misma partida", async () => {
    const v = crearVidas(() => {});
    expect(v.html("kb")).toBe("");
    const usar = vi.fn(async () => ({ vidas: 0, monedas: 4 }));
    v.conectar({ cargar: async () => ({ vidas: 1, monedas: 4 }), usar });
    await Promise.resolve(); await Promise.resolve();
    expect(v.html("kb")).toContain("usar-vida");
    const revivir = vi.fn();
    await v.usar(false, revivir);
    expect(usar).toHaveBeenCalledWith(false);
    expect(revivir).toHaveBeenCalledTimes(1);
    expect(v.estado.usadas).toBe(1);
    // Si tocó Reintentar mientras contestaba el servidor, no revive la partida nueva.
    const tarde = v.usar(true, revivir);
    v.nuevaPartida();
    await tarde;
    expect(revivir).toHaveBeenCalledTimes(1);
    expect(v.estado.usadas).toBe(0);
  });

  it("si el servidor dice que no, avisa y no revive", async () => {
    const v = crearVidas(() => {});
    v.conectar({ cargar: async () => ({ vidas: 0, monedas: 1 }), usar: async () => { throw new Error("sin_monedas"); } });
    const revivir = vi.fn();
    await v.usar(true, revivir);
    expect(revivir).not.toHaveBeenCalled();
    expect(v.estado.error).toContain("monedas");
  });
});
