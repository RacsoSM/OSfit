import { describe, expect, it } from "vitest";
import { JUEGOS_SEMANA, abrirCofreEn, agregarAlCofre, avisoCofre, mesSinFaltas, premiosArcade, premiosGym, semanaSinFaltas } from "./cofre";
import { HIT_IT, PESA_RUN, TURBO_SHAKE } from "./juegoDiscos";
import type { AsistenciaParaPoderes } from "./rachaPoderes";
import { BANNERS, carteraDesdeDoc, type PremioCofre } from "./tiendaArcade";

const vino = (fecha: string): AsistenciaParaPoderes => ({ fecha, asistio: true, justificada: false });
const falto = (fecha: string): AsistenciaParaPoderes => ({ fecha, asistio: false, justificada: false });
const semanaCompleta = (lunes: string): AsistenciaParaPoderes[] => [0, 1, 2, 3, 4].map((i) => vino(`${lunes.slice(0, 8)}${String(Number(lunes.slice(8)) + i).padStart(2, "0")}`));

describe("premios de la tabla semanal", () => {
  it("Hit It entra al reparto semanal", () => {
    expect(JUEGOS_SEMANA).toContain(HIT_IT);
    expect(JUEGOS_SEMANA).toContain(TURBO_SHAKE);
  });
  it("el id es por semana y juego; el empate se dice", () => {
    const p = premiosArcade(PESA_RUN, "2026-12-07", [{ clienteId: "a", puntos: 9 }, { clienteId: "b", puntos: 9 }, { clienteId: "c", puntos: 3 }]);
    expect(p).toEqual([
      { clienteId: "a", premio: { id: "arcade_2026-12-07_pesaRun", tipo: "arcade", texto: "1º en Correle pa (empate)", monedas: 10, vidas: 0 } },
      { clienteId: "b", premio: { id: "arcade_2026-12-07_pesaRun", tipo: "arcade", texto: "1º en Correle pa (empate)", monedas: 10, vidas: 0 } },
      { clienteId: "c", premio: { id: "arcade_2026-12-07_pesaRun", tipo: "arcade", texto: "2º en Correle pa", monedas: 6, vidas: 0 } },
    ]);
  });
});

describe("premios del gym", () => {
  it("1 moneda por entrenamiento desde la primera semana, una por día", () => {
    const p = premiosGym([vino("2026-12-04"), vino("2026-12-07"), vino("2026-12-07"), vino("2026-12-08")], "2026-12-09");
    expect(p.map((x) => x.id)).toEqual(["entreno_2026-12-07", "entreno_2026-12-08"]);
    expect(p.every((x) => x.monedas === 1)).toBe(true);
  });

  it("semana sin faltas: los 5 días hábiles; comodín, ruleta y entrenador no la rompen", () => {
    expect(semanaSinFaltas(semanaCompleta("2026-12-07"), "2026-12-07")).toBe(true);
    const con = (extra: Partial<AsistenciaParaPoderes>) => [...semanaCompleta("2026-12-07").slice(0, 4), { ...falto("2026-12-11"), ...extra }];
    expect(semanaSinFaltas(con({}), "2026-12-07")).toBe(false);
    expect(semanaSinFaltas(con({ justificada: true, justificadaPorCliente: true }), "2026-12-07")).toBe(true);
    expect(semanaSinFaltas(con({ comodinTienda: true, justificada: true }), "2026-12-07")).toBe(true);
    expect(semanaSinFaltas(con({ ganadaEnRuleta: true }), "2026-12-07")).toBe(true);
    expect(semanaSinFaltas(con({ justificada: true }), "2026-12-07")).toBe(true);
    // Un día hábil sin registro es falta.
    expect(semanaSinFaltas(semanaCompleta("2026-12-07").slice(0, 4), "2026-12-07")).toBe(false);
  });

  it("una semana toda justificada sin venir no cuenta", () => {
    const todo = [7, 8, 9, 10, 11].map((d) => ({ ...falto(`2026-12-${String(d).padStart(2, "0")}`), justificada: true }));
    expect(semanaSinFaltas(todo, "2026-12-07")).toBe(false);
  });

  it("el bono de la semana sale el lunes siguiente y el del mes el día 1", () => {
    expect(premiosGym(semanaCompleta("2026-12-07"), "2026-12-14").map((p) => p.id)).toContain("semana_2026-12-07");
    const dic: AsistenciaParaPoderes[] = [];
    for (let d = 1; d <= 31; d++) dic.push(vino(`2026-12-${String(d).padStart(2, "0")}`));
    expect(mesSinFaltas(dic, "2026-12")).toBe(true);
    expect(mesSinFaltas(dic.filter((a) => a.fecha !== "2026-12-15"), "2026-12")).toBe(false);
    const enero = premiosGym(dic, "2027-01-01");
    expect(enero.find((p) => p.id === "mes_2026-12")).toMatchObject({ monedas: 20, texto: "Mes sin faltas (diciembre)" });
  });
});

describe("el cofre", () => {
  const p = (id: string, monedas = 1, vidas = 0, tipo: PremioCofre["tipo"] = "entreno"): PremioCofre => ({ id, tipo, texto: id, monedas, vidas });

  it("no mete dos veces lo mismo, ni lo ya cobrado", () => {
    const c = { ...carteraDesdeDoc({}), cofre: [p("a")], cobrados: ["b"] };
    const r = agregarAlCofre(c, [p("a"), p("b"), p("c"), p("c")]);
    expect(r.nuevos.map((x) => x.id)).toEqual(["c"]);
    expect(r.cartera.cofre!.map((x) => x.id)).toEqual(["a", "c"]);
  });

  it("al abrirlo suma monedas y vidas, lo vacía y lo recuerda", () => {
    const c = { ...carteraDesdeDoc({ monedas: 24, vidas: 1 }), cofre: [p("x", 10, 0, "arcade"), p("y", 0, 1, "arcade"), p("z")] };
    const r = abrirCofreEn(c);
    expect(r.cartera).toMatchObject({ monedas: 35, vidas: 2, cofre: [], cobrados: ["x", "y", "z"] });
    expect(agregarAlCofre(r.cartera, [p("x")]).nuevos).toEqual([]);
  });

  it("los premios de jefe traen comodines y banners: el banner se sortea al abrir", () => {
    const jefe: PremioCofre = { id: "hitit_jefe_5", tipo: "jefe", texto: "Jefe 5 de Hit It", monedas: 0, vidas: 0, banners: 1 };
    const otro: PremioCofre = { id: "hitit_jefe_7", tipo: "jefe", texto: "Jefe 7 de Hit It", monedas: 0, vidas: 0, comodines: 1 };
    const c = { ...carteraDesdeDoc({ monedas: 2, comodines: 1 }), cofre: [jefe, otro] };
    const r = abrirCofreEn(c, () => 0);
    expect(r.cartera.comodines).toBe(2);
    expect(r.cartera.banners).toHaveLength(1);
    expect(r.abiertos[0]!.bannersDados).toEqual(r.cartera.banners);
    expect(r.cartera.cofre).toEqual([]);
  });
  it("solo abre los cofres de jefe, o solo los demás, según se pida", () => {
    const jefe: PremioCofre = { id: "hitit_jefe_1", tipo: "jefe", texto: "Jefe 1", monedas: 0, vidas: 1 };
    const c = { ...carteraDesdeDoc({ monedas: 0 }), cofre: [jefe, p("x", 10, 0, "arcade")] };
    const soloJefe = abrirCofreEn(c, () => 0, "jefe");
    expect(soloJefe.abiertos.map((x) => x.id)).toEqual(["hitit_jefe_1"]);
    expect(soloJefe.cartera).toMatchObject({ vidas: 1, monedas: 0 });
    expect(soloJefe.cartera.cofre!.map((x) => x.id)).toEqual(["x"]);
    const otros = abrirCofreEn(c, () => 0, "otros");
    expect(otros.abiertos.map((x) => x.id)).toEqual(["x"]);
    expect(otros.cartera.cofre!.map((x) => x.id)).toEqual(["hitit_jefe_1"]);
  });
  it("si ya tiene todos los banners, el del jefe da monedas", () => {
    const c = { ...carteraDesdeDoc({ monedas: 0, banners: [...BANNERS] }), cofre: [{ id: "hitit_jefe_5", tipo: "jefe" as const, texto: "Jefe 5", monedas: 0, vidas: 0, banners: 1 }] };
    const r = abrirCofreEn(c, () => 0);
    expect(r.cartera.monedas).toBe(5);
    expect(r.abiertos[0]!.bannersDados).toEqual([]);
  });

  it("avisa por los premios de la semana o el mes, no por cada entrenamiento", () => {
    expect(avisoCofre([p("e")])).toBeNull();
    expect(avisoCofre([{ id: "a", tipo: "arcade", texto: "1º en Correle pa (empate)", monedas: 10, vidas: 0 }])?.titulo).toBe("Quedaste 1º en Correle pa esta semana");
    expect(avisoCofre([{ id: "m", tipo: "mes", texto: "Mes", monedas: 20, vidas: 0 }])?.titulo).toBe("¡Un mes sin faltas!");
  });
});
