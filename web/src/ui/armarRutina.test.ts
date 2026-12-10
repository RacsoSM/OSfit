import { beforeEach, describe, expect, it } from "vitest";
import type { EjercicioBanco, Rutina } from "../datos";
import { indiceBanco } from "../banco";
import {
  MAX_EJERCICIOS_DIA, agregarAlDia, borradorActual, borradorDe, cerrarArmado, empezarArmado, envioDe,
  agregarBiserieAlDia, cambiarEjercicio, esPropiaDeElla, mensajeDeErrorArmar, moverDia, moverEjercicio, quitarEjercicio, vistaArmar, type Borrador,
} from "./armarRutina";

const banco: EjercicioBanco[] = [
  { id: "hip", nombre: "Hip thrust", tipo: "peso", grupo: "gluteo", musculos: {} },
  { id: "bul", nombre: "Sentadilla búlgara", tipo: "peso", grupo: "cuadriceps", musculos: {}, alias: ["bulgaras"] },
];
const datos = { banco, indiceBanco: indiceBanco(banco), configGrupos: null };

beforeEach(() => cerrarArmado());

describe("empezarArmado", () => {
  it("Armar la mía empieza vacía con un día", () => {
    empezarArmado(null, datos.indiceBanco);
    expect(borradorActual()).toEqual({ nombre: "", reinicio: false, editando: false, omitidos: 0, delCoach: false, dias: [{ nombreDia: "Día 1", ejercicios: [] }] });
  });

  it("Editar carga la que tiene ligando cada ejercicio con el banco, con el nombre de la rutina", () => {
    const suya: Rutina = { id: "propia-1", nombre: "Mía", reinicioSemanal: true, dias: [
      { nombreDia: "Pierna", ejercicios: [{ nombre: "bulgaras", series: 3, repeticiones: "12", pesoONota: "" }, { nombre: "Escrito a mano", series: 3, repeticiones: "8", pesoONota: "" }] },
    ] };
    expect(borradorDe(suya, datos.indiceBanco)).toEqual({
      nombre: "Mía", reinicio: true, editando: true, omitidos: 1, delCoach: false,
      dias: [{ nombreDia: "Pierna", ejercicios: [{ ejercicioId: "bul", nombre: "bulgaras", series: 3, repeticiones: "12" }] }],
    });
  });

  it("la del coach se marca para avisar que queda guardada", () => {
    const delCoach: Rutina = { id: "ppl", nombre: "PPL", dias: [{ nombreDia: "Pecho", ejercicios: [{ nombre: "Hip thrust", series: 4, repeticiones: "10", pesoONota: "" }] }] };
    empezarArmado(delCoach, datos.indiceBanco, true);
    expect(borradorActual()?.delCoach).toBe(true);
    expect(vistaArmar(datos)).toContain("La rutina del coach queda guardada");
  });
});

describe("moverDia", () => {
  it("sube y baja días sin salirse de la lista", () => {
    const b: Borrador = { nombre: "", reinicio: false, editando: true, omitidos: 0, delCoach: false, dias: [
      { nombreDia: "A", ejercicios: [] }, { nombreDia: "B", ejercicios: [] }, { nombreDia: "C", ejercicios: [] }] };
    moverDia(b, 2, 1);
    expect(b.dias.map((d) => d.nombreDia)).toEqual(["A", "C", "B"]);
    moverDia(b, 0, -1);
    moverDia(b, 2, 3);
    expect(b.dias.map((d) => d.nombreDia)).toEqual(["A", "C", "B"]);
  });

  it("con más de un día, cada tarjeta trae subir y bajar", () => {
    empezarArmado(null, datos.indiceBanco);
    borradorActual()!.dias.push({ nombreDia: "Día 2", ejercicios: [] });
    const html = vistaArmar(datos);
    expect(html).toMatch(/data-arm-dia-subir="0"[^>]*disabled/);
    expect(html).toContain('data-arm-dia-bajar="0"');
    expect(html).toMatch(/data-arm-dia-bajar="1"[^>]*disabled/);
  });
});

describe("esPropiaDeElla", () => {
  it("solo las que armó ella, que no siguen plantilla", () => {
    const r = (id: string): Rutina => ({ id, nombre: "", dias: [] });
    expect(esPropiaDeElla(r("propia-9"), "")).toBe(true);
    expect(esPropiaDeElla(r("propia-9"), "glu")).toBe(false);
    expect(esPropiaDeElla(r("abc"), "")).toBe(false);
    expect(esPropiaDeElla(null, "")).toBe(false);
  });
});

describe("agregarAlDia", () => {
  it("agrega con 4 × 10, sin repetir y sin pasarse del tope", () => {
    const b: Borrador = { nombre: "", reinicio: false, editando: false, omitidos: 0, delCoach: false, dias: [{ nombreDia: "", ejercicios: [] }] };
    agregarAlDia(b, 0, ["hip", "hip", "nada", "bul"], banco);
    expect(b.dias[0]!.ejercicios).toEqual([
      { ejercicioId: "hip", nombre: "Hip thrust", series: 4, repeticiones: "10" },
      { ejercicioId: "bul", nombre: "Sentadilla búlgara", series: 4, repeticiones: "10" },
    ]);
    const lleno: Borrador = { ...b, dias: [{ nombreDia: "", ejercicios: Array.from({ length: MAX_EJERCICIOS_DIA }, (_, i) => ({ ejercicioId: `x${i}`, nombre: "x", series: 4, repeticiones: "10" })) }] };
    agregarAlDia(lleno, 0, ["hip"], banco);
    expect(lleno.dias[0]!.ejercicios).toHaveLength(MAX_EJERCICIOS_DIA);
  });
});

describe("envioDe", () => {
  it("manda ids, recorta textos y pone reps por defecto", () => {
    const b: Borrador = { nombre: " Mía ", reinicio: true, editando: true, omitidos: 0, delCoach: false, dias: [{ nombreDia: " Pierna ", ejercicios: [{ ejercicioId: "hip", nombre: "Hip thrust", series: 3, repeticiones: " " }] }] };
    expect(envioDe(b)).toEqual({ editar: true, rutina: { nombre: "Mía", reinicioSemanal: true, dias: [{ nombreDia: "Pierna", ejercicios: [{ ejercicioId: "hip", nombre: "Hip thrust", series: 3, repeticiones: "10" }] }] } });
  });
});

describe("vistaArmar", () => {
  it("un día vacío avisa y ofrece agregar; abajo la casilla y Guardar", () => {
    empezarArmado(null, datos.indiceBanco);
    const html = vistaArmar(datos);
    expect(html).toContain("Este día todavía no tiene ejercicios.");
    expect(html).toContain('data-arm-agregar="0"');
    expect(html).toContain("Agregar otro día");
    expect(html).toContain('id="arm-reinicio"');
    expect(html).toContain("Guardar rutina");
  });

  it("los ejercicios salen en pequeño con sus series y reps", () => {
    empezarArmado(null, datos.indiceBanco);
    agregarAlDia(borradorActual()!, 0, ["hip"], banco);
    const html = vistaArmar(datos);
    expect(html).toContain("Hip thrust");
    expect(html).toContain("4 series × 10 reps");
    expect(html).not.toContain("todavía no tiene ejercicios");
  });
});

describe("mensajeDeErrorArmar", () => {
  it("explica los motivos del servidor", () => {
    expect(mensajeDeErrorArmar({ message: "rutina_vacia" })).toContain("al menos un ejercicio");
    expect(mensajeDeErrorArmar(new Error("x"))).toContain("Revisa tu conexión");
  });
});

describe("editar ejercicios de un día", () => {
  const nuevo = (): Borrador => ({ nombre: "", reinicio: false, editando: true, omitidos: 0, delCoach: false, dias: [{ nombreDia: "A", ejercicios: [
    { ejercicioId: "hip", nombre: "Hip thrust", series: 3, repeticiones: "12" },
    { ejercicioId: "x", nombre: "Otro", series: 4, repeticiones: "8" },
  ] }] });

  it("mueve y quita sin salirse de los límites", () => {
    const b = nuevo();
    moverEjercicio(b, 0, 1, 0);
    expect(b.dias[0]!.ejercicios.map((e) => e.ejercicioId)).toEqual(["x", "hip"]);
    moverEjercicio(b, 0, 0, -1);
    moverEjercicio(b, 0, 1, 2);
    expect(b.dias[0]!.ejercicios.map((e) => e.ejercicioId)).toEqual(["x", "hip"]);
    quitarEjercicio(b, 0, 0);
    expect(b.dias[0]!.ejercicios.map((e) => e.ejercicioId)).toEqual(["hip"]);
  });

  it("cambia por otro en el mismo lugar, conservando series y reps, y no deja repetir", () => {
    const b = nuevo();
    expect(cambiarEjercicio(b, 0, 0, "bul", banco)).toBe(true);
    expect(b.dias[0]!.ejercicios[0]).toEqual({ ejercicioId: "bul", nombre: "Sentadilla búlgara", series: 3, repeticiones: "12" });
    expect(cambiarEjercicio(b, 0, 1, "bul", banco)).toBe(false);
    expect(cambiarEjercicio(b, 0, 1, "nada", banco)).toBe(false);
  });

  it("cada ejercicio de la tarjeta trae subir, bajar, cambiar y quitar", () => {
    empezarArmado(null, datos.indiceBanco);
    const b = borradorActual()!;
    b.dias[0]!.ejercicios.push({ ejercicioId: "hip", nombre: "Hip thrust", series: 3, repeticiones: "12" });
    const html = vistaArmar(datos);
    for (const a of ["subir", "bajar", "cambiar", "quitar"]) expect(html).toContain(`data-arm-ex="${a}:0:0"`);
  });
});

describe("biseries", () => {
  const vacio = (): Borrador => ({ nombre: "", reinicio: false, editando: false, omitidos: 0, delCoach: false, dias: [{ nombreDia: "A", ejercicios: [
    { ejercicioId: "s", nombre: "Suelto", series: 3, repeticiones: "10" },
  ] }] });

  it("agrega dos juntos con la misma marca, sin repetir ni pasarse", () => {
    const b = vacio();
    expect(agregarBiserieAlDia(b, 0, "hip", "bul", banco)).toBe(true);
    expect(b.dias[0]!.ejercicios.map((e) => [e.ejercicioId, e.biserie])).toEqual([["s", undefined], ["hip", "b1"], ["bul", "b1"]]);
    expect(agregarBiserieAlDia(b, 0, "hip", "bul", banco)).toBe(false);
    expect(agregarBiserieAlDia(b, 0, "hip", "hip", banco)).toBe(false);
  });

  it("se mueve entera, y al quitar uno el otro queda suelto", () => {
    const b = vacio();
    agregarBiserieAlDia(b, 0, "hip", "bul", banco);
    moverEjercicio(b, 0, 1, 0);
    expect(b.dias[0]!.ejercicios.map((e) => e.ejercicioId)).toEqual(["hip", "bul", "s"]);
    quitarEjercicio(b, 0, 0);
    expect(b.dias[0]!.ejercicios.map((e) => [e.ejercicioId, e.biserie])).toEqual([["bul", undefined], ["s", undefined]]);
  });

  it("se manda con su marca y la vista la muestra", () => {
    empezarArmado(null, datos.indiceBanco);
    const b = borradorActual()!;
    agregarBiserieAlDia(b, 0, "hip", "bul", banco);
    expect(envioDe(b).rutina.dias[0]!.ejercicios.map((e) => e.biserie)).toEqual(["b1", "b1"]);
    const html = vistaArmar(datos);
    expect(html).toContain("Biserie A");
    expect(html).toContain("Biserie B");
    expect(html).toContain('data-arm-biserie="0"');
  });

  it("al editar conserva las biseries de la rutina", () => {
    const r: Rutina = { id: "propia-1", nombre: "", dias: [{ nombreDia: "A", ejercicios: [
      { nombre: "Hip thrust", series: 3, repeticiones: "10", pesoONota: "", biserie: "b1" },
      { nombre: "Sentadilla búlgara", series: 3, repeticiones: "10", pesoONota: "", biserie: "b1" },
    ] }] };
    expect(borradorDe(r, datos.indiceBanco).dias[0]!.ejercicios.map((e) => e.biserie)).toEqual(["b1", "b1"]);
  });
});
