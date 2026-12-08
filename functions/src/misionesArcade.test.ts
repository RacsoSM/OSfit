import { describe, expect, it } from "vitest";
import {
  DIARIAS, PREMIOS, SEMANALES, alDia, avanceDe, contadoresVacios, juegoDelDia, misionesDeLaSemana, misionesDelDia,
  redondearUmbral, sortear, textoDe,
} from "./misionesArcade";

const extra = { juego: "kettlebellBird", umbral: 320, liderAhora8h: false };

describe("sorteo de misiones", () => {
  it("con la misma semilla sale lo mismo, sin repetir", () => {
    const a = sortear(["a", "b", "c", "d", "e"], 3, "2026-12-08");
    expect(a).toEqual(sortear(["a", "b", "c", "d", "e"], 3, "2026-12-08"));
    expect(new Set(a).size).toBe(3);
  });

  it("2 diarias y 3 semanales de su lista", () => {
    const d = misionesDelDia("2026-12-08");
    expect(d).toHaveLength(2);
    expect(d.every((x) => DIARIAS.includes(x))).toBe(true);
    const s = misionesDeLaSemana("2026-12-07");
    expect(s).toHaveLength(3);
    expect(s.every((x) => SEMANALES.includes(x))).toBe(true);
  });

  it("el juego del día es uno de los 5 y el mismo todo el día", () => {
    expect(juegoDelDia("2026-12-08")).toEqual(juegoDelDia("2026-12-08"));
    expect(["torreDiscos", "kettlebellBird", "boxJump", "pesaRun", "turboShake"]).toContain(juegoDelDia("2026-12-08").clave);
  });
});

describe("premios y umbral", () => {
  it("premios chicos: vida, 1 o 2 monedas", () => {
    expect(PREMIOS.alcanzaX).toEqual({ monedas: 1, vidas: 0 });
    expect(PREMIOS.lider8h).toEqual({ monedas: 2, vidas: 0 });
    expect(PREMIOS.cincoJuegos).toEqual({ monedas: 0, vidas: 1 });
    expect(PREMIOS.veintePartidas).toEqual({ monedas: 0, vidas: 1 });
  });

  it("el promedio se redondea a un número limpio; sin datos, 1", () => {
    expect(redondearUmbral(87)).toBe(85);
    expect(redondearUmbral(342)).toBe(340);
    expect(redondearUmbral(1234)).toBe(1250);
    expect(redondearUmbral(0)).toBe(1);
    expect(redondearUmbral(Number.NaN)).toBe(1);
  });
});

describe("avance", () => {
  const c = { ...contadoresVacios("2026-12-08", "2026-12-07"), juegosDia: ["a", "b", "c"], mejorDiaPorJuego: { kettlebellBird: 330 } };

  it("juega los 5 juegos: cuántos distintos llevas", () => {
    expect(avanceDe("cincoJuegos", c, extra)).toEqual({ avance: 3, meta: 5 });
  });

  it("alcanza X: cumplida cuando tu mejor de hoy en ese juego llega a X", () => {
    expect(avanceDe("alcanzaX", c, extra)).toEqual({ avance: 1, meta: 1 });
    expect(avanceDe("alcanzaX", c, { ...extra, umbral: 400 })).toEqual({ avance: 0, meta: 1 });
  });

  it("el texto lleva el juego y el número", () => {
    expect(textoDe("alcanzaX", { juegoNombre: "Fit Bird", umbral: 320 })).toBe("Alcanza 320 puntos en Fit Bird");
    expect(textoDe("tresDelJuego", { juegoNombre: "Fit Bird", umbral: 320 })).toBe("Juega 3 partidas de Fit Bird");
  });
});

describe("alDia: lo del día y la semana empieza de cero cuando cambian", () => {
  it("día nuevo: cero lo diario, se queda lo semanal", () => {
    const c = { ...contadoresVacios("2026-12-08", "2026-12-07"), partidasDia: 5, partidasSemana: 9, reclamadas: ["2026-12-08:ochoPartidas"] };
    const d = alDia(c, "2026-12-09", "2026-12-07");
    expect(d.partidasDia).toBe(0);
    expect(d.partidasSemana).toBe(9);
    expect(d.dia).toBe("2026-12-09");
  });

  it("semana nueva: cero también lo semanal", () => {
    const c = { ...contadoresVacios("2026-12-13", "2026-12-07"), partidasSemana: 9, lider8h: true };
    const d = alDia(c, "2026-12-14", "2026-12-14");
    expect(d.partidasSemana).toBe(0);
    expect(d.lider8h).toBe(false);
  });
});
