import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearPasoParejo } from "./marcoJuego";

describe("crearPasoParejo", () => {
  it("con cuadros ruidosos a 60, avanza siempre un refresco exacto", () => {
    const p = crearPasoParejo();
    const ruido = [14, 19, 15.5, 18, 16, 17.4];
    for (let i = 0; i < 30; i++) p.paso(ruido[i % ruido.length]);
    expect(p.refresco()).toBeCloseTo(1000 / 60, 5);
    const pasos = Array.from({ length: 12 }, (_, i) => p.paso(ruido[i % ruido.length]));
    for (const x of pasos) expect(x).toBeCloseTo(1000 / 60, 5);
  });

  it("un cuadro saltado cuenta como dos refrescos y el total sigue al reloj", () => {
    const p = crearPasoParejo();
    let real = 0;
    let juego = 0;
    for (let i = 0; i < 200; i++) {
      const x = i % 7 === 3 ? 33.6 : 16.2 + (i % 3) * 0.4;
      real += x;
      juego += p.paso(x);
    }
    expect(Math.abs(juego - real)).toBeLessThan(1000 / 60);
  });

  it("a 30 cuadros parejos (bajo consumo) da pasos de 33.3", () => {
    const p = crearPasoParejo();
    for (let i = 0; i < 20; i++) p.paso(33 + (i % 2));
    expect(p.paso(33.1)).toBeCloseTo(1000 / 30, 5);
  });

  it("si la pantalla acelera, no redondea hacia arriba", () => {
    const p = crearPasoParejo();
    for (let i = 0; i < 20; i++) p.paso(33.3);
    expect(p.paso(16.7)).toBeCloseTo(16.7, 5);
  });

  it("pausas largas o tiempos raros pasan tal cual", () => {
    const p = crearPasoParejo();
    expect(p.paso(0)).toBe(0);
    expect(p.paso(-5)).toBe(0);
    expect(p.paso(400)).toBe(400);
  });
});

describe("bajada de resolución con 30 parejos", () => {
  beforeEach(() => {
    vi.resetModules();
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => guardado.set(k, v) });
    vi.stubGlobal("window", { devicePixelRatio: 3 });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  async function jugar(m: typeof import("./marcoJuego"), intervalo: () => number, cuadros: number, reloj: { t: number }): Promise<void> {
    for (let i = 0; i < cuadros; i++) { reloj.t += intervalo(); m.registrarCuadro(reloj.t); }
  }

  it("si bajar la resolución lo acelera, se queda abajo", async () => {
    const m = await import("./marcoJuego");
    const antes = m.densidadJuego();
    const reloj = { t: 1000 };
    let lento = true;
    // Primera ventana a 30 parejos: prueba bajando un nivel.
    await jugar(m, () => (lento ? 33.3 : 16.7), 46 + 120, reloj);
    expect(m.densidadJuego()).toBeLessThan(antes);
    lento = false;
    await jugar(m, () => 16.7, 46 + 120, reloj);
    expect(m.densidadJuego()).toBeLessThan(antes);
  });

  it("si sigue igual (bajo consumo), regresa a como estaba", async () => {
    const m = await import("./marcoJuego");
    const antes = m.densidadJuego();
    const reloj = { t: 1000 };
    await jugar(m, () => 33.3, 46 + 120, reloj);
    expect(m.densidadJuego()).toBeLessThan(antes);
    await jugar(m, () => 33.3, 46 + 120, reloj);
    expect(m.densidadJuego()).toBe(antes);
    // Ya no lo vuelve a intentar.
    await jugar(m, () => 33.3, 46 + 120 * 3, reloj);
    expect(m.densidadJuego()).toBe(antes);
  });
});
