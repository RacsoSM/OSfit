import { describe, expect, it } from "vitest";
import { TOPE_MENSAJE, TOPE_PEDIDO, aplicarRespuesta, avisoPedido, avisoRespuestaPedido, cuantoDar, estadoActual, idPedido, limpiarMensaje, listaJugadores, validarPedido, type Pedido } from "./pedidosMonedas";

describe("el mensaje de quien da", () => {
  it("se limpia: sin espacios de sobra, hasta 80 letras; lo raro es vacío", () => {
    expect(TOPE_MENSAJE).toBe(80);
    expect(limpiarMensaje("  ahí   te va,\n suerte  ")).toBe("ahí te va, suerte");
    expect(limpiarMensaje("x".repeat(120))).toHaveLength(80);
    expect(limpiarMensaje(undefined)).toBe("");
    expect(limpiarMensaje(42)).toBe("");
  });

  it("quien pide también puede mandar mensaje, y va en el aviso del pedido", () => {
    expect(avisoPedido("Oscar", 3, "para la revivida")).toEqual({ titulo: "Oscar te está pidiendo monedas", texto: "Te pide 3 monedas. Te dice: «para la revivida»" });
    expect(avisoPedido("Oscar", 1, "")).toEqual({ titulo: "Oscar te está pidiendo monedas", texto: "Te pide 1 moneda. ¿Le echas la mano?" });
  });

  it("va en el aviso a quien pidió, si hay", () => {
    expect(avisoRespuestaPedido("Andrea", 1, "ahí te va")).toEqual({ titulo: "Andrea te dio 1 moneda", texto: "Te dice: «ahí te va»" });
    expect(avisoRespuestaPedido("Andrea", 8, "")).toEqual({ titulo: "Andrea te dio 8 monedas", texto: "Ya están en tu cartera del Arcade." });
    expect(avisoRespuestaPedido("Andrea", 0, "hoy no puedo")).toEqual({ titulo: "Andrea no pudo darte monedas esta vez", texto: "Te dice: «hoy no puedo»" });
    expect(avisoRespuestaPedido("Andrea", 0, "")).toEqual({ titulo: "Andrea no pudo darte monedas esta vez", texto: "Puedes pedirle a alguien más." });
  });
});

describe("listaJugadores: a quién pedir, con sus monedas", () => {
  it("sin uno mismo ni quien no tiene nombre, de más a menos monedas y luego por nombre", () => {
    const nombres = new Map([["yo", "Oscar"], ["a", "Bety"], ["b", "Ana"], ["c", "Said"]]);
    const carteras = [
      { id: "yo", monedas: 99 }, { id: "a", monedas: 5 }, { id: "b", monedas: 5 }, { id: "c", monedas: 40 }, { id: "x", monedas: 70 },
    ];
    expect(listaJugadores(carteras, nombres, "yo")).toEqual([
      { id: "c", nombre: "Said", monedas: 40 },
      { id: "b", nombre: "Ana", monedas: 5 },
      { id: "a", nombre: "Bety", monedas: 5 },
    ]);
  });
});

const AHORA = Date.parse("2026-12-08T18:00:00Z");
const pedido = (campos: Partial<Pedido> = {}): Pedido => ({
  de: "a", para: "b", cuantas: 12, estado: "pendiente",
  creado: "2026-12-08T10:00:00Z", vence: "2026-12-10T10:00:00Z", dadas: 0, gracias: false, ...campos,
});

describe("idPedido", () => {
  it("uno por pareja, en orden de quién pide a quién", () => {
    expect(idPedido("a", "b")).toBe("a_b");
    expect(idPedido("b", "a")).toBe("b_a");
  });
});

describe("estadoActual: los pendientes caducan a las 48 h", () => {
  it("antes de vencer sigue pendiente y justo al vencer ya no", () => {
    const p = pedido();
    expect(estadoActual(p, Date.parse(p.vence) - 1)).toBe("pendiente");
    expect(estadoActual(p, Date.parse(p.vence))).toBe("vencido");
  });

  it("un pedido ya respondido no cambia", () => {
    expect(estadoActual(pedido({ estado: "dado" }), Date.parse("2030-01-01"))).toBe("dado");
  });
});

describe("validarPedido", () => {
  it("no se puede pedir a uno mismo", () => {
    expect(validarPedido("a", "a", 5, null, AHORA)).toBe("a_ti_mismo");
  });

  it("de 1 a 50 monedas enteras", () => {
    expect(TOPE_PEDIDO).toBe(50);
    for (const n of [0, 51, 2.5, "5", null, -3]) expect(validarPedido("a", "b", n, null, AHORA)).toBe("cantidad_invalida");
    expect(validarPedido("a", "b", 1, null, AHORA)).toBeNull();
    expect(validarPedido("a", "b", 50, null, AHORA)).toBeNull();
  });

  it("una pendiente a la vez a la misma persona, salvo que ya venció o ya respondió", () => {
    expect(validarPedido("a", "b", 5, pedido(), AHORA)).toBe("ya_pendiente");
    expect(validarPedido("a", "b", 5, pedido({ vence: "2026-12-08T17:00:00Z" }), AHORA)).toBeNull();
    expect(validarPedido("a", "b", 5, pedido({ estado: "dado" }), AHORA)).toBeNull();
    expect(validarPedido("a", "b", 5, pedido({ estado: "rechazado" }), AHORA)).toBeNull();
  });
});

describe("cuantoDar: nunca más de lo pedido ni de lo que tiene", () => {
  it("se topa en lo pedido y en el saldo", () => {
    expect(cuantoDar(12, 20, 100)).toBe(12);
    expect(cuantoDar(12, 8, 5)).toBe(5);
    expect(cuantoDar(12, 8, 100)).toBe(8);
  });

  it("negativo, raro o sin saldo es 0", () => {
    expect(cuantoDar(12, -3, 100)).toBe(0);
    expect(cuantoDar(12, "x", 100)).toBe(0);
    expect(cuantoDar(12, 8, 0)).toBe(0);
  });
});

describe("aplicarRespuesta", () => {
  it("dar cierra el pedido como dado con lo que se movió", () => {
    const r = aplicarRespuesta(pedido(), 8, 100, AHORA);
    expect(r).toEqual({ pedido: { ...pedido(), estado: "dado", dadas: 8 }, mover: 8 });
  });

  it("dar 0 lo cierra como rechazado sin mover nada", () => {
    const r = aplicarRespuesta(pedido(), 0, 100, AHORA);
    expect(r).toEqual({ pedido: { ...pedido(), estado: "rechazado", dadas: 0 }, mover: 0 });
  });

  it("responder dos veces: la segunda no mueve monedas", () => {
    const primera = aplicarRespuesta(pedido(), 8, 100, AHORA);
    if (primera === "no_pendiente") throw new Error("debió aplicarse");
    expect(aplicarRespuesta(primera.pedido, 8, 92, AHORA)).toBe("no_pendiente");
  });

  it("un pedido vencido ya no se puede responder", () => {
    expect(aplicarRespuesta(pedido({ vence: "2026-12-08T17:00:00Z" }), 8, 100, AHORA)).toBe("no_pendiente");
  });
});
