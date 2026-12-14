import { describe, expect, it } from "vitest";
import { coincide, favoritosPorSeccion, gruposPorEjercicio, textoBusqueda } from "./buscarEjercicio";
import { seccionesRegistro } from "./grupos";
import type { EjercicioBanco } from "./datos";

const curl = textoBusqueda({ nombre: "Curl con mancuernas", alias: ["curl biceps", "curl alterno"] });
const jalon = textoBusqueda({ nombre: "Jalón al pecho", alias: [] });

describe("búsqueda de ejercicios", () => {
  it("sin acentos ni mayúsculas", () => {
    expect(coincide(jalon, "JALON")).toBe(true);
    expect(coincide(jalon, "jalón")).toBe(true);
  });

  it("cada palabra en cualquier parte, también a medias", () => {
    expect(coincide(curl, "curl manc")).toBe(true);
    expect(coincide(curl, "manc curl")).toBe(true);
    expect(coincide(curl, "curl barra")).toBe(false);
  });

  it("busca también en los alias", () => {
    expect(coincide(curl, "biceps")).toBe(true);
  });

  it("vacío o solo espacios coincide con todo", () => {
    expect(coincide(jalon, "")).toBe(true);
    expect(coincide(jalon, "   ")).toBe(true);
  });

  it("sin alias no truena", () => {
    expect(textoBusqueda({ nombre: "Plancha" })).toBe("plancha");
  });
});

describe("búsqueda por grupo muscular", () => {
  const ej = (id: string, nombre: string, grupo?: string): EjercicioBanco =>
    ({ id, nombre, alias: [], tipo: "peso", grupo, musculos: {} });
  const banco = [
    ej("frances", "Press francés", "triceps"),
    ej("patada", "Patada con mancuerna", "triceps"),
    ej("banca", "Press de banca", "pecho"),
    ej("suelto", "Ejercicio suelto", "pantorrilla"),
  ];
  const textoDe = (secciones: ReturnType<typeof seccionesRegistro>) => {
    const m = gruposPorEjercicio(secciones);
    return (id: string) => textoBusqueda(banco.find((e) => e.id === id)!, m.get(id));
  };

  it("\"triceps\" trae los del grupo aunque su nombre no lo diga", () => {
    const t = textoDe(seccionesRegistro(null, banco, null));
    expect(coincide(t("frances"), "triceps")).toBe(true);
    expect(coincide(t("patada"), "Tríceps")).toBe(true);
    expect(coincide(t("banca"), "triceps")).toBe(false);
  });

  it("entiende los sinónimos y las palabras generales", () => {
    const t = textoDe(seccionesRegistro(null, banco, null));
    expect(coincide(t("suelto"), "gemelos")).toBe(true);
    expect(coincide(t("frances"), "brazo")).toBe(true);
    expect(coincide(t("banca"), "pectoral")).toBe(true);
  });

  it("sigue la lista que armó el entrenador, no el grupo del banco", () => {
    const t = textoDe(seccionesRegistro(null, banco, { porGrupo: { triceps: ["frances", "banca"] } }));
    expect(coincide(t("banca"), "triceps")).toBe(true);
    // La patada quedó fuera de Tríceps: cae en "Otros" y ahí cuenta su grupo del banco.
    expect(coincide(t("patada"), "triceps")).toBe(true);
  });

  it("combina grupo y nombre", () => {
    const t = textoDe(seccionesRegistro(null, banco, null));
    expect(coincide(t("frances"), "triceps press")).toBe(true);
    expect(coincide(t("patada"), "triceps press")).toBe(false);
  });
});

describe("favoritos por grupo", () => {
  const ej = (id: string) => ({ id, nombre: id }) as EjercicioBanco;
  const secciones = [
    { titulo: "Pecho", grupo: "pecho", delDia: false, ejercicios: ["a", "b", "c", "d", "e"].map(ej) },
    { titulo: "Cardio", grupo: "cardio-maquinas", delDia: false, ejercicios: [ej("x")] },
  ];
  const ses = (...ids: string[]) => ({ ejercicios: ids.map((ejercicioId) => ({ ejercicioId })) });

  it("sin historial no hay favoritos", () => {
    expect(favoritosPorSeccion(secciones, null).size).toBe(0);
    expect(favoritosPorSeccion(secciones, []).size).toBe(0);
  });

  it("los más hechos, mínimo dos veces, hasta tres, del más frecuente al menos", () => {
    const f = favoritosPorSeccion(secciones, [
      ses("c", "a"), ses("c", "a", "b"), ses("c", "d"), ses("a", "d", "e"), ses("a", "d", "x"), ses("x"),
    ]);
    expect(f.get("Pecho")).toEqual(["a", "c", "d"]);
    expect(f.has("Cardio")).toBe(false);
  });

  it("máximo cinco por grupo", () => {
    const todos = ses("a", "b", "c", "d", "e");
    expect(favoritosPorSeccion(secciones, [todos, todos]).get("Pecho")).toHaveLength(5);
    const seis = { ...secciones[0], ejercicios: ["a", "b", "c", "d", "e", "f"].map(ej) };
    const s6 = ses("a", "b", "c", "d", "e", "f");
    expect(favoritosPorSeccion([seis], [s6, s6]).get("Pecho")).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("una vez sola no basta", () => {
    expect(favoritosPorSeccion(secciones, [ses("a"), ses("b")]).size).toBe(0);
  });
});
