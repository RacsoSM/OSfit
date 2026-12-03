import { describe, expect, it } from "vitest";
import { nivelDeExperiencia, recomendarRutina, type PlantillaVisible, type Respuestas } from "./recomendarRutina";

const dias = (n: number) => Array.from({ length: n }, (_, i) => ({ nombreDia: `Día ${i + 1}`, ejercicios: [] }));
const plantilla = (id: string, n: number, etiquetas: PlantillaVisible["etiquetas"]): PlantillaVisible =>
  ({ id, nombre: id, dias: dias(n), etiquetas });

const respuestas: Respuestas = { objetivo: "musculo", experiencia: "6a24", dias: 4, minutos: 60, zona: "pierna", molestias: [] };

describe("nivelDeExperiencia", () => {
  it("traduce cuánto lleva entrenando a un nivel", () => {
    expect(nivelDeExperiencia("empiezo")).toBe("principiante");
    expect(nivelDeExperiencia("menos6")).toBe("principiante");
    expect(nivelDeExperiencia("6a24")).toBe("intermedio");
    expect(nivelDeExperiencia("mas2")).toBe("avanzado");
  });
});

describe("recomendarRutina", () => {
  it("descarta las que evitan una molestia que marcó", () => {
    const r = recomendarRutina([plantilla("a", 4, { objetivos: ["musculo"], nivel: "intermedio", zona: "pierna", evita: ["rodilla"] })],
      { ...respuestas, molestias: ["rodilla"] });
    expect(r.mejor).toBeNull();
  });

  it("descarta las de más días de los que puede venir", () => {
    const r = recomendarRutina([plantilla("cinco", 5, {}), plantilla("tres", 3, {})], respuestas);
    expect(r.mejor?.plantilla.id).toBe("tres");
    expect(r.alternativas).toEqual([]);
  });

  it("gana la que más coincide y da sus razones", () => {
    const r = recomendarRutina([
      plantilla("fuerza", 4, { objetivos: ["fuerza"], nivel: "avanzado", zona: "superior" }),
      plantilla("gluteo", 4, { objetivos: ["musculo"], nivel: "intermedio", zona: "pierna", minutos: 60 }),
    ], respuestas);
    expect(r.mejor?.plantilla.id).toBe("gluteo");
    expect(r.mejor?.puntaje).toBe(3 + 2 + 2 + 2 + 1);
    expect(r.mejor?.razones).toEqual([
      "Pensada para ganar músculo",
      "Para tu nivel: intermedio",
      "Enfocada en pierna y glúteo",
      "4 días, los que vienes",
      "Cabe en tus 60 min",
    ]);
    expect(r.alternativas.map((a) => a.plantilla.id)).toEqual(["fuerza"]);
  });

  it("un nivel de distancia suma la mitad", () => {
    const r = recomendarRutina([plantilla("a", 2, { nivel: "avanzado" })], respuestas);
    expect(r.mejor?.puntaje).toBe(1);
  });

  it("en empate gana la de más días y da hasta 2 alternativas", () => {
    const r = recomendarRutina([plantilla("dos", 2, {}), plantilla("tres", 3, {}), plantilla("uno", 1, {}), plantilla("otra2", 2, {})], respuestas);
    expect(r.mejor?.plantilla.id).toBe("tres");
    expect(r.alternativas).toHaveLength(2);
    expect(r.alternativas[0]!.plantilla.dias.length).toBe(2);
  });

  it("con 2 horas o más le cabe cualquier duración", () => {
    const r = recomendarRutina([plantilla("larguisima", 4, { minutos: 150 })], { ...respuestas, minutos: 120 });
    expect(r.mejor?.razones).toContain("Cabe en tus 2 horas o más");
  });

  it("las que duran más de lo que tiene no suman por minutos", () => {
    const r = recomendarRutina([plantilla("larga", 4, { minutos: 90 })], respuestas);
    expect(r.mejor?.puntaje).toBe(2);
  });

  it("una plantilla sin días no se recomienda", () => {
    expect(recomendarRutina([plantilla("vacia", 0, {})], respuestas).mejor).toBeNull();
  });
});

describe("recomendarRutina — principales", () => {
  const principal = (id: string, n: number, extra: PlantillaVisible["etiquetas"] = {}) =>
    plantilla(id, n, { objetivos: [], nivel: "intermedio", zona: "parejo", minutos: 90, principal: true, ...extra });

  it("una principal de su nivel y sus días gana aunque no coincida objetivo, tiempo ni zona", () => {
    const r = recomendarRutina([
      plantilla("gluteo", 4, { objetivos: ["musculo"], nivel: "intermedio", zona: "pierna", minutos: 60 }),
      principal("upper", 4),
    ], respuestas);
    expect(r.mejor?.plantilla.id).toBe("upper");
    expect(r.mejor?.razones[0]).toBe("Una de nuestras rutinas principales");
  });

  it("entre principales, la de pierna gana a quien eligió pierna; la pareja, a quien eligió parejo", () => {
    const todas = [principal("pierna3", 5, { zona: "pierna", mujeres: true }), principal("ppl-ul", 5)];
    expect(recomendarRutina(todas, { ...respuestas, dias: 5, zona: "pierna" }, "H").mejor?.plantilla.id).toBe("pierna3");
    expect(recomendarRutina(todas, { ...respuestas, dias: 5, zona: "parejo" }, "H").mejor?.plantilla.id).toBe("ppl-ul");
  });

  it("a una mujer le sale primero la de mujeres aunque eligiera parejo", () => {
    const todas = [principal("pierna3", 5, { zona: "pierna", mujeres: true }), principal("ppl-ul", 5)];
    expect(recomendarRutina(todas, { ...respuestas, dias: 5, zona: "parejo" }, "M").mejor?.plantilla.id).toBe("pierna3");
  });

  it("los días y las molestias siguen mandando", () => {
    const todas = [principal("seis", 6), principal("rodilla", 4, { evita: ["rodilla"] })];
    expect(recomendarRutina(todas, { ...respuestas, molestias: ["rodilla"] }).mejor).toBeNull();
  });
});
