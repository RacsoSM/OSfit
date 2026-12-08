import { afterEach, describe, expect, it, vi } from "vitest";
import { _ponerPopup, htmlPopupPedido, pedidoPorMostrar } from "./pedidoPopup";

const said = { de: "s", nombre: "Said", cuantas: 1, vence: "2026-12-10T10:00:00Z" };
const bety = { de: "b", nombre: "Bety", cuantas: 12, vence: "2026-12-10T12:00:00Z" };

afterEach(() => { vi.unstubAllGlobals(); _ponerPopup(null); });

describe("pedidoPorMostrar: el pop-up sale una vez por pedido", () => {
  it("el primero que no se ha visto; los vistos ya no", () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } });
    expect(pedidoPorMostrar([said, bety])?.de).toBe("s");
    expect(pedidoPorMostrar([said, bety])?.de).toBe("b");
    expect(pedidoPorMostrar([said, bety])).toBeNull();
    // Al abrir la app sale el primero pendiente aunque ya se haya visto: es el único lugar para responder.
    expect(pedidoPorMostrar([said, bety], true)?.de).toBe("s");
  });
});

describe("htmlPopupPedido", () => {
  it("quién te pide y cuántas, cuántas dar, un mensaje opcional de hasta 80, Enviar y Ahora no", () => {
    _ponerPopup({ pedido: said, saldo: 30 });
    const h = htmlPopupPedido();
    expect(h).toContain("<b>Said</b> te está pidiendo 1 moneda");
    expect(h).toMatch(/data-pp="menos"[^>]*disabled/);
    expect(h).toMatch(/data-pp="mas"[^>]*disabled/);
    expect(h).toMatch(/<input[^>]*data-pp-mensaje[^>]*maxlength="80"/);
    expect(h).toContain('data-pp="dar"');
    expect(h).toContain('data-pp="no"');
    expect(h).toContain('data-pp="cerrar"');
  });

  it("muestra el mensaje de quien pide", () => {
    _ponerPopup({ pedido: { ...said, mensaje: "para la <revivida>" }, saldo: 30 });
    expect(htmlPopupPedido()).toContain("«para la &lt;revivida&gt;»");
  });

  it("dice que vuelve a salir la próxima vez que entres", () => {
    _ponerPopup({ pedido: said, saldo: 30 });
    expect(htmlPopupPedido()).toContain("te lo volvemos a mostrar la próxima vez que entres");
  });

  it("puedes dar hasta lo pedido y tu saldo", () => {
    _ponerPopup({ pedido: bety, saldo: 5 });
    const h = htmlPopupPedido();
    expect(h).toContain("<b>Bety</b> te está pidiendo 12 monedas");
    expect(h).toMatch(/data-pp="mas"[^>]*disabled/);
    expect(h).toContain("Enviar 5");
  });

  it("sin monedas: solo Ahora no (con mensaje si quieres)", () => {
    _ponerPopup({ pedido: said, saldo: 0 });
    const h = htmlPopupPedido();
    expect(h).toContain("No tienes monedas para darle.");
    expect(h).not.toContain('data-pp="dar"');
    expect(h).toContain('data-pp="no"');
    expect(h).toContain("data-pp-mensaje");
  });

  it("sube animado solo la primera vez, y sin pedido no hay nada", () => {
    _ponerPopup({ pedido: said, saldo: 30 });
    expect(htmlPopupPedido()).toContain("ar-mn-hoja entra");
    expect(htmlPopupPedido()).not.toContain("ar-mn-hoja entra");
    _ponerPopup(null);
    expect(htmlPopupPedido()).toBe("");
  });
});
