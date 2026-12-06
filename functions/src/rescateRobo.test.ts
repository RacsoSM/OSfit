import { describe, expect, it } from "vitest";
import {
  armarHistorial, avisoMensaje, avisoOferta, avisoRespuesta, devolverPorRescate, estadoDe, limpiarMensaje, puedeMandar, puedeOfrecer,
  registroRoboDesdeDoc, type RegistroRobo,
} from "./rescateRobo";
import { carteraDesdeDoc, type Cartera } from "./tiendaArcade";

const AHORA = Date.parse("2026-12-08T12:00:00.000Z");
const r = (x: Partial<RegistroRobo>): RegistroRobo => ({
  ref: "robo000001", ladron: "luis", victima: "sofi", tipo: "mascota", id: "pancho01", nombre: "Pancho", costo: 26, exito: true,
  devuelto: 0, paraLaVictima: 0, fecha: "2026-12-07T10:00:00.000Z", botin: false, mensajes: [], rescate: null, regresado: false, ...x,
});
const nombres = new Map([["sofi", "Sofía"]]);

describe("historial", () => {
  it("lo que hice: a quién (o 'alguien' si era botín), del más nuevo al más viejo", () => {
    const h = armarHistorial([r({ fecha: "2026-12-07T09:00:00.000Z", botin: true }), r({})], "luis", nombres, AHORA);
    expect(h.hechos.map((x) => x.a)).toEqual(["Sofía", "alguien"]);
    expect(h.hechos[0]).toMatchObject({ ref: "robo000001", objeto: "Pancho", puedeContestar: false });
  });

  it("lo que me robaron no dice quién fue", () => {
    const h = armarHistorial([r({ mensajes: [{ de: "ladron", texto: "jaja", fecha: "" }] })], "sofi", nombres, AHORA);
    expect(JSON.stringify(h)).not.toContain("luis");
    expect(h.recibidos[0]).toMatchObject({ puedeEscribir: true, puedeOfrecer: true, mensajes: [{ mio: false, texto: "jaja" }] });
  });

  it("lee el documento y descarta lo que no cuadra", () => {
    const fecha = { toDate: () => new Date("2026-12-07T10:00:00.000Z") };
    expect(registroRoboDesdeDoc("x1", { ladron: "a", victima: "b", tipo: "vida", nombre: "vida extra", costo: 2, exito: true, fecha,
      mensajes: [{ de: "victima", texto: "hola", fecha: "2026-12-07T11:00:00.000Z" }, { de: "otro", texto: "x" }],
      rescate: { monedas: 20, estado: "pendiente", creada: "2026-12-07T11:00:00.000Z", vence: "2026-12-09T11:00:00.000Z" } }))
      .toMatchObject({ ref: "x1", tipo: "vida", botin: false, regresado: false, mensajes: [{ de: "victima", texto: "hola" }], rescate: { monedas: 20, estado: "pendiente" } });
    expect(registroRoboDesdeDoc("x1", { ladron: "a", victima: "b", tipo: "x", fecha })).toBeNull();
    expect(registroRoboDesdeDoc("x1", { ladron: "a", victima: "b", tipo: "vida" })).toBeNull();
  });
});

describe("mensajes", () => {
  it("la víctima escribe hasta 3; el ladrón solo contesta, hasta 3", () => {
    const m = (de: "victima" | "ladron") => ({ de, texto: "x", fecha: "" });
    expect(puedeMandar(r({}), "victima")).toBe(true);
    expect(puedeMandar(r({}), "ladron")).toBe(false);
    expect(puedeMandar(r({ mensajes: [m("victima")] }), "ladron")).toBe(true);
    expect(puedeMandar(r({ mensajes: [m("victima"), m("victima"), m("victima")] }), "victima")).toBe(false);
    expect(puedeMandar(r({ mensajes: [m("victima"), m("ladron"), m("ladron"), m("ladron")] }), "ladron")).toBe(false);
  });

  it("el texto se limpia y no pasa de 140", () => {
    expect(limpiarMensaje("  regrésamelo \n ya  ")).toBe("regrésamelo ya");
    expect(limpiarMensaje("   ")).toBeNull();
    expect(limpiarMensaje("x".repeat(141))).toBeNull();
    expect(limpiarMensaje(5)).toBeNull();
  });

  it("el aviso al ladrón dice quién le escribe (salvo botín); el de la víctima no dice quién fue", () => {
    expect(avisoMensaje(r({}), "victima", "devuélvemelo", "Sofía")).toEqual({ para: "luis", titulo: "Sofía te mandó un mensaje", texto: "Por robarle a Pancho: «devuélvemelo»" });
    expect(avisoMensaje(r({ botin: true }), "victima", "x", "Sofía").titulo).toBe("Alguien te mandó un mensaje");
    expect(avisoMensaje(r({ tipo: "banner", nombre: "banner Sakura", exito: false }), "victima", "x", "Sofía").texto).toBe("Por intentar robarle su banner Sakura: «x»");
    const c = avisoMensaje(r({}), "ladron", "nel", "");
    expect(c).toEqual({ para: "sofi", titulo: "Quien te robó a Pancho te contestó", texto: "«nel»" });
    expect(JSON.stringify(c)).not.toContain("luis");
  });
});

describe("rescate", () => {
  const oferta = (estado: "pendiente" | "rechazado", vence = "2026-12-09T00:00:00.000Z") => ({ monedas: 20, estado, creada: "", vence });

  it("una oferta pendiente que pasó su hora está vencida", () => {
    expect(estadoDe(oferta("pendiente"), AHORA)).toBe("pendiente");
    expect(estadoDe(oferta("pendiente", "2026-12-08T11:00:00.000Z"), AHORA)).toBe("vencido");
  });

  it("solo se ofrece si se lo llevaron, no lo han regresado y no hay otra esperando", () => {
    expect(puedeOfrecer(r({}), AHORA)).toBe(true);
    expect(puedeOfrecer(r({ exito: false }), AHORA)).toBe(false);
    expect(puedeOfrecer(r({ regresado: true }), AHORA)).toBe(false);
    expect(puedeOfrecer(r({ rescate: oferta("pendiente") }), AHORA)).toBe(false);
    expect(puedeOfrecer(r({ rescate: oferta("rechazado") }), AHORA)).toBe(true);
    expect(puedeOfrecer(r({ rescate: oferta("pendiente", "2026-12-08T11:00:00.000Z") }), AHORA)).toBe(true);
  });

  const pancho = { id: "pancho01", raza: "pug", nombre: "Pancho" };
  const sofi = (monedas: number): Cartera => carteraDesdeDoc({ monedas });
  const luis = (): Cartera => carteraDesdeDoc({ monedas: 5, mascotas: [pancho], mascota: "pancho01", manada: ["pancho01"], botin: { mascotas: ["pancho01"] } });

  it("aceptar: la mascota vuelve, las monedas pasan y deja de ser botín", () => {
    const h = devolverPorRescate(sofi(30), luis(), r({}), 20);
    if (typeof h === "string") throw new Error(h);
    expect(h.victima).toMatchObject({ monedas: 10, mascotas: [pancho] });
    expect(h.ladron).toMatchObject({ monedas: 25, mascotas: [], mascota: null, manada: [], botin: { mascotas: [] } });
  });

  it("se cae si ya no le alcanza o si el ladrón ya no lo tiene", () => {
    expect(devolverPorRescate(sofi(5), luis(), r({}), 20)).toBe("sin_monedas");
    expect(devolverPorRescate(sofi(30), carteraDesdeDoc({}), r({}), 20)).toBe("ya_no_lo_tiene");
    expect(devolverPorRescate(carteraDesdeDoc({ monedas: 30, banners: ["sakura"] }), carteraDesdeDoc({ banners: ["sakura"] }), r({ tipo: "banner", id: "sakura" }), 5)).toBe("ya_no_lo_tiene");
  });

  it("los avisos del rescate", () => {
    expect(avisoOferta(r({}), 20, "Sofía")).toEqual({ titulo: "Sofía te ofrece 20 monedas", texto: "Por regresarle a Pancho. Tienes 48 horas para aceptar o rechazar en Robos." });
    expect(avisoOferta(r({ botin: true }), 1, "Sofía").titulo).toBe("Alguien te ofrece 1 moneda");
    expect(avisoRespuesta(r({}), "aceptado", 20)).toEqual({ titulo: "Pancho volvió contigo", texto: "Pagaste 20 monedas de rescate." });
    expect(avisoRespuesta(r({ tipo: "vida", nombre: "vida extra" }), "rechazado", 20).texto).toBe("No te regresaron tu vida extra. Puedes ofrecer otra cantidad.");
    expect(avisoRespuesta(r({}), "ya_no_lo_tiene", 20).texto).toBe("Quien te robó ya no tiene a Pancho.");
  });
});
