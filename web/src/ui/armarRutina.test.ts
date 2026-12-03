import { beforeEach, describe, expect, it } from "vitest";
import type { EjercicioBanco, Rutina } from "../datos";
import { indiceBanco } from "../banco";
import {
  MAX_EJERCICIOS_DIA, agregarAlDia, borradorActual, borradorDe, cerrarArmado, empezarArmado, envioDe,
  esPropiaDeElla, mensajeDeErrorArmar, vistaArmar, type Borrador,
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
    expect(borradorActual()).toEqual({ nombre: "", reinicio: false, editando: false, dias: [{ nombreDia: "Día 1", ejercicios: [] }] });
  });

  it("Editar carga la suya ligando cada ejercicio con el banco", () => {
    const suya: Rutina = { id: "propia-1", nombre: "Mía", reinicioSemanal: true, dias: [
      { nombreDia: "Pierna", ejercicios: [{ nombre: "bulgaras", series: 3, repeticiones: "12", pesoONota: "" }, { nombre: "Escrito a mano", series: 3, repeticiones: "8", pesoONota: "" }] },
    ] };
    expect(borradorDe(suya, datos.indiceBanco)).toEqual({
      nombre: "Mía", reinicio: true, editando: true,
      dias: [{ nombreDia: "Pierna", ejercicios: [{ ejercicioId: "bul", nombre: "Sentadilla búlgara", series: 3, repeticiones: "12" }] }],
    });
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
    const b: Borrador = { nombre: "", reinicio: false, editando: false, dias: [{ nombreDia: "", ejercicios: [] }] };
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
    const b: Borrador = { nombre: " Mía ", reinicio: true, editando: true, dias: [{ nombreDia: " Pierna ", ejercicios: [{ ejercicioId: "hip", nombre: "Hip thrust", series: 3, repeticiones: " " }] }] };
    expect(envioDe(b)).toEqual({ editar: true, rutina: { nombre: "Mía", reinicioSemanal: true, dias: [{ nombreDia: "Pierna", ejercicios: [{ ejercicioId: "hip", series: 3, repeticiones: "10" }] }] } });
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
