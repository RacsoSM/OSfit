import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { claveBanco, documentoDe, rutaVideo, validarSemilla } from "./bancoEjercicios.mjs";

const semilla = JSON.parse(
  readFileSync(new URL("../semilla/ejercicios.json", import.meta.url), "utf8")
);

const ejercicio = (cambios = {}) => ({
  id: "press-banca",
  nombre: "Press de banca",
  alias: ["press banca"],
  tipo: "peso",
  grupo: "pecho",
  musculos: { pecho: 1, triceps: 0.5 },
  gifOrigen: "0025",
  ...cambios,
});

describe("claveBanco", () => {
  it("ignora acentos, mayúsculas y espacios de sobra", () => {
    expect(claveBanco("  Sentadilla   BÚLGARA ")).toBe(claveBanco("sentadilla bulgara"));
    expect(claveBanco("Jalón al pecho")).toBe("jalon al pecho");
  });
});

describe("validarSemilla", () => {
  it("la semilla del repo es válida", () => {
    expect(validarSemilla(semilla)).toEqual([]);
  });

  it("detecta un alias que ya es de otro ejercicio aunque cambie el acento", () => {
    const errores = validarSemilla([
      ejercicio(),
      ejercicio({ id: "otro", nombre: "Otro", alias: ["Préss banca"] }),
    ]);
    expect(errores).toEqual(['otro: "Préss banca" ya es de press-banca']);
  });

  it("detecta músculos que no existen en los mapas", () => {
    expect(validarSemilla([ejercicio({ musculos: { pectoral: 1 } })]))
      .toEqual(['press-banca: músculo "pectoral" no está en los SVG']);
  });

  it("detecta un grupo que no existe", () => {
    expect(validarSemilla([ejercicio({ grupo: "pectoral" })]))
      .toEqual(['press-banca: grupo "pectoral" no existe']);
  });

  it("detecta un GIF que no está en el dataset", () => {
    expect(validarSemilla([ejercicio()], new Set(["0001"])))
      .toEqual(["press-banca: el GIF 0025 no está en el dataset"]);
  });

  it("acepta un GIF propio si dice de qué animación del dataset sale", () => {
    const propio = ejercicio({ gifOrigen: undefined, gifArchivo: "press-banca.gif", derivadoDe: "0001" });
    expect(validarSemilla([propio], new Set(["0001"]))).toEqual([]);
    expect(validarSemilla([{ ...propio, derivadoDe: "9999" }], new Set(["0001"])))
      .toEqual(["press-banca: derivadoDe 9999 no está en el dataset"]);
  });

  it("acepta un GIF dibujado desde cero, sin derivadoDe ni atribución a Gym visual", () => {
    const dibujado = ejercicio({ gifOrigen: undefined, gifArchivo: "press-banca.gif", dibujado: true });
    expect(validarSemilla([dibujado], new Set(["0001"]))).toEqual([]);
    expect(validarSemilla([{ ...dibujado, derivadoDe: "0001" }], new Set(["0001"])))
      .toEqual(["press-banca: lleva derivadoDe o dibujado, no los dos"]);
    const doc = documentoDe(dibujado, true);
    expect(doc.atribucion).toBeNull();
    expect(doc).not.toHaveProperty("dibujado");
  });

  it("no deja gifOrigen y gifArchivo juntos, ni un archivo que no sea .gif", () => {
    expect(validarSemilla([ejercicio({ gifArchivo: "press-banca.gif", derivadoDe: "0025" })]))
      .toEqual(["press-banca: lleva gifOrigen o gifArchivo, no los dos"]);
    expect(validarSemilla([ejercicio({ gifOrigen: undefined, gifArchivo: "Press.png" })]))
      .toEqual(["press-banca: gifArchivo tiene que ser un .gif en minúsculas y guiones"]);
  });
});

describe("documentoDe", () => {
  it("guarda la ruta de Storage y la atribución, no el id del dataset", () => {
    const doc = documentoDe(ejercicio(), true);
    expect(doc.gifRuta).toBe("ejercicios/press-banca.webp");
    expect(doc.atribucion).toContain("Gym visual");
    expect(doc).not.toHaveProperty("gifOrigen");
    const propio = documentoDe(ejercicio({ gifOrigen: undefined, gifArchivo: "x.gif", derivadoDe: "0025" }), true);
    expect(propio).not.toHaveProperty("gifArchivo");
    expect(propio).not.toHaveProperty("derivadoDe");
    expect(propio.atribucion).toContain("Gym visual");
    expect(doc.grupo).toBe("pecho");
  });

  it("un GIF reemplazado va en una ruta nueva, para que el teléfono no muestre el guardado", () => {
    const e = ejercicio({ gifOrigen: undefined, gifArchivo: "x.gif", dibujado: true, gifVersion: 2 });
    expect(documentoDe(e, true).gifRuta).toBe("ejercicios/press-banca-v2.webp");
    expect(validarSemilla([e], new Set(["0001"]))).toEqual([]);
    expect(validarSemilla([{ ...e, gifVersion: 1.5 }], new Set(["0001"])))
      .toEqual(["press-banca: gifVersion tiene que ser un entero de 2 en adelante"]);
  });

  it("no pisa el nombre ni los alias que el entrenador cambió desde la app", () => {
    const doc = documentoDe(ejercicio(), true, { editadoEnApp: true });
    expect(doc).not.toHaveProperty("nombre");
    expect(doc).not.toHaveProperty("alias");
    expect(doc.gifRuta).toBe("ejercicios/press-banca.webp");
  });

  it("sin editar en la app, la semilla manda", () => {
    expect(documentoDe(ejercicio(), true, { editadoEnApp: false }).nombre).toBe("Press de banca");
    expect(documentoDe(ejercicio(), true, null).nombre).toBe("Press de banca");
  });

  it("sin GIF deja la ruta en null para que la página muestre el marcador", () => {
    expect(documentoDe(ejercicio(), false).gifRuta).toBeNull();
  });
});

describe("rutaVideo", () => {
  it("el video vive junto al GIF, con extensión mp4", () => {
    expect(rutaVideo("press-banca")).toBe("ejercicios/press-banca.mp4");
  });

  it("la carga del banco no toca el video: sin videoRuta en el documento, merge lo conserva", () => {
    expect(documentoDe(ejercicio(), true)).not.toHaveProperty("videoRuta");
  });
});
