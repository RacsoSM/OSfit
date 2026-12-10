import { describe, expect, it } from "vitest";
import { copiaDePlantilla, idPlantillaValido, idsPedidos, planRegreso, rutinaPropiaValida, textoAviso } from "./miRutina";

const plantilla = { nombre: "Glúteo 4 días", dias: [{ nombreDia: "Glúteo", ejercicios: [] }], reinicioSemanal: true, visibleClientes: true };

describe("copiaDePlantilla", () => {
  it("lleva la plantilla entera con su id y la casilla que eligió la clienta", () => {
    const copia = copiaDePlantilla("glu4", plantilla, false);
    expect(copia.id).toBe("glu4");
    expect(copia.nombre).toBe("Glúteo 4 días");
    expect(copia.dias).toEqual(plantilla.dias);
    expect(copia.reinicioSemanal).toBe(false);
  });
});

describe("idPlantillaValido", () => {
  it("acepta un id de documento y rechaza lo demás", () => {
    expect(idPlantillaValido("abc_12-X")).toBe("abc_12-X");
    expect(idPlantillaValido("")).toBeNull();
    expect(idPlantillaValido("a/b")).toBeNull();
    expect(idPlantillaValido(12)).toBeNull();
    expect(idPlantillaValido(undefined)).toBeNull();
  });
});

describe("planRegreso", () => {
  const propia = { id: "propia-1", nombre: "Mi rutina", dias: [], reinicioSemanal: false };
  const copiaVieja = { id: "glu4", nombre: "Glúteo viejo", dias: [], reinicioSemanal: false };

  it("si la plantilla sigue existiendo vuelve a seguirla con su versión de hoy y su casilla", () => {
    const plan = planRegreso({ rutina: propia, plantillaOrigenId: "" }, { rutina: copiaVieja, plantillaOrigenId: "glu4" }, plantilla);
    expect(plan.plantillaOrigenId).toBe("glu4");
    expect(plan.rutinaAsignada.nombre).toBe("Glúteo 4 días");
    expect(plan.rutinaAsignada.reinicioSemanal).toBe(false);
    expect(plan.reinicio).toBe(false);
  });

  it("si la plantilla ya no existe se queda con la copia como propia", () => {
    const plan = planRegreso({ rutina: propia, plantillaOrigenId: "" }, { rutina: { ...copiaVieja, reinicioSemanal: true }, plantillaOrigenId: "glu4" }, null);
    expect(plan.plantillaOrigenId).toBe("");
    expect(plan.rutinaAsignada.nombre).toBe("Glúteo viejo");
    expect(plan.reinicio).toBe(true);
  });

  it("la actual queda como anterior para poder volver", () => {
    const plan = planRegreso({ rutina: propia, plantillaOrigenId: "" }, { rutina: copiaVieja, plantillaOrigenId: "glu4" }, plantilla);
    expect(plan.rutinaAnterior).toEqual({ rutina: propia, plantillaOrigenId: "" });
  });

  it("sin rutina actual no queda anterior", () => {
    const plan = planRegreso({ rutina: null, plantillaOrigenId: "" }, { rutina: propia, plantillaOrigenId: "" }, null);
    expect(plan.rutinaAnterior).toBeNull();
    expect(plan.rutinaAsignada.id).toBe("propia-1");
  });
});

describe("textoAviso", () => {
  const rutina = { nombre: "Fuerza 3 días" };
  it("usa los textos aprobados", () => {
    expect(textoAviso("cambio", "Ana", rutina)).toEqual({ title: "Ana cambió de rutina", body: "Ahora sigue Fuerza 3 días." });
    expect(textoAviso("regreso", "Ana", rutina)).toEqual({ title: "Ana regresó a su rutina anterior", body: "Ahora sigue Fuerza 3 días." });
    expect(textoAviso("modificacion", "Ana", { nombre: "Mi rutina de 4 días" })).toEqual({ title: "Ana modificó su rutina", body: "Mi rutina de 4 días." });
  });
});

describe("rutinaPropiaValida", () => {
  const banco = new Map([["hip", "Hip thrust"], ["bul", "Sentadilla búlgara"]]);
  const ej = (ejercicioId: string, series: unknown = 4, repeticiones: unknown = "10") => ({ ejercicioId, series, repeticiones });
  const base = { nombre: "  Mi   pierna ", reinicioSemanal: true, dias: [{ nombreDia: "Pierna", ejercicios: [ej("hip"), ej("bul", 3, "12")] }] };

  it("pone el nombre del banco, limpia los textos y deja el peso vacío", () => {
    expect(rutinaPropiaValida(base, banco)).toEqual({
      nombre: "Mi pierna", reinicioSemanal: true,
      dias: [{ nombreDia: "Pierna", ejercicios: [
        { nombre: "Hip thrust", series: 4, repeticiones: "10", pesoONota: "" },
        { nombre: "Sentadilla búlgara", series: 3, repeticiones: "12", pesoONota: "" },
      ] }],
    });
  });

  it("conserva una biserie válida y suelta la que quedó incompleta o separada", () => {
    const con = (...marcas: (string | undefined)[]) => rutinaPropiaValida({ ...base, dias: [{ ejercicios: marcas.map((m) => ({ ...ej("hip"), biserie: m })) }] }, banco);
    const marcas = (r: unknown) => (r as { dias: { ejercicios: { biserie?: string }[] }[] }).dias[0]!.ejercicios.map((e) => e.biserie);
    expect(marcas(con("b1", "b1"))).toEqual(["b1", "b1"]);
    expect(marcas(con("b1", undefined))).toEqual([undefined, undefined]);
    expect(marcas(con("b1", undefined, "b1"))).toEqual([undefined, undefined, undefined]);
    expect(marcas(con("x", "x"))).toEqual([undefined, undefined]);
  });

  it("sin nombres pone unos por defecto y acepta un día vacío si otro tiene ejercicios", () => {
    const r = rutinaPropiaValida({ reinicioSemanal: false, dias: [{ ejercicios: [ej("hip")] }, { nombreDia: " ", ejercicios: [] }] }, banco);
    expect(r).toMatchObject({ nombre: "Mi rutina de 2 días", dias: [{ nombreDia: "Día 1" }, { nombreDia: "Día 2", ejercicios: [] }] });
  });

  it("rechaza lo que no cumple", () => {
    expect(rutinaPropiaValida({ ...base, reinicioSemanal: "si" }, banco)).toBe("reinicio_invalido");
    expect(rutinaPropiaValida({ ...base, dias: [] }, banco)).toBe("dias_invalidos");
    expect(rutinaPropiaValida({ ...base, dias: Array(8).fill(base.dias[0]) }, banco)).toBe("dias_invalidos");
    expect(rutinaPropiaValida({ ...base, nombre: "x".repeat(61) }, banco)).toBe("nombre_invalido");
    expect(rutinaPropiaValida({ ...base, dias: [{ ...base.dias[0], variaciones: [] }] }, banco)).toBe("sin_variaciones");
    expect(rutinaPropiaValida({ ...base, dias: [{ ejercicios: Array(21).fill(ej("hip")) }] }, banco)).toBe("ejercicios_invalidos");
    expect(rutinaPropiaValida({ ...base, dias: [{ ejercicios: [ej("otro")] }] }, banco)).toBe("ejercicio_fuera_del_banco");
    expect(rutinaPropiaValida({ ...base, dias: [{ ejercicios: [ej("hip", 11)] }] }, banco)).toBe("series_invalidas");
    expect(rutinaPropiaValida({ ...base, dias: [{ ejercicios: [ej("hip", 2.5)] }] }, banco)).toBe("series_invalidas");
    expect(rutinaPropiaValida({ ...base, dias: [{ ejercicios: [ej("hip", 4, " ")] }] }, banco)).toBe("repeticiones_invalidas");
    expect(rutinaPropiaValida({ ...base, dias: [{ ejercicios: [] }] }, banco)).toBe("rutina_vacia");
  });

  it("conserva el nombre de la rutina si es el mismo ejercicio (nombre o alias); si no, el del banco", () => {
    const conAlias = new Map([["pec", { nombre: "Aperturas en máquina", alias: ["Pec fly"] }]]);
    const r = (nombre: unknown) => {
      const x = rutinaPropiaValida({ reinicioSemanal: false, dias: [{ ejercicios: [{ ejercicioId: "pec", nombre, series: 3, repeticiones: "12" }] }] }, conAlias);
      return typeof x === "string" ? x : x.dias[0]!.ejercicios[0]!.nombre;
    };
    expect(r("Pec fly ")).toBe("Pec fly");
    expect(r("aperturas en maquina")).toBe("aperturas en maquina");
    expect(r("Sentadilla")).toBe("Aperturas en máquina");
    expect(r(undefined)).toBe("Aperturas en máquina");
  });
});

describe("idsPedidos", () => {
  it("junta los ids sin repetir y salta lo que no tiene forma de id", () => {
    expect(idsPedidos({ dias: [{ ejercicios: [{ ejercicioId: "hip" }, { ejercicioId: "a/b" }] }, { ejercicios: [{ ejercicioId: "hip" }, { ejercicioId: "bul" }] }] }))
      .toEqual(["hip", "bul"]);
    expect(idsPedidos(null)).toEqual([]);
  });
});

describe("textoAviso de una propia", () => {
  it("lista sus días", () => {
    expect(textoAviso("propia", "Ana", { dias: [{ nombreDia: "Pierna" }, { nombreDia: "Empuje" }, { nombreDia: "Jalón" }] }))
      .toEqual({ title: "Ana armó su propia rutina", body: "Pierna, Empuje, Jalón · 3 días." });
  });
});
