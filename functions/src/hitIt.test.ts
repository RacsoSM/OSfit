import { ASPECTOS } from "./aspectosArcade";
import { BANCOS_JEFES, JEFES, bancoDeNivel, cuchilloDelJefe } from "./jefesHitIt";
import { describe, expect, it } from "vitest";
import { MONEDAS_SI_TIENE_TODOS, NIVEL_MAXIMO, PREMIOS_JEFE, PUNTOS_MAXIMOS, cuchillosDeNivel, cuchillosHasta, puntuacionPosible, elegirBanner, jefeValido, jefesNuevos, sumarPremios } from "./hitIt";
import { BANNERS } from "./tiendaArcade";
import { HIT_IT, TORRE_DISCOS, partidaValida, registroDeJuego } from "./juegoDiscos";

describe("jefesNuevos", () => {
  it("un jefe cada 5 niveles, solo los que se pasan por primera vez", () => {
    expect(jefesNuevos(0, 4)).toEqual([]);
    expect(jefesNuevos(0, 5)).toEqual([1]);
    expect(jefesNuevos(4, 5)).toEqual([1]);
    expect(jefesNuevos(5, 9)).toEqual([]);
    expect(jefesNuevos(5, 10)).toEqual([2]);
    expect(jefesNuevos(3, 16)).toEqual([1, 2, 3]);
    expect(jefesNuevos(10, 10)).toEqual([]);
  });
  it("no pasa del jefe 20 aunque llegue un número mayor al último nivel", () => {
    expect(jefesNuevos(0, 999)).toHaveLength(20);
    expect(jefesNuevos(40, 60)).toEqual([9, 10, 11, 12]);
    expect(jefesNuevos(NIVEL_MAXIMO, NIVEL_MAXIMO)).toEqual([]);
  });
});

describe("premios de los jefes", () => {
  it("son los que pidió el entrenador", () => {
    expect(PREMIOS_JEFE).toHaveLength(20);
    expect(sumarPremios([1])).toEqual({ monedas: 0, vidas: 1, comodines: 0, banners: 0 });
    expect(sumarPremios([2, 3, 4])).toEqual({ monedas: 3, vidas: 0, comodines: 0, banners: 0 });
    expect(sumarPremios([5])).toEqual({ monedas: 0, vidas: 0, comodines: 0, banners: 1 });
    expect(sumarPremios([7])).toEqual({ monedas: 0, vidas: 0, comodines: 1, banners: 0 });
    expect(sumarPremios([9])).toEqual({ monedas: 0, vidas: 0, comodines: 0, banners: 1 });
    expect(sumarPremios([10])).toEqual({ monedas: 10, vidas: 0, comodines: 0, banners: 0 });
  });
  it("todos juntos suman lo mismo que cada uno", () => {
    expect(sumarPremios([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toEqual({ monedas: 15, vidas: 1, comodines: 1, banners: 2 });
  });
  it("un número de jefe que no existe no da nada", () => {
    expect(sumarPremios([0, 21])).toEqual({ monedas: 0, vidas: 0, comodines: 0, banners: 0 });
  });
  it("si ya tiene todos los banners se paga en monedas", () => {
    expect(MONEDAS_SI_TIENE_TODOS).toBe(5);
    expect(elegirBanner([...BANNERS], () => 0, true)).toBeNull();
  });
});

describe("elegirBanner", () => {
  it("elige uno que no tiene", () => {
    const tiene = BANNERS.filter((b) => b !== "pixel");
    expect(elegirBanner(tiene, () => 0.5, true)).toBe("pixel");
  });
  it("sin Navidad no sale ninguno de los de Navidad", () => {
    const sinNavidad = BANNERS.filter((b) => b !== "santa" && b !== "nieve" && b !== "grinch");
    expect(elegirBanner(sinNavidad, () => 0, false)).toBeNull();
    expect(elegirBanner(sinNavidad, () => 0, true)).toBe("santa");
  });
  it("el azar en 0.999 no se sale de la lista", () => {
    expect(elegirBanner([], () => 0.999, true)).toBe(BANNERS[BANNERS.length - 1]);
  });
});

describe("Hit It: partidas", () => {
  it("los cuchillos de los niveles suben juntos", () => {
    expect(cuchillosDeNivel(1, false)).toBe(6);
    expect(cuchillosDeNivel(5, false)).toBe(9);
    expect(cuchillosDeNivel(5, true)).toBe(10);
    expect(cuchillosHasta(0, false)).toBe(0);
    expect(cuchillosHasta(2, false)).toBe(12);
    expect(PUNTOS_MAXIMOS).toBe(cuchillosHasta(100, true));
  });
  it("los cuchillos tienen que cuadrar con el nivel", () => {
    expect(puntuacionPosible(0, 0)).toBe(true);
    expect(puntuacionPosible(5, 0)).toBe(true);
    expect(puntuacionPosible(6, 0)).toBe(false);
    expect(puntuacionPosible(12, 2)).toBe(true);
    expect(puntuacionPosible(11, 2)).toBe(false);
    expect(puntuacionPosible(cuchillosHasta(100, true), 100)).toBe(true);
    expect(puntuacionPosible(cuchillosHasta(100, true) + 1, 100)).toBe(false);
    expect(puntuacionPosible(12, 101)).toBe(false);
    expect(puntuacionPosible(12, 1.5)).toBe(false);
  });
  it("la partida trae nivel y el tiempo se exige por cuchillo", () => {
    expect(partidaValida({ puntos: 12, apilados: 12, nivel: 2, duracionMs: 12 * 60 }, HIT_IT)).toMatchObject({ apilados: 12, nivel: 2 });
    expect(partidaValida({ puntos: 12, apilados: 12, nivel: 2, duracionMs: 12 * 50 }, HIT_IT)).toBeNull();
    expect(partidaValida({ puntos: 12, apilados: 12, duracionMs: 99999 }, HIT_IT)).toBeNull();
    expect(partidaValida({ puntos: 12, apilados: 12, nivel: 1, duracionMs: 99999 }, HIT_IT)).toBeNull();
    expect(partidaValida({ puntos: PUNTOS_MAXIMOS + 1, apilados: PUNTOS_MAXIMOS + 1, nivel: 100, duracionMs: 99999999 }, HIT_IT)).toBeNull();
  });
  it("los otros juegos ignoran nivel", () => {
    expect(partidaValida({ puntos: 30, apilados: 20, duracionMs: 40_000, nivel: 5 })).not.toHaveProperty("nivel");
  });
  it("un registro de antes (en niveles) se lee como nivel y sus cuchillos mínimos", () => {
    const viejo = { clienteId: "a", nombre: "A", mejor: 3 };
    expect(registroDeJuego(HIT_IT, viejo)).toMatchObject({ nivelMejor: 3, mejor: 18 });
    expect(registroDeJuego(HIT_IT, { ...viejo, nivelMejor: 3, mejor: 30 })).toMatchObject({ nivelMejor: 3, mejor: 30 });
    expect(registroDeJuego(TORRE_DISCOS, viejo)).toBe(viejo);
  });
});

describe("el banco de jefes y sus cuchillos", () => {
  it("hay 10 bancos (cinco de 8 jefes y cinco de 4) sin repetir", () => {
    expect(BANCOS_JEFES).toHaveLength(10);
    expect(BANCOS_JEFES.slice(0, 5).every((b) => b.length === 8)).toBe(true);
    expect(BANCOS_JEFES.slice(5).every((b) => b.length === 4)).toBe(true);
    expect(new Set(JEFES.map((j) => j.id)).size).toBe(60);
  });

  it("cada jefe tiene su cuchillo propio, que no se vende, y hay 5 de tienda", () => {
    const cuchillos = ASPECTOS.filter((a) => a.ranura === "cuchillo");
    expect(cuchillos.filter((a) => a.soloJefe)).toHaveLength(60);
    expect(cuchillos.filter((a) => !a.soloJefe)).toHaveLength(5);
    expect(new Set(cuchillos.map((a) => a.id)).size).toBe(65);
    for (const j of JEFES) expect(cuchillos.find((a) => a.soloJefe === j.id)?.id).toBe(cuchilloDelJefe(j.id));
  });

  it("los dos niveles de jefe de cada decena comparten banco y cada decena tiene el suyo", () => {
    expect(bancoDeNivel(5)).toBe(0);
    expect(bancoDeNivel(10)).toBe(0);
    expect(bancoDeNivel(15)).toBe(1);
    expect(bancoDeNivel(50)).toBe(4);
    expect(bancoDeNivel(55)).toBe(5);
    expect(bancoDeNivel(100)).toBe(9);
  });

  it("solo vale un jefe del banco de ese nivel", () => {
    expect(jefeValido("manzana", 5)).toBe("manzana");
    expect(jefeValido("manzana", 10)).toBe("manzana");
    expect(jefeValido("manzana", 15)).toBeNull();
    expect(jefeValido("manzana", 55)).toBeNull();
    expect(jefeValido("hamburguesa", 55)).toBe("hamburguesa");
    expect(jefeValido("manzana", 7)).toBeNull();
    expect(jefeValido("reloj", 15)).toBe("reloj");
    expect(jefeValido("nada", 5)).toBeNull();
    expect(jefeValido("manzana", "5")).toBeNull();
    expect(jefeValido("manzana", 105)).toBeNull();
  });
});
