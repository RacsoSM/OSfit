import { describe, expect, it } from "vitest";
import {
  BANCOS_JEFES, CADA_JEFE, ENFRIAMIENTO, ENTRADA, NIVEL_MAXIMO, SEP_CUCHILLO, SEP_OBSTACULO, TAU, VUELO,
  avanzar, ponerPremio, bancoDeNivel, choca, distanciaAngular, esJefe, lanzar, revivir, nivelDe, nivelDeInicio, nuevaPartida, cuchillosDeNivel, cuchillosHasta, nivelDeCuchillos, mejoraAlgo, velocidad,
} from "./hitIt";

describe("la tabla de niveles", () => {
  it("son 100 y un jefe cada 5, y el jefe sale del banco de su decena", () => {
    const jefes = Array.from({ length: NIVEL_MAXIMO }, (_, i) => nivelDe(i + 1)).filter((n) => n.jefe > 0);
    expect(jefes.map((n) => n.n)).toEqual(Array.from({ length: 20 }, (_, i) => (i + 1) * 5));
    for (const n of jefes) expect(BANCOS_JEFES[bancoDeNivel(n.n)]!.map((j) => j.id), `nivel ${n.n}`).toContain(n.jefeId);
    expect(esJefe(5)).toBe(true);
    expect(esJefe(0)).toBe(false);
    expect(esJefe(7)).toBe(false);
    expect(CADA_JEFE).toBe(5);
  });
  it("sube la dificultad: más cuchillos, más clavados y giro más rápido", () => {
    expect(nivelDe(1).cuchillos).toBe(6);
    expect(nivelDe(1).previos).toHaveLength(0);
    expect(nivelDe(1).obstaculos).toHaveLength(0);
    expect(nivelDe(12).previos.length + nivelDe(12).obstaculos.length).toBeGreaterThan(0);
    expect(nivelDe(30).cuchillos).toBeGreaterThan(nivelDe(1).cuchillos);
    expect(nivelDe(47).cuchillos).toBeGreaterThan(nivelDe(2).cuchillos);
    expect(nivelDe(49).base).toBeGreaterThan(nivelDe(2).base);
    expect(nivelDe(49).previos.length).toBeGreaterThanOrEqual(nivelDe(12).previos.length);
  });
  it("los primeros niveles son suaves: ola al inicio, sentido desde el 12 y obstáculos desde el 3", () => {
    const primeros = Array.from({ length: 10 }, (_, i) => nivelDe(i + 1)).filter((n) => !n.jefe);
    expect(nivelDe(1).patron).toBe("constante");
    expect(nivelDe(1).obstaculos).toHaveLength(0);
    expect(primeros.slice(1).every((n) => n.patron !== "constante")).toBe(true);
    expect(nivelDe(12).patron).toBe("sentido");
    expect(nivelDe(22).patron).toBe("frenazo");
    expect(nivelDe(2).obstaculos).toHaveLength(0);
    expect(nivelDe(26).patron).toBe("ola");
    expect(nivelDe(28).patron).toBe("ola");
    expect(primeros.filter((n) => n.n >= 3).every((n) => n.obstaculos.length >= 1)).toBe(true);
    expect(primeros.filter((n) => n.n >= 2).every((n) => n.previos.length >= 1)).toBe(true);
  });
  it("todos los niveles normales usan el mismo blanco y los jefes el suyo", () => {
    const normales = Array.from({ length: NIVEL_MAXIMO }, (_, i) => nivelDe(i + 1)).filter((n) => !n.jefe);
    expect(new Set(normales.map((n) => n.blanco)).size).toBe(1);
    const jefes = Array.from({ length: NIVEL_MAXIMO }, (_, i) => nivelDe(i + 1)).filter((n) => n.jefe);
    expect(jefes.every((n) => n.jefeId === n.blanco)).toBe(true);
    for (let b = 0; b < BANCOS_JEFES.length; b++) { const n = BANCOS_JEFES[b]!.length; expect(new Set(Array.from({ length: n }, (_, i) => nivelDe(b * 10 + 5, i).blanco)).size).toBe(n); }
    expect(nivelDe(5, 0).jefeId).not.toBe(nivelDe(5, 1).jefeId);
    expect(nivelDe(5, 3).jefeId).toBe(nivelDe(10, 3).jefeId);
    expect(jefes.every((n) => n.blanco !== normales[0]!.blanco)).toBe(true);
  });
  it("lo clavado al inicio nunca se pisa", () => {
    for (let n = 1; n <= NIVEL_MAXIMO; n++) {
      const v = nivelDe(n);
      const todos = [...v.previos.map((a) => ({ a, s: SEP_CUCHILLO })), ...v.obstaculos.map((a) => ({ a, s: SEP_OBSTACULO }))];
      for (let i = 0; i < todos.length; i++) for (let k = i + 1; k < todos.length; k++) {
        expect(distanciaAngular(todos[i]!.a, todos[k]!.a)).toBeGreaterThan(Math.max(todos[i]!.s, todos[k]!.s));
      }
    }
  });
  it("un nivel fuera de rango se acomoda", () => {
    expect(nivelDe(0).n).toBe(1);
    expect(nivelDe(999).n).toBe(100);
    expect(nivelDe(3.9).n).toBe(3);
  });
  it("el nivel de inicio es el siguiente al mejor, sin pasar del 100", () => {
    expect(nivelDeInicio(0)).toBe(1);
    expect(nivelDeInicio(17)).toBe(18);
    expect(nivelDeInicio(100)).toBe(100);
    expect(nivelDeInicio(NaN)).toBe(1);
  });
});

describe("choques", () => {
  it("distancia angular da la más corta", () => {
    expect(distanciaAngular(0.1, TAU - 0.1)).toBeCloseTo(0.2);
    expect(distanciaAngular(0, Math.PI)).toBeCloseTo(Math.PI);
  });
  it("cerca de otro cuchillo o de un obstáculo choca, lejos no", () => {
    expect(choca(1, [1.1], [])).toBe(true);
    expect(choca(1, [1.5], [])).toBe(false);
    expect(choca(1, [], [1.2])).toBe(true);
    expect(choca(1, [], [1.4])).toBe(false);
  });
});

describe("la velocidad", () => {
  it("cada patrón se comporta como dice", () => {
    expect(velocidad({ patron: "constante", base: 2 }, 5)).toBe(2);
    const o = [0, 1, 2, 3, 4, 5].map((t) => velocidad({ patron: "ola", base: 2 }, t));
    expect(Math.max(...o)).toBeGreaterThan(Math.min(...o));
    const s = Array.from({ length: 120 }, (_, i) => velocidad({ patron: "sentido", base: 2 }, i * 0.1));
    expect(s.some((x) => x > 0)).toBe(true);
    expect(s.some((x) => x < 0)).toBe(true);
    const f = Array.from({ length: 120 }, (_, i) => velocidad({ patron: "frenazo", base: 2 }, i * 0.1));
    expect(Math.min(...f)).toBeLessThan(0.5);
    expect(Math.max(...f)).toBeGreaterThan(2);
    const t = new Set(Array.from({ length: 120 }, (_, i) => velocidad({ patron: "tictac", base: 2 }, i * 0.05)));
    expect(t.size).toBe(2);
  });
});

describe("la partida", () => {
  it("el cuchillo se clava en el ángulo de entrada y el nivel se pasa al lanzar todos", () => {
    const p = nuevaPartida(1);
    p.nivel.base = 0; // sin giro, para saber dónde cae
    let ev: string | null = null;
    // Cada lanzamiento llega a ENTRADA, y el siguiente choca; con giro 0 solo el primero cabe.
    expect(lanzar(p)).toBe(true);
    for (let i = 0; i < 20 && !ev; i++) ev = avanzar(p, 0.02);
    expect(ev).toBe("clavado");
    expect(p.clavados).toHaveLength(1);
    expect(p.clavados[0]).toBeCloseTo(ENTRADA);
    expect(p.porLanzar).toBe(5);
  });
  it("se puede tirar otro en cuanto el cuchillo nuevo llega a la mano", () => {
    const p = nuevaPartida(1);
    expect(lanzar(p)).toBe(true);
    for (let i = 0; i < 3; i++) avanzar(p, 0.02); // 0.06 s: todavía no está listo
    expect(lanzar(p)).toBe(false);
    for (let i = 0; i < 6; i++) avanzar(p, 0.02); // 0.18 s
    expect(lanzar(p)).toBe(true);
    expect(p.porLanzar).toBe(4);
  });
  it("el mismo toque no cuenta dos veces", () => {
    const p = nuevaPartida(1);
    expect(lanzar(p)).toBe(true);
    expect(lanzar(p)).toBe(false);
    expect(p.desdeLanzar).toBe(0);
  });
  it("tirar muy pegado hace que choquen entre ellos", () => {
    const p = nuevaPartida(1);
    p.nivel.base = 0.3; // giro lento: dos cuchillos seguidos caen casi en el mismo lugar
    let ev: string | null = null;
    lanzar(p);
    for (let i = 0; i < 9; i++) avanzar(p, 0.02);
    lanzar(p);
    for (let i = 0; i < 20 && ev !== "choque"; i++) ev = avanzar(p, 0.02);
    expect(ev).toBe("choque");
    expect(p.estado).toBe("choque");
  });
  it("tirar con tiempo no choca y al clavar el último se pasa el nivel", () => {
    const p = nuevaPartida(1);
    p.nivel.base = 0;
    p.clavados.length = 0;
    // Giro quieto: solo cabe uno; con giro rápido caben todos. Aquí se prueba el conteo con giro parejo.
    p.nivel.base = 2.9;
    const vistos: string[] = [];
    for (let i = 0; i < 3000 && p.estado === "jugando"; i++) {
      const pred = (((ENTRADA - (p.rot + velocidad(p.nivel, p.t) * VUELO)) % TAU) + TAU) % TAU;
      if (p.vuelos.length === 0 && !choca(pred, p.clavados, p.nivel.obstaculos) && p.clavados.every((c) => distanciaAngular(c, pred) > SEP_CUCHILLO + 0.1)) lanzar(p);
      const ev = avanzar(p, 0.01);
      if (ev) vistos.push(ev);
    }
    expect(p.estado).toBe("superado");
    expect(vistos[vistos.length - 1]).toBe("superado");
  });
  it("revivir tras un choque sigue el mismo nivel y devuelve el cuchillo", () => {
    const p = nuevaPartida(1);
    p.nivel.base = 0;
    p.clavados.push(ENTRADA);
    lanzar(p);
    const antes = p.porLanzar;
    let ev: string | null = null;
    for (let i = 0; i < 20 && !ev; i++) ev = avanzar(p, 0.02);
    expect(ev).toBe("choque");
    revivir(p);
    expect(p.estado).toBe("jugando");
    expect(p.porLanzar).toBe(antes + 1);
    expect(p.clavados).toContain(ENTRADA);
    revivir(p);
    expect(p.porLanzar).toBe(antes + 1);
  });
  it("un cuchillo sobre otro pierde el intento", () => {
    const p = nuevaPartida(1);
    p.nivel.base = 0;
    p.clavados.push(ENTRADA);
    lanzar(p);
    let ev: string | null = null;
    for (let i = 0; i < 20 && !ev; i++) ev = avanzar(p, 0.02);
    expect(ev).toBe("choque");
    expect(p.estado).toBe("choque");
    expect(avanzar(p, 1)).toBeNull();
    expect(lanzar(p)).toBe(false);
  });
  it("un nivel de 5 cuchillos no puede pasarse en menos de lo que el servidor exige (0.3 s)", () => {
    expect((nivelDe(1).cuchillos - 1) * ENFRIAMIENTO + VUELO).toBeGreaterThanOrEqual(0.3);
  });
});

describe("se puede pasar cada uno de los 100 niveles", () => {
  it("un jugador que espera el hueco libre pasa todos", () => {
    // Cada nivel se intenta con varios ritmos de espera: basta con que uno lo pase.
    const jugar = (n: number, espera: number, eleccion?: number): string => {
      const p = nuevaPartida(n, eleccion);
      let pasos = 0;
      while (p.estado === "jugando" && pasos < 60 * 100) {
        // Dónde caería si lanza ahora: el giro de aquí a que llegue el cuchillo.
        let futuro = p.rot;
        for (let k = 0; k < 20; k++) futuro += velocidad(p.nivel, p.t + (k * VUELO) / 20) * (VUELO / 20);
        const pred = (((ENTRADA - futuro) % TAU) + TAU) % TAU;
        const libre = !choca(pred, p.clavados, p.nivel.obstaculos) && [...p.clavados].every((c) => distanciaAngular(c, pred) > SEP_CUCHILLO + 0.06) && p.nivel.obstaculos.every((o) => distanciaAngular(o, pred) > SEP_OBSTACULO + 0.06);
        if (libre && p.vuelos.length === 0 && p.desdeLanzar > espera) lanzar(p);
        avanzar(p, 0.01);
        pasos++;
      }
      return p.estado;
    };
    for (let n = 1; n <= NIVEL_MAXIMO; n++) {
      // En los niveles de jefe se prueba cada uno de los 8 del banco.
      for (const eleccion of esJefe(n) ? [0, 1, 2, 3, 4, 5, 6, 7] : [undefined]) {
        const estados = [0.4, 0.2, 0.3, 0.5, 0.25, 0.35].map((e) => jugar(n, e, eleccion));
        expect(estados.includes("superado"), `nivel ${n} jefe ${eleccion}`).toBe(true);
      }
    }
  });
});

describe("la puntuación son cuchillos clavados", () => {
  it("coincide con los cuchillos reales de cada nivel (mínimo y máximo en jefes)", () => {
    for (let n = 1; n <= NIVEL_MAXIMO; n++) {
      const reales = BANCOS_JEFES[bancoDeNivel(n)]!.map((_, i) => nivelDe(n, i).cuchillos);
      if (esJefe(n)) {
        expect(Math.min(...reales)).toBeGreaterThanOrEqual(cuchillosDeNivel(n));
        expect(Math.max(...reales)).toBeLessThanOrEqual(cuchillosDeNivel(n, true));
      } else {
        expect(nivelDe(n).cuchillos).toBe(cuchillosDeNivel(n));
      }
    }
  });
  it("acumula y vuelve al nivel donde se quedó quien clavó N", () => {
    expect(cuchillosHasta(0)).toBe(0);
    expect(cuchillosHasta(1)).toBe(6);
    expect(nivelDeCuchillos(0)).toBe(1);
    expect(nivelDeCuchillos(5)).toBe(1);
    expect(nivelDeCuchillos(6)).toBe(2);
    expect(nivelDeCuchillos(cuchillosHasta(7))).toBe(8);
    expect(nivelDeCuchillos(999_999)).toBe(NIVEL_MAXIMO);
  });
});

describe("aviso de cambio brusco", () => {
  it("avisa justo antes de invertir el sentido y no en los demás patrones", async () => {
    const { avisoCambio } = await import("./hitIt");
    const alIrse = Math.PI / 0.6; // el primer cambio de sentido
    expect(avisoCambio({ patron: "sentido" }, alIrse - 0.25)).toBeGreaterThan(0.4);
    expect(avisoCambio({ patron: "sentido" }, alIrse - 1)).toBe(0);
    expect(avisoCambio({ patron: "ola" }, alIrse - 0.25)).toBe(0);
    expect(avisoCambio({ patron: "constante" }, 3)).toBe(0);
  });
  it("en el frenazo avisa antes de que se frene en seco, no antes del arranque", async () => {
    const { avisoCambio } = await import("./hitIt");
    const freno = Math.PI / 1.1;
    expect(avisoCambio({ patron: "frenazo" }, freno - 0.1)).toBeGreaterThan(0.7);
    expect(avisoCambio({ patron: "frenazo" }, freno - 1)).toBe(0);
    expect(avisoCambio({ patron: "frenazo" }, (2 * Math.PI) / 1.1 - 0.1)).toBe(0);
  });
});

describe("el premio pegado al borde del blanco", () => {
  it("se pone lejos de lo clavado y de los obstáculos", () => {
    const p = nuevaPartida(20);
    ponerPremio(p, "moneda");
    expect(p.premio?.recogido).toBe(false);
    for (const a of [...p.clavados, ...p.nivel.obstaculos]) expect(distanciaAngular(a, p.premio!.ang)).toBeGreaterThan(0.4);
  });

  it("se recoge al clavar un cuchillo encima y no estorba si se clava en otro lado", () => {
    const p = nuevaPartida(1);
    p.nivel.base = 0; // sin giro, para apuntar exacto
    ponerPremio(p, "vida");
    p.rot = ENTRADA - p.premio!.ang; // el premio queda justo donde entra el cuchillo
    lanzar(p);
    for (let i = 0; i < 40; i++) avanzar(p, 0.05);
    expect(p.premio!.recogido).toBe(true);
    const q = nuevaPartida(1);
    q.nivel.base = 0;
    ponerPremio(q, "moneda");
    q.rot = ENTRADA - q.premio!.ang + Math.PI;
    lanzar(q);
    for (let i = 0; i < 40; i++) avanzar(q, 0.05);
    expect(q.premio!.recogido).toBe(false);
    expect(q.clavados.length).toBe(1);
  });
});

describe("mejoraAlgo", () => {
  const confirmado = { mejor: 301, nivel: 40, semana: 0 };
  it("manda un intento por debajo del récord si supera la mejor de la semana", () => {
    expect(mejoraAlgo({ cuchillos: 12, nivel: 3 }, confirmado)).toBe(true);
  });
  it("no manda lo que no supera ni el récord, ni el nivel, ni la semana", () => {
    expect(mejoraAlgo({ cuchillos: 12, nivel: 3 }, { ...confirmado, semana: 20 })).toBe(false);
  });
  it("manda si supera el récord o el nivel", () => {
    expect(mejoraAlgo({ cuchillos: 302, nivel: 3 }, { ...confirmado, semana: 400 })).toBe(true);
    expect(mejoraAlgo({ cuchillos: 12, nivel: 41 }, { ...confirmado, semana: 400 })).toBe(true);
  });
});
