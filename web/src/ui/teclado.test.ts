import { describe, expect, it, vi } from "vitest";
import { reasentarVista } from "./teclado";

describe("reasentarVista", () => {
  it("mueve el scroll 1 px y lo devuelve, varias veces", () => {
    vi.useFakeTimers();
    const scrollTo = vi.fn();
    reasentarVista({ scrollX: 0, scrollY: 120, scrollTo } as unknown as Window);
    vi.runAllTimers();
    expect(scrollTo).toHaveBeenCalledTimes(6);
    expect(scrollTo).toHaveBeenNthCalledWith(1, 0, 121);
    expect(scrollTo).toHaveBeenNthCalledWith(2, 0, 120);
    vi.useRealTimers();
  });
  it("no falla sin ventana", () => { expect(() => reasentarVista(null)).not.toThrow(); });
});
