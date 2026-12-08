import { beforeEach, describe, expect, it, vi } from "vitest";
import { _ponerMisiones } from "./misionesArcade";
import { _reiniciarEnJuego, alEmpezarPartida, alPuntos, quitarYaAvisados } from "./misionesEnJuego";

const m = (c: Record<string, unknown>) => ({ texto: "", avance: 0, meta: 1, premio: { monedas: 1, vidas: 0 }, cumplida: false, reclamada: false, detalle: {}, ...c });
const datos = () => ({
  fecha: "2026-12-08",
  hoy: [
    m({ id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 4, meta: 8 }),
    m({ id: "alcanzaX", texto: "Alcanza 320 puntos en Fit Bird", detalle: { juego: "kettlebellBird", umbral: 320 } }),
  ],
  semana: [
    m({ id: "cincoJuegos", texto: "Juega los 5 juegos al menos una vez", avance: 1, meta: 5, detalle: { juegos: ["boxJump"] } }),
    m({ id: "recordTres", texto: "Supera tu récord en 3 juegos distintos", avance: 1, meta: 3, detalle: { juegos: ["pesaRun"] } }),
    m({ id: "cuatroDias", texto: "Juega el Arcade 4 días distintos de la semana", avance: 2, meta: 4, detalle: { juegos: ["2026-12-07", "2026-12-08"] } }),
  ],
  renuevaDia: "x", renuevaSemana: "y", porReclamar: 0,
});

let vistos: string[];
const avisar = (a?: { texto: string; avance: number; meta: number; cumplida: boolean }[]) => { for (const x of a ?? []) vistos.push(`${x.texto} ${x.avance}/${x.meta}${x.cumplida ? " cumplida" : ""}`); };

beforeEach(() => { vistos = []; _reiniciarEnJuego(); _ponerMisiones(datos() as never); vi.useFakeTimers(); });

describe("al empezar la partida (unos segundos después)", () => {
  it("avisan las de jugar partidas que esta partida mueve", () => {
    alEmpezarPartida("kettlebellBird", avisar);
    expect(vistos).toEqual([]);
    vi.advanceTimersByTime(3000);
    expect(vistos).toEqual([
      "Juega 8 partidas en cualquier juego 5/8",
      "Juega los 5 juegos al menos una vez 2/5",
    ]);
  });

  it("un juego que ya jugaste hoy no suma a los 5 juegos, y el día ya contado no suma", () => {
    alEmpezarPartida("boxJump", avisar);
    vi.advanceTimersByTime(3000);
    expect(vistos).toEqual(["Juega 8 partidas en cualquier juego 5/8"]);
  });

  it("la siguiente partida sigue contando desde lo ya avisado", () => {
    alEmpezarPartida("boxJump", avisar);
    vi.advanceTimersByTime(3000);
    alEmpezarPartida("boxJump", avisar);
    vi.advanceTimersByTime(3000);
    expect(vistos.at(-1)).toBe("Juega 8 partidas en cualquier juego 6/8");
  });
});

describe("a mitad de la partida, por puntos", () => {
  it("al llegar a X en el juego del día, en ese momento y una sola vez", () => {
    alEmpezarPartida("kettlebellBird", () => {});
    alPuntos("kettlebellBird", 300, 500, avisar);
    expect(vistos).toEqual([]);
    alPuntos("kettlebellBird", 320, 500, avisar);
    alPuntos("kettlebellBird", 330, 500, avisar);
    expect(vistos).toEqual(["Alcanza 320 puntos en Fit Bird 1/1 cumplida"]);
  });

  it("al rebasar tu récord en un juego nuevo para la semana suma a los 3 juegos", () => {
    alEmpezarPartida("turboShake", () => {});
    alPuntos("turboShake", 90, 100, avisar);
    alPuntos("turboShake", 101, 100, avisar);
    expect(vistos).toEqual(["Supera tu récord en 3 juegos distintos 2/3"]);
  });

  it("sin tu récord a la mano, no adivina", () => {
    alEmpezarPartida("turboShake", () => {});
    alPuntos("turboShake", 500, undefined, avisar);
    expect(vistos).toEqual([]);
  });
});

describe("al terminar: lo que ya se avisó no se repite", () => {
  it("quita de lo que manda el servidor lo ya avisado con el mismo avance", () => {
    alEmpezarPartida("kettlebellBird", avisar);
    vi.advanceTimersByTime(3000);
    const delServidor = [
      { id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 5, meta: 8, cumplida: false },
      { id: "unRobo", texto: "Intenta un robo", avance: 1, meta: 1, cumplida: true },
    ];
    expect(quitarYaAvisados(delServidor).map((x) => x.id)).toEqual(["unRobo"]);
  });
});
