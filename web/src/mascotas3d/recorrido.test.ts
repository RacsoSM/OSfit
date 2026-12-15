import { describe, expect, it } from "vitest";
import { ORILLA, camino, esquinaCercana, esquinaLibre, esquinas, otraEsquina, actividadAlAzar, actividadesDe, puntosDeCarrera, rutinaAlDespertar, rutinaAlFestejar, rutinaAlTocar, zonas, type Paso } from "./recorrido";
import { longitudRuta, puntoEnRuta, rutaDePersecucion } from "./recorrido";

describe("por dónde anda la mascota", () => {
  const W = 390, ABAJO = 760;
  it("va pegada a las orillas de los lados", () => {
    const z = zonas(W, 844, ABAJO);
    expect(z.izq).toBe(ORILLA);
    expect(z.der).toBe(W - ORILLA);
    expect(ORILLA).toBeLessThan(40);
    expect(z.arriba).toBeGreaterThan(0);
  });

  it("en la misma orilla va directo", () => {
    expect(camino({ x: 40, y: 300 }, { x: 60, y: 600 }, W, ABAJO)).toEqual([{ x: 60, y: 600 }]);
  });

  it("de un lado al otro baja, cruza por abajo y sube: nunca pasa por en medio arriba", () => {
    const r = camino({ x: 40, y: 300 }, { x: 350, y: 400 }, W, ABAJO);
    expect(r).toEqual([{ x: 40, y: ABAJO }, { x: 350, y: ABAJO }, { x: 350, y: 400 }]);
    let antes = { x: 40, y: 300 };
    for (const p of r) {
      // Cada tramo es vertical en una orilla, o va por la franja de abajo.
      expect(p.x === antes.x || (p.y === ABAJO && antes.y === ABAJO)).toBe(true);
      antes = p;
    }
  });

  it("desde abajo sube por la orilla de destino", () => {
    expect(camino({ x: 200, y: ABAJO }, { x: 30, y: 500 }, W, ABAJO)).toEqual([{ x: 30, y: ABAJO }, { x: 30, y: 500 }]);
    expect(camino({ x: 200, y: ABAJO }, { x: 120, y: ABAJO }, W, ABAJO)).toEqual([{ x: 120, y: ABAJO }]);
  });

  const duracion = (ps: Paso[]) => ps.reduce((t, p) => t + ("dur" in p ? p.dur : 0), 0);
  const dormido = (ps: Paso[]) => ps.reduce((t, p) => t + ("pose" in p && p.pose === "duerme" ? p.dur : 0), 0);

  it("casi siempre duerme: cada rutina termina durmiendo y, en promedio, el sueño es la mayor parte del tiempo", () => {
    for (const e of ["perro", "gato"] as const) {
      let dor = 0, tot = 0;
      for (let i = 0; i < 400; i++) {
        for (const r of [rutinaAlDespertar(Math.random, e), rutinaAlTocar(Math.random, e), rutinaAlFestejar()]) {
          expect(r[r.length - 1]).toMatchObject({ pose: "duerme" });
          // Ni la rutina más larga (dos juegos largos) deja de dormir al menos la mitad.
          expect(dormido(r) / duracion(r)).toBeGreaterThan(0.5);
          dor += dormido(r); tot += duracion(r);
        }
      }
      expect(dor / tot).toBeGreaterThan(0.75);
    }
  });

  it("al tocarla se pone contenta y se va a otra esquina", () => {
    const r = rutinaAlTocar(() => 0.1);
    expect(r[0]).toMatchObject({ pose: "caricia" });
    expect(r[1]).toEqual({ ir: "otraEsquina" });
    const esq = esquinas(W, 844, ABAJO);
    expect(esq).toHaveLength(4);
    for (let i = 0; i < 20; i++) expect(otraEsquina(esq[0]!, esq)).not.toBe(esq[0]);
  });

  it("al despertar sola alterna: no repite la misma cosa dos veces seguidas", () => {
    let k = 0;
    const azar = () => [0.99, 0.1, 0.1, 0.6, 0.6, 0.3][k++ % 6]!;
    const r = rutinaAlDespertar(azar);
    for (let i = 1; i < r.length; i++) expect(JSON.stringify(r[i])).not.toBe(JSON.stringify(r[i - 1]));
    expect(r).toContainEqual({ ir: "otraEsquina" });
  });
});

describe("animaciones", () => {
  let sem = 12345;
  // Un azar con semilla fija (mulberry32), para contar las veces sin depender de la suerte.
  const azar = () => { sem = (sem + 0x6d2b79f5) | 0; let k = Math.imul(sem ^ (sem >>> 15), 1 | sem); k = (k + Math.imul(k ^ (k >>> 7), 61 | k)) ^ k; return ((k ^ (k >>> 14)) >>> 0) / 4294967296; };
  const clave = (p: Paso) => ("pose" in p ? p.pose : p.ir);
  const cuenta = (rutinas: Paso[][]) => {
    const c: Record<string, number> = {};
    for (const r of rutinas) for (const p of r) if (!("pose" in p && (p.pose === "reposo" || p.pose === "duerme")) && !("ir" in p && p.ir === "otraEsquina")) c[clave(p)] = (c[clave(p)] ?? 0) + 1;
    return c;
  };
  const parejo = (c: Record<string, number>, especie: "perro" | "gato") => {
    const claves = actividadesDe(especie);
    const total = claves.reduce((s, k) => s + (c[k] ?? 0), 0);
    for (const k of claves) {
      expect(c[k] ?? 0).toBeGreaterThan((total / claves.length) * 0.8);
      expect(c[k] ?? 0).toBeLessThan((total / claves.length) * 1.2);
    }
  };
  it("al despertar sola, todas las actividades de su especie salen con la misma frecuencia", () => {
    for (const e of ["perro", "gato"] as const) parejo(cuenta(Array.from({ length: 9000 }, () => rutinaAlDespertar(azar, e))), e);
  });
  it("al tocarla, igual, y siempre termina en otra esquina y durmiendo", () => {
    for (const e of ["perro", "gato"] as const) {
      const rs = Array.from({ length: 9000 }, () => rutinaAlTocar(azar, e));
      parejo(cuenta(rs), e);
      for (const r of rs.slice(0, 50)) {
        expect(r[1]).toEqual({ ir: "otraEsquina" });
        expect(r[r.length - 1]).toMatchObject({ pose: "duerme" });
      }
    }
  });
  it("cada especie tiene lo suyo: los gatos se tiran panza arriba, los perros ruedan; todos cazan mariposas", () => {
    expect(actividadesDe("gato")).toContain("panza");
    expect(actividadesDe("gato")).not.toContain("rueda");
    expect(actividadesDe("perro")).toContain("rueda");
    expect(actividadesDe("perro")).not.toContain("panza");
    for (const e of ["perro", "gato"] as const) expect(actividadesDe(e)).toContain("caza");
  });
  it("cada actividad se puede elegir y tiene su duración (jugar dura rato)", () => {
    const vistas = new Set<string>();
    const lista = actividadesDe("gato");
    for (let i = 0; i < lista.length; i++) {
      const p = actividadAlAzar(() => (i + 0.5) / lista.length, -1, "gato").paso;
      vistas.add(clave(p));
      if ("pose" in p && p.pose === "juega") expect(p.dur).toBeGreaterThanOrEqual(20);
    }
    expect(vistas.size).toBe(lista.length);
  });
  it("al correr pasa por cuatro o cinco esquinas, sin repetir la misma seguida", () => {
    for (const azar of [() => 0, () => 0.99, Math.random]) {
      const p = puntosDeCarrera(390, 844, 760, azar);
      expect(p.length).toBeGreaterThanOrEqual(4);
      expect(p.length).toBeLessThanOrEqual(5);
      for (let i = 1; i < p.length; i++) expect(p[i]).not.toEqual(p[i - 1]);
    }
  });
});

describe("persecuciones por la pantalla", () => {
  const W = 390, H = 844, ABAJO = 760;
  it("mide el recorrido y encuentra el punto a cierta distancia", () => {
    const ini = { x: 34, y: 700 }, ruta = [{ x: 34, y: 400 }, { x: 134, y: 400 }];
    expect(longitudRuta(ini, ruta)).toBe(400);
    expect(puntoEnRuta(ini, ruta, 150).p).toEqual({ x: 34, y: 550 });
    expect(puntoEnRuta(ini, ruta, 350).p).toEqual({ x: 84, y: 400 });
    expect(puntoEnRuta(ini, ruta, 9999).p).toEqual({ x: 134, y: 400 });
    // Sube por la orilla (rumbo hacia arriba) y luego va hacia la derecha.
    expect(puntoEnRuta(ini, ruta, 10).rumbo).toBeCloseTo(Math.PI);
    expect(puntoEnRuta(ini, ruta, 350).rumbo).toBeCloseTo(Math.PI / 2);
  });
  it("la ruta de persecución llega al largo pedido y nunca cruza por en medio arriba", () => {
    for (const largo of [400, 1200, 2500]) {
      const ini = { x: 34, y: ABAJO };
      const r = rutaDePersecucion(ini, W, H, ABAJO, largo);
      expect(longitudRuta(ini, r)).toBeGreaterThanOrEqual(largo);
      let antes = ini;
      for (const p of r) {
        expect(p.x === antes.x || (p.y === ABAJO && antes.y === ABAJO)).toBe(true);
        antes = p;
      }
    }
  });
});

describe("varias mascotas a la vez", () => {
  const esq = [{ x: 34, y: 700 }, { x: 356, y: 700 }, { x: 34, y: 170 }, { x: 356, y: 170 }];
  it("no va a la esquina que ya apartó otra", () => {
    for (let i = 0; i < 20; i++) {
      const d = esquinaLibre({ x: 34, y: 700 }, esq, [{ x: 356, y: 700 }, { x: 34, y: 170 }], () => i / 20);
      expect(d).toEqual({ x: 356, y: 170 });
    }
  });
  it("si todas están apartadas, va a cualquier otra", () => {
    const d = esquinaLibre({ x: 34, y: 700 }, esq, esq.slice(1), () => 0);
    expect(d).not.toEqual({ x: 34, y: 700 });
  });
});

describe("esquinaCercana", () => {
  const esq = esquinas(390, 800, 700);
  it("va a la esquina más cercana de donde se suelta", () => {
    expect(esquinaCercana({ x: 300, y: 650 }, esq, [])).toEqual({ x: 390 - ORILLA, y: 700 });
    expect(esquinaCercana({ x: 100, y: 200 }, esq, [])).toEqual(esq[2]);
  });
  it("salta las apartadas por otra mascota", () => {
    expect(esquinaCercana({ x: 300, y: 650 }, esq, [esq[1]!])).not.toEqual(esq[1]);
  });
  it("si todas están apartadas, usa la más cercana", () => {
    expect(esquinaCercana({ x: 300, y: 650 }, esq, esq)).toEqual(esq[1]);
  });
});
