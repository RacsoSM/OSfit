import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { interpretarDictado, normalizar, type EjercicioBanco } from "./vozSeries";

const BANCO: EjercicioBanco[] = JSON.parse(readFileSync(join(__dirname, "../semilla/ejercicios.json"), "utf8"));

/** Las series como texto corto ("60x10"), para que los casos se lean como las notas del entrenador. */
function resumen(texto: string, delDia: string[] = []) {
  const r = interpretarDictado(texto, BANCO, delDia);
  return {
    ejercicios: r.ejercicios.map((e) => `${e.ejercicioId}: ${e.series.map((s) => `${s.peso}${s.unidad === "kg" ? "" : " " + s.unidad}x${s.reps}`).join(", ")}`),
    dudas: r.dudas,
  };
}

describe("normalizar", () => {
  it("quita acentos, mayusculas y puntuacion pero deja el punto decimal", () => {
    expect(normalizar("Hice Press Inclinado, 27.5 kilos por 10.")).toBe("hice press inclinado 27.5 kilos por 10");
  });
  it("pasa a cifras los numeros dichos con letra", () => {
    expect(normalizar("siete barras por seis")).toBe("7 barras por 6");
    expect(normalizar("treinta y cinco kilos por doce")).toBe("35 kilos por 12");
    expect(normalizar("ciento veinte por ocho")).toBe("120 por 8");
    expect(normalizar("veintisiete y medio por diez")).toBe("27.5 por 10");
  });
});

// Las transcripciones reales de Whisper (con la lista de ejercicios como pista) de los audios de
// prueba del entrenador, 15 dic 2026. Incluyen el ruido que deja la pista ("Ejemplo, ...").
describe("interpretarDictado con los audios de prueba", () => {
  it("1: sentadilla en Smith, aunque arranque con ruido de la pista", () => {
    expect(resumen("Ejercicios y sentadilla en Smith, 60 kilos por 10 repeticiones, luego 70 kilos por 8 repeticiones y luego 80 kilos por 6.")).toEqual({
      ejercicios: ["sentadilla-smith: 60x10, 70x8, 80x6"], dudas: [],
    });
  });
  it("2: press banca con conectores entre series", () => {
    expect(resumen("Luego hice press banca, empecé con 60 kilos por 10 repeticiones, luego hice 65 por 8 y acabé con 90 por 3.").ejercicios)
      .toEqual(["press-banca: 60x10, 65x8, 90x3"]);
  });
  it("3: press inclinado con mancuernas y un peso con decimal", () => {
    expect(resumen("Hice press inclinado con mancuernas, hice 25 kilos por 8, luego 27.5 kilos por 10, y luego 30 kilos por 6.").ejercicios)
      .toEqual(["press-inclinado-mancuernas: 25x8, 27.5x10, 30x6"]);
  });
  it("4: dos ejercicios en un audio, con 'por cada pierna' y 'los mismos 15'", () => {
    expect(resumen("Luego de eso hice una sentadilla búlgara, hice con los siguientes pesos, 15 kilos por cada pierna, 8 repeticiones, luego con los mismos 15 kilos hice 6 y luego con los mismos 15 hice 10. Y después de ese hice una patada para glúteo con 60 kilos por 5, 70 kilos por 8 y 80 kilos por 3.")).toEqual({
      ejercicios: ["sentadilla-bulgara: 15x8, 15x6, 15x10", "patada-gluteo-maquina: 60x5, 70x8, 80x3"], dudas: [],
    });
  });
  it("5: prensa y extension con barritas", () => {
    expect(resumen("Hice la prensa con 120 kilos por 8, luego con 160 kilos por 6 y luego con 200 kilos por 4. Y luego de eso hice extensión para cuádriceps con 8 barritas por 10 repeticiones, luego 10 barritas por 5 y luego 12 barritas por 6.").ejercicios)
      .toEqual(["prensa: 120x8, 160x6, 200x4", "extension-cuadriceps: 8 barrasx10, 10 barrasx5, 12 barrasx6"]);
  });
  it("6: '3 series de 15 kilos por 8' repite la serie tres veces", () => {
    expect(resumen("Dice press militar, 3 series de 15 kilos por 8 repeticiones.").ejercicios).toEqual(["press-militar: 15x8, 15x8, 15x8"]);
  });
  it("7: pec deck con barras y numeros con letra", () => {
    expect(resumen("Hice el pec deck con siete barras por seis repeticiones.").ejercicios).toEqual(["pec-deck: 7 barrasx6"]);
  });
  it("las series sin unidad heredan la de la primera serie del mismo ejercicio", () => {
    expect(resumen("hice jalon al pecho con 9 barras por 12, luego 10 por 10 y 11 por 8").ejercicios)
      .toEqual(["jalon-al-pecho: 9 barrasx12, 10 barrasx10, 11 barrasx8"]);
  });
  it("8 y 9: una correccion a media frase se queda con el ultimo peso", () => {
    expect(resumen("Ejemplo, hice hip thrust con 60 kilos, no. 75 kilos por 8.").ejercicios).toEqual(["hip-thrust: 75x8"]);
    expect(resumen("Press banca, 70 kilos, no, 75 kilos por 8.").ejercicios).toEqual(["press-banca: 75x8"]);
  });
});

describe("interpretarDictado marca duda en vez de adivinar", () => {
  it("si no reconoce ningun ejercicio", () => {
    const r = interpretarDictado("hice el aparato raro 20 por 10", BANCO);
    expect(r.ejercicios).toEqual([]);
    expect(r.dudas.length).toBeGreaterThan(0);
  });
  it("si sobran numeros y no se pueden emparejar peso con repeticiones", () => {
    expect(interpretarDictado("press banca 60 por 10 65", BANCO).dudas.length).toBeGreaterThan(0);
  });
  it("si dijo cuantas series hizo y no coinciden con las que se entendieron", () => {
    expect(interpretarDictado("hice 3 series de press banca 60 por 10 y 65 por 8", BANCO).dudas.length).toBeGreaterThan(0);
    expect(interpretarDictado("hice 2 series de press banca 60 por 10 y 65 por 8", BANCO).dudas).toEqual([]);
  });
  it("si un peso o unas repeticiones no son creibles", () => {
    expect(interpretarDictado("press banca 600 por 10", BANCO).dudas.length).toBeGreaterThan(0);
    expect(interpretarDictado("press banca 60 por 300", BANCO).dudas.length).toBeGreaterThan(0);
  });
});

describe("la rutina del dia desempata", () => {
  it("sin rutina gana el nombre que coincide completo", () => {
    expect(interpretarDictado("hice patada de gluteo en polea 20 por 12", BANCO).ejercicios[0]?.ejercicioId).toBe("patada-gluteo-polea");
    expect(interpretarDictado("hice hip thrust en maquina 60 por 10", BANCO).ejercicios[0]?.ejercicioId).toBe("hip-thrust-maquina");
  });
  it("un nombre recortado se va al ejercicio de la rutina que empieza igual", () => {
    expect(interpretarDictado("hice hip thrust en maquina 60 por 10", BANCO, ["hip-thrust-maquina-discos"]).ejercicios[0]?.ejercicioId)
      .toBe("hip-thrust-maquina-discos");
    expect(interpretarDictado("hice extension 30 por 12", BANCO, ["extension-cuadriceps-unilateral"]).ejercicios[0]?.ejercicioId)
      .toBe("extension-cuadriceps-unilateral");
  });
  it("la rutina no se queda con un ejercicio distinto que se dijo completo", () => {
    expect(interpretarDictado("hice press banca 60 por 10", BANCO, ["press-militar-sentado"]).ejercicios[0]?.ejercicioId).toBe("press-banca");
    expect(interpretarDictado("sentadilla smith 60 por 10", BANCO, ["sentadilla-bulgara"]).ejercicios[0]?.ejercicioId).toBe("sentadilla-smith");
  });
});
