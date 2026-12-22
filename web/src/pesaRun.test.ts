import { describe, expect, it } from "vitest";
import {
  ALTO_BANCA, ALTO_COLCHONETA, ALTURA_SALTO, RAMPA, COMBOS, INICIO_NIVEL, SEGUNDOS_RUTA, VEL_CARRO, combo, carro, circuito, enAire, rutaElevada, largoDe, sueloEn, CARRILES, PUNTOS_BATIDO, VEL_INICIAL, VEL_MAXIMA, accion, avanzar, choca, metros, nivel, nuevaCarrera, puntos,
  separacion, velocidad, type Carrera, type Obstaculo,
  GRACIA, ALCANCE_IMAN, DURACION_IMAN, ALTO_JETPACK, ALTO_RESORTE, DURACION_JETPACK, DURACION_RESORTE, GRACIA_RESORTE, alturaResorte, DURACION_X2, SUBIDA_JETPACK, DURACION_BAJADA, PRIMER_PODER, SEPARACION_PODERES, elegirPoder, revivir, type Evento, type Poder, type TipoPoder,
} from "./pesaRun";

function semilla(n: number): () => number {
  let s = n;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function vacia(): Carrera {
  const c = nuevaCarrera(semilla(1));
  c.obstaculos = []; c.batidos = []; c.proximaFila = 1e9;
  return c;
}

describe("Correle pa", () => {
  it("corre sola hacia adelante y acelera hasta un tope", () => {
    const c = vacia();
    for (let i = 0; i < 60; i++) avanzar(c, 1 / 60);
    expect(c.z).toBeCloseTo(VEL_INICIAL, 0);
    expect(metros(c)).toBeGreaterThan(9);
    expect(velocidad(100_000)).toBe(VEL_MAXIMA);
  });

  it("cambia de carril sin salirse de los tres", () => {
    const c = vacia();
    expect(accion(c, "izquierda")).toBe(true);
    expect(accion(c, "izquierda")).toBe(false);
    for (let i = 0; i < 20; i++) avanzar(c, 1 / 60);
    expect(c.x).toBe(-1);
    accion(c, "derecha"); accion(c, "derecha"); accion(c, "derecha");
    for (let i = 0; i < 20; i++) avanzar(c, 1 / 60);
    expect(c.x).toBe(1);
  });

  it("el salto pasa la banca; la barrida pasa la barra; la máquina de proteína solo se esquiva", () => {
    const banca: Obstaculo = { carril: 0, z: 0, tipo: "banca" };
    const barra: Obstaculo = { carril: 0, z: 0, tipo: "barra" };
    const maquina: Obstaculo = { carril: 0, z: 0, tipo: "maquina" };
    expect(ALTURA_SALTO).toBeGreaterThan(ALTO_BANCA * 2);
    expect(choca(banca, 0, 0, false)).toBe(true);
    expect(choca(banca, 0, ALTO_BANCA + 0.1, false)).toBe(false);
    expect(choca(barra, 0, 0, false)).toBe(true);
    expect(choca(barra, 0, 1, false)).toBe(true);
    expect(choca(barra, 0, 0, true)).toBe(false);
    // La barra también se brinca por encima.
    expect(choca(barra, 0, 1.2, false)).toBe(false);
    expect(choca(maquina, 0, 0, false)).toBe(true);
    expect(choca(maquina, 0, 1.5, false)).toBe(true);
    expect(choca(maquina, 0, 0, true)).toBe(true);
    expect(choca(maquina, 1, 0, false)).toBe(false);
  });

  it("chocar termina la carrera; saltar a tiempo no", () => {
    const c = vacia();
    c.obstaculos = [{ carril: 0, z: 6, tipo: "banca" }];
    let ev = null;
    for (let i = 0; i < 120 && !c.terminada; i++) ev = avanzar(c, 1 / 60);
    expect(ev).toBe("choque");
    expect(c.choque?.tipo).toBe("banca");

    const d = vacia();
    d.obstaculos = [{ carril: 0, z: 8, tipo: "banca" }];
    for (let i = 0; i < 120 && !d.terminada; i++) {
      if (d.z > 4 && d.y === 0 && d.vy === 0) accion(d, "saltar");
      avanzar(d, 1 / 60);
    }
    expect(d.terminada).toBe(false);
  });

  it("barrerse en el aire baja de golpe y se barre al caer", () => {
    const c = vacia();
    accion(c, "saltar");
    for (let i = 0; i < 6; i++) avanzar(c, 1 / 60);
    expect(c.y).toBeGreaterThan(0);
    accion(c, "barrer");
    for (let i = 0; i < 30 && c.y > 0; i++) avanzar(c, 1 / 60);
    expect(c.y).toBe(0);
    expect(c.barrida).toBeGreaterThan(0);
  });

  it("los batidos suman puntos", () => {
    const c = vacia();
    c.batidos = [{ carril: 0, z: 3, alto: 0.5, tomado: false }, { carril: 1, z: 4, alto: 0.5, tomado: false }];
    for (let i = 0; i < 40; i++) avanzar(c, 1 / 60);
    expect(c.batidosTomados).toBe(1);
    expect(puntos(c)).toBe(metros(c) + PUNTOS_BATIDO);
  });

  it("siempre hay por dónde pasar: ninguna fila tiene los tres carriles con máquina", () => {
    for (let s = 1; s < 40; s++) {
      const c = nuevaCarrera(semilla(s));
      // Corre lejos (sin chocar: se quitan los obstáculos ya revisados).
      for (let i = 0; i < 4000; i++) {
        const filas = new Map<number, Obstaculo[]>();
        for (const o of c.obstaculos) filas.set(o.z, [...(filas.get(o.z) ?? []), o]);
        for (const fila of filas.values()) {
          // Lo que no se puede pasar desde el piso: máquinas y colchonetas sin cuña.
          const racks = fila.filter((o) => o.tipo === "maquina" || (o.tipo === "colchoneta" && !o.rampa)).map((o) => o.carril);
          expect(CARRILES.some((k) => !racks.includes(k))).toBe(true);
        }
        c.obstaculos = c.obstaculos.filter((o) => o.z > c.z + 20);
        avanzar(c, 1 / 30);
      }
      expect(nivel(metros(c))).toBeGreaterThan(1);
    }
    // Tarda ~3 s solo; con toda la suite en paralelo pasaba de los 5 s por defecto (también en main).
  }, 20_000);

  it("entre filas siempre da tiempo de un salto completo", () => {
    for (let n = 1; n <= 8; n++) expect(separacion(n)[0]).toBeGreaterThan((2 * 10) / 30);
    const c = nuevaCarrera(semilla(7));
    const zs = [...new Set(c.obstaculos.map((o) => o.z))].sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) expect(zs[i]! - zs[i - 1]!).toBeGreaterThanOrEqual(10);
  });

  it("por la cuña se sube corriendo, arriba se corre por encima y al final se cae", () => {
    const c = vacia();
    c.obstaculos = [{ carril: 0, z: 5, tipo: "colchoneta", largo: 14, rampa: true }];
    let maxY = 0;
    for (let i = 0; i < 180 && !c.terminada; i++) {
      avanzar(c, 1 / 60);
      if (c.z > 5 + RAMPA + 0.5 && c.z < 18) { expect(c.y).toBeCloseTo(ALTO_COLCHONETA, 5); expect(enAire(c)).toBe(false); }
      maxY = Math.max(maxY, c.y);
    }
    expect(c.terminada).toBe(false);
    expect(maxY).toBeCloseTo(ALTO_COLCHONETA, 5);
    expect(c.y).toBe(0);
  });

  it("subir la cuña a toda velocidad con cuadros largos (30 o 25 por segundo) no la tumba", () => {
    for (const dt of [1 / 60, 1 / 45, 1 / 30, 0.04, 0.06]) for (const z0 of [1300, 2000, 4000]) {
      const c = vacia();
      c.z = z0; c.vel = velocidad(z0);
      c.obstaculos = [{ carril: 0, z: z0 + 10, tipo: "colchoneta", largo: 30, rampa: true }];
      for (let i = 0; i < 90 && !c.terminada && c.z < z0 + 36; i++) avanzar(c, dt);
      expect(c.terminada, `dt ${dt}, z ${z0}`).toBe(false);
      expect(c.y).toBeCloseTo(ALTO_COLCHONETA, 5);
    }
  });

  it("arriba se puede saltar", () => {
    const c = vacia();
    c.obstaculos = [{ carril: 0, z: 0, tipo: "colchoneta", largo: 60, rampa: false }];
    c.y = ALTO_COLCHONETA; c.suelo = ALTO_COLCHONETA;
    avanzar(c, 1 / 60);
    expect(accion(c, "saltar")).toBe(true);
    for (let i = 0; i < 6; i++) avanzar(c, 1 / 60);
    expect(c.y).toBeGreaterThan(ALTO_COLCHONETA + 0.3);
  });

  it("sin cuña: de frente se choca, y de un brinco desde el piso tampoco se sube", () => {
    const c = vacia();
    c.obstaculos = [{ carril: 0, z: 6, tipo: "colchoneta", largo: 12, rampa: false }];
    for (let i = 0; i < 120 && !c.terminada; i++) avanzar(c, 1 / 60);
    expect(c.terminada).toBe(true);
    expect(c.choque?.tipo).toBe("colchoneta");

    const d = vacia();
    d.obstaculos = [{ carril: 0, z: 8, tipo: "colchoneta", largo: 12, rampa: false }];
    for (let i = 0; i < 90 && !d.terminada; i++) {
      if (d.z > 8 - d.vel * 0.3 && !enAire(d) && d.y === 0) accion(d, "saltar");
      avanzar(d, 1 / 60);
    }
    expect(d.terminada).toBe(true);
    expect(d.choque?.tipo).toBe("colchoneta");
  });

  it("cambiarse de carril contra el costado de unas colchonetas es chocar; desde arriba a otra, no", () => {
    const c = vacia();
    c.obstaculos = [{ carril: 1, z: 0, tipo: "colchoneta", largo: 60, rampa: false }];
    for (let i = 0; i < 5; i++) avanzar(c, 1 / 60);
    accion(c, "derecha");
    for (let i = 0; i < 20 && !c.terminada; i++) avanzar(c, 1 / 60);
    expect(c.terminada).toBe(true);

    const d = vacia();
    d.obstaculos = [{ carril: 0, z: 0, tipo: "colchoneta", largo: 60, rampa: false }, { carril: 1, z: 0, tipo: "colchoneta", largo: 60, rampa: false }];
    d.y = ALTO_COLCHONETA; d.suelo = ALTO_COLCHONETA;
    accion(d, "derecha");
    for (let i = 0; i < 20; i++) avanzar(d, 1 / 60);
    expect(d.terminada).toBe(false);
    expect(d.x).toBe(1);
    expect(sueloEn(d.obstaculos, d.x, d.z)).toBe(ALTO_COLCHONETA);
  });

  it("las carreras traen colchonetas, y con tres juntas al menos una tiene cuña", () => {
    let vistas = 0;
    for (let s = 1; s < 30; s++) {
      const c = nuevaCarrera(semilla(s));
      for (let i = 0; i < 3000; i++) {
        const pilas = c.obstaculos.filter((o) => o.tipo === "colchoneta");
        vistas += pilas.length;
        const porZ = new Map<number, Obstaculo[]>();
        for (const o of pilas) porZ.set(o.z, [...(porZ.get(o.z) ?? []), o]);
        for (const f of porZ.values()) if (f.length === 3) expect(f.some((o) => o.rampa)).toBe(true);
        c.obstaculos = c.obstaculos.filter((o) => o.z > c.z + 25);
        avanzar(c, 1 / 30);
      }
    }
    expect(vistas).toBeGreaterThan(0);
  });

  it("circuito de colchonetas: por el piso no se pasa; por arriba, pasándose de pila en pila, sí", () => {
    for (let sem = 1; sem <= 25; sem++) {
      const base = (): Carrera => { const c = vacia(); c.azar = semilla(sem); circuito(c, 20); c.proximaFila = 1e9; return c; };
      // Quedándose en el piso, en cualquier carril, se choca.
      for (const k of CARRILES) {
        const c = base();
        c.carril = k; c.x = k;
        for (let i = 0; i < 1200 && !c.terminada; i++) avanzar(c, 1 / 60);
        expect(c.terminada).toBe(true);
      }
      // Subiendo por la cuña y cambiándose a la pila siguiente en lo encimado, se sale entero.
      const c = base();
      const pilas = c.obstaculos.filter((o) => o.tipo === "colchoneta").sort((a, b) => a.z - b.z);
      c.carril = pilas[0]!.carril; c.x = c.carril;
      let k = 0, batidos = 0;
      const fin = pilas.at(-1)!.z + largoDe(pilas.at(-1)!);
      for (let i = 0; i < 3000 && !c.terminada && c.z < fin + 30; i++) {
        const sig = pilas[k + 1];
        if (sig && c.z > sig.z + 1) { accion(c, sig.carril < c.carril ? "izquierda" : "derecha"); k++; }
        if (avanzar(c, 1 / 60) === "batido") batidos++;
      }
      expect(c.terminada).toBe(false);
      expect(c.z).toBeGreaterThan(fin);
      expect(batidos).toBeGreaterThan(5);
    }
  });

  it("los circuitos salen solos desde el nivel 2", () => {
    const c = nuevaCarrera(semilla(3));
    let vistos = 0;
    for (let i = 0; i < 9000; i++) {
      c.obstaculos = c.obstaculos.filter((o) => o.z > c.z + 25 || o.tipo === "colchoneta");
      const antes = c.ultimoCircuito;
      avanzar(c, 1 / 30);
      if (c.terminada) { c.terminada = false; c.y = c.suelo; }
      if (c.ultimoCircuito !== antes) { vistos++; expect(antes === 0 || c.ultimoCircuito - antes > 250).toBe(true); }
    }
    expect(vistos).toBeGreaterThan(0);
  });

  it("el carrito de discos rueda hacia ella: en su carril choca, a un lado pasa", () => {
    const c = vacia();
    c.obstaculos = [{ carril: 0, z: 40, tipo: "carro", vz: -VEL_CARRO }];
    for (let i = 0; i < 300 && !c.terminada; i++) avanzar(c, 1 / 60);
    expect(c.terminada).toBe(true);
    expect(c.choque?.tipo).toBe("carro");
    expect(c.z).toBeLessThan(40 - VEL_CARRO * 0.5);

    const d = vacia();
    d.obstaculos = [{ carril: 0, z: 40, tipo: "carro", vz: -VEL_CARRO }];
    accion(d, "izquierda");
    for (let i = 0; i < 300; i++) avanzar(d, 1 / 60);
    expect(d.terminada).toBe(false);
    // Ya pasó (y se quitó al quedar atrás).
    expect(d.obstaculos.length).toBe(0);
  });

  it("el carrito sale con su carril despejado hasta el cruce, y siempre hay a dónde hacerse a un lado", () => {
    for (let sem = 1; sem < 40; sem++) {
      const c = nuevaCarrera(semilla(sem));
      c.z = 600; c.vel = 18;
      c.obstaculos = [];
      for (let z = 610; z < 690; z += 8) for (const k of CARRILES) c.obstaculos.push({ carril: k, z, tipo: k === 1 ? "banca" : "maquina" });
      if (!carro(c, 690)) continue;
      const cr = c.obstaculos.find((o) => o.tipo === "carro")!;
      const cruce = c.z + c.vel * ((690 - c.z) / (c.vel + VEL_CARRO));
      expect(c.obstaculos.some((o) => o !== cr && o.carril === cr.carril && o.z > cruce - 18 && o.z < 690)).toBe(false);
      for (const o of c.obstaculos) if (Math.abs(o.z - cruce) < 18) expect(o.tipo).not.toBe("maquina");
    }
  });

  /** Un piloto que solo mira lo que tiene adelante en la ruta elevada y hace lo correcto. */
  function piloto(c: Carrera, plan: { cruzarA?: number }): void {
    // En un cruce de extremo a extremo: ya en el aire, los dos swipes, uno tras otro.
    if (plan.cruzarA !== undefined) {
      if (c.carril !== plan.cruzarA && Math.abs(c.x - c.carril) < 0.05) accion(c, plan.cruzarA < c.carril ? "izquierda" : "derecha");
      if (c.x === plan.cruzarA && !enAire(c)) plan.cruzarA = undefined;
      return;
    }
    if (enAire(c) || Math.abs(c.x - c.carril) > 0.05) return;
    const mats = c.obstaculos.filter((o) => o.tipo === "colchoneta");
    const cubre = (l: number, z: number) => mats.some((m) => m.carril === l && z >= m.z && z <= m.z + largoDe(m));
    // Continua de `z0` a `z1` (sin huecos en medio).
    const continua = (l: number, z0: number, z1: number) => { for (let z = z0; z <= z1; z += 0.5) if (!cubre(l, z)) return false; return true; };
    const vecinos = CARRILES.filter((l) => Math.abs(l - c.carril) === 1);
    const cambiar = (l: number) => accion(c, l < c.carril ? "izquierda" : "derecha");
    const arriba = c.obstaculos.filter((o) => o.base && o.carril === c.carril && o.z > c.z - 0.2);
    // Un carrito que viene por encima de su pila: a la de al lado.
    const carrito = arriba.find((o) => o.tipo === "carro" && o.z - c.z < (c.vel + VEL_CARRO) * 0.7);
    if (carrito) { const l = vecinos.find((l) => continua(l, c.z, carrito.z + 2)); if (l !== undefined) cambiar(l); return; }
    const maq = arriba.find((o) => o.tipo === "maquina" && o.z - c.z < c.vel * 0.55);
    if (maq) {
      const l = vecinos.find((l) => continua(l, c.z, maq.z + 1));
      if (l !== undefined) cambiar(l);
      // Nada al lado: la otra orilla, brincando (cuando ya está cerca la máquina).
      else if (c.carril !== 0 && cubre(-c.carril, maq.z) && maq.z - c.z < c.vel * 0.3) { accion(c, "saltar"); plan.cruzarA = -c.carril; }
      return;
    }
    const obs = arriba.find((o) => (o.tipo === "banca" || o.tipo === "barra") && o.z - c.z < c.vel * 0.25 + 0.4);
    if (obs) { accion(c, obs.tipo === "banca" ? "saltar" : "barrer"); return; }
    if (c.suelo > 0 && !cubre(c.carril, c.z + c.vel * 0.22)) {
      const l = vecinos.find((l) => continua(l, c.z, c.z + c.vel * 0.5));
      if (l !== undefined) cambiar(l); else accion(c, "saltar");
    }
  }

  it("ruta elevada: unos 15 s sobre una fosa; por el piso se cae, y con buen juego se sale entera", () => {
    for (let sem = 1; sem <= 40; sem++) {
      for (const z0 of [600, 1600]) {
        const base = (): Carrera => { const c = vacia(); c.azar = semilla(sem); c.z = z0 - 30; rutaElevada(c, z0); c.proximaFila = 1e9; return c; };
        const r = base();
        const fin = r.ultimaRuta;
        expect((fin - z0) / velocidad(z0)).toBeGreaterThan(SEGUNDOS_RUTA - 1);
        // Hay de todo: huecos, cambios, obstáculos encima.
        // Por el piso, en cualquier carril, se cae a la fosa o se choca.
        for (const k of CARRILES) {
          const c = base();
          const rampa = c.obstaculos.find((o) => o.rampa)!;
          if (k === rampa.carril) continue;
          c.carril = k; c.x = k;
          for (let i = 0; i < 3000 && !c.terminada; i++) avanzar(c, 1 / 60);
          expect(c.terminada).toBe(true);
        }
        const c = base();
        const rampa = c.obstaculos.find((o) => o.rampa)!;
        c.carril = rampa.carril; c.x = c.carril;
        const plan = {};
        for (let i = 0; i < 4000 && !c.terminada && c.z < fin + 20; i++) { piloto(c, plan); avanzar(c, 1 / 60); }
        if (c.terminada) throw new Error(`semilla ${sem}, z0 ${z0}: chocó con ${c.choque?.tipo} en ${c.z.toFixed(1)} (carril ${c.carril}, y ${c.y.toFixed(2)})`);
        expect(c.z).toBeGreaterThan(fin);
        expect(c.batidosTomados).toBeGreaterThan(10);
      }
    }
  });

  it("las rutas traen huecos, cambios de pila y obstáculos encima", () => {
    let huecos = 0, encima = 0, maquinas = 0;
    for (let sem = 1; sem <= 30; sem++) {
      const c = vacia(); c.azar = semilla(sem); rutaElevada(c, 600);
      const mats = c.obstaculos.filter((o) => o.tipo === "colchoneta").sort((a, b) => a.z - b.z);
      for (const a of mats) if (mats.some((b) => b.carril === a.carril && b.z > a.z + largoDe(a) + 1 && b.z < a.z + largoDe(a) + 10)) huecos++;
      encima += c.obstaculos.filter((o) => o.base).length;
      maquinas += c.obstaculos.filter((o) => o.base && o.tipo === "maquina").length;
    }
    expect(huecos).toBeGreaterThan(10);
    expect(encima).toBeGreaterThan(20);
    expect(maquinas).toBeGreaterThan(5);
  });

  it("desde el nivel 5 a veces vienen dos carritos, y siempre queda un carril libre", () => {
    for (let sem = 1; sem < 30; sem++) {
      const c = nuevaCarrera(semilla(sem));
      c.z = 1300; c.vel = 24; c.obstaculos = [];
      carro(c, 1390, true);
      const carros = c.obstaculos.filter((o) => o.tipo === "carro");
      expect(carros.length).toBe(2);
      expect(new Set(carros.map((o) => o.carril)).size).toBe(2);
    }
  });

  it("cada ruta trae un cruce de extremo a extremo: sin brincar se cae; brincando con un solo swipe, también", () => {
    for (let sem = 1; sem <= 30; sem++) {
      const r = vacia(); r.azar = semilla(sem); rutaElevada(r, 600);
      // El cruce: una máquina encima, en una orilla, al final de su pila; la pila de la otra orilla
      // ya empezó, y en medio no hay colchonetas.
      const mats = r.obstaculos.filter((o) => o.tipo === "colchoneta");
      const cruce = r.obstaculos.find((o) => o.tipo === "maquina" && o.base && o.carril !== 0
        && mats.some((m) => m.carril === -o.carril && m.z < o.z && m.z + largoDe(m) > o.z + 2)
        && !mats.some((m) => m.carril === 0 && m.z < o.z + 1 && m.z + largoDe(m) > o.z - 8));
      expect(cruce).toBeDefined();
      // Llegando a ese cruce por arriba: sin brincar, o brincando y moviéndose un solo carril, se pierde.
      for (const swipes of [0, 1]) {
        const c = vacia(); c.azar = semilla(sem); rutaElevada(c, 600); c.proximaFila = 1e9;
        const m = c.obstaculos.find((o) => o.tipo === "maquina" && o.base && o.carril === cruce!.carril && Math.abs(o.z - cruce!.z) < 0.01)!;
        c.z = m.z - c.vel * 0.6; c.carril = m.carril; c.x = m.carril; c.y = ALTO_COLCHONETA; c.suelo = ALTO_COLCHONETA;
        let hechos = 0;
        for (let i = 0; i < 200 && !c.terminada; i++) {
          if (m.z - c.z < c.vel * 0.3 && !enAire(c) && swipes > 0 && hechos === 0) accion(c, "saltar");
          if (enAire(c) && hechos < swipes && Math.abs(c.x - c.carril) < 0.05) { accion(c, m.carril > 0 ? "izquierda" : "derecha"); hechos++; }
          avanzar(c, 1 / 60);
        }
        expect(c.terminada).toBe(true);
      }
    }
  });

  it("carritos encima de las colchonetas: esperan, ruedan hacia ella y en su pila se choca", () => {
    let vistos = 0;
    for (let sem = 1; sem <= 60; sem++) {
      const r = vacia(); r.azar = semilla(sem); rutaElevada(r, 600);
      const cr = r.obstaculos.find((o) => o.tipo === "carro" && o.base);
      if (!cr) continue;
      vistos++;
      // Va sobre una pila, con otra al lado en todo su recorrido.
      const mats = r.obstaculos.filter((o) => o.tipo === "colchoneta");
      expect(mats.some((m) => m.carril === cr.carril && m.z <= cr.tope! && m.z + largoDe(m) >= cr.z)).toBe(true);
      expect(mats.some((m) => Math.abs(m.carril - cr.carril) === 1 && m.z <= cr.tope! && m.z + largoDe(m) >= cr.z)).toBe(true);
      // Quedándose en la pila del carrito, se choca con él.
      const c = vacia(); c.azar = semilla(sem); rutaElevada(c, 600); c.proximaFila = 1e9;
      const k = c.obstaculos.find((o) => o.tipo === "carro" && o.base)!;
      const zIni = k.tope! + 0.5, inicio = k.z;
      c.z = zIni; c.carril = k.carril; c.x = k.carril; c.y = ALTO_COLCHONETA; c.suelo = ALTO_COLCHONETA; c.despegue = ALTO_COLCHONETA;
      for (let i = 0; i < 600 && !c.terminada; i++) avanzar(c, 1 / 60);
      expect(c.terminada).toBe(true);
      expect(c.choque?.tipo).toBe("carro");
      // Esperó y luego rodó hacia ella (sin salirse de la pila).
      expect(k.z).toBeLessThan(inicio);
      expect(k.z).toBeGreaterThanOrEqual(k.tope!);
    }
    expect(vistos).toBeGreaterThan(5);
  });

  it("cada nivel es más largo que el anterior y dura más (aunque se vaya más rápido)", () => {
    expect(nivel(0)).toBe(1); expect(nivel(249)).toBe(1); expect(nivel(250)).toBe(2);
    expect(nivel(649)).toBe(2); expect(nivel(650)).toBe(3); expect(nivel(5199)).toBe(7); expect(nivel(5200)).toBe(8); expect(nivel(1e6)).toBe(8);
    // Cuántos segundos dura cada nivel corriendo a la velocidad del juego.
    const dura = (a: number, b: number) => { let t = 0; for (let z = a; z < b; z += 0.5) t += 0.5 / velocidad(z); return t; };
    const tiempos = INICIO_NIVEL.slice(1).map((b, i) => dura(INICIO_NIVEL[i]!, b));
    for (let i = 1; i < tiempos.length; i++) expect(tiempos[i]!).toBeGreaterThanOrEqual(tiempos[i - 1]! - 1);
    expect(tiempos[0]!).toBeGreaterThan(18);
    expect(tiempos.at(-1)!).toBeGreaterThan(40);
  });

  /**
   * Un piloto de piso: mira la siguiente fila de obstáculos, se va (un swipe a la vez, también en
   * el aire) al carril que la deja pasar y brinca o se barre a tiempo. Nada más ve lo que tiene
   * adelante, como una persona.
   */
  function pilotoPiso(c: Carrera): void {
    const bloquea = (o: Obstaculo) => o.tipo === "maquina" || o.tipo === "carro" || (o.tipo === "colchoneta" && !o.rampa);
    // Cuánto tarda en llegarle (los carritos se acercan más rápido que lo quieto).
    const llega = (o: Obstaculo) => (o.z - c.z) / (c.vel - (o.vz ?? 0));
    const obs = c.obstaculos.filter((o) => o.tipo !== "fosa" && o.z + largoDe(o) > c.z - 0.4 && llega(o) < 2.5);
    // Carriles tapados por algo largo (colchonetas) desde aquí hasta que llegue la fila.
    const tapado = (l: number, t: number) => obs.some((o) => o.tipo === "colchoneta" && o.carril === l && bloquea(o) && llega(o) < t + 0.1);
    // Las filas: lo que llega al mismo tiempo (una oleada de carritos, una fila de máquinas…).
    const sueltos = obs.filter((o) => o.tipo !== "colchoneta").sort((a, b) => llega(a) - llega(b));
    const filas: Obstaculo[][] = [];
    for (const o of sueltos) { const f = filas.at(-1); if (f && Math.abs(llega(o) - llega(f[0]!)) < 0.1) f.push(o); else filas.push([o]); }
    const fila = filas[0];
    if (!fila) return;
    const tf = llega(fila[0]!);
    const libre = (l: number, f: Obstaculo[], t: number) => !f.some((o) => o.carril === l && bloquea(o)) && !tapado(l, t);
    const sig = filas[1];
    const opciones = CARRILES.filter((l) => libre(l, fila, tf)).sort((a, b) =>
      (Number(!!sig && !libre(a, sig, llega(sig[0]!))) - Number(!!sig && !libre(b, sig, llega(sig[0]!)))) || Math.abs(a - c.carril) - Math.abs(b - c.carril));
    const meta = opciones[0];
    if (meta === undefined) return;
    if (meta !== c.carril) {
      const paso = (c.carril + Math.sign(meta - c.carril)) as number;
      // Solo si en el carril de al lado no hay nada aquí mismo (ni a punto de llegar).
      const ocupado = obs.some((o) => o.carril === paso && bloquea(o) && llega(o) < 0.15 && o.z + largoDe(o) > c.z - 0.5);
      if (Math.abs(c.x - c.carril) < 0.05 && !ocupado) accion(c, meta < c.carril ? "izquierda" : "derecha");
      return;
    }
    const aqui = obs.filter((o) => o.carril === c.carril && (o.tipo === "banca" || o.tipo === "barra")).sort((p, q) => p.z - q.z).find((o) => o.z - c.z > -0.2);
    if (aqui && aqui.z - c.z < c.vel * 0.26 + 0.3 && aqui.z - c.z > -0.2) accion(c, aqui.tipo === "banca" ? "saltar" : "barrer");
  }

  it("combos: con la combinación correcta se pasan, a cualquier velocidad y en espejo", () => {
    for (const tipo of COMBOS) for (const z0 of [400, 900, 1600, 3000]) for (let sem = 1; sem <= 8; sem++) {
      const c = vacia(); c.azar = semilla(sem); c.z = z0 - 40; c.vel = velocidad(c.z);
      const fin = combo(c, z0, tipo);
      for (let i = 0; i < 2400 && !c.terminada && c.z < fin + 10; i++) { pilotoPiso(c); avanzar(c, 1 / 60); }
      if (c.terminada) throw new Error(`${tipo} en ${z0} (semilla ${sem}): chocó con ${c.choque?.tipo} en ${c.z.toFixed(1)}, carril ${c.carril}`);
      expect(c.z).toBeGreaterThan(fin);
    }
  });

  it("combos: piden la combinación (quedarse en medio, aunque brinque o se barra a tiempo, es perder)", () => {
    // (El pasillo es la excepción: ahí el camino es el carril de en medio; sin hacer nada o solo
    // barriéndose, se pierde.)
    for (const tipo of COMBOS) for (let sem = 1; sem <= 8; sem++) for (const accionMedio of (tipo === "pasillo" ? ["solo-barrer", null] : ["saltar", "barrer", null]) as ("solo-barrer" | "saltar" | "barrer" | null)[]) {
      const c = vacia(); c.azar = semilla(sem); c.z = 860; c.vel = velocidad(c.z);
      const fin = combo(c, 900, tipo);
      for (let i = 0; i < 1200 && !c.terminada && c.z < fin + 10; i++) {
        const cerca = c.obstaculos.find((o) => o.carril === 0 && o.z - c.z > 0 && o.z - c.z < c.vel * 0.26 + 0.3);
        if (cerca && accionMedio === "solo-barrer") accion(c, "barrer");
        else if (cerca && accionMedio && (cerca.tipo === "banca" || cerca.tipo === "barra")) accion(c, cerca.tipo === "banca" ? "saltar" : accionMedio === "barrer" ? "barrer" : "saltar");
        avanzar(c, 1 / 60);
      }
      expect(c.terminada).toBe(true);
    }
  });

  it("los combos salen solos desde el nivel 2", () => {
    const c = nuevaCarrera(semilla(5));
    let vistos = 0, antes = 0;
    for (let i = 0; i < 12000; i++) {
      c.obstaculos = c.obstaculos.filter((o) => o.z > c.z + 25);
      avanzar(c, 1 / 30);
      if (c.terminada) { c.terminada = false; c.y = c.suelo; }
      if (c.ultimoCombo !== antes) { vistos++; expect(c.ultimoCombo).toBeGreaterThan(250); antes = c.ultimoCombo; }
    }
    expect(vistos).toBeGreaterThan(3);
  });
});

/** Avanza `s` segundos a 60 cuadros por segundo y junta los eventos. */
function correr(c: Carrera, s: number): Evento[] {
  const ev: Evento[] = [];
  for (let i = 0; i < Math.round(s * 60); i++) ev.push(avanzar(c, 1 / 60));
  return ev;
}

/** Pone ese poder justo delante, en su carril, y lo agarra. */
function tomar(c: Carrera, tipo: TipoPoder): void {
  c.poderes.push({ carril: c.carril, z: c.z + 1, alto: Math.max(0.5, c.y + 0.3), tipo, tomado: false });
  expect(correr(c, 0.2)).toContain(tipo);
}

/**
 * Avanza hasta que aterrice del jetpack o del resorte, revisando que nada de adelante desaparezca
 * (entrenador, 2026-12-09: "que no se eliminen"), y que al tocar piso no haya nada en lo que dura
 * la gracia.
 */
function volarSinQuitarNada(c: Carrera): void {
  for (let i = 0; i < 60 * 40 && (c.jetpack > 0 || c.resorte > 0 || c.y > 0); i++) {
    const adelante = c.obstaculos.filter((o) => o.z + largoDe(o) > c.z);
    expect(avanzar(c, 1 / 60)).not.toBe("choque");
    for (const o of adelante) if (o.z + largoDe(o) > c.z - 6) expect(c.obstaculos).toContain(o);
  }
  expect(c.jetpack).toBe(0);
  expect(c.resorte).toBe(0);
  expect(c.y).toBe(0);
  expect(c.obstaculos.some((o) => o.z < c.z + c.vel * c.gracia && o.z + largoDe(o) > c.z - 1)).toBe(false);
}

describe("poderes", () => {
  it("elegirPoder reparte 30/30/20/20 y sin resorte no lo da", () => {
    expect(elegirPoder(0.1)).toBe("x2"); expect(elegirPoder(0.45)).toBe("iman");
    expect(elegirPoder(0.7)).toBe("jetpack"); expect(elegirPoder(0.9)).toBe("resorte");
    for (let r = 0; r < 1; r += 0.01) expect(elegirPoder(r, true)).not.toBe("resorte");
    expect(elegirPoder(0.1, true)).toBe("x2"); expect(elegirPoder(0.5, true)).toBe("iman"); expect(elegirPoder(0.9, true)).toBe("jetpack");
  });

  it("salen desde los 150 m, al menos cada 300 m, en el piso y en un carril sin obstáculo", () => {
    let total = 0;
    for (let n = 1; n <= 20; n++) {
      const c = nuevaCarrera(semilla(n * 7919));
      c.gracia = 1e9;
      const vistos: Poder[] = [];
      while (c.z < 4000) {
        avanzar(c, 1 / 30);
        for (const p of c.poderes) {
          if (vistos.includes(p)) continue;
          vistos.push(p);
          const estorba = c.obstaculos.some((o) => o.carril === p.carril && p.z >= o.z - 1 && p.z <= o.z + largoDe(o) + 1);
          expect(estorba).toBe(false);
        }
        // No los agarra: se quitan antes de llegar.
        c.poderes = c.poderes.filter((p) => p.z > c.z + 2);
      }
      expect(vistos.length).toBeGreaterThan(0);
      expect(vistos[0]!.z).toBeGreaterThanOrEqual(PRIMER_PODER);
      for (let k = 1; k < vistos.length; k++) expect(vistos[k]!.z - vistos[k - 1]!.z).toBeGreaterThanOrEqual(SEPARACION_PODERES - 1);
      total += vistos.length;
    }
    expect(total).toBeGreaterThan(60);
  });

  it("anota los poderes distintos que agarra en la partida (misión de los 4 poderes)", () => {
    const c = vacia();
    tomar(c, "x2"); correr(c, 1);
    tomar(c, "iman"); correr(c, 1);
    tomar(c, "x2");
    expect(c.poderesTomados).toEqual(["x2", "iman"]);
  });

  it("x2: 30 s de metros y batidos al doble; lo ganado se queda", () => {
    const c = vacia();
    tomar(c, "x2");
    expect(c.x2).toBeGreaterThan(DURACION_X2 - 0.3);
    const p0 = puntos(c), m0 = metros(c);
    c.batidos.push({ carril: 0, z: c.z + 3, alto: 0.5, tomado: false });
    correr(c, 5);
    expect(puntos(c) - p0).toBe(2 * (metros(c) - m0) + 2 * PUNTOS_BATIDO);
    correr(c, DURACION_X2 - 5 + 1);
    expect(c.x2).toBe(0);
    const p1 = puntos(c), m1 = metros(c);
    correr(c, 1);
    expect(puntos(c) - p1).toBe(metros(c) - m1);
  });

  it("otro x2 activo reinicia a 30 s, no se vuelve x4", () => {
    const c = vacia();
    tomar(c, "x2"); correr(c, 4);
    tomar(c, "x2");
    expect(c.x2).toBeGreaterThan(DURACION_X2 - 0.3);
    const p0 = puntos(c), m0 = metros(c);
    correr(c, 2);
    expect(puntos(c) - p0).toBe(2 * (metros(c) - m0));
  });

  it("al chocar se acaba el x2; al revivir se acaban los poderes y el bono se queda", () => {
    const c = vacia();
    tomar(c, "x2");
    c.obstaculos.push({ carril: 0, z: c.z + 2, tipo: "maquina" });
    expect(correr(c, 1)).toContain("choque");
    expect(c.x2).toBe(0);
    c.x2 = 5; c.iman = 5; c.jetpack = 3; c.resorte = 1; c.gracia = 1; c.bono = 40;
    revivir(c);
    expect([c.x2, c.iman, c.jetpack, c.resorte, c.gracia]).toEqual([0, 0, 0, 0, 0]);
    expect(c.bono).toBe(40);
  });
});

describe("jetpack", () => {
  it("el x2 dura el triple que antes: 30 s (entrenador, 2026-12-09)", () => {
    expect(DURACION_X2).toBe(30);
  });

  it("despega suave: sube rápido, se pasa un poco de los 6 m y se acomoda (entrenador: mejor animación)", () => {
    const c = vacia();
    tomar(c, "jetpack");
    let pico = 0, paso = 0, antes = c.y;
    for (let i = 0; i < Math.round(SUBIDA_JETPACK * 60); i++) {
      avanzar(c, 1 / 60);
      pico = Math.max(pico, c.y);
      paso = Math.max(paso, Math.abs(c.y - antes));
      antes = c.y;
    }
    expect(SUBIDA_JETPACK).toBeGreaterThanOrEqual(0.9);
    expect(pico).toBeGreaterThan(ALTO_JETPACK + 0.2);
    expect(pico).toBeLessThan(ALTO_JETPACK + 1);
    // Sin saltos bruscos de un cuadro a otro.
    expect(paso).toBeLessThan(0.35);
    expect(c.y).toBeCloseTo(ALTO_JETPACK, 1);
  });

  it("al acabarse baja frenando con los propulsores: suave, sin choques y toca piso despacio", () => {
    const c = vacia();
    tomar(c, "jetpack");
    correr(c, DURACION_JETPACK - 0.1);
    expect(c.y).toBeCloseTo(ALTO_JETPACK, 1);
    let t = 0, maxBaja = 0, ultimaBaja = 0, antes = c.y, subio = false;
    c.obstaculos.push({ carril: c.carril, z: c.z + 200, tipo: "maquina" });
    for (; t < 3 && (c.jetpack > 0 || c.y > 0); t += 1 / 60) {
      expect(avanzar(c, 1 / 60)).not.toBe("choque");
      if (c.jetpack === 0 && c.y > 0) {
        expect(accion(c, "saltar")).toBe(false);
        expect(accion(c, "barrer")).toBe(false);
      }
      const baja = antes - c.y;
      if (baja < -1e-9) subio = true;
      maxBaja = Math.max(maxBaja, baja);
      if (c.y > 0) ultimaBaja = baja;
      antes = c.y;
    }
    expect(subio).toBe(false);
    expect(t).toBeGreaterThan(DURACION_BAJADA - 0.1);
    expect(t).toBeLessThan(DURACION_BAJADA + 0.25);
    // Caer libre desde 6 m bajaría ~0.3 m por cuadro al final; frenando, mucho menos.
    expect(maxBaja).toBeLessThan(0.15);
    expect(ultimaBaja).toBeLessThan(0.03);
    expect(c.y).toBe(0);
    expect(c.gracia).toBeGreaterThan(GRACIA - 0.1);
  });

  it("sube a 6 m, no choca con nada y sigue cambiando de carril", () => {
    const c = vacia();
    tomar(c, "jetpack");
    correr(c, SUBIDA_JETPACK + 0.1);
    expect(c.y).toBeCloseTo(ALTO_JETPACK, 1);
    c.obstaculos.push({ carril: 0, z: c.z + 3, tipo: "maquina" }, { carril: 0, z: c.z + 10, tipo: "colchoneta", largo: 12 });
    expect(correr(c, 1)).not.toContain("choque");
    expect(c.y).toBeCloseTo(ALTO_JETPACK, 1);
    expect(accion(c, "saltar")).toBe(false);
    expect(accion(c, "barrer")).toBe(false);
    expect(accion(c, "izquierda")).toBe(true);
  });

  it("deja filas de batidos a 6 m por donde va a volar", () => {
    const c = vacia();
    tomar(c, "jetpack");
    const aire = c.batidos.filter((b) => b.alto >= ALTO_JETPACK - 0.5);
    expect(aire.length).toBeGreaterThan(30);
    expect(Math.max(...aire.map((b) => b.z))).toBeLessThan(c.z + c.vel * DURACION_JETPACK + 5);
    const antes = c.batidosTomados;
    correr(c, 3);
    expect(c.batidosTomados).toBeGreaterThan(antes);
  });

  it("si se acaba sobre una ruta elevada, sigue volando hasta piso libre y no quita nada", () => {
    for (let n = 1; n <= 10; n++) {
      const c = vacia();
      c.azar = semilla(n * 31);
      c.z = 1000;
      rutaElevada(c, 1003);
      const fin = Math.max(...c.obstaculos.map((o) => o.z + largoDe(o)));
      tomar(c, "jetpack");
      // Que se acabe a media ruta.
      c.jetpack = 1;
      volarSinQuitarNada(c);
      expect(c.terminada).toBe(false);
      expect(c.z).toBeGreaterThan(fin - 5);
    }
  });

  it("con la pista de verdad: nunca quita nada y cae donde no hay obstáculos", () => {
    for (let n = 1; n <= 15; n++) {
      const c = nuevaCarrera(semilla(n * 977));
      c.gracia = 1e9;
      while (c.z < 300 + n * 40) avanzar(c, 1 / 30);
      c.gracia = 0.3;
      c.poderes = [];
      tomar(c, "jetpack");
      volarSinQuitarNada(c);
      // Aterrizó: nada por delante en lo que dura la gracia, en ningún carril.
      expect(c.obstaculos.some((o) => o.z < c.z + c.vel * c.gracia && o.z + largoDe(o) > c.z - 1)).toBe(false);
      expect(correr(c, c.gracia)).not.toContain("choque");
    }
  });

  it("un carrito que entra al despeje no la tumba en el segundo de gracia", () => {
    const c = vacia();
    tomar(c, "jetpack");
    c.jetpack = 0.05;
    correr(c, 0.1);
    expect(c.jetpack).toBe(0);
    c.obstaculos.push({ carril: c.carril, z: c.z + 3, tipo: "carro", vz: -VEL_CARRO });
    expect(correr(c, 0.5)).not.toContain("choque");
  });
});

/**
 * Sigue el arco del resorte hasta que cae, revisando que nada de adelante desaparezca, y que cae
 * parada en lo que hay debajo (el piso o la tapa de unas colchonetas) con su carril libre en lo
 * que dura la gracia, sin chocar.
 */
function resorteSinQuitarNada(c: Carrera): void {
  // Si la carrera de prueba la dejó metida en unas colchonetas (corriendo con gracia), no cuenta.
  const parada = c.resorteDesde >= sueloEn(c.obstaculos, c.x, c.resorteZ0) - 0.05;
  for (let i = 0; i < 60 * 40 && c.resorte > 0; i++) {
    const adelante = c.obstaculos.filter((o) => !o.vz && o.z + largoDe(o) > c.z);
    expect(avanzar(c, 1 / 60)).not.toBe("choque");
    if (parada) expect(c.y).toBeGreaterThanOrEqual(sueloEn(c.obstaculos, c.x, c.z) - 0.05);
    for (const o of adelante) if (o.z + largoDe(o) > c.z - 6) expect(c.obstaculos).toContain(o);
  }
  expect(c.resorte).toBe(0);
  expect(c.jetpack).toBe(0);
  expect(c.y).toBeCloseTo(sueloEn(c.obstaculos, c.x, c.z), 5);
  expect(c.gracia).toBeCloseTo(GRACIA_RESORTE, 5);
  const hasta = c.z + c.vel * c.gracia;
  expect(c.obstaculos.some((o) => o.carril === c.carril && o.tipo !== "colchoneta" && !(o.tipo === "fosa" && c.y > 1) && o.z < hasta && o.z + largoDe(o) > c.z - 1)).toBe(false);
  expect(correr(c, c.gracia)).not.toContain("choque");
}

describe("resorte", () => {
  it("arco de 4.5 s que llega a 8 m sobre donde despegó, sin chocar (entrenador: más alto y 2 s más)", () => {
    expect(DURACION_RESORTE).toBe(4.5);
    expect(ALTO_RESORTE).toBe(8);
    expect(alturaResorte(DURACION_RESORTE / 2, 0)).toBeCloseTo(ALTO_RESORTE);
    expect(alturaResorte(0, 2)).toBe(2);
    const c = vacia();
    tomar(c, "resorte");
    c.obstaculos.push({ carril: 0, z: c.z + 8, tipo: "maquina" });
    expect(accion(c, "saltar")).toBe(false);
    let max = 0;
    for (let i = 0; i < 150; i++) { expect(avanzar(c, 1 / 60)).not.toBe("choque"); max = Math.max(max, c.y); }
    expect(max).toBeGreaterThan(ALTO_RESORTE - 0.3);
  });

  it("en lo alto hay batidos siguiendo el arco y al final un poder que no es resorte", () => {
    for (let n = 1; n <= 10; n++) {
      const c = vacia();
      c.azar = semilla(n * 13);
      tomar(c, "resorte");
      const arriba = c.batidos.filter((b) => b.alto > 3);
      expect(arriba.length).toBeGreaterThan(4);
      const p = c.poderes.filter((x) => !x.tomado && x.alto > 3);
      expect(p).toHaveLength(1);
      expect(p[0]!.tipo).not.toBe("resorte");
      expect(p[0]!.z).toBeGreaterThan(Math.max(...arriba.map((b) => b.z)));
      // Siguiendo el arco sin cambiarse de carril, los toma todos y también el poder.
      const antes = c.batidosTomados;
      const ev = correr(c, DURACION_RESORTE);
      expect(c.batidosTomados - antes).toBe(arriba.length);
      expect(ev).toContain(p[0]!.tipo);
    }
  });

  it("si agarra el jetpack del final en pleno arco, el jetpack sigue desde esa altura", () => {
    const c = vacia();
    tomar(c, "resorte");
    const p = c.poderes.find((x) => !x.tomado)!;
    p.tipo = "jetpack";
    let antes = c.y;
    for (let i = 0; i < Math.round((DURACION_RESORTE + 1) * 60); i++) {
      avanzar(c, 1 / 60);
      // Nunca cae de golpe: a lo más lo que baja el arco en un cuadro, y con el jetpack no baja de 3 m.
      expect(antes - c.y).toBeLessThan(0.2);
      if (c.jetpack > 0) expect(c.y).toBeGreaterThan(3);
      antes = c.y;
    }
    expect(c.jetpack).toBeGreaterThan(0);
    expect(c.resorte).toBe(0);
    expect(c.y).toBeCloseTo(ALTO_JETPACK, 1);
  });

  it("sobre una ruta elevada no quita nada: cae en piso libre o sobre la tapa", () => {
    for (let n = 1; n <= 10; n++) {
      const c = vacia();
      c.azar = semilla(n * 17);
      c.z = 1000;
      rutaElevada(c, 1010);
      tomar(c, "resorte");
      c.poderes = [];
      resorteSinQuitarNada(c);
      expect(c.terminada).toBe(false);
    }
  });

  it("con la pista de verdad: nunca quita nada y cae donde no hay obstáculos", () => {
    for (let n = 1; n <= 15; n++) {
      const c = nuevaCarrera(semilla(n * 613));
      c.gracia = 1e9;
      while (c.z < 300 + n * 40) avanzar(c, 1 / 30);
      c.gracia = 0.3;
      c.poderes = [];
      tomar(c, "resorte");
      c.poderes = [];
      resorteSinQuitarNada(c);
    }
  });
});

describe("imán", () => {
  it("jala los batidos de los tres carriles hasta 8 m adelante, a cualquier altura", () => {
    const c = vacia();
    tomar(c, "iman");
    c.batidos.push(
      { carril: -1, z: c.z + 6, alto: 2.5, tomado: false },
      { carril: 1, z: c.z + ALCANCE_IMAN - 0.5, alto: 0.5, tomado: false },
      { carril: 1, z: c.z + 20, alto: 0.5, tomado: false },
    );
    const antes = c.batidosTomados;
    avanzar(c, 1 / 60);
    expect(c.batidosTomados - antes).toBe(2);
    expect(c.batidos.filter((b) => b.jalado)).toHaveLength(2);
    expect(c.batidos.find((b) => b.z > c.z + 15)!.tomado).toBe(false);
  });

  it("no jala poderes", () => {
    const c = vacia();
    tomar(c, "iman");
    c.poderes.push({ carril: 1, z: c.z + 4, alto: 0.5, tipo: "x2", tomado: false });
    correr(c, 0.5);
    expect(c.poderes.find((p) => p.carril === 1)!.tomado).toBe(false);
    expect(c.x2).toBe(0);
  });

  it("con x2 el batido jalado vale doble; se acaba a los 10 s", () => {
    const c = vacia();
    tomar(c, "iman");
    expect(c.iman).toBeGreaterThan(DURACION_IMAN - 0.3);
    c.x2 = 5;
    c.batidos.push({ carril: -1, z: c.z + 5, alto: 0.5, tomado: false });
    const bono = c.bono, m0 = metros(c);
    avanzar(c, 1 / 60);
    expect(c.bono - bono).toBe(PUNTOS_BATIDO + (metros(c) - m0));
    correr(c, DURACION_IMAN);
    expect(c.iman).toBe(0);
    c.batidos.push({ carril: -1, z: c.z + 5, alto: 0.5, tomado: false });
    const t = c.batidosTomados;
    avanzar(c, 1 / 60);
    expect(c.batidosTomados).toBe(t);
  });
});

describe("revisión final de los poderes", () => {
  it("el arco del resorte nunca se hunde en colchonetas aunque baje sobre una ruta elevada", () => {
    for (let n = 1; n <= 40; n++) {
      for (const antes of [20, 35, 50, 70]) for (const k of CARRILES) {
        const c = vacia();
        c.azar = semilla(n * 101 + antes);
        c.z = 1000; c.carril = k; c.x = k;
        rutaElevada(c, 1000 + antes);
        tomar(c, "resorte");
        c.poderes = [];
        while (c.resorte > 0) {
          avanzar(c, 1 / 60);
    expect(c.y).toBeGreaterThanOrEqual(sueloEn(c.obstaculos, c.x, c.z) - 0.05);
        }
      }
    }
  });

  it("a tope de velocidad, con máquinas donde caería, cae en otro carril o más lejos sin quitar nada", () => {
    const c = vacia();
    c.z = 5000;
    for (let d = 40; d < 160; d += 3) c.obstaculos.push({ carril: c.carril, z: c.z + d, tipo: "maquina" });
    tomar(c, "resorte");
    c.poderes = [];
    resorteSinQuitarNada(c);
  });

  it("el arco nunca se queda flotando: siempre sube y baja seguido, y pasa por sus batidos y su poder", () => {
    for (let n = 1; n <= 20; n++) {
      const c = nuevaCarrera(semilla(n * 397));
      c.gracia = 1e9;
      // Sin agarrar poderes antes, para despegar desde el piso.
      while (c.z < 150 + n * 60) { c.poderes = []; avanzar(c, 1 / 30); }
      c.gracia = 0.3;
      c.poderes = [];
      const previos = new Set(c.batidos);
      tomar(c, "resorte");
      const arriba = c.batidos.filter((b) => !previos.has(b) && b.alto > 1);
      const poder = c.poderes.find((x) => !x.tomado && x.alto > 3)!;
      poder.tipo = "x2";
      let antes = c.y, subiendo = true, quieto = 0;
      while (c.resorte > 0) {
        avanzar(c, 1 / 60);
        if (subiendo && c.y < antes) subiendo = false;
        // Pasada la cima ya no vuelve a subir ni se queda a la misma altura.
        if (!subiendo) { expect(c.y).toBeLessThanOrEqual(antes + 1e-9); if (c.y === antes) quieto++; }
        antes = c.y;
      }
      expect(quieto).toBeLessThan(3);
      expect(arriba.length).toBeGreaterThan(4);
      expect(arriba.every((b) => b.tomado)).toBe(true);
      expect(poder.tomado).toBe(true);
    }
  });

  it("un carrito no sale de frente a un poder en su carril", () => {
    for (let n = 1; n <= 30; n++) {
      const c = vacia();
      c.azar = semilla(n);
      c.z = 500;
      for (const k of CARRILES) for (let pz = 505; pz < 600; pz += 5) c.poderes.push({ carril: k, z: pz, alto: 0.5, tipo: "x2", tomado: false });
      if (!carro(c, 540)) continue;
      const carros = c.obstaculos.filter((o) => o.tipo === "carro");
      expect(carros.length).toBeGreaterThan(0);
      // Igual que los batidos: nada que agarrar en su carril desde 18 m antes de donde se cruzan.
      const cruce = c.z + c.vel * ((540 - c.z) / (c.vel + VEL_CARRO));
      for (const o of carros) expect(c.poderes.some((p) => p.carril === o.carril && p.z > cruce - 18 && p.z < o.z + 8)).toBe(false);
    }
  });
});
