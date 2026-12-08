import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guardarMonedas, monedasGuardadas, ponerCuentaMonedas } from "./monedasGuardadas";

beforeEach(() => {
  const guardado = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } });
});
afterEach(() => { vi.unstubAllGlobals(); ponerCuentaMonedas(null); });

describe("las monedas guardadas en el teléfono", () => {
  it("sin nada guardado, null", () => {
    ponerCuentaMonedas("u1");
    expect(monedasGuardadas()).toBeNull();
  });

  it("guarda la última y la devuelve de inmediato", () => {
    ponerCuentaMonedas("u1");
    guardarMonedas(34);
    expect(monedasGuardadas()).toBe(34);
    guardarMonedas(30);
    expect(monedasGuardadas()).toBe(30);
  });

  it("cada cuenta las suyas: otra cuenta en el mismo teléfono no las ve", () => {
    ponerCuentaMonedas("u1");
    guardarMonedas(34);
    ponerCuentaMonedas("u2");
    expect(monedasGuardadas()).toBeNull();
  });

  it("sin cuenta no guarda ni lee; un número raro no se guarda", () => {
    ponerCuentaMonedas(null);
    guardarMonedas(10);
    expect(monedasGuardadas()).toBeNull();
    ponerCuentaMonedas("u1");
    guardarMonedas(Number.NaN);
    guardarMonedas(-3);
    expect(monedasGuardadas()).toBeNull();
  });
});
