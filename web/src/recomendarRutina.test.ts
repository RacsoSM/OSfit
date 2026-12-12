import { describe, expect, it } from "vitest";
import { estructuraDe, nivelDeExperiencia, recomendarRutina, type PlantillaVisible, type Respuestas } from "./recomendarRutina";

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
    const todas = [principal("B13 · Pierna ×3", 5, { zona: "pierna", mujeres: true }), principal("B10 · PPL + Upper/Lower", 5)];
    expect(recomendarRutina(todas, { ...respuestas, dias: 5, zona: "pierna" }, "H").mejor?.plantilla.id).toBe("B13 · Pierna ×3");
    expect(recomendarRutina(todas, { ...respuestas, dias: 5, zona: "parejo" }, "H").mejor?.plantilla.id).toBe("B10 · PPL + Upper/Lower");
  });

  it("a una mujer le sale primero la de mujeres aunque eligiera parejo", () => {
    const todas = [principal("B13 · Pierna ×3", 5, { zona: "pierna", mujeres: true }), principal("B10 · PPL + Upper/Lower", 5)];
    expect(recomendarRutina(todas, { ...respuestas, dias: 5, zona: "parejo" }, "M").mejor?.plantilla.id).toBe("B13 · Pierna ×3");
  });

  it("los días y las molestias siguen mandando", () => {
    const todas = [principal("seis", 6), principal("rodilla", 4, { evita: ["rodilla"] })];
    expect(recomendarRutina(todas, { ...respuestas, molestias: ["rodilla"] }).mejor).toBeNull();
  });
});

describe("estructuraDe", () => {
  it("saca la estructura del nombre de la plantilla", () => {
    expect(estructuraDe("A1 · Full Body")).toBe("fullBody");
    expect(estructuraDe("A2 · Circuito cuerpo completo")).toBe("fullBody");
    expect(estructuraDe("B1 · Cuerpo completo")).toBe("fullBody");
    expect(estructuraDe("B8 · Upper/Lower")).toBe("upperLower");
    expect(estructuraDe("B9 · Push/Pull/Legs")).toBe("ppl");
    expect(estructuraDe("B10 · PPL + Upper/Lower")).toBe("ppl");
    expect(estructuraDe("C8 · Arnold Split")).toBe("arnold");
    expect(estructuraDe("B7 · Legs + Push/Pull")).toBe("legsPushPull");
    expect(estructuraDe("B13 · Pierna ×3")).toBe("legsPushPull");
    expect(estructuraDe("C3 · Glúteo")).toBe("otra");
  });
});

describe("recomendarRutina — estructura según los días", () => {
  const p = (nombre: string, n: number, extra: PlantillaVisible["etiquetas"] = {}) =>
    ({ id: nombre, nombre, dias: dias(n), etiquetas: { objetivos: [], nivel: "intermedio", zona: "parejo", minutos: 90, principal: true, ...extra } });
  const fullBody2 = p("A1 · Full Body", 2);
  const fullBody3 = p("A7 · Full Body", 3);
  const ppl3 = p("B9 · Push/Pull/Legs", 3);
  const arnold3 = p("B11 · Arnold Split", 3);
  const ul4 = p("B8 · Upper/Lower", 4);
  const legs5 = p("B7 · Legs + Push/Pull", 5);
  const todas = [fullBody2, fullBody3, ppl3, arnold3, ul4, legs5];

  it("con 2 días el full body va primero", () => {
    expect(recomendarRutina(todas, { ...respuestas, dias: 2 }).mejor?.plantilla.nombre).toBe("A1 · Full Body");
  });

  it("con 3 días van primero PPL y Arnold, y el full body queda de alternativa", () => {
    const r = recomendarRutina(todas, { ...respuestas, dias: 3, zona: "parejo" });
    expect([r.mejor, ...r.alternativas].slice(0, 2).map((x) => x?.plantilla.nombre).sort())
      .toEqual(["B11 · Arnold Split", "B9 · Push/Pull/Legs"]);
  });

  it("con 4 días o más no sale ningún full body, y con 4 gana el Upper/Lower", () => {
    const r = recomendarRutina(todas, { ...respuestas, dias: 4, zona: "parejo" });
    expect(r.mejor?.plantilla.nombre).toBe("B8 · Upper/Lower");
    expect([r.mejor, ...r.alternativas].some((x) => x?.plantilla.nombre.includes("Full Body"))).toBe(false);
  });

  it("con 5 días gana Legs + Push/Pull, luego Arnold o PPL", () => {
    const r = recomendarRutina(todas, { ...respuestas, dias: 5, zona: "parejo" });
    expect(r.mejor?.plantilla.nombre).toBe("B7 · Legs + Push/Pull");
    expect(r.alternativas.map((x) => x.plantilla.nombre).sort()).toEqual(["B11 · Arnold Split", "B9 · Push/Pull/Legs"]);
  });

  it("el caso de la clienta: salud, 6 a 24 meses, 5 días, 90 min, parejo, rodilla", () => {
    const evita = ["rodilla", "hombro", "espalda"];
    const catalogo = [
      p("A1 · Full Body", 2, { principal: false, nivel: "principiante", minutos: 45 }),
      p("A2 · Circuito cuerpo completo", 2, { principal: false, nivel: "principiante", objetivos: ["salud"], minutos: 45 }),
      p("A5 · Circuito con cardio", 3, { principal: false, nivel: "principiante", objetivos: ["salud"], minutos: 45 }),
      p("B1 · Cuerpo completo", 2, { principal: false, objetivos: ["salud"], minutos: 45 }),
      p("B8 · Upper/Lower", 4, { evita }),
      p("B10 · PPL + Upper/Lower", 5, { evita }),
      p("B14 · Push/Pull/Legs cuida rodilla", 3, { evita: ["hombro"], cuida: ["rodilla"] }),
      p("B15 · Upper/Lower cuida rodilla", 4, { evita: ["hombro"], cuida: ["rodilla"] }),
      p("B16 · Legs + Push/Pull cuida rodilla", 5, { evita: ["hombro"], cuida: ["rodilla"] }),
      p("B17 · Arnold Split cuida rodilla", 6, { evita: ["hombro"], cuida: ["rodilla"] }),
    ];
    const r = recomendarRutina(catalogo,
      { objetivo: "salud", experiencia: "6a24", dias: 5, minutos: 90, zona: "parejo", molestias: ["rodilla"] }, "M");
    expect(r.mejor?.plantilla.nombre).toBe("B16 · Legs + Push/Pull cuida rodilla");
    expect(r.mejor?.razones).toContain("Cuida tu rodilla");
    expect(r.alternativas.map((x) => x.plantilla.nombre))
      // Con parejo y 5 días una mujer solo recibe el bono de Legs + Push/Pull: el PPL pasa al final.
      .toEqual(["B15 · Upper/Lower cuida rodilla", "B14 · Push/Pull/Legs cuida rodilla"]);
  });

  it("sin molestia de rodilla gana la versión normal sobre la que cuida rodilla", () => {
    const r = recomendarRutina([
      p("B16 · Legs + Push/Pull cuida rodilla", 5, { cuida: ["rodilla"] }),
      p("B7 · Legs + Push/Pull", 5),
    ], { ...respuestas, dias: 5, zona: "parejo" });
    expect(r.mejor?.plantilla.nombre).toBe("B7 · Legs + Push/Pull");
  });
});

describe("todo parejo con 5 días (entrenador, 2026-12-12)", () => {
  const cinco: Respuestas = { ...respuestas, dias: 5, zona: "parejo" };
  const todas = [
    plantilla("Legs + Push/Pull", 5, {}),
    plantilla("Arnold Split", 5, {}),
    plantilla("PPL", 5, {}),
  ];

  it("a un hombre le sale primero un Arnold Split o un PPL (3 de superior, 2 de pierna)", () => {
    const r = recomendarRutina(todas, cinco, "H");
    expect(["Arnold Split", "PPL"]).toContain(r.mejor?.plantilla.id);
    expect(r.mejor?.plantilla.id).not.toBe("Legs + Push/Pull");
  });

  it("a una mujer le sale primero la de 3 de pierna y 2 de superior", () => {
    expect(recomendarRutina(todas, cinco, "M").mejor?.plantilla.id).toBe("Legs + Push/Pull");
  });

  it("solo aplica con todo parejo y 5 días", () => {
    const pierna = recomendarRutina(todas, { ...cinco, zona: "pierna" }, "H");
    expect(pierna.mejor?.puntaje).toBeGreaterThan(0);
    const tres = recomendarRutina(
      [plantilla("Arnold Split", 3, {}), plantilla("Legs + Push/Pull", 3, {})],
      { ...cinco, dias: 3 },
      "M"
    );
    expect(tres.mejor?.plantilla.id).toBe("Arnold Split");
  });
});

describe("no recomendar lo que ya tiene (entrenador, 2026-12-12)", () => {
  const cuatro: Respuestas = { ...respuestas, dias: 4, zona: "parejo" };
  const catalogo = [
    plantilla("B8 · Upper/Lower", 4, {}),
    plantilla("B9 · Push/Pull/Legs", 4, {}),
    plantilla("B11 · Arnold Split", 4, {}),
  ];

  it("la plantilla que sigue no sale ni de alternativa", () => {
    const r = recomendarRutina(catalogo, cuatro, "M", { plantillaId: "B8 · Upper/Lower", nombre: "B8 · Upper/Lower" });
    expect([r.mejor, ...r.alternativas].map((x) => x?.plantilla.id)).not.toContain("B8 · Upper/Lower");
  });

  it("otra plantilla con su misma estructura baja detrás de las distintas", () => {
    const todas = [...catalogo, plantilla("B15 · Upper/Lower cuida rodilla", 4, {})];
    const r = recomendarRutina(todas, cuatro, "M", { plantillaId: "B8 · Upper/Lower", nombre: "B8 · Upper/Lower" });
    expect(r.mejor?.plantilla.id).not.toBe("B15 · Upper/Lower cuida rodilla");
    expect(r.alternativas.at(-1)?.plantilla.id).toBe("B15 · Upper/Lower cuida rodilla");
  });

  it("si es una rutina propia o de estructura desconocida, todo sigue igual", () => {
    const sin = recomendarRutina(catalogo, cuatro, "M");
    const propia = recomendarRutina(catalogo, cuatro, "M", { plantillaId: null, nombre: "Mi rutina" });
    expect(propia).toEqual(sin);
  });
});
