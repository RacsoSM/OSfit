import { describe, expect, it } from "vitest";
import {
  ALTO_PASILLO,
  COMBOS,
  DURACION_CAMARA_LENTA,
  PUNTOS_SCOOP,
  TRAMO_ZONA,
  VEL_MAXIMA,
  ZONAS,
  avanzar,
  generarCombo,
  nivelDe,
  nuevoJuego,
  probCombo,
  puntos,
  revivir,
  zonaDe,
} from "./turboShake";

describe("turboShake", () => {
  it("arranca en el piso, nivel 1 y 0 puntos", () => {
    const j = nuevoJuego();
    expect(j.muerto).toBe(false);
    expect(j.y).toBe(0);
    expect(j.vehiculo).toBeNull();
    expect(puntos(j)).toBe(0);
    expect(nivelDe(0)).toBe(1);
    expect(zonaDe(1)).toBe(ZONAS[0]);
  });

  it("propulsar eleva al personaje y soltar lo hace caer hasta el piso", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    for (let i = 0; i < 20; i++) avanzar(j, 0.02, true, () => 0.5);
    expect(j.y).toBeGreaterThan(0.5);
    expect(j.y).toBeLessThanOrEqual(ALTO_PASILLO);

    const alturaMax = j.y;
    for (let i = 0; i < 60; i++) avanzar(j, 0.02, false, () => 0.5);
    expect(j.y).toBeLessThan(alturaMax);
    expect(j.y).toBe(0);
  });

  it("la velocidad sube de forma gradual sin dispararse demasiado rápido", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    for (let i = 0; i < 500; i++) avanzar(j, 0.02, false, () => 0.5); // ~10s de juego
    expect(j.velocidad).toBeLessThan(VEL_MAXIMA);
    expect(j.velocidad).toBeLessThan(10);
  });

  it("alterna los escenarios por nivel cada TRAMO_ZONA puntos", () => {
    expect(nivelDe(0)).toBe(1);
    expect(nivelDe(TRAMO_ZONA - 1)).toBe(1);
    expect(nivelDe(TRAMO_ZONA)).toBe(2);
    expect(zonaDe(1)).toBe("Arcade Neón");
    expect(zonaDe(2)).toBe("Forja");
    expect(zonaDe(3)).toBe("Terminal CRT");
    expect(zonaDe(4)).toBe("Atardecer");
    expect(zonaDe(5)).toBe("Arcade Neón");
  });

  it("recoger un scoop suma PUNTOS_SCOOP puntos", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.scoops.push({ x: j.x + 0.1, y: j.y + 0.4, recogido: false });
    avanzar(j, 0.02, false, () => 0.5);
    expect(j.scoopsTomados).toBe(1);
    expect(puntos(j)).toBeGreaterThanOrEqual(PUNTOS_SCOOP);
  });

  it("chocar con un rayo sin vehículo inicia caída de muerte, frena la cámara y luego marca muerto; con vehículo lo rompe y sigue", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.y = 2;
    j.rayos.push({ x1: j.x, y1: 1, x2: j.x, y2: 3, angulo: 0, velGiro: 0 });
    avanzar(j, 0.016, false, () => 0.5);
    expect(j.muriendo).toBe(true);
    expect(j.muerto).toBe(false);

    // Avanza la animación de caída hasta que toca el piso y se detiene la cámara
    for (let i = 0; i < 60; i++) avanzar(j, 0.02, false, () => 0.5);
    expect(j.muriendo).toBe(false);
    expect(j.muerto).toBe(true);
    expect(j.y).toBe(0);
    expect(j.velocidadMuerte).toBe(0);

    const jVeh = nuevoJuego();
    jVeh.proximaOla = 9999;
    jVeh.proximoDisco = 9999;
    jVeh.vehiculo = "bici";
    jVeh.y = 2;
    jVeh.rayos.push({ x1: jVeh.x, y1: 1, x2: jVeh.x, y2: 3, angulo: 0, velGiro: 0 });
    avanzar(jVeh, 0.016, false, () => 0.5);
    expect(jVeh.muriendo).toBe(false);
    expect(jVeh.muerto).toBe(false);
    expect(jVeh.vehiculo).toBeNull();
    expect(jVeh.invulnerable).toBeGreaterThan(0);
  });

  it("recoger una cápsula de vehículo activa animVehiculo y asigna el vehículo", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.capsulas.push({ x: j.x + 0.1, y: j.y + 0.4, tipo: "gravedad", recogida: false });
    avanzar(j, 0.02, false, () => 0.5);
    expect(j.vehiculo).toBe("gravedad");
    expect(j.animVehiculo).toBeGreaterThan(0);
    expect(j.vehiculosTomados).toEqual(["gravedad"]);
  });

  it("el traje de gravedad invierte la gravedad en cada toque y pega al techo", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.vehiculo = "gravedad";
    j.gravedadInvertida = false;
    avanzar(j, 0.02, true, () => 0.5); // toque: invierte a techo
    expect(j.gravedadInvertida).toBe(true);
    for (let i = 0; i < 40; i++) avanzar(j, 0.02, true, () => 0.5); // mantener no vuelve a invertir
    expect(j.gravedadInvertida).toBe(true);
    expect(j.y).toBeGreaterThan(ALTO_PASILLO - 1);
  });

  it("el pájaro kettlebell da un aleteo por toque en lugar de empuje continuo", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.vehiculo = "pajaro";
    avanzar(j, 0.02, true, () => 0.5);
    expect(j.vy).toBeGreaterThan(5);
    const vyTrasAleteo = j.vy;
    avanzar(j, 0.05, true, () => 0.5); // mantener presionado no sigue acelerando hacia arriba
    expect(j.vy).toBeLessThan(vyTrasAleteo);
  });

  it("el teletransportador mueve al instante a miraY al tocar", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.vehiculo = "teletransporte";
    j.y = 0;
    j.miraY = 4.5;
    avanzar(j, 0.02, true, () => 0.5);
    expect(j.y).toBeCloseTo(j.miraY, 0);
    expect(j.teleDestello).toBeGreaterThan(0);
  });

  it("el imán atrae scoops cercanos hacia el personaje", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.iman = 5;
    j.y = 2;
    j.scoops.push({ x: j.x + 3, y: 4, recogido: false });
    avanzar(j, 0.1, false, () => 0.5);
    expect(j.scoops[0].x).toBeLessThan(j.x + 3);
    expect(j.scoops[0].y).toBeLessThan(4);
  });

  it("revivir limpia obstáculos cercanos, quita el estado muerto y da invulnerabilidad", () => {
    const j = nuevoJuego();
    j.muerto = true;
    j.rayos.push({ x1: j.x + 2, y1: 1, x2: j.x + 2, y2: 3, angulo: 0, velGiro: 0 });
    j.discos.push({ x: j.x + 3, y: 2, aviso: 0, velocidad: 20 });
    revivir(j);
    expect(j.muerto).toBe(false);
    expect(j.invulnerable).toBeGreaterThan(1);
    expect(j.rayos).toHaveLength(0);
    expect(j.discos).toHaveLength(0);
  });

  it("los láseres fijos avisan durante carga sin matar y solo dañan al activarse", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.y = 2.0;
    const py = 2.0 + 0.38;
    j.laseres.push({ y: py, carga: 0.5, activo: 1.0 });

    // En fase de carga no mata
    avanzar(j, 0.1, false, () => 0.5);
    expect(j.muerto).toBe(false);

    // Al terminarse la carga y activarse, sí golpea si el jugador sigue en esa altura
    j.laseres[0]!.carga = 0;
    j.y = 2.0;
    avanzar(j, 0.05, false, () => 0.5);
    expect(j.muriendo).toBe(true);
    for (let i = 0; i < 60; i++) avanzar(j, 0.02, false, () => 0.5);
    expect(j.muerto).toBe(true);
  });

  it("desde los 1000 puntos genera combos de más de 5 discos en secuencia", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoLaser = 9999;
    j.x = 1100;
    j.proximoDisco = 0.01;
    avanzar(j, 0.02, false, () => 0.1);
    expect(j.discos.length).toBeGreaterThan(5);
    expect(j.discos.every((d) => d.aviso > 0)).toBe(true);
  });

  it("antes de los 1000 puntos no hay escalera de discos: solo oleadas sueltas", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoLaser = 9999;
    j.x = 900;
    j.proximoDisco = 0.01;
    avanzar(j, 0.02, false, () => 0.1);
    expect(j.discos.length).toBeLessThanOrEqual(5);
  });

  it("antes de los 1000 puntos no sale ningún combo de obstáculos", () => {
    for (const x of [300, 600, 990]) {
      const j = nuevoJuego();
      j.x = x;
      j.ultimoCombo = -1000;
      j.proximoDisco = 9999;
      j.proximoLaser = 9999;
      j.proximaOla = j.x;
      const rayosAntes = j.rayos.length;
      avanzar(j, 0.02, false, () => 0.01);
      expect(j.ultimoCombo).toBe(-1000);
      expect(j.rayos.length).toBeGreaterThanOrEqual(rayosAntes);
    }
  });

  it("el chorro del jetpack hace salir volando los objetos tirados en el piso", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.proximoObjetoPiso = 9999;
    j.y = 3.0;
    j.objetosPiso.push({ x: j.x - 0.3, y: 0, vx: 0, vy: 0, rot: 0, vRot: 0, tipo: "caja", empujado: false });
    avanzar(j, 0.05, true, () => 0.5);
    expect(j.objetosPiso[0]!.empujado).toBe(true);
    expect(j.objetosPiso[0]!.y).toBeGreaterThan(0);
  });

  it("los 5 combos dinámicos generan obstáculos con pocas salidas pero siempre paso seguro", () => {
    expect(COMBOS).toHaveLength(5);
    // Solo desde los 1000 puntos (nivel 5), y empiezan poco a poco (entrenador, 2026-12-08).
    for (const n of [1, 2, 3, 4]) expect(probCombo(n)).toBe(0);
    expect(probCombo(5)).toBeCloseTo(0.22);
    expect(probCombo(6)).toBeGreaterThan(probCombo(5));
    expect(probCombo(20)).toBeLessThanOrEqual(0.55);

    for (const tipo of COMBOS) {
      const j = nuevoJuego();
      j.x = 300;
      const fin = generarCombo(j, tipo, () => 0.3);
      expect(fin).toBeGreaterThan(j.x);
      expect(j.rayos.length + j.discos.length + j.laseres.length).toBeGreaterThan(0);
    }
  });

  it("los láseres móviles del combo barridoLaser suben y bajan manteniendo la franja segura", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.x = 300;
    generarCombo(j, "barridoLaser", () => 0.1);
    expect(j.laseres).toHaveLength(2);
    const y0 = j.laseres[0]!.y;
    const y1 = j.laseres[1]!.y;
    avanzar(j, 0.5, false, () => 0.5);
    expect(j.laseres[0]!.y).not.toBe(y0);
    expect(Math.abs(j.laseres[1]!.y - j.laseres[0]!.y)).toBeGreaterThan(2.0);
    expect(Math.abs(y1 - y0)).toBeGreaterThan(2.0);
  });

  it("al recoger un vehículo activa cámara lenta por 0.5 s y la animación de equipar", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.y = 2.0;
    j.capsulas.push({ x: j.x + 0.1, y: 2.38, tipo: "bici", recogida: false });
    avanzar(j, 0.05, false, () => 0.5);
    expect(j.vehiculo).toBe("bici");
    expect(j.camaraLenta).toBeCloseTo(DURACION_CAMARA_LENTA, 2);
    expect(j.animVehiculo).toBeGreaterThan(0);

    const xAntes = j.x;
    avanzar(j, 0.05, false, () => 0.5);
    // En cámara lenta avanza ~22% de la distancia normal en 0.05 s
    expect(j.x - xAntes).toBeLessThan(j.velocidad * 0.05 * 0.3);
    expect(j.camaraLenta).toBeCloseTo(DURACION_CAMARA_LENTA - 0.05, 2);
  });

  it("el escudo protege de un golpe sin morir ni perder el vehículo", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.y = 2.0;
    j.vehiculo = "bici";
    j.capsulas.push({ x: j.x + 0.1, y: 2.38, tipo: "escudo", recogida: false });
    avanzar(j, 0.05, false, () => 0.5);
    expect(j.escudo).toBe(true);

    // Choca contra un rayo: el escudo absorbe el golpe y conserva la bici
    j.rayos.push({ x1: j.x, y1: 1.5, x2: j.x, y2: 3.5, angulo: Math.PI / 2, velGiro: 0 });
    avanzar(j, 0.05, false, () => 0.5);
    expect(j.escudo).toBe(false);
    expect(j.muriendo).toBe(false);
    expect(j.vehiculo).toBe("bici");
    expect(j.invulnerable).toBeGreaterThan(1);
  });

  it("todos los combos apartan los cohetes y láseres aleatorios para no encimarse", () => {
    for (const tipo of COMBOS) {
      const j = nuevoJuego();
      j.x = 300;
      j.proximoDisco = 0.2;
      j.proximoLaser = 0.2;
      generarCombo(j, tipo, () => 0.5);
      expect(j.proximoDisco).toBeGreaterThanOrEqual(4.0);
      expect(j.proximoLaser).toBeGreaterThanOrEqual(6.0);
    }
  });

  it("la bicicleta salta bajo con un toque corto y mucho más alto si se deja pulsado", () => {
    const simular = (framesPulsado: number) => {
      const j = nuevoJuego();
      j.proximaOla = 9999;
      j.proximoDisco = 9999;
      j.proximoLaser = 9999;
      j.vehiculo = "bici";
      let maxY = 0;
      for (let i = 0; i < 35; i++) {
        avanzar(j, 0.03, i < framesPulsado, () => 0.5);
        if (j.y > maxY) maxY = j.y;
      }
      return maxY;
    };
    const saltoCorto = simular(1);
    const saltoLargo = simular(20);
    expect(saltoCorto).toBeLessThan(1.5);
    expect(saltoLargo).toBeGreaterThan(saltoCorto * 2.5);
  });

  it("el traje de gravedad permite mantenerse en medio al hacer varios toques seguidos", () => {
    const j = nuevoJuego();
    j.proximaOla = 9999;
    j.proximoDisco = 9999;
    j.proximoLaser = 9999;
    j.vehiculo = "gravedad";
    j.y = ALTO_PASILLO / 2;
    j.vy = 0;
    for (let i = 0; i < 24; i++) {
      // Alterna toque cada 2 cuadros (~60 ms) para sostenerse en medio
      avanzar(j, 0.03, i % 2 === 0, () => 0.5);
    }
    expect(j.y).toBeGreaterThan(1.5);
    expect(j.y).toBeLessThan(ALTO_PASILLO - 1.5);
  });
});

describe("túnel de rayos", () => {
  const tunel = (prep?: (j: ReturnType<typeof nuevoJuego>) => void) => {
    const j = nuevoJuego();
    j.x = 1100;
    prep?.(j);
    const fin = generarCombo(j, "tunelRayos", () => 0.3);
    return { j, fin };
  };

  it("deja un paso de al menos 3.4 m entre sus rieles (antes 2.5 m)", () => {
    const { j } = tunel();
    const horizontales = j.rayos.filter((r) => r.y1 === r.y2);
    const porTramo = new Map<number, number[]>();
    for (const r of horizontales) porTramo.set(r.x1, [...(porTramo.get(r.x1) ?? []), r.y1]);
    expect(porTramo.size).toBe(2);
    for (const ys of porTramo.values()) {
      // Con dos rieles, el paso es lo que hay entre ellos; con uno, lo que hay hasta el piso o el techo.
      const paso = ys.length === 2 ? Math.abs(ys[0]! - ys[1]!) : Math.max(ys[0]!, ALTO_PASILLO - ys[0]!);
      expect(paso).toBeGreaterThanOrEqual(3.4);
    }
  });

  it("cancela los cohetes que esperaban en la orilla", () => {
    const { j } = tunel((j) => { j.discos.push({ x: j.x + 19.5, y: 3, aviso: 1.2, velocidad: j.velocidad + 8 }); });
    expect(j.discos.filter((d) => d.aviso > 0)).toHaveLength(0);
  });

  it("empieza después de que pasen los cohetes que ya venían volando", () => {
    // A toda velocidad: el cohete tarda en pasar más de lo que tardas en llegar a donde salía el túnel.
    const { j } = tunel((j) => {
      j.velocidad = VEL_MAXIMA;
      j.discos.push({ x: j.x + 19, y: 3, aviso: 0, velocidad: j.velocidad + 7.5 });
    });
    const d = j.discos[0]!;
    const pasaEn = (d.x - j.x) / (d.velocidad - j.velocidad);
    const inicio = Math.min(...j.rayos.map((r) => Math.min(r.x1, r.x2)));
    expect(inicio).toBeGreaterThan(j.x + pasaEn * j.velocidad);
  });

  it("mientras estás adentro no sale ningún cohete, y al salir vuelven", () => {
    const { j, fin } = tunel();
    j.proximaOla = 99999;
    j.proximoLaser = 99999;
    j.proximoObjetoPiso = 99999;
    j.proximoDisco = 0.01;
    // Sin chocar con los rieles: aquí solo importa si salen cohetes.
    j.invulnerable = 99999;
    let vistos = 0;
    while (j.x < fin - 1) {
      const antes = j.discos.length;
      avanzar(j, 0.02, false, () => 0.5);
      if (j.discos.length > antes) vistos++;
    }
    expect(j.muriendo).toBe(false);
    expect(vistos).toBe(0);
    j.invulnerable = 0;
    j.x = fin + 2;
    j.proximoDisco = 0.01;
    avanzar(j, 0.02, false, () => 0.5);
    expect(j.discos.length).toBeGreaterThan(0);
  });
});
