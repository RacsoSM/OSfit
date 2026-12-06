import { describe, expect, it } from "vitest";
import { RADIO, avanzar as avanzarVuelo, nuevoVuelo, revivir as revivirVuelo } from "./kettlebellBird";
import { ANCHO_REVIVIR, ANCHO_TABLERO, nuevaPartida, pesoDe, revivir as revivirTorre, soltar } from "./juegoDiscos";
import { avanzar as avanzarSalto, nuevoSalto, revivir as revivirSalto } from "./boxJump";
import { DESPEJE, avanzar as avanzarCarrera, largoDe, nuevaCarrera, revivir as revivirCarrera } from "./pesaRun";

/** Azar repetible para que las pruebas no dependan de la suerte. */
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("seguir con una vida extra", () => {
  it("Fit Bird: deja aire hasta la siguiente barra y la pone a la altura de su hueco", () => {
    const v = nuevoVuelo(60, azar(1));
    let fin = false;
    for (let k = 0; k < 2000 && !fin; k++) fin = avanzarVuelo(v, 1 / 60) === "fin";
    expect(fin).toBe(true);
    const puntos = v.puntos;
    revivirVuelo(v);
    expect(v.terminada).toBe(false);
    expect(v.puntos).toBe(puntos);
    const sig = v.barras.find((b) => !b.pasada)!;
    expect(sig.x).toBeGreaterThanOrEqual(v.x + RADIO + 45);
    expect(v.y).toBe(sig.centro);
    expect(avanzarVuelo(v, 0.2)).not.toBe("fin");
  });

  it("Torre de discos: el disco que cayó se pierde y sale uno nuevo que sí se puede apilar", () => {
    const p = nuevaPartida();
    p.movil.x = ANCHO_TABLERO + 200;
    expect(soltar(p).tipo).toBe("fallo");
    revivirTorre(p);
    expect(p.terminada).toBe(false);
    expect(p.puntos).toBe(0);
    p.movil.x = p.torre[0]!.x;
    expect(soltar(p).tipo).toBe("perfecto");
    expect(p.puntos).toBe(1);
  });

  it("Torre de discos: revive con un disco de 10 kg aunque fuera con uno chiquito", () => {
    expect(pesoDe(ANCHO_REVIVIR).kg).toBe("10");
    const p = nuevaPartida();
    p.torre.push({ x: ANCHO_TABLERO - 6, ancho: 6, color: 1 });
    p.apilados = 1; p.puntos = 1;
    p.movil.x = 0;
    expect(soltar(p).tipo).toBe("fallo");
    revivirTorre(p);
    const tope = p.torre[p.torre.length - 1]!;
    expect(pesoDe(tope.ancho).kg).toBe("10");
    expect(pesoDe(p.movil.ancho).kg).toBe("10");
    expect(tope.x + tope.ancho).toBeLessThanOrEqual(ANCHO_TABLERO);
    expect(p.puntos).toBe(1);
  });

  it("Box Jump: aparece en un cajón firme abajo de la pantalla y no se vuelve a caer sola", () => {
    const s = nuevoSalto(180, azar(2));
    s.camara = 200; s.h = 150; s.vh = -10;
    expect(avanzarSalto(s, 1 / 60, null)).toBe("fin");
    revivirSalto(s);
    expect(s.terminada).toBe(false);
    for (let k = 0; k < 600; k++) expect(avanzarSalto(s, 1 / 60, null)).not.toBe("fin");
  });

  it("Pesa Run: quita lo que la tumbó y lo de los siguientes metros", () => {
    const c = nuevaCarrera(azar(3));
    let choque = false;
    for (let k = 0; k < 60 * 120 && !choque; k++) choque = avanzarCarrera(c, 1 / 60) === "choque";
    expect(choque).toBe(true);
    revivirCarrera(c);
    expect(c.terminada).toBe(false);
    expect(c.choque).toBeNull();
    expect(c.obstaculos.some((o) => o.z + largoDe(o) >= c.z - 1 && o.z <= c.z + DESPEJE)).toBe(false);
    for (let k = 0; k < 30; k++) expect(avanzarCarrera(c, 1 / 60)).not.toBe("choque");
  });
});
