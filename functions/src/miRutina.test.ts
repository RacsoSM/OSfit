import { describe, expect, it } from "vitest";
import { copiaDePlantilla, idPlantillaValido, planRegreso, textoAviso } from "./miRutina";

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
