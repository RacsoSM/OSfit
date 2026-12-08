import { describe, expect, it } from "vitest";
import { _ponerRobos, cuando, htmlHecho, htmlObjeto, htmlRecibido, htmlRobos, precargarRobos, type ApiRobos, type ObjetoRobable } from "./robosArcade";

const gato: ObjetoRobable = { victima: "ana", dueno: "Ana López", tipo: "mascota", id: "gil001", nombre: "Gilberto", raza: "siames", cantidad: 1, precio: 1, costo: 1 };
const vidas: ObjetoRobable = { victima: "ana", dueno: "Ana López", tipo: "vida", id: "", nombre: "vida extra", cantidad: 3, precio: 1, costo: 1 };

describe("Robos", () => {
  it("cada renglón dice qué es, de quién y cuánto cuesta robarlo", () => {
    const h = htmlObjeto(gato, 0);
    expect(h).toContain("<b>Gilberto</b>");
    expect(h).toContain("Siamés de Ana López");
    expect(h).toContain('src="/mascotas/siames.webp"');
    expect(h).toContain("Robar · <i class=\"sem-moneda\" aria-hidden=\"true\"></i> 1");
    expect(h).toContain('data-i="0"');
    expect(htmlObjeto(vidas, 1)).toContain("De Ana López · tiene 3");
  });

  it("cerrado no pinta nada; abierto muestra la lista o que no hay nada", () => {
    _ponerRobos({ abierto: false });
    expect(htmlRobos()).toBe("");
    _ponerRobos({ abierto: true, lista: { monedas: 4, objetos: [] }, objetivo: null });
    expect(htmlRobos()).toContain("Nadie tiene nada que robar");
    _ponerRobos({ lista: { monedas: 4, objetos: [gato, vidas] } });
    expect(htmlRobos()).toContain("Gilberto");
  });

  it("la ruleta del atraco: sin elegir color, un solo botón y al caer se llenan todos los gajos", () => {
    _ponerRobos({ abierto: true, lista: { monedas: 4, objetos: [gato] }, objetivo: gato, fase: "listo", angulo: 0 });
    const h = htmlRobos();
    expect(h).toContain("Robar a Gilberto, el Siamés de Ana López");
    expect(h).toContain('data-robos="intentar"');
    expect(h).not.toContain("ruleta-ficha");
    expect(h).not.toContain("prueba");
    expect(h.match(/class="rb-casilla robo"/g)).toHaveLength(4);
    expect(h.match(/class="rb-casilla atrapado"/g)).toHaveLength(4);
    expect(h).not.toContain("rb-lleno");
    _ponerRobos({ fase: "perdio", resultado: { exito: false, monedas: 3, objeto: "Siamés" } });
    const p = htmlRobos();
    expect(p).toContain("ATRAPADO</b>");
    expect(p.match(/class="rb-lleno atrapado"/g)).toHaveLength(8);
    _ponerRobos({ fase: "gano", resultado: { exito: true, monedas: 3, objeto: "Gilberto" } });
    const g = htmlRobos();
    expect(g).toContain("Gilberto ahora es tuyo.");
    expect(g).toContain("ROBO</b>");
    expect(g.match(/class="rb-lleno robo"/g)).toHaveLength(8);
    _ponerRobos({ abierto: false, objetivo: null });
  });
});

const H = { ref: "robo000001", mensajes: [], rescate: null, regresado: false, puedeContestar: false };
const R = { ref: "robo000001", mensajes: [], rescate: null, regresado: false, puedeEscribir: false, puedeOfrecer: false };

describe("historial de robos", () => {
  const ahora = new Date(2026, 11, 7, 18, 0);
  const hoy = new Date(2026, 11, 7, 14, 32).toISOString();

  it("cuándo fue: hoy, ayer o el día", () => {
    expect(cuando(hoy, ahora)).toBe("hoy 14:32");
    expect(cuando(new Date(2026, 11, 6, 9, 5).toISOString(), ahora)).toBe("ayer 09:05");
    expect(cuando(new Date(2026, 11, 3, 9, 5).toISOString(), ahora)).toBe("3 dic");
    expect(cuando("x", ahora)).toBe("");
  });

  it("mis robos: qué, a quién, cómo salió y lo que pagué", () => {
    const h = htmlHecho({ ...H, tipo: "banner", objeto: "banner Sakura", a: "Ana López", costo: 6, exito: true, devuelto: 0, fecha: hoy }, ahora);
    expect(h).toContain("<b>Banner Sakura</b>");
    expect(h).toContain("a Ana López · hoy 14:32");
    expect(h).toContain("ROBO");
    expect(h).toContain("-6");
    const p = htmlHecho({ ...H, tipo: "vida", objeto: "vida extra", a: "Ana", costo: 2, exito: false, devuelto: 1, fecha: hoy }, ahora);
    expect(p).toContain("ATRAPADO");
    expect(p).toContain("tu Gato negro recuperó 1");
    expect(p).toContain("-1");
  });

  it("me robaron: sin decir quién; el Doberman dice cuánto ganaste", () => {
    expect(htmlRecibido({ ...R, tipo: "mascota", objeto: "Gilberto", exito: true, ganaste: 0, fecha: hoy }, ahora)).toContain("Te robaron a Gilberto");
    const a = htmlRecibido({ ...R, tipo: "comodin", objeto: "comodín", exito: false, ganaste: 6, fecha: hoy }, ahora);
    expect(a).toContain("Intentaron robarte tu comodín");
    expect(a).toContain("A SALVO");
    expect(a).toContain("tu Doberman lo atrapó");
    expect(a).toContain("+6");
  });

  it("las sub pestañas y sus listas vacías", () => {
    _ponerRobos({ abierto: true, objetivo: null, lista: { monedas: 4, objetos: [] }, pestana: "robar", historial: null });
    const r = htmlRobos();
    expect(r).toContain("Mis robos");
    expect(r).toContain("Me robaron");
    expect(r).toMatch(/rb-tab activa"[^>]*data-pestana="robar"/);
    _ponerRobos({ pestana: "hechos", historial: { hechos: [], recibidos: [] } });
    expect(htmlRobos()).toContain("Todavía no has intentado robar nada.");
    _ponerRobos({ pestana: "recibidos" });
    expect(htmlRobos()).toContain("Nadie ha intentado robarte.");
    _ponerRobos({ abierto: false, pestana: "robar", historial: null });
  });
});

describe("botín, mensajes y rescate", () => {
  const ahora = new Date(2026, 11, 7, 18, 0);
  const hoy = new Date(2026, 11, 7, 14, 32).toISOString();
  const vence = new Date(2026, 11, 9, 14, 0).toISOString();

  it("lo robado sale como botín de alguien", () => {
    const h = htmlObjeto({ ...gato, dueno: "alguien", victima: "b_123", botin: true }, 0);
    expect(h).toContain("Botín · Siamés");
    expect(h).not.toContain("Ana");
  });

  it("la víctima ve la charla con 'El ladrón', su oferta y sus botones", () => {
    const h = htmlRecibido({ ...R, tipo: "mascota", objeto: "Pancho", exito: true, ganaste: 0, fecha: hoy, puedeEscribir: true,
      mensajes: [{ mio: true, texto: "regrésamelo", fecha: hoy }, { mio: false, texto: "nel", fecha: hoy }],
      rescate: { monedas: 20, estado: "pendiente", vence } }, ahora);
    expect(h).toContain('class="rb-globo mio">regrésamelo');
    expect(h).toContain("<small>El ladrón</small>nel");
    expect(h).toContain("Ofreciste 20 monedas · vence en 1d 20h");
    expect(h).toContain('data-robos="escribir"');
    expect(h).not.toContain('data-robos="ofrecer"');
    const r = htmlRecibido({ ...R, tipo: "mascota", objeto: "Pancho", exito: true, ganaste: 0, fecha: hoy, regresado: true, rescate: { monedas: 20, estado: "aceptado", vence } }, ahora);
    expect(r).toContain("RECUPERADO");
    expect(r).toContain("Te lo regresaron por 20 monedas.");
  });

  it("el ladrón ve la oferta con aceptar y rechazar, y quién la hace", () => {
    const h = htmlHecho({ ...H, tipo: "mascota", objeto: "Pancho", a: "Sofía", costo: 26, exito: true, devuelto: 0, fecha: hoy, puedeContestar: true,
      mensajes: [{ mio: false, texto: "devuélvelo", fecha: hoy }], rescate: { monedas: 20, estado: "pendiente", vence } }, ahora);
    expect(h).toContain("<small>Sofía</small>devuélvelo");
    expect(h).toContain("Sofía te ofrece");
    expect(h).toContain('data-robos="aceptar"');
    expect(h).toContain('data-robos="rechazar"');
    expect(h).toContain('data-robos="contestar"');
    expect(htmlHecho({ ...H, tipo: "mascota", objeto: "Pancho", a: "alguien", costo: 26, exito: true, devuelto: 0, fecha: hoy, mensajes: [{ mio: false, texto: "x", fecha: hoy }] }, ahora))
      .toContain("<small>Tu víctima</small>");
  });

  it("precargarRobos pide lista e historial una sola vez y reutiliza el caché", async () => {
    let listas = 0;
    let historiales = 0;
    const api: ApiRobos = {
      lista: async () => { listas++; return { monedas: 10, objetos: [] }; },
      historial: async () => { historiales++; return { hechos: [], recibidos: [] }; },
      robar: async () => ({ exito: false, monedas: 9, objeto: "" }),
      mensaje: async () => ({}),
      ofrecer: async () => ({}),
      responder: async () => ({}),
      alRobar: () => {},
    };
    _ponerRobos({ abierto: false, lista: null, historial: null, fallo: false, falloHistorial: false });
    precargarRobos(api);
    await new Promise((r) => setTimeout(r, 0));
    precargarRobos(api);
    await new Promise((r) => setTimeout(r, 0));
    expect(listas).toBe(1);
    expect(historiales).toBe(1);
    _ponerRobos({ lista: null, historial: null });
  });
});
