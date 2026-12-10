import { afterEach, describe, expect, it } from "vitest";
import { _ponerMisiones, botonMisiones, etiquetaPremio, horasYMinutos, htmlMisiones, misionesDesactualizadas, precargarMisiones } from "./misionesArcade";

const m = (campos: Record<string, unknown>) => ({
  id: "ochoPartidas", texto: "Juega 8 partidas en cualquier juego", avance: 4, meta: 8, premio: { monedas: 1, vidas: 0 }, cumplida: false, reclamada: false, ...campos,
});
const datos = {
  hoy: [
    m({ id: "cincoJuegos", texto: "Juega los 5 juegos al menos una vez", avance: 3, meta: 5, premio: { monedas: 0, vidas: 1 } }),
    m({ id: "alcanzaX", texto: "Alcanza 320 puntos en Fit Bird", avance: 1, meta: 1, cumplida: true }),
  ],
  semana: [
    m({ id: "dosRobos", texto: "Logra 2 robos exitosos", avance: 2, meta: 2, premio: { monedas: 2, vidas: 0 }, cumplida: true, reclamada: true }),
  ],
  renuevaDia: "2026-12-09T07:00:00.000Z", renuevaSemana: "2026-12-14T07:00:00.000Z", porReclamar: 1,
};

afterEach(() => _ponerMisiones(null));

describe("pantalla de Misiones", () => {
  it("hoy y la semana, con su avance y su premio", () => {
    _ponerMisiones(datos as never, new Date("2026-12-08T20:00:00.000Z"));
    const h = htmlMisiones();
    expect(h).toContain("HOY");
    expect(h).toContain("ESTA SEMANA");
    expect(h).toContain("Juega los 5 juegos al menos una vez");
    expect(h).toContain("3/5");
    expect(h).toContain('style="--avance:60%"');
    expect(h).toContain("se renuevan en 11 h");
  });

  it("cumplida: Reclamar; reclamada: en gris y sin botón", () => {
    _ponerMisiones(datos as never);
    const h = htmlMisiones();
    expect(h).toContain('data-misiones="reclamar" data-id="alcanzaX"');
    expect(h).not.toContain('data-id="dosRobos"');
    expect(h).toMatch(/ms-mision reclamada[\s\S]*?Logra 2 robos exitosos[\s\S]*?Reclamada/);
  });

  it("el premio con su dibujo: la moneda o el corazón de la vida", () => {
    _ponerMisiones(datos as never);
    const h = htmlMisiones();
    expect(h).toMatch(/ms-premio[^>]*aria-label="1 vida extra"[^>]*>[\s\S]*?sem-corazon[\s\S]*?<b>1<\/b>/);
    expect(h).toMatch(/ms-premio[^>]*aria-label="1 moneda"[^>]*>[\s\S]*?sem-moneda[\s\S]*?<b>1<\/b>/);
    expect(h).toMatch(/ms-premio[^>]*aria-label="2 monedas"[^>]*>[\s\S]*?sem-moneda[\s\S]*?<b>2<\/b>/);
  });

  it("1er lugar 8 horas: cuánto te falta si vas primero, o que no vas primero", () => {
    const lider = m({ id: "lider8h", texto: "Mantén el 1er lugar semanal en cualquier juego al menos 8 horas seguidas", avance: 0, meta: 1, premio: { monedas: 2, vidas: 0 } });
    _ponerMisiones({ ...datos, semana: [{ ...lider, completaEn: "2026-12-08T23:12:00.000Z" }] } as never, new Date("2026-12-08T20:00:00.000Z"));
    expect(htmlMisiones()).toContain("Te faltan 3 h 12 min");
    _ponerMisiones({ ...datos, semana: [{ ...lider, completaEn: null }] } as never, new Date("2026-12-08T20:00:00.000Z"));
    expect(htmlMisiones()).toContain("Todavía no vas en 1er lugar en ningún juego");
  });

  it("los premios: 1 vida extra, 1 moneda, 2 monedas", () => {
    expect(etiquetaPremio({ monedas: 0, vidas: 1 })).toBe("1 vida extra");
    expect(etiquetaPremio({ monedas: 1, vidas: 0 })).toBe("1 moneda");
    expect(etiquetaPremio({ monedas: 2, vidas: 0 })).toBe("2 monedas");
  });

  it("cerrada no pinta nada", () => {
    _ponerMisiones(null);
    expect(htmlMisiones()).toBe("");
  });
});

describe("el puntito se pone al día", () => {
  it("tras avanzar una misión jugando, al volver al Arcade se recargan", async () => {
    const vacias = { ...datos, porReclamar: 0 };
    let veces = 0;
    const api = { cargar: async () => { veces++; return vacias as never; }, reclamar: async () => ({ premio: { monedas: 1, vidas: 0 } }) };
    _ponerMisiones(null);
    precargarMisiones(api);
    await Promise.resolve();
    expect(veces).toBe(1);
    // Sin novedades, volver al Arcade no vuelve a pedirlas.
    precargarMisiones(api);
    expect(veces).toBe(1);
    // Una partida avanzó una misión: al volver, se piden otra vez.
    misionesDesactualizadas();
    precargarMisiones(api);
    expect(veces).toBe(2);
  });
});

describe("botón de la barra", () => {
  it("dice MISIONES y lleva su puntito si hay algo por reclamar", () => {
    expect(botonMisiones(0)).toContain("<small>MISIONES</small>");
    expect(botonMisiones(0)).not.toContain("con-premio");
    expect(botonMisiones(2)).toContain("ar-misiones-boton con-premio");
  });
});

describe("horas de entrenamiento", () => {
  it("el avance se lee en horas y minutos", () => {
    expect(horasYMinutos(40)).toBe("40 min");
    expect(horasYMinutos(300)).toBe("5 h");
    expect(horasYMinutos(95)).toBe("1 h 35 min");
    _ponerMisiones({ ...datos, semana: [m({ id: "horasSemana", texto: "Acumula 5 horas de entrenamiento esta semana", avance: 95, meta: 300, premio: { monedas: 2, vidas: 0 } })] } as never, new Date("2026-12-08T20:00:00.000Z"));
    expect(htmlMisiones()).toContain("1 h 35 min / 5 h");
  });
});
