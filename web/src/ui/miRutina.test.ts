import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Cliente, Rutina } from "../datos";
import { _ponerMiRutina, ejerciciosDelDia, leerRespuestas, mensajeDeError, reiniciarMiRutina, ventanaMiRutina, yaDescubrio, type DatosMiRutina } from "./miRutina";
import type { PlantillaVisible, Respuestas } from "../recomendarRutina";

const rutina: Rutina = {
  id: "glu", nombre: "Glúteo 3 días", reinicioSemanal: true,
  dias: [
    { nombreDia: "Glúteo", ejercicios: [{ nombre: "Hip thrust", series: 4, repeticiones: "10", pesoONota: "" }] },
    { nombreDia: "Superior", ejercicios: [] },
  ],
};
const cliente = (extra: Partial<Cliente> = {}): Cliente =>
  ({ nombre: "Ana", activo: true, rutinaAsignada: rutina, plantillaOrigenId: "glu", ultimoDia: null, ultimoDiaFecha: null, ultimoDiaEsAncla: false, ...extra }) as Cliente;
const datos = (extra: Partial<DatosMiRutina> = {}): DatosMiRutina =>
  ({ cliente: cliente(), indiceHoy: 0, indiceBanco: new Map(), plantillas: [], banco: [], configGrupos: null, ...extra });

const respuestas: Respuestas = { objetivo: "musculo", experiencia: "6a24", dias: 4, minutos: 60, zona: "pierna", molestias: [] };
const plantilla = (id: string, nombre: string, n: number): PlantillaVisible =>
  ({ id, nombre, dias: Array.from({ length: n }, () => ({ nombreDia: "Día", ejercicios: [] })), etiquetas: { objetivos: ["musculo"] } });

beforeEach(() => reiniciarMiRutina());

describe("ventanaMiRutina — su rutina", () => {
  it("muestra el nombre, si es del coach, la casilla del lunes y los días cerrados", () => {
    const html = ventanaMiRutina(datos());
    expect(html).toContain("Glúteo 3 días");
    expect(html).toContain("Rutina del coach");
    expect(html).toMatch(/id="mr-reinicio"[^>]*checked/);
    expect(html).toContain("(no recomendado)");
    expect(html).toContain("Hoy");
    expect(html).not.toContain("Hip thrust");
    expect(html).not.toContain("mr-dia abierto");
  });

  it("la invitación es llamativa hasta que entra al cuestionario; luego es un botón", () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => guardado.set(k, v) });
    expect(yaDescubrio(localStorage)).toBe(false);
    const antes = ventanaMiRutina(datos());
    expect(antes).toContain('class="mr-descubre" id="mr-buscar"');
    expect(antes.match(/id="mr-buscar"/g)).toHaveLength(1);
    guardado.set("osfit:miRutina:descubrio", "1");
    const despues = ventanaMiRutina(datos());
    expect(despues).not.toContain("mr-descubre");
    expect(despues).toContain('<button type="button" class="boton" id="mr-buscar">Conoce tu rutina ideal</button>');
    vi.unstubAllGlobals();
  });

  it("con rutina trae el lápiz de editar y Armar la mía; sin rutina, solo Armar", () => {
    const html = ventanaMiRutina(datos());
    expect(html).toContain('id="mr-editar" aria-label="Editar rutina"');
    expect(html).toContain('id="mr-armar">Armar la mía');
    expect(ventanaMiRutina(datos({ cliente: cliente({ rutinaAsignada: null }) }))).not.toContain("mr-editar");
  });

  it("una rutina sin plantilla es propia", () => {
    expect(ventanaMiRutina(datos({ cliente: cliente({ plantillaOrigenId: "" }) }))).toContain("Rutina propia");
  });

  it("ofrece regresar solo si hay anterior", () => {
    expect(ventanaMiRutina(datos())).not.toContain("mr-regresar");
    const html = ventanaMiRutina(datos({ cliente: cliente({ rutinaAnterior: { rutina: { ...rutina, nombre: "Fuerza <3>" }, plantillaOrigenId: "" } }) }));
    expect(html).toContain("Regresar a Fuerza &lt;3&gt;");
  });

  it("sin rutina invita a buscar una", () => {
    const html = ventanaMiRutina(datos({ cliente: cliente({ rutinaAsignada: null }) }));
    expect(html).toContain("Todavía no tienes una rutina");
    expect(html).toContain('id="mr-buscar"');
  });
});

describe("ventanaMiRutina — cuestionario y recomendación", () => {
  it("la primera pregunta con su avance y una tarjeta por respuesta", () => {
    _ponerMiRutina("cuestionario", {});
    const html = ventanaMiRutina(datos());
    expect(html).toContain("Pregunta 1 de 6");
    expect(html).toContain("¿Cuál es tu objetivo?");
    expect(html.match(/data-mr-opcion=/g)).toHaveLength(5);
    expect(html).toContain("/cuestionario/objetivo-grasa.webp");
  });

  it("molestias se contesta con Siguiente, apagado hasta marcar algo", () => {
    _ponerMiRutina("cuestionario", {}, 5);
    expect(ventanaMiRutina(datos())).toMatch(/id="mr-siguiente"[^>]*disabled/);
    _ponerMiRutina("cuestionario", { molestias: [] }, 5);
    const html = ventanaMiRutina(datos());
    expect(html).not.toMatch(/id="mr-siguiente"[^>]*disabled/);
    expect(html).toMatch(/mr-opcion elegida" data-mr-opcion="ninguna"/);
  });

  it("recomienda la que mejor queda y la actual no se puede volver a usar", () => {
    _ponerMiRutina("recomendacion", respuestas);
    const html = ventanaMiRutina(datos({ plantillas: [plantilla("glu", "Glúteo 4 días", 4), plantilla("otra", "Otra", 2)] }));
    expect(html).toContain("Te recomendamos");
    expect(html).toContain("Glúteo 4 días");
    expect(html).toContain("Es tu rutina actual");
    expect(html).toContain('data-mr-ver="otra"');
  });

  it("sin ninguna compatible lo dice", () => {
    _ponerMiRutina("recomendacion", respuestas);
    expect(ventanaMiRutina(datos({ plantillas: [plantilla("larga", "Larga", 6)] }))).toContain("Aún no hay una rutina para eso");
  });
});

describe("ayudas", () => {
  it("con variaciones muestra la primera que tenga ejercicios", () => {
    const e = { nombre: "Sentadilla", series: 3, repeticiones: "8", pesoONota: "" };
    expect(ejerciciosDelDia({ nombreDia: "P", ejercicios: [], variaciones: [{ ejercicios: [] }, { ejercicios: [e] }] })).toEqual([e]);
  });

  it("lee las respuestas guardadas y tolera basura", () => {
    expect(leerRespuestas({ getItem: () => JSON.stringify({ objetivo: "fuerza" }) })).toEqual({ objetivo: "fuerza" });
    expect(leerRespuestas({ getItem: () => "{no es json" })).toEqual({});
    expect(leerRespuestas(null)).toEqual({});
  });

  it("explica los errores del servidor", () => {
    expect(mensajeDeError({ message: "plantilla_no_disponible" })).toContain("ya no está disponible");
    expect(mensajeDeError(new Error("x"))).toContain("Revisa tu conexión");
  });
});
