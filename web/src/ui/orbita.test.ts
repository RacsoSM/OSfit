import { afterEach, describe, expect, it, vi } from "vitest";
import { cancelarEspera, empezarEspera, enEspera, vistaEspera } from "./orbita";

afterEach(() => { vi.useRealTimers(); cancelarEspera("x"); });

describe("orbita", () => {
  it("dura lo pedido, avisa al acabar y sigue donde iba al repintar", () => {
    vi.useFakeTimers();
    const fin = vi.fn();
    empezarEspera("x", 3000, fin);
    expect(enEspera("x")).toBe(true);
    vi.advanceTimersByTime(1200);
    expect(vistaEspera("x", "Analizando")).toContain("--orbita-t: -1200ms; --orbita-ms: 3000ms");
    vi.advanceTimersByTime(1800);
    expect(fin).toHaveBeenCalledOnce();
    expect(enEspera("x")).toBe(false);
  });

  it("al volver a empezar, la espera vieja ya no avisa; cancelada, ninguna", () => {
    vi.useFakeTimers();
    const vieja = vi.fn();
    const nueva = vi.fn();
    empezarEspera("x", 1000, vieja);
    vi.advanceTimersByTime(500);
    empezarEspera("x", 1000, nueva);
    vi.advanceTimersByTime(600);
    expect(vieja).not.toHaveBeenCalled();
    cancelarEspera("x");
    vi.advanceTimersByTime(1000);
    expect(nueva).not.toHaveBeenCalled();
  });
});
