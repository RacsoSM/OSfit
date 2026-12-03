import { beforeEach, describe, expect, it } from "vitest";
import type { Cliente, Rutina } from "../datos";
import { _ponerMiRutina, ejerciciosDelDia, leerRespuestas, mensajeDeError, reiniciarMiRutina, ventanaMiRutina, type DatosMiRutina } from "./miRutina";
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
  it("muestra el nombre, si es del coach (sin la casilla del lunes) y los días cerrados", () => {
    const html = ventanaMiRutina(datos());
    expect(html).toContain("Glúteo 3 días");
    expect(html).toContain("Rutina del coach");
    expect(html).not.toContain("mr-reinicio");
    expect(html).not.toContain("(no recomendado)");
    expect(html).toContain("Hoy");
    expect(html).not.toContain("Hip thrust");
    expect(html).not.toContain("mr-dia abierto");
  });

  it("la invitación al cuestionario va siempre arriba, debajo del título, y una sola vez", () => {
    const html = ventanaMiRutina(datos());
    expect(html).toContain('class="mr-descubre" id="mr-buscar"');
    expect(html.match(/id="mr-buscar"/g)).toHaveLength(1);
    expect(html.indexOf("mr-descubre")).toBeLessThan(html.indexOf("mr-actual"));
    expect(html).toContain("✨ Nuevo");
  });

  it("con rutina trae el lápiz de editar y Armar mi rutina; sin rutina, solo Armar", () => {
    const html = ventanaMiRutina(datos());
    expect(html).toContain('id="mr-editar" aria-label="Editar rutina"');
    expect(html).toContain('id="mr-armar">Armar mi rutina');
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
    // Sin la imagen en caché la tarjeta espera escondida, sin color de relleno.
    expect(html).toContain('class="mr-opcion pendiente"');
    expect(html).not.toContain("background-color");
  });

  it("molestias se contesta con Siguiente, apagado hasta marcar algo", () => {
    _ponerMiRutina("cuestionario", {}, 5);
    expect(ventanaMiRutina(datos())).toMatch(/id="mr-siguiente"[^>]*disabled/);
    _ponerMiRutina("cuestionario", { molestias: [] }, 5);
    const html = ventanaMiRutina(datos());
    expect(html).not.toMatch(/id="mr-siguiente"[^>]*disabled/);
    expect(html).toMatch(/mr-opcion elegida[^"]*"\s+data-mr-opcion="ninguna"/);
  });

  it("recomienda la que mejor queda y la actual no se puede volver a usar", () => {
    _ponerMiRutina("recomendacion", respuestas);
    const html = ventanaMiRutina(datos({ plantillas: [plantilla("glu", "Glúteo 4 días", 4), plantilla("otra", "Otra", 2)] }));
    expect(html).toContain("Te recomendamos");
    expect(html).toContain("Glúteo 4 días");
    expect(html).toContain("Es tu rutina actual");
    expect(html).toContain('data-mr-ver="otra"');
  });

  it("al final, la nota de alimentación según el objetivo; Salud general no lleva", () => {
    const ps = { plantillas: [plantilla("glu", "Glúteo 4 días", 4)] };
    _ponerMiRutina("recomendacion", { ...respuestas, objetivo: "grasa" });
    expect(ventanaMiRutina(datos(ps))).toContain("déficit calórico y una dieta controlada para lograr bajar grasa");
    _ponerMiRutina("recomendacion", { ...respuestas, objetivo: "musculo" });
    expect(ventanaMiRutina(datos(ps))).toContain("superávit calórico");
    _ponerMiRutina("recomendacion", { ...respuestas, objetivo: "salud" });
    expect(ventanaMiRutina(datos(ps))).not.toContain("mr-nota-objetivo");
  });

  it("antes de la recomendación, la espera con la órbita", () => {
    _ponerMiRutina("pensando", respuestas);
    const html = ventanaMiRutina(datos());
    expect(html).toContain("Pensando tu rutina ideal");
    expect(html).toContain("orbita");
  });

  it("los días de la recomendación están cerrados y no traen GIFs", () => {
    _ponerMiRutina("recomendacion", respuestas);
    const p: PlantillaVisible = { ...plantilla("glu", "Glúteo 4 días", 4), dias: [{ nombreDia: "Glúteo", ejercicios: [{ nombre: "Hip thrust libre", series: 4, repeticiones: "8", pesoONota: "" }] }] };
    const html = ventanaMiRutina(datos({ plantillas: [p] }));
    expect(html).toContain('data-mr-rec-dia="0" aria-expanded="false"');
    expect(html).not.toContain("Hip thrust libre");
    expect(html).not.toContain("resumen-ej-gif");
  });

  it("sin ninguna compatible lo dice", () => {
    _ponerMiRutina("recomendacion", respuestas);
    expect(ventanaMiRutina(datos({ plantillas: [plantilla("larga", "Larga", 6)] }))).toContain("Aún no hay una rutina para eso");
  });
});

describe("ventanaMiRutina — carrusel de días", () => {
  it("los días van dentro de la tarjeta de la rutina, con el de hoy marcado", () => {
    const html = ventanaMiRutina(datos({ cliente: cliente({ rutinaAsignada: dias(3) }), indiceHoy: 1 }));
    const tarjeta = html.slice(html.indexOf("tarjeta mr-actual"), html.indexOf("mr-acciones"));
    expect(tarjeta.match(/data-mr-dia=/g)).toHaveLength(3);
    expect(html).toContain('class="mr-dia hoy"');
    expect(html).not.toContain("tarjeta mr-dia");
  });

  const dias = (n: number): Rutina => ({ ...rutina, dias: Array.from({ length: n }, (_, i) => ({ nombreDia: `D${i + 1}`, ejercicios: [] })) });
  it("con 5 días van en lista; con 6, en una caja que se desliza hacia abajo", () => {
    expect(ventanaMiRutina(datos({ cliente: cliente({ rutinaAsignada: dias(5) }) }))).not.toContain("mr-carrusel");
    const html = ventanaMiRutina(datos({ cliente: cliente({ rutinaAsignada: dias(6) }) }));
    expect(html).toContain('id="mr-carrusel"');
    expect(html.match(/data-mr-dia=/g)).toHaveLength(6);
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
