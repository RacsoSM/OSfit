import { beforeEach, describe, expect, it } from "vitest";
import type { EjercicioBanco, Rutina } from "../datos";
import { indiceBanco } from "../banco";
import {
  MAX_EJERCICIOS_DIA, agregarAlDia, borradorActual, borradorDe, cerrarArmado, empezarArmado, envioDe,
  esPropiaDeElla, mensajeDeErrorArmar, moverDia, vistaArmar, type Borrador,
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
