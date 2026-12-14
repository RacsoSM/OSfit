import { describe, expect, it, vi } from "vitest";
import { _cargarHistorial, _ponerCompra, _ponerHistorial, _ponerHojaMonedas, _ponerPedidos, _ponerPedir, _ponerTienda, conGraciasA, restarMonedasTienda, nombreDeBanner, _ponerLeyenda, htmlLeyenda, htmlTiendaArcade, tarjetaAspecto, renglonesCofre, siguienteLeyenda } from "./tiendaArcade";
import { ASPECTOS } from "../aspectosArcade";
import { htmlLista } from "./juegoDiscos";
import { ponerCuentaMonedas } from "../monedasGuardadas";
import { ventanaArcade } from "./arcade";
import { claseBanner } from "./bannersArcade";

describe("tienda del Arcade", () => {
  it("cerrada: solo las monedas y el cuadrito", () => {
    _ponerTienda({ monedas: 5000, banners: [], banner: null });
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain("sem-moneda\" aria-hidden=\"true\"></i> <b>5000</b>");
    expect(html).toContain("ar-tienda-boton");
    expect(html).not.toContain("ar-tienda-cabeza");
  });

  it("abierta: comprar, usar y el que trae puesto", () => {
    _ponerTienda({ monedas: 3, banners: ["sakura", "dorado"], banner: "dorado" }, true);
    const html = htmlTiendaArcade("Oscar");
    expect(html.match(/class="ar-tienda-item/g)).toHaveLength(14);
    expect(html).toContain('data-tienda-ar="poner" data-banner="sakura"');
    expect(html).toContain('data-tienda-ar="comprar" data-banner="llamarada"');
    expect(html).toMatch(/b-dorado[\s\S]*?En uso/);
    expect(html).toContain('data-tienda-ar="poner" data-banner=""');
  });

  it("a pantalla completa, con la pestaña de Banners y sin nombres", () => {
    _ponerTienda({ monedas: 3, banners: [], banner: null }, true);
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain('class="ar-tienda"');
    expect(html).toMatch(/ar-tienda-seccion activa[\s\S]*?<small>Banners<\/small>/);
    for (const nombre of ["Campeón dorado", "Sakura", "Sin banner", "Llamarada"]) expect(html).not.toContain(nombre);
  });

  it("mascotas: cajas de perro y gato sin ver las razas; solo se ven las que ya tienes", () => {
    _ponerTienda({ monedas: 1, banners: [], banner: null, mascotas: [{ id: "pug001", raza: "pug", nombre: "Gilberto" }, { id: "neg001", raza: "negro", nombre: "Sombra" }], mascota: "neg001" }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toMatch(/ar-tienda-seccion activa[\s\S]*?<small>Mascotas<\/small>/);
    expect(html).toContain('data-tienda-ar="comprar-mascota" data-especie="perro"');
    expect(html).toContain('data-tienda-ar="comprar-mascota" data-especie="gato"');
    expect(html).toContain("Tienes 1 de 3");
    // No se escoge ni se ve la raza que no tienes.
    for (const no of ["golden", "doberman", "naranja", "siames"]) expect(html).not.toContain(`/mascotas/${no}.webp`);
    expect(html).not.toContain("Doberman");
    expect(html).toContain('src="/mascotas/pug.webp"');
    expect(html).toContain('data-tienda-ar="acompanar-mascota" data-mascota="pug001"');
    expect(html).toMatch(/ar-mascota puesta[\s\S]*?Sombra[\s\S]*?Gato negro[\s\S]*?Líder[\s\S]*?data-tienda-ar="guardar-mascota" data-mascota="neg001"/);
    expect(html).toContain("<b>Gilberto</b>");
    expect(html).toContain("1 de 3 te acompañan");
    expect(html).not.toContain("ar-mascota-revela");
  });

  it("mascotas: las razas que no tienes salen en silueta, sin nombre y con su poder", () => {
    _ponerTienda({ monedas: 1, banners: [], banner: null, mascotas: [{ id: "pug001", raza: "pug", nombre: "Gilberto" }], mascota: "pug001" }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain("Descubriste 1 de 6");
    // Las 5 que faltan: silueta, "Sin desbloquear" y su poder, sin la imagen de color ni el nombre.
    for (const no of ["golden", "doberman", "naranja", "siames", "negro"]) {
      expect(html).toContain(`src="/mascotas/silueta/${no}.webp"`);
      expect(html).not.toContain(`src="/mascotas/${no}.webp"`);
    }
    expect(html.match(/ar-raza bloqueada/g)).toHaveLength(5);
    expect(html.match(/Sin desbloquear/g)).toHaveLength(5);
    expect(html).toContain("Perro por descubrir");
    expect(html).toContain("Gato por descubrir");
    expect(html).toContain("<b>Buen chico</b>");
    expect(html).toContain("<b>Siete vidas</b>");
    expect(html).not.toContain("Doberman");
    // La que ya tienes, a color y con su nombre de raza.
    expect(html).toMatch(/ar-raza descubierta[\s\S]*?src="\/mascotas\/pug\.webp"[\s\S]*?<b>Pug<\/b>[\s\S]*?Descubierta/);
  });

  it("la manada: hasta 3 acompañan, solo la líder tiene poder; la cuarta no cabe", () => {
    const mascotas = [{ id: "a1", raza: "pug", nombre: "A" }, { id: "a2", raza: "golden", nombre: "B" }, { id: "a3", raza: "siames", nombre: "C" }, { id: "a4", raza: "negro", nombre: "D" }];
    _ponerTienda({ monedas: 5, banners: [], banner: null, mascotas, mascota: "a2", manada: ["a1", "a2", "a3"], rachaPoderes: 4 }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain('data-tienda-ar="poner-mascota" data-mascota="a1"');
    expect(html).toContain('data-tienda-ar="poner-mascota" data-mascota="a3"');
    expect(html).not.toContain('data-tienda-ar="poner-mascota" data-mascota="a2"');
    expect(html.match(/Su poder solo funciona si es la líder/g)).toHaveLength(2);
    expect(html).toContain("Ya te acompañan 3");
    expect(html).not.toContain('data-tienda-ar="acompanar-mascota"');
    expect(html).toContain("3 de 3 te acompañan");
    _ponerTienda(null);
  });

  it("al adoptar, primero hay que ponerle nombre; con todas las de una caja, ya no se vende", () => {
    const mascotas = [{ id: "a1", raza: "pug", nombre: "A" }, { id: "a2", raza: "golden", nombre: "B" }, { id: "a3", raza: "doberman", nombre: "C" }, { id: "s1", raza: "siames", nombre: null }];
    _ponerTienda({ monedas: 5, banners: [], banner: null, mascotas, mascota: null, nueva: "s1" }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toMatch(/ar-leyenda[\s\S]*?¡Adoptaste un <b>Siamés<\/b>![\s\S]*?id="ar-nombre-mascota"[\s\S]*?data-tienda-ar="adoptar" data-mascota="s1"/);
    expect(html).not.toContain('data-tienda-ar="leyenda-siguiente"');
    expect(html).toContain('data-tienda-ar="nombrar" data-mascota="s1"');
    expect(html).not.toContain('data-especie="perro"');
    expect(html).toContain("¡Completo!");
    expect(html).toContain('data-especie="gato"');
    _ponerTienda({ monedas: 0, banners: [], banner: null }, true, "mascotas");
    // Sin monedas no se apaga: lleva a pedir las 50 que cuesta (2026-12-08).
    expect(htmlTiendaArcade("Oscar")).toMatch(/data-especie="perro"\s+data-falta="50"/);
    _ponerTienda(null);
  });

  it("puede tener dos de la misma raza, cada una con su nombre", () => {
    _ponerTienda({ monedas: 0, banners: [], banner: null, mascotas: [{ id: "p1", raza: "pug", nombre: "Pancho" }, { id: "p2", raza: "pug", nombre: "Gilberto" }], mascota: "p2" }, true, "mascotas");
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain("<b>Pancho</b>");
    expect(html).toContain("<b>Gilberto</b>");
    expect(html).toContain("Tienes 1 de 3");
    _ponerTienda(null);
  });

  it("al adoptar, después del nombre pregunta si quiere que la acompañe y luego siguen las leyendas", () => {
    _ponerTienda({ monedas: 5, banners: [], banner: null, mascotas: [{ id: "p1", raza: "pug", nombre: "Gilberto" }], mascota: null, nueva: "p1", rachaPoderes: 1 }, true, "mascotas");
    _ponerLeyenda(3);
    const html = htmlLeyenda();
    expect(html).toContain("<b>Gilberto</b> te acompañe en tus entrenamientos");
    expect(html).toContain('data-tienda-ar="acompanar-si" data-mascota="p1"');
    expect(html).toContain('data-tienda-ar="acompanar-no"');
    siguienteLeyenda();
    expect(htmlLeyenda()).toContain("<b>Gilberto</b> ya es tuyo");
    _ponerTienda(null);
  });

  it("la segunda leyenda explica la racha de 3 y dice cuánto lleva", () => {
    _ponerTienda({ monedas: 5, banners: [], banner: null, mascotas: [{ id: "p1", raza: "pug", nombre: "Gilberto" }], mascota: null, nueva: "p1", rachaPoderes: 1 }, true, "mascotas");
    expect(htmlLeyenda()).toContain("<b>Gilberto</b> ya es tuyo");
    expect(htmlLeyenda()).toContain("Siesta");
    siguienteLeyenda();
    expect(htmlLeyenda()).toContain("3 asistencias seguidas");
    expect(htmlLeyenda()).toContain("Llevas 1 de 3.");
    expect(htmlLeyenda()).toContain('data-tienda-ar="leyenda-cerrar"');
    siguienteLeyenda();
    expect(htmlLeyenda()).toBe("");
    _ponerTienda(null);
  });

  it("sin monedas, comprar lleva a pedir lo que falta (2026-12-08: antes se apagaba)", () => {
    _ponerTienda({ monedas: 0, banners: [], banner: null }, true);
    expect(htmlTiendaArcade("Oscar")).toMatch(/data-banner="llamarada"\s+data-falta="10"/);
  });
});

describe("banners en el marcador", () => {
  it("el renglón trae la clase de su banner; uno desconocido no", () => {
    const html = htmlLista({ tuMejor: 5, filas: [
      { puesto: 1, nombre: "Ana", puntos: 9, esTuyo: false, banner: "llamarada" },
      { puesto: 2, nombre: "Beto", puntos: 5, esTuyo: true, banner: "inventado" },
    ] }, false);
    expect(html).toContain("banner b-llamarada");
    expect(html).not.toContain("b-inventado");
    expect(claseBanner(null)).toBe("");
  });

  it("el Arcade con tienda la trae; sin ella, no", () => {
    _ponerTienda(null);
    expect(ventanaArcade({}, "Oscar")).toContain("arcade con-tienda");
    expect(ventanaArcade({}, null)).not.toContain("ar-monedas");
  });

  it("el exclusivo del administrador sale solo si la cartera lo trae", () => {
    _ponerTienda({ monedas: 0, banners: [], banner: null }, true);
    expect(htmlTiendaArcade("Oscar")).not.toContain("b-adm");
    _ponerTienda({ monedas: 0, banners: [], banner: null, exclusivos: ["admin"] }, true);
    const html = htmlTiendaArcade("Oscar");
    expect(html).toContain("ar-tienda-item exclusivo");
    expect(html).toContain('data-tienda-ar="poner" data-banner="admin"');
    expect(html).toContain('<span class="adm-sello">ADMIN</span>');
    _ponerTienda({ monedas: 0, banners: [], banner: "admin", exclusivos: ["admin"] }, true);
    expect(htmlTiendaArcade("Oscar")).toMatch(/exclusivo puesto[\s\S]*?En uso/);
  });

  it("en el marcador, el del administrador trae su sello y su calavera", () => {
    expect(claseBanner("admin")).toBe(" banner b-adm");
    const html = htmlLista({ filas: [{ puesto: 1, nombre: "Oscar", puntos: 9, esTuyo: true, banner: "admin" }] } as never, false);
    expect(html).toContain("b-adm");
    expect(html).toContain("adm-simbolo");
  });
});

describe("el cofre de premios", () => {
  const cofre = [
    { id: "arcade_2026-12-07_pesaRun", tipo: "arcade" as const, texto: "1º en Correle pa", monedas: 10, vidas: 0 },
    { id: "arcade_2026-12-07_kettlebellBird", tipo: "arcade" as const, texto: "4º en Fit Bird", monedas: 0, vidas: 1 },
    { id: "entreno_2026-12-08", tipo: "entreno" as const, texto: "Entrenamiento", monedas: 1, vidas: 0 },
    { id: "entreno_2026-12-09", tipo: "entreno" as const, texto: "Entrenamiento", monedas: 1, vidas: 0 },
    { id: "semana_2026-12-07", tipo: "semana" as const, texto: "Semana sin faltas", monedas: 3, vidas: 0 },
  ];

  it("un premio de jefe muestra sus comodines y banners", () => {
    const jefe = { id: "hitit_jefe_7", tipo: "jefe" as const, texto: "Jefe 7 de Hit It", monedas: 0, vidas: 0, comodines: 1, banners: 1 };
    expect(renglonesCofre([jefe])).toEqual([{ texto: "Jefe 7 de Hit It", monedas: 0, vidas: 0, extra: "+1 comodín +1 banner" }]);
    expect(renglonesCofre([{ ...jefe, bannersDados: ["pixel"] }])[0]!.extra).toBe("+1 comodín +1 banner nuevo");
  });
  it("los entrenamientos van juntos en un renglón", () => {
    expect(renglonesCofre(cofre)).toEqual([
      { texto: "1º en Correle pa", monedas: 10, vidas: 0, extra: "" },
      { texto: "4º en Fit Bird", monedas: 0, vidas: 1, extra: "" },
      { texto: "Semana sin faltas", monedas: 3, vidas: 0, extra: "" },
      { texto: "2 entrenamientos", monedas: 2, vidas: 0, extra: "" },
    ]);
  });

  it("al entrar al Arcade con premios sale el cofre cerrado con todo y el total", () => {
    _ponerTienda({ monedas: 24, banners: [], banner: null, cofre });
    const html = htmlTiendaArcade("Oscar");
    expect(html).toMatch(/ar-cofre-fondo[\s\S]*¡Tienes premios![\s\S]*1º en Correle pa[\s\S]*\+10[\s\S]*4º en Fit Bird[\s\S]*\+1 vida[\s\S]*2 entrenamientos/);
    expect(html).toContain("Total <b>+15 monedas</b> y <b class=\"vida\">+1 vida</b>");
    expect(html).toContain('data-tienda-ar="abrir-cofre"');
    _ponerTienda(null);
  });

  it("sin premios no sale", () => {
    _ponerTienda({ monedas: 24, banners: [], banner: null, cofre: [] });
    expect(htmlTiendaArcade("Oscar")).not.toContain("ar-cofre");
    _ponerTienda(null);
  });
});

describe("bienvenida y hoja de monedas", () => {
  const regalo = { id: "bienvenida", tipo: "regalo" as const, texto: "Regalo de bienvenida", monedas: 10, vidas: 0 };
  const base = { monedas: 0, banners: [], banner: null };

  it("con el regalo en el cofre sale la bienvenida (no el cofre); la última pantalla abre el cofre", () => {
    _ponerTienda({ ...base, cofre: [regalo] });
    const h = htmlTiendaArcade("Oscar");
    expect(h).toContain("Bienvenido al Arcade");
    expect(h).toContain("1 DE 5");
    _ponerHojaMonedas(null, false, 3);
    const c = htmlTiendaArcade("Oscar");
    expect(c).toContain("Campeones semanales");
    expect(c).toContain("Cada lunes la tabla se reinicia y todos empiezan de cero.");
    expect(h).not.toContain("¡Tienes premios!");
    _ponerHojaMonedas(null, false, 5);
    const u = htmlTiendaArcade("Oscar");
    expect(u).toContain("Robos</h3>");
    expect(u).toContain('data-tienda-ar="abrir-cofre">Abrir mi regalo de 10 monedas');
    expect(u).toContain('data-tienda-ar="bv-atras"');
  });

  it("sin el regalo, el cofre de siempre", () => {
    _ponerTienda({ ...base, cofre: [{ ...regalo, id: "semana_2026-12-07", tipo: "semana" as const, texto: "Semana sin faltas", monedas: 3 }] });
    const h = htmlTiendaArcade("Oscar");
    expect(h).not.toContain("Bienvenido al Arcade");
    expect(h).toContain("¡Tienes premios!");
  });

  it("las monedas abren su hoja: saldo, Conseguir más, Pedir, $$$ y el historial", () => {
    _ponerTienda({ ...base, monedas: 34 });
    expect(htmlTiendaArcade("Oscar")).toContain('class="ar-monedas" data-tienda-ar="monedas"');
    _ponerHojaMonedas("inicio");
    const h = htmlTiendaArcade("Oscar");
    expect(h).toContain("34 <small>monedas</small>");
    expect(h).toContain("HISTORIAL");
    expect(h).not.toContain("no somos vendidos");
    _ponerHojaMonedas("inicio", true);
    expect(htmlTiendaArcade("Oscar")).toContain("En esta aplicación no somos vendidos");
    _ponerHojaMonedas("conseguir");
    const c = htmlTiendaArcade("Oscar");
    expect(c).toContain("<span>Mes sin faltas</span><b>+20</b>");
    expect(c).toContain("<span>4º y 5º de la semana</span><b>1 vida</b>");
    _ponerHojaMonedas(null);
  });

  it("Pedir monedas: a quién, cuántas (de 1 a 50) y Pedir", () => {
    _ponerTienda({ ...base, monedas: 4 });
    _ponerPedidos({ paraMi: [], mios: [] });
    _ponerHojaMonedas("inicio");
    const inicio = htmlTiendaArcade("Oscar");
    expect(inicio).toContain('data-tienda-ar="mn-pedir"');
    expect(inicio).not.toContain("Próximamente");
    _ponerPedir({ jugadores: [{ id: "s", nombre: "Said", monedas: 0 }, { id: "b", nombre: "Bety", monedas: 0 }], para: null, cuantas: 1 });
    let h = htmlTiendaArcade("Oscar");
    expect(h).toContain('data-tienda-ar="pedir-para" data-para="s"');
    expect(h).toContain("Bety");
    expect(h).toMatch(/data-tienda-ar="pedir-menos"[^>]*disabled/);
    expect(h).toMatch(/data-tienda-ar="pedir-enviar"[^>]*disabled/);
    _ponerPedir({ jugadores: [{ id: "s", nombre: "Said", monedas: 0 }], para: "s", cuantas: 50 });
    h = htmlTiendaArcade("Oscar");
    expect(h).toMatch(/data-tienda-ar="pedir-mas"[^>]*disabled/);
    expect(h).not.toMatch(/data-tienda-ar="pedir-enviar"[^>]*disabled/);
    _ponerHojaMonedas(null);
  });

  it("Pedir: si ya le pediste a esa persona, esperas su respuesta", () => {
    _ponerTienda({ ...base, monedas: 4 });
    _ponerPedidos({ paraMi: [], mios: [{ para: "s", nombre: "Said", cuantas: 10, estado: "pendiente", dadas: 0, gracias: false }] });
    _ponerPedir({ jugadores: [{ id: "s", nombre: "Said", monedas: 0 }], para: "s", cuantas: 5 });
    const h = htmlTiendaArcade("Oscar");
    expect(h).toContain("Ya le pediste, espera su respuesta");
    expect(h).toMatch(/data-tienda-ar="pedir-enviar"[^>]*disabled/);
    _ponerHojaMonedas(null);
  });

  it("lo que te piden ya no sale en la hoja (va en el pop-up); quien te dio sí, con su Gracias", () => {
    _ponerTienda({ ...base, monedas: 30 });
    _ponerPedidos({
      paraMi: [{ de: "s", nombre: "Said", cuantas: 12, vence: "2026-12-10T10:00:00Z" }],
      mios: [{ para: "a", nombre: "Andrea", cuantas: 10, estado: "dado", dadas: 8, gracias: false }],
    });
    _ponerHojaMonedas("inicio");
    const h = htmlTiendaArcade("Oscar");
    expect(h).not.toContain("te pide 12 monedas");
    expect(h).not.toContain('data-tienda-ar="dar"');
    expect(h).not.toContain('data-tienda-ar="no-dar"');
    expect(h).toContain("<b>Andrea</b> te dio 8");
    expect(h).toContain('data-tienda-ar="gracias" data-para="a"');
    _ponerPedidos({ paraMi: [], mios: [{ para: "a", nombre: "Andrea", cuantas: 10, estado: "dado", dadas: 8, gracias: true }] });
    expect(htmlTiendaArcade("Oscar")).not.toContain('data-tienda-ar="gracias"');
    _ponerHojaMonedas(null);
  });

  it("sin monedas suficientes, comprar no se apaga: lleva a pedir lo que falta", () => {
    _ponerTienda({ ...base, monedas: 5 }, true, "banners");
    const h = htmlTiendaArcade("Oscar");
    const boton = h.match(/<button[^>]*data-tienda-ar="comprar" data-banner="[^"]+"[^>]*>/)![0];
    expect(boton).toContain('data-falta="5"');
    expect(boton).not.toContain("disabled");
  });

  it("con el Golden regalando la siguiente, compra gratis y no manda a pedir", () => {
    _ponerTienda({ ...base, monedas: 0, mascotas: [{ id: "g1", raza: "golden", nombre: "Max" }], mascota: "g1", rachaPoderes: 3, comprasGolden: 5 }, true, "banners");
    const boton = htmlTiendaArcade("Oscar").match(/<button[^>]*data-tienda-ar="comprar" data-banner="[^"]+"[^>]*>/)![0];
    expect(boton).not.toContain("data-falta");
    expect(boton).not.toContain("disabled");
  });

  it("al venir de una compra dice cuánto falta, y lo prellenado se topa en 50", () => {
    _ponerTienda({ ...base, monedas: 0 });
    _ponerPedidos({ paraMi: [], mios: [] });
    _ponerPedir({ jugadores: [], para: null, cuantas: 50, falta: 70 });
    const h = htmlTiendaArcade("Oscar");
    expect(h).toContain("Te faltan 70 monedas");
    expect(h).toMatch(/data-tienda-ar="pedir-menos"[^>]*>−<\/button>\s*<b>50<\/b>/);
    _ponerHojaMonedas(null);
  });

  it("quien pidió ve el mensaje de quien le dio", () => {
    _ponerTienda({ ...base, monedas: 30 });
    _ponerPedidos({ paraMi: [], mios: [{ para: "a", nombre: "Andrea", cuantas: 10, estado: "dado", dadas: 8, gracias: false, mensaje: "ahí te va <3" }] });
    _ponerHojaMonedas("inicio");
    expect(htmlTiendaArcade("Oscar")).toContain("«ahí te va &lt;3»");
    _ponerHojaMonedas(null);
  });

  it("mientras llega la cartera, el contador muestra las últimas monedas guardadas y no se queda en …", () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } });
    try {
      ponerCuentaMonedas("u1");
      _ponerTienda({ ...base, monedas: 34 });
      htmlTiendaArcade("Oscar");
      _ponerTienda(null);
      expect(htmlTiendaArcade("Oscar")).toMatch(/class="ar-monedas"[^>]*>[\s\S]*?<b>34<\/b>/);
      ponerCuentaMonedas("u2");
      expect(htmlTiendaArcade("Oscar")).toMatch(/class="ar-monedas"[^>]*>[\s\S]*?<b>…<\/b>/);
    } finally {
      ponerCuentaMonedas(null);
      vi.unstubAllGlobals();
    }
  });

  it("al dar monedas en el pop-up, el contador de arriba baja de inmediato (nunca de 0)", () => {
    _ponerTienda({ ...base, monedas: 30 });
    restarMonedasTienda(3);
    expect(htmlTiendaArcade("Oscar")).toMatch(/class="ar-monedas"[^>]*>[\s\S]*?<b>27<\/b>/);
    restarMonedasTienda(50);
    expect(htmlTiendaArcade("Oscar")).toMatch(/class="ar-monedas"[^>]*>[\s\S]*?<b>0<\/b>/);
  });

  it("la hoja de monedas solo se anima al abrirse, no en cada repintado", () => {
    _ponerTienda({ ...base, monedas: 34 });
    _ponerHojaMonedas("inicio");
    expect(htmlTiendaArcade("Oscar")).toContain('class="ar-mn-hoja entra"');
    // Repintar (cambiar cuántas, llegar el historial) no la vuelve a animar.
    expect(htmlTiendaArcade("Oscar")).toContain('class="ar-mn-hoja"');
    _ponerPedir({ jugadores: [], para: null, cuantas: 5 });
    expect(htmlTiendaArcade("Oscar")).toContain('class="ar-mn-hoja"');
    _ponerHojaMonedas(null);
  });

  it("Pedir: una lista vertical con las monedas de cada quien", () => {
    _ponerTienda({ ...base, monedas: 4 });
    _ponerPedidos({ paraMi: [], mios: [] });
    _ponerPedir({ jugadores: [{ id: "s", nombre: "Said", monedas: 40 }, { id: "b", nombre: "Bety", monedas: 0 }], para: "s", cuantas: 5 });
    const h = htmlTiendaArcade("Oscar");
    expect(h).toContain('class="ar-mn-jugadores"');
    expect(h).toMatch(/data-para="s"[^>]*>[\s\S]*?Said[\s\S]*?<b>40<\/b>[\s\S]*?<\/button>/);
    expect(h).toMatch(/data-para="b"[^>]*>[\s\S]*?Bety[\s\S]*?<b>0<\/b>[\s\S]*?<\/button>/);
    _ponerHojaMonedas(null);
  });

  it("el historial no se queda cargando: muestra la última copia guardada mientras llega la nueva", async () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } });
    try {
      const nunca = () => new Promise<never>(() => {});
      const api = (historial: () => Promise<{ monedas: number; texto: string; creado: string }[]>, cuenta: string) =>
        ({ cuenta, historialMonedas: historial, repintar: () => {} }) as never;
      _ponerTienda({ ...base, monedas: 34 });
      _ponerHojaMonedas("inicio");
      // Primera vez en esta cuenta, sin copia: "Cargando…".
      _cargarHistorial(api(nunca, "u1"));
      expect(htmlTiendaArcade("Oscar")).toContain("Cargando…");
      // Llega y se guarda; la siguiente vez sale de inmediato aunque el servidor no responda.
      _cargarHistorial(api(async () => [{ monedas: -10, texto: "Banner Dorado", creado: "2026-12-08T18:00:00Z" }], "u1"));
      await new Promise((r) => setTimeout(r, 0));
      _cargarHistorial(api(nunca, "u1"));
      const h = htmlTiendaArcade("Oscar");
      expect(h).not.toContain("Cargando…");
      expect(h).toContain("Banner Dorado");
      // Otra cuenta en el mismo teléfono no ve esa copia.
      _cargarHistorial(api(nunca, "u2"));
      expect(htmlTiendaArcade("Oscar")).not.toContain("Banner Dorado");
    } finally {
      vi.unstubAllGlobals();
      _ponerHojaMonedas(null);
    }
  });

  it("el ¡Gracias! se marca en cuanto sale bien, sin esperar a recargar", () => {
    const p = {
      paraMi: [{ de: "s", nombre: "Said", cuantas: 12, vence: "2026-12-10T10:00:00Z" }, { de: "b", nombre: "Bety", cuantas: 3, vence: "2026-12-10T10:00:00Z" }],
      mios: [{ para: "a", nombre: "Andrea", cuantas: 10, estado: "dado" as const, dadas: 8, gracias: false }],
    };
    expect(conGraciasA(p, "a").mios[0]!.gracias).toBe(true);
    // Sin tocar el original.
    expect(p.mios[0]!.gracias).toBe(false);
  });

  it("lo que te piden no pone puntito en el contador: lo avisa el pop-up", () => {
    _ponerTienda({ ...base, monedas: 30 });
    _ponerPedidos({ paraMi: [{ de: "s", nombre: "Said", cuantas: 12, vence: "2026-12-10T10:00:00Z" }], mios: [] });
    expect(htmlTiendaArcade("Oscar")).toContain('class="ar-monedas"');
    expect(htmlTiendaArcade("Oscar")).not.toContain("con-pedido");
  });

  it("Pedir: un mensaje opcional de hasta 80 para quien le pides", () => {
    _ponerTienda({ ...base, monedas: 4 });
    _ponerPedidos({ paraMi: [], mios: [] });
    _ponerPedir({ jugadores: [{ id: "s", nombre: "Said", monedas: 40 }], para: "s", cuantas: 5 });
    expect(htmlTiendaArcade("Oscar")).toMatch(/<input[^>]*data-pedir-mensaje[^>]*maxlength="80"/);
    _ponerHojaMonedas(null);
  });

  it("el historial: lo que entra en verde, lo que sale en rojo, con su motivo", () => {
    _ponerTienda({ ...base, monedas: 34 });
    _ponerHojaMonedas("inicio");
    _ponerHistorial([
      { monedas: 3, texto: "3er lugar semanal en Fit Bird", creado: "2026-12-08T18:00:00Z" },
      { monedas: -50, texto: "Perro sorpresa", creado: "2026-12-07T18:00:00Z" },
    ]);
    const h = htmlTiendaArcade("Oscar");
    expect(h).toMatch(/class="ar-mn-mov entra"[\s\S]*?\+3[\s\S]*?3er lugar semanal en Fit Bird/);
    expect(h).toMatch(/class="ar-mn-mov sale"[\s\S]*?−50[\s\S]*?Perro sorpresa/);
    expect(h).not.toMatch(/HISTORIAL<\/p>\s*<p class="ar-mn-pronto">Próximamente/);
    _ponerHistorial([]);
    expect(htmlTiendaArcade("Oscar")).toContain("Todavía no hay movimientos");
    _ponerHistorial(null);
    expect(htmlTiendaArcade("Oscar")).toContain("Cargando…");
    _ponerHojaMonedas(null);
  });

  it("al comprar sale un pop up que dice qué compraste", () => {
    _ponerTienda({ monedas: 20, banners: ["llamarada"], banner: null }, true);
    expect(htmlTiendaArcade("Oscar")).not.toContain("ar-compra");
    _ponerCompra({ tipo: "banner", id: "llamarada" });
    let html = htmlTiendaArcade("Oscar");
    expect(html).toContain("¡Compraste!");
    expect(html).toContain("Banner Llamarada");
    expect(html).toContain('data-tienda-ar="compra-cerrar"');
    expect(html).toContain("b-llamarada");
    _ponerCompra({ tipo: "vida" });
    expect(htmlTiendaArcade("Oscar")).toContain("Vida extra");
    _ponerCompra({ tipo: "comodin" });
    html = htmlTiendaArcade("Oscar");
    expect(html).toContain("Comodín extra");
    expect(html).toContain("ar-carta");
    expect(nombreDeBanner("codigo")).toBe("Código");
    _ponerTienda({ monedas: 20, banners: [], banner: null }, true);
    expect(htmlTiendaArcade("Oscar")).not.toContain("¡Compraste!");
  });
});

describe("cuchillos de jefe en la tienda", () => {
  const cartera = (aspectos: string[]) => ({ monedas: 100, aspectos } as unknown as Parameters<typeof tarjetaAspecto>[0]);
  const ficha = ASPECTOS.find((a) => a.soloJefe === "manzana")!;

  it("bloqueado: solo silueta, sin nombre, sin ver ni comprar, y dice qué jefe lo da", () => {
    const html = tarjetaAspecto(cartera([]), ficha);
    expect(html).toContain("silueta");
    expect(html).toContain("derrotando al jefe Manzana");
    expect(html).not.toContain(ficha.nombre);
    expect(html).not.toContain("ver-aspecto");
    expect(html).not.toContain("comprar-aspecto");
  });

  it("desbloqueado: se ve con su nombre y se puede usar", () => {
    const html = tarjetaAspecto(cartera([ficha.id]), ficha);
    expect(html).toContain(ficha.nombre);
    expect(html).toContain("poner-aspecto");
  });
});
