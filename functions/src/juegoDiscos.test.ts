import { describe, expect, it } from "vitest";
import { BOX_JUMP, KETTLEBELL_BIRD, PESA_RUN, armarTabla, avisoSuperada, nombreVisible, partidaValida, revividasDelRecord, superadas, type Registro } from "./juegoDiscos";

describe("partidaValida", () => {
  it("las cuentas de la partida para las misiones: se aceptan si cuadran y si no, solo se ignoran", () => {
    const base = { puntos: 300, apilados: 300, duracionMs: 60_000 };
    expect(partidaValida({ ...base, poderes: 4 }, PESA_RUN)).toMatchObject({ poderes: 4 });
    expect(partidaValida({ ...base, dorados: 3 }, BOX_JUMP)).toMatchObject({ dorados: 3 });
    const mala = partidaValida({ ...base, poderes: 9, vehiculos: -1, dorados: 1.5 }, PESA_RUN);
    expect(mala).not.toBeNull();
    expect(mala).not.toHaveProperty("poderes");
    expect(mala).not.toHaveProperty("vehiculos");
    expect(mala).not.toHaveProperty("dorados");
  });

  it("acepta una partida posible", () => {
    expect(partidaValida({ puntos: 30, apilados: 20, duracionMs: 40_000 })).toEqual({ puntos: 30, apilados: 20, duracionMs: 40_000, revividas: 0 });
  });
  it("rechaza puntos imposibles, discos demasiado rápidos o datos raros", () => {
    expect(partidaValida({ puntos: 50, apilados: 20, duracionMs: 40_000 })).toBeNull(); // más del doble
    expect(partidaValida({ puntos: 10, apilados: 20, duracionMs: 40_000 })).toBeNull(); // menos de uno por disco
    expect(partidaValida({ puntos: 20, apilados: 20, duracionMs: 1_000 })).toBeNull(); // 50 ms por disco
    expect(partidaValida({ puntos: 1.5, apilados: 1, duracionMs: 1_000 })).toBeNull();
    expect(partidaValida({ puntos: -1, apilados: 0, duracionMs: 0 })).toBeNull();
    expect(partidaValida("999999")).toBeNull();
    expect(partidaValida(null)).toBeNull();
  });
});

describe("nombreVisible", () => {
  it("el nombre completo, sin espacios de sobra", () => {
    expect(nombreVisible("  Valeria   Ruiz Pérez ")).toBe("Valeria Ruiz Pérez");
    expect(nombreVisible(" ")).toBe("Sin nombre");
  });
});

describe("armarTabla", () => {
  const r = (clienteId: string, nombre: string, mejor: number): Registro => ({ clienteId, nombre, mejor });
  it("la mejor de cada quien, de mayor a menor; los empates comparten lugar; quien no ha puntuado no sale", () => {
    const t = armarTabla([r("a", "Ana Soto", 40), r("b", "Bety Cruz", 60), r("c", "Caro Díaz", 40), r("d", "Dani Paz", 0), r("e", "Eva Luna", 12)], "a");
    expect(t.filas.map((f) => [f.puesto, f.nombre, f.puntos])).toEqual([
      [1, "Bety Cruz", 60], [2, "Ana Soto", 40], [2, "Caro Díaz", 40], [4, "Eva Luna", 12],
    ]);
    expect(t.filas.filter((f) => f.esTuyo).map((f) => f.nombre)).toEqual(["Ana Soto"]);
    expect(t.tuMejor).toBe(40);
  });
  it("quien no ha jugado: récord 0 y no sale en la tabla", () => {
    const t = armarTabla([r("a", "Ana Soto", 40)], "z");
    expect(t.tuMejor).toBe(0);
    expect(t.filas.some((f) => f.esTuyo)).toBe(false);
  });
});

describe("superadas: a quién avisar que la rebasaron", () => {
  const r = (clienteId: string, mejor: number): Registro => ({ clienteId, nombre: clienteId, mejor });
  const regs = [r("yo", 30), r("said", 25), r("ana", 20), r("eva", 12), r("lia", 30), r("nueva", 0)];
  it("quienes estaban arriba o empatadas y quedaron abajo del nuevo récord", () => {
    // Iba en 18 y hace 30: rebasa a Said (25) y a Ana (20); Eva ya iba abajo; Lía empata (30), no la rebasa.
    expect(superadas(regs, "yo", 18, 30).sort()).toEqual(["ana", "said"]);
  });
  it("un empate previo que ahora rompe sí cuenta", () => {
    expect(superadas(regs, "yo", 25, 26)).toEqual(["said"]);
  });
  it("sin récord nuevo, nadie; quien no ha jugado tampoco", () => {
    expect(superadas(regs, "yo", 30, 30)).toEqual([]);
    expect(superadas(regs, "yo", 0, 5)).toEqual([]);
  });
});

describe("avisoSuperada", () => {
  it("con su nombre, el texto pedido, abre el juego y su id no se repite", () => {
    const a = avisoSuperada("said", "bogue", "  Bogue   López ", 31);
    expect(a.titulo).toBe("Bogue López te ha superado en Torre de discos");
    expect(a.texto).toBe("¡Juega para intentar quitarle su lugar en el marcador!");
    expect(a.abrir).toEqual({ ventana: "juego" });
    expect(a.id).toBe("auto_torreDiscos_said_bogue_31");
    expect(a.id).toMatch(/^[A-Za-z0-9_:.-]{1,200}$/);
  });
});

describe("Kettlebell Bird", () => {
  it("cada barra es un punto y tarda al menos 0.35 s (el nivel más alto va a ~0.47 s)", () => {
    expect(partidaValida({ puntos: 20, apilados: 20, duracionMs: 15_000 }, KETTLEBELL_BIRD)).toEqual({ puntos: 20, apilados: 20, duracionMs: 15_000, revividas: 0 });
    expect(partidaValida({ puntos: 40, apilados: 20, duracionMs: 15_000 }, KETTLEBELL_BIRD)).toBeNull();
    expect(partidaValida({ puntos: 20, apilados: 20, duracionMs: 9_500 }, KETTLEBELL_BIRD)).not.toBeNull();
    expect(partidaValida({ puntos: 20, apilados: 20, duracionMs: 5_000 }, KETTLEBELL_BIRD)).toBeNull();
  });
  it("su aviso dice el juego y abre su ventana; no choca con los de Torre de discos", () => {
    const a = avisoSuperada("said", "bogue", "Bogue", 31, KETTLEBELL_BIRD);
    expect(a.titulo).toBe("Bogue te ha superado en Fit Bird");
    expect(a.abrir).toEqual({ ventana: "kettlebell" });
    expect(a.id).toBe("auto_kettlebellBird_said_bogue_31");
    expect(avisoSuperada("said", "bogue", "Bogue", 31).id).toBe("auto_torreDiscos_said_bogue_31");
  });
});

describe("Box Jump", () => {
  it("cada metro es un punto; subir más rápido que el trampolín es imposible", () => {
    expect(partidaValida({ puntos: 120, apilados: 120, duracionMs: 60_000 }, BOX_JUMP)).not.toBeNull();
    expect(partidaValida({ puntos: 120, apilados: 120, duracionMs: 3_000 }, BOX_JUMP)).toBeNull();
    expect(partidaValida({ puntos: 240, apilados: 120, duracionMs: 60_000 }, BOX_JUMP)).toBeNull();
  });
  it("su aviso dice el juego y abre su ventana", () => {
    const a = avisoSuperada("said", "bogue", "Bogue", 87, BOX_JUMP);
    expect(a.titulo).toBe("Bogue te ha superado en Jumper");
    expect(a.abrir).toEqual({ ventana: "boxjump" });
    expect(a.id).toBe("auto_boxJump_said_bogue_87");
  });
});

describe("Correle pa", () => {
  it("metros y batidos son puntos; más rápido que corriendo a tope con batidos es imposible", () => {
    expect(partidaValida({ puntos: 1500, apilados: 1500, duracionMs: 90_000 }, PESA_RUN)).not.toBeNull();
    expect(partidaValida({ puntos: 1500, apilados: 1500, duracionMs: 4_000 }, PESA_RUN)).toBeNull();
    expect(partidaValida({ puntos: 3000, apilados: 1500, duracionMs: 90_000 }, PESA_RUN)).toBeNull();
  });
  it("su aviso dice el juego y abre su ventana", () => {
    const a = avisoSuperada("said", "bogue", "Bogue", 640, PESA_RUN);
    expect(a.titulo).toBe("Bogue te ha superado en Correle pa");
    expect(a.abrir).toEqual({ ventana: "pesarun" });
    expect(a.id).toBe("auto_pesaRun_said_bogue_640");
  });
});

describe("Correle pa: puntuaciones altas", () => {
  it("acepta partidas de más de 2000 puntos (antes se rechazaban y no se guardaban)", () => {
    expect(partidaValida({ puntos: 2500, apilados: 2500, duracionMs: 120_000 }, PESA_RUN)).not.toBeNull();
    expect(partidaValida({ puntos: 15_000, apilados: 15_000, duracionMs: 600_000 }, PESA_RUN)).not.toBeNull();
    // Sigue rechazando lo imposible: demasiados puntos para el tiempo jugado.
    expect(partidaValida({ puntos: 25_000, apilados: 25_000, duracionMs: 60_000 }, PESA_RUN)).toBeNull();
  });
  it("acepta una partida a tope de velocidad con el x2 (poderes, 2026-12-09): ~233 puntos por segundo", () => {
    expect(partidaValida({ puntos: 14_000, apilados: 14_000, duracionMs: 60_000 }, PESA_RUN)).not.toBeNull();
  });
  it("Torre de discos conserva su tope", () => {
    expect(partidaValida({ puntos: 2001, apilados: 2001, duracionMs: 3_000_000 })).toBeNull();
  });
});

describe("armarTabla con banners", () => {
  it("pone el banner de quien trae uno", () => {
    const t = armarTabla([{ clienteId: "a", nombre: "Ana", mejor: 5 }, { clienteId: "b", nombre: "Beto", mejor: 3 }], "a", new Map([["b", "sakura"]]));
    expect(t.filas[0]).not.toHaveProperty("banner");
    expect(t.filas[1].banner).toBe("sakura");
  });
});

describe("revividas en el récord", () => {
  it("se aceptan de 0 a 3; las páginas viejas no la mandan y cuenta como 0", () => {
    expect(partidaValida({ puntos: 10, apilados: 10, duracionMs: 20_000, revividas: 2 })?.revividas).toBe(2);
    expect(partidaValida({ puntos: 10, apilados: 10, duracionMs: 20_000 })?.revividas).toBe(0);
    expect(partidaValida({ puntos: 10, apilados: 10, duracionMs: 20_000, revividas: 4 })).toBeNull();
    expect(partidaValida({ puntos: 10, apilados: 10, duracionMs: 20_000, revividas: 1.5 })).toBeNull();
  });

  it("un récord nuevo trae las suyas; empatarlo con menos lo limpia; lo demás no las cambia", () => {
    const antes = { clienteId: "a", nombre: "A", mejor: 30, revividas: 2 };
    const p = (apilados: number, revividas: number) => ({ puntos: apilados, apilados, duracionMs: 1e6, revividas });
    expect(revividasDelRecord(antes, p(31, 0))).toBe(0);
    expect(revividasDelRecord(antes, p(31, 3))).toBe(3);
    expect(revividasDelRecord(antes, p(30, 1))).toBe(1);
    expect(revividasDelRecord(antes, p(30, 3))).toBeUndefined();
    expect(revividasDelRecord(antes, p(12, 0))).toBeUndefined();
  });

  it("la tabla las muestra solo si usó alguna", () => {
    const t = armarTabla([
      { clienteId: "a", nombre: "Oscar Said", mejor: 30, revividas: 2 },
      { clienteId: "b", nombre: "Grecia", mejor: 25, revividas: 0 },
    ], "a");
    expect(t.filas[0]).toMatchObject({ nombre: "Oscar Said", puntos: 30, revividas: 2 });
    expect(t.filas[1]).not.toHaveProperty("revividas");
  });
});
