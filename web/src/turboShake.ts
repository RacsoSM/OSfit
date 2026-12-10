/**
 * Turbo Shake (entrenador, 2026-12-06): el quinto juego del Arcade, estilo Jetpack Joyride.
 *
 * Un corredor lateral de un solo botón: mantener presionado enciende el termo propulsor de
 * pre-entreno hacia arriba; soltar deja caer por gravedad. Cada metro recorrido vale 1 punto y
 * cada scoop recogido vale `PUNTOS_SCOOP`. Conforme sube la puntuación cambian las zonas visuales
 * (Arcade Neón → Forja → Terminal CRT → Cómic → Atardecer, rotando).
 *
 * Vehículos (con escudo de 1 golpe y dinámicas distintas al jetpack):
 *  - `bici` (Bici Turbo): rueda estable y da saltos altos con planeo suave.
 *  - `gravedad` (Traje de Gravedad): cada toque invierte la gravedad entre piso y techo.
 *  - `pajaro` (Pájaro Fit): cada toque da un aleteo discreto hacia arriba (estilo Flappy).
 *  - `teletransporte` (Teletransportador): una mira oscila arriba/abajo; cada toque teletransporta ahí.
 *
 * Aquí vive solo la lógica pura (sin DOM ni canvas) para poder probarla en Vitest. Unidades en
 * metros y segundos.
 */

export const ALTO_PASILLO = 7.2;
export const ANCHO_VISTA = 20;
export const RADIO_JUGADOR = 0.38;

export const VEL_INICIAL = 6.4;
export const VEL_MAXIMA = 13.5;
export const ACELERACION_X = 0.0045;

export const GRAVEDAD = 24;
export const EMPUJE_JETPACK = 50;
export const VEL_Y_MAX = 10.5;
export const VEL_Y_MIN = -12.5;

export const PUNTOS_SCOOP = 5;
export const TRAMO_ZONA = 250;
export const DURACION_IMAN = 9;
export const INVULNERABLE_REVIVIR = 2.0;
export const DURACION_ANIM_VEHICULO = 0.9;
export const DURACION_CAMARA_LENTA = 0.5;
export const DURACION_ANIM_GRAVEDAD = 0.32;

export const ZONAS = [
  "Arcade Neón",
  "Forja",
  "Terminal CRT",
  "Atardecer",
] as const;

export type NombreZona = (typeof ZONAS)[number];

export type TipoVehiculo = "bici" | "gravedad" | "pajaro" | "teletransporte";
export type TipoCapsula = TipoVehiculo | "iman" | "escudo";

export const VEHICULOS: readonly TipoVehiculo[] = ["bici", "gravedad", "pajaro", "teletransporte"];

export const NOMBRES_VEHICULO: Readonly<Record<TipoVehiculo, { titulo: string; pista: string }>> = {
  bici: { titulo: "¡BICI TURBO!", pista: "Toca para saltar alto" },
  gravedad: { titulo: "¡TRAJE DE GRAVEDAD!", pista: "Toca para invertir piso/techo" },
  pajaro: { titulo: "¡PÁJARO FIT!", pista: "Toca para aletear" },
  teletransporte: { titulo: "¡TELETRANSPORTE!", pista: "Toca para saltar a la mira" },
};

export interface Rayo {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angulo: number;
  /** Radianes por segundo; 0 en rayos estáticos. */
  velGiro: number;
}

export interface Disco {
  x: number;
  y: number;
  /** Segundos restantes de alerta en el borde derecho antes de dispararse. */
  aviso: number;
  velocidad: number;
}

export interface Scoop {
  x: number;
  y: number;
  recogido: boolean;
}

export type TipoObjetoPiso = "caja" | "mancuerna" | "persona";

export interface ObjetoPiso {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  tipo: TipoObjetoPiso;
  empujado: boolean;
}

export interface Capsula {
  x: number;
  y: number;
  tipo: TipoCapsula;
  recogida: boolean;
}

/**
 * Láser horizontal fijo en pantalla (como en Jetpack Joyride): primero carga con línea guía
 * (`carga > 0`), luego dispara a máxima potencia (`activo > 0`) obligando a quedarse en un hueco.
 */
export interface LaserFijo {
  y: number;
  carga: number;
  activo: number;
  /** Velocidad vertical (m/s) para láseres móviles en combos; 0 o indefinido si es fijo. */
  vy?: number;
  yMin?: number;
  yMax?: number;
}

export type ComboTurboShake = "tunelRayos" | "barridoLaser" | "lluviaMixta" | "serruchoElectrico" | "jaulaCohetes";
export const COMBOS: readonly ComboTurboShake[] = ["tunelRayos", "barridoLaser", "lluviaMixta", "serruchoElectrico", "jaulaCohetes"];

/**
 * Desde cuántos puntos salen los combos (los de obstáculos y la escalera de discos): antes el
 * juego es más sencillo (entrenador, 2026-12-08; salían desde los 250 y los 500 y lo hacían muy
 * difícil desde el principio).
 */
export const PUNTOS_COMBOS = 1000;
/** El nivel en que empiezan los combos (cada nivel son `TRAMO_ZONA` puntos): el 5. */
export const NIVEL_COMBOS = Math.floor(PUNTOS_COMBOS / TRAMO_ZONA) + 1;

/** Qué tan seguido sale un combo en ese nivel: nada antes de los 1000 puntos y luego poco a poco. */
export function probCombo(n: number): number {
  return n < NIVEL_COMBOS ? 0 : Math.min(0.55, 0.22 + (n - NIVEL_COMBOS) * 0.08);
}

export interface JuegoTurboShake {
  /** Distancia recorrida en metros. */
  x: number;
  /** Altura sobre el piso (0 = piso, ALTO_PASILLO = techo). */
  y: number;
  vy: number;
  velocidad: number;
  propulsando: boolean;
  /** Fase breve de caída y frenado de cámara tras chocar antes de mostrar el fin. */
  muriendo: boolean;
  muerto: boolean;
  anguloMuerte: number;
  velocidadMuerte: number;
  tiempoMuerte: number;
  /** Segundos de invulnerabilidad (por perder vehículo o por revivir). */
  invulnerable: number;
  vehiculo: TipoVehiculo | null;
  gravedadInvertida: boolean;
  /** Altura objetivo de la mira del teletransportador. */
  miraY: number;
  /** Efecto visual breve tras teletransportarse. */
  teleDestello: number;
  teleOrigenY: number;
  /** Temporizador de animación al obtener un vehículo. */
  animVehiculo: number;
  /** Segundos restantes de cámara lenta (0.5 s) al equipar un vehículo. */
  camaraLenta: number;
  /** Segundos restantes de animación al invertir la gravedad con el traje. */
  animGravedad: number;
  /** Segundos restantes de imán de scoops. */
  iman: number;
  /** Escudo azul protector: absorbe 1 golpe. */
  escudo: boolean;
  scoopsTomados: number;
  rayos: Rayo[];
  discos: Disco[];
  scoops: Scoop[];
  capsulas: Capsula[];
  laseres: LaserFijo[];
  objetosPiso: ObjetoPiso[];
  /** Próxima coordenada x donde generar una ola de obstáculos/scoops. */
  proximaOla: number;
  /** Segundos hasta el próximo disco u oleada de discos. */
  proximoDisco: number;
  /** Segundos hasta la próxima batería de láseres fijos. */
  proximoLaser: number;
  /** Próxima coordenada x para ofrecer vehículo o imán. */
  proximaCapsula: number;
  proximoObjetoPiso: number;
  /** Dónde terminó el último combo para no encimarlos. */
  ultimoCombo: number;
  /** Hasta dónde (x) no sale ningún cohete: el final del túnel de rayos mientras lo cruzas. */
  sinCohetesHasta: number;
  tiempo: number;
  /**
   * Los vehículos distintos que agarró en la partida (revividas incluidas), para la misión "Súbete
   * a los 4 vehículos en una partida" (entrenador, 2026-12-10).
   */
  vehiculosTomados: TipoVehiculo[];
}

export function nuevoJuego(): JuegoTurboShake {
  return {
    x: 0,
    y: 0,
    vy: 0,
    velocidad: VEL_INICIAL,
    propulsando: false,
    muriendo: false,
    muerto: false,
    anguloMuerte: 0,
    velocidadMuerte: 0,
    tiempoMuerte: 0,
    invulnerable: 0,
    vehiculo: null,
    gravedadInvertida: false,
    miraY: ALTO_PASILLO * 0.5,
    teleDestello: 0,
    teleOrigenY: 0,
    animVehiculo: 0,
    camaraLenta: 0,
    animGravedad: 0,
    iman: 0,
    escudo: false,
    scoopsTomados: 0,
    rayos: [],
    discos: [],
    scoops: [],
    capsulas: [],
    laseres: [],
    objetosPiso: [],
    proximaOla: 14,
    proximoDisco: 7,
    proximoLaser: 18,
    proximaCapsula: 28,
    proximoObjetoPiso: 6,
    ultimoCombo: 0,
    sinCohetesHasta: 0,
    tiempo: 0,
    vehiculosTomados: [],
  };
}

export function metros(j: Pick<JuegoTurboShake, "x">): number {
  return Math.floor(j.x);
}

export function puntos(j: Pick<JuegoTurboShake, "x" | "scoopsTomados">): number {
  return metros(j) + j.scoopsTomados * PUNTOS_SCOOP;
}

export function nivelDe(pts: number): number {
  return Math.floor(Math.max(0, pts) / TRAMO_ZONA) + 1;
}

export function zonaDe(nivel: number): NombreZona {
  return ZONAS[(Math.max(1, nivel) - 1) % ZONAS.length];
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/** Distancia mínima entre un punto (px, py) y el segmento (x1, y1)-(x2, y2). */
function distanciaPuntoSegmento(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function generarScoops(j: JuegoTurboShake, baseX: number, azar: () => number): void {
  const patron = Math.floor(azar() * 3);
  const baseY = 1.3 + azar() * (ALTO_PASILLO - 2.8);
  const cantidad = 5 + Math.floor(azar() * 3);
  for (let i = 0; i < cantidad; i++) {
    const sx = baseX + i * 0.9;
    let sy = baseY;
    if (patron === 0) {
      sy = clamp(baseY + Math.sin((i / Math.max(1, cantidad - 1)) * Math.PI) * 1.4, 0.7, ALTO_PASILLO - 0.7);
    } else if (patron === 1) {
      sy = clamp(baseY + Math.sin(i * 1.1) * 0.9, 0.7, ALTO_PASILLO - 0.7);
    }
    j.scoops.push({ x: sx, y: sy, recogido: false });
  }
}

function generarRayo(j: JuegoTurboShake, baseX: number, azar: () => number, nivel: number): void {
  const largo = 1.7 + azar() * 1.3;
  const orientacion = azar();
  let ang = 0;
  if (orientacion < 0.34) ang = 0;
  else if (orientacion < 0.68) ang = Math.PI / 2;
  else ang = (azar() < 0.5 ? 1 : -1) * (Math.PI / 4);

  const cx = baseX;
  const cy = 1.2 + azar() * (ALTO_PASILLO - 2.4);
  const dx = (Math.cos(ang) * largo) / 2;
  const dy = (Math.sin(ang) * largo) / 2;
  const velGiro = nivel >= 2 && azar() < 0.35 ? (azar() < 0.5 ? 1 : -1) * (0.7 + azar() * 0.5) : 0;

  j.rayos.push({
    x1: clamp(cx - dx, baseX - 2.2, baseX + 2.2),
    y1: clamp(cy - dy, 0.45, ALTO_PASILLO - 0.45),
    x2: clamp(cx + dx, baseX - 2.2, baseX + 2.2),
    y2: clamp(cy + dy, 0.45, ALTO_PASILLO - 0.45),
    angulo: ang,
    velGiro,
  });
}

/**
 * Combos de obstáculos con pocas salidas (inspirados en Correle pa): combinan láseres móviles,
 * cohetes/discos y rayos electrificados. Devuelve la coordenada `x` donde termina el combo.
 */
export function generarCombo(
  j: JuegoTurboShake,
  tipo?: ComboTurboShake,
  azar: () => number = Math.random,
): number {
  const elegido = tipo ?? COMBOS[Math.floor(azar() * COMBOS.length)]!;
  const baseX = Math.max(j.proximaOla + 2, j.x + ANCHO_VISTA + 2);
  const niv = nivelDe(puntos(j));

  if (elegido === "tunelRayos") {
    // Dos tramos de túnel electrificado con 3.4 m de paso (entrenador, 2026-12-08: antes 2.5 m) y
    // espacio suficiente entre ellos para cambiar de altura.
    // Adentro no te puede caer ningún cohete: se cancelan los que esperaban en la orilla, el túnel
    // empieza después de que pasen los que ya venían volando y no sale ninguno hasta que lo cruzas.
    j.discos = j.discos.filter((d) => d.aviso <= 0);
    let inicio = baseX;
    for (const d of j.discos) {
      const relativa = d.velocidad - j.velocidad;
      if (relativa > 0 && d.x > j.x) inicio = Math.max(inicio, j.x + ((d.x - j.x) / relativa) * j.velocidad + 3);
    }
    const sube = azar() < 0.5;
    const yA = sube ? 1.7 : 4.8;
    const yB = sube ? 4.8 : 1.7;
    const hueco = 1.7;
    for (const [tramo, centroY] of [[0, yA], [1, yB]] as const) {
      const xIni = inicio + tramo * 11.0;
      const xFin = xIni + 6.5;
      if (centroY - hueco > 0.5) j.rayos.push({ x1: xIni, y1: centroY - hueco, x2: xFin, y2: centroY - hueco, angulo: 0, velGiro: 0 });
      if (centroY + hueco < ALTO_PASILLO - 0.5) j.rayos.push({ x1: xIni, y1: centroY + hueco, x2: xFin, y2: centroY + hueco, angulo: 0, velGiro: 0 });
      for (let k = 0; k < 5; k++) j.scoops.push({ x: xIni + 1 + k * 1.1, y: centroY, recogido: false });
    }
    const fin = inicio + 18;
    j.sinCohetesHasta = fin + RADIO_JUGADOR;
    j.proximoDisco = Math.max(j.proximoDisco, 4.0);
    // Los láseres fijos tampoco te agarran adentro: esperan lo que tardas en cruzarlo.
    j.proximoLaser = Math.max(j.proximoLaser, 6.0, (fin - j.x) / j.velocidad);
    return fin;
  }

  if (elegido === "barridoLaser") {
    // Dos láseres móviles paralelos que barren suavemente dejando un pasillo amplio de 3.2 m.
    const dir = azar() < 0.5 ? 1 : -1;
    const vel = (1.1 + Math.min(0.65, niv * 0.1)) * dir;
    j.laseres.push(
      { y: 1.0, carga: 1.35, activo: 3.2, vy: vel, yMin: 0.65, yMax: ALTO_PASILLO - 3.85 },
      { y: 4.2, carga: 1.35, activo: 3.2, vy: vel, yMin: 3.85, yMax: ALTO_PASILLO - 0.65 },
    );
    j.proximoLaser = Math.max(j.proximoLaser, 9);
    j.proximoDisco = Math.max(j.proximoDisco, 5.0);
    return baseX + 18;
  }

  if (elegido === "lluviaMixta") {
    // Láseres fijos cierran arriba y abajo; por el pasillo central llegan 3 cohetes escalonados.
    j.laseres.push(
      { y: 1.0, carga: 1.35, activo: 2.8 },
      { y: ALTO_PASILLO - 1.0, carga: 1.35, activo: 2.8 },
    );
    const alturas = [2.5, 4.6, 3.5];
    for (let i = 0; i < alturas.length; i++) {
      j.discos.push({
        x: j.x + ANCHO_VISTA + 0.8,
        y: alturas[i]!,
        aviso: 1.25 + i * 0.65,
        velocidad: j.velocidad + 8.5 + niv * 0.5,
      });
    }
    j.proximoLaser = Math.max(j.proximoLaser, 9);
    j.proximoDisco = Math.max(j.proximoDisco, 5.0);
    return baseX + 16;
  }

  if (elegido === "serruchoElectrico") {
    // Zigzag de 4 rayos verticales espaciados (~7.2 m) dejando un paso amplio de ~4 m en cada columna.
    for (let i = 0; i < 4; i++) {
      const rx = baseX + i * 7.2;
      const desdeAbajo = i % 2 === 0;
      j.rayos.push({
        x1: rx,
        y1: desdeAbajo ? 0.45 : ALTO_PASILLO - 3.2,
        x2: rx,
        y2: desdeAbajo ? 3.2 : ALTO_PASILLO - 0.45,
        angulo: Math.PI / 2,
        velGiro: 0,
      });
      const scoopY = desdeAbajo ? ALTO_PASILLO - 1.5 : 1.5;
      j.scoops.push({ x: rx, y: scoopY, recogido: false });
    }
    j.proximoDisco = Math.max(j.proximoDisco, 4.5);
    j.proximoLaser = Math.max(j.proximoLaser, 6.5);
    return baseX + 22;
  }

  // "jaulaCohetes": rieles electrificados arriba y abajo + 4 cohetes espaciados adentro.
  const xFin = baseX + 16;
  j.rayos.push(
    { x1: baseX, y1: 1.1, x2: xFin, y2: 1.1, angulo: 0, velGiro: 0 },
    { x1: baseX, y1: ALTO_PASILLO - 1.1, x2: xFin, y2: ALTO_PASILLO - 1.1, angulo: 0, velGiro: 0 },
  );
  const secuencia = [2.4, 4.8, 2.5, 4.7];
  for (let i = 0; i < secuencia.length; i++) {
    j.discos.push({
      x: j.x + ANCHO_VISTA + 0.8,
      y: secuencia[i]!,
      aviso: 1.15 + i * 0.62,
      velocidad: j.velocidad + 8.5 + niv * 0.4,
    });
  }
  j.proximoDisco = Math.max(j.proximoDisco, 5.2);
  j.proximoLaser = Math.max(j.proximoLaser, 6.5);
  return xFin;
}

function recibirGolpe(j: JuegoTurboShake): void {
  if (j.invulnerable > 0 || j.muriendo || j.muerto) return;
  if (j.escudo) {
    // El escudo azul absorbe 1 golpe (protege incluso si ya traes vehículo).
    j.escudo = false;
    j.invulnerable = 1.4;
    return;
  }
  if (j.vehiculo !== null) {
    // Cualquier vehículo absorbe 1 golpe y da un breve respiro para salir del obstáculo.
    j.vehiculo = null;
    j.gravedadInvertida = false;
    j.animVehiculo = 0;
    j.invulnerable = 1.4;
    return;
  }
  j.muriendo = true;
  j.propulsando = false;
  j.velocidadMuerte = j.velocidad * 0.55;
  j.tiempoMuerte = 0;
  j.anguloMuerte = 0;
  j.vy = Math.max(-2, Math.min(3, j.vy * 0.25));
}

function avanzarMuerte(j: JuegoTurboShake, paso: number): void {
  j.tiempoMuerte += paso;
  j.tiempo += paso;
  j.velocidadMuerte = Math.max(0, j.velocidadMuerte - 12 * paso);
  j.x += j.velocidadMuerte * paso;

  j.vy = clamp(j.vy - GRAVEDAD * 1.1 * paso, -18, 12);
  j.y += j.vy * paso;
  if (j.y > 0) {
    j.anguloMuerte += 7.5 * paso;
  } else {
    j.y = 0;
    if (j.vy < -3.2) {
      j.vy = -j.vy * 0.35;
    } else {
      j.vy = 0;
      j.anguloMuerte = Math.PI / 2;
    }
  }

  // Termina la animación cuando cayó al piso y la cámara se detuvo (o tras 1.1 s máximo)
  if ((j.y === 0 && j.velocidadMuerte === 0 && j.tiempoMuerte >= 0.45) || j.tiempoMuerte >= 1.1) {
    j.muriendo = false;
    j.muerto = true;
  }
}

function actualizarFisicaVertical(j: JuegoTurboShake, paso: number, propulsando: boolean, toque: boolean): void {
  const techo = ALTO_PASILLO - RADIO_JUGADOR;

  if (j.vehiculo === "gravedad") {
    if (toque) {
      j.gravedadInvertida = !j.gravedadInvertida;
      // En el aire amortigua la inercia sin dar latigazo, así clickear seguido te mantiene en medio.
      const enBorde = j.y <= 0.05 || j.y >= techo - 0.05;
      j.vy = enBorde ? (j.gravedadInvertida ? 2.2 : -2.2) : j.vy * 0.4;
      j.animGravedad = DURACION_ANIM_GRAVEDAD;
    }
    const acelG = j.gravedadInvertida ? GRAVEDAD * 0.72 : -GRAVEDAD * 0.72;
    j.vy = clamp(j.vy + acelG * paso, -9.5, 9.5);
    j.y += j.vy * paso;
  } else if (j.vehiculo === "pajaro") {
    if (toque) j.vy = 8.0;
    j.vy = clamp(j.vy - GRAVEDAD * 0.72 * paso, VEL_Y_MIN, VEL_Y_MAX);
    j.y += j.vy * paso;
  } else if (j.vehiculo === "bici") {
    if (j.y <= 0.05 && (toque || propulsando)) {
      j.vy = 9.2;
    }
    // Reactiva a cuánto se deja pulsado: soltar corta el ascenso rápido; mantener da salto alto y planeo.
    const grav = j.vy > 0
      ? (propulsando ? GRAVEDAD * 0.34 : GRAVEDAD * 2.1)
      : (propulsando ? GRAVEDAD * 0.45 : GRAVEDAD * 0.95);
    j.vy = clamp(j.vy - grav * paso, VEL_Y_MIN, 12);
    j.y += j.vy * paso;
  } else if (j.vehiculo === "teletransporte") {
    // La mira oscila continuamente de piso a techo
    j.miraY = 0.6 + ((Math.sin(j.tiempo * 3.1) + 1) * 0.5) * (techo - 1.0);
    if (toque) {
      j.teleOrigenY = j.y;
      j.y = clamp(j.miraY, 0, techo);
      j.vy = 0;
      j.teleDestello = 0.25;
    }
  } else {
    // Jetpack clásico
    const acelY = propulsando ? EMPUJE_JETPACK - GRAVEDAD : -GRAVEDAD;
    j.vy = clamp(j.vy + acelY * paso, VEL_Y_MIN, VEL_Y_MAX);
    j.y += j.vy * paso;
  }

  if (j.y <= 0) {
    j.y = 0;
    if (j.vy < 0) j.vy = 0;
  } else if (j.y >= techo) {
    j.y = techo;
    if (j.vy > 0) j.vy = 0;
  }
}

export function avanzar(
  j: JuegoTurboShake,
  dt: number,
  propulsando: boolean,
  azar: () => number = Math.random,
): void {
  if (j.muerto) return;
  const pasoReal = Math.min(dt, 0.05);
  if (j.muriendo) {
    avanzarMuerte(j, pasoReal);
    return;
  }
  const enCamaraLenta = j.camaraLenta > 0;
  if (enCamaraLenta) j.camaraLenta = Math.max(0, j.camaraLenta - pasoReal);
  if (j.animVehiculo > 0) j.animVehiculo = Math.max(0, j.animVehiculo - pasoReal);
  if (j.animGravedad > 0) j.animGravedad = Math.max(0, j.animGravedad - pasoReal);
  const paso = enCamaraLenta ? pasoReal * 0.22 : pasoReal;
  const toque = propulsando && !j.propulsando;
  j.tiempo += paso;
  j.propulsando = propulsando;

  if (j.invulnerable > 0) j.invulnerable = Math.max(0, j.invulnerable - paso);
  if (j.iman > 0) j.iman = Math.max(0, j.iman - paso);
  if (j.teleDestello > 0) j.teleDestello = Math.max(0, j.teleDestello - paso);

  // Velocidad horizontal progresiva más gradual para dar buen tiempo de reacción
  j.velocidad = Math.min(VEL_MAXIMA, VEL_INICIAL + j.x * ACELERACION_X);
  j.x += j.velocidad * paso;

  actualizarFisicaVertical(j, paso, propulsando, toque);

  const niv = nivelDe(puntos(j));

  // Generación de olas (rayos + scoops) o combos dinámicos, pausada mientras hay láseres fijos activos
  if (j.laseres.length === 0 && j.x + ANCHO_VISTA >= j.proximaOla) {
    const baseX = j.proximaOla + 2;
    if (niv >= NIVEL_COMBOS && j.x - j.ultimoCombo > 55 && azar() < probCombo(niv)) {
      const fin = generarCombo(j, undefined, azar);
      j.ultimoCombo = fin;
      j.proximaOla = fin + 7;
    } else {
      generarRayo(j, baseX, azar, niv);
      if (azar() < 0.72) generarScoops(j, baseX + 4.5, azar);
      const separacion = Math.max(8.5, 12.5 - niv * 0.35);
      j.proximaOla = baseX + separacion + azar() * 3.5;
    }
  }

  // Generación de cápsulas (4 vehículos + imán + escudo)
  if (j.x + ANCHO_VISTA >= j.proximaCapsula) {
    const rCap = azar();
    const tipo: TipoCapsula = rCap < 0.68
      ? VEHICULOS[Math.floor(azar() * VEHICULOS.length)]!
      : rCap < 0.84
        ? "iman"
        : "escudo";
    const cy = 1.5 + azar() * (ALTO_PASILLO - 3.0);
    j.capsulas.push({ x: j.x + ANCHO_VISTA + 1, y: cy, tipo, recogida: false });
    j.proximaCapsula = j.x + 38 + azar() * 22;
  }

  // Discos voladores, oleadas numerosas y, desde los 1000 puntos, combos en secuencia (arriba↔abajo).
  // Mientras cruzas el túnel de rayos no sale ninguno: esperan a que salgas.
  j.proximoDisco -= paso;
  if (j.proximoDisco <= 0 && j.x < j.sinCohetesHasta) j.proximoDisco = 0.5;
  if (j.proximoDisco <= 0) {
    const esCombo = niv >= NIVEL_COMBOS && azar() < 0.45;
    if (esCombo) {
      // Secuencia en escalera de extremo a extremo: obliga a cruzar de arriba abajo (o viceversa)
      const cantidad = Math.min(8, 5 + Math.floor(niv / 2));
      const baja = azar() < 0.5;
      for (let i = 0; i < cantidad; i++) {
        const frac = i / Math.max(1, cantidad - 1);
        const yNorm = baja ? 1 - frac : frac;
        const dy = 0.75 + yNorm * (ALTO_PASILLO - 1.5);
        j.discos.push({
          x: j.x + ANCHO_VISTA + 0.8,
          y: dy,
          aviso: 1.05 + i * 0.22,
          velocidad: j.velocidad + 8.5 + niv * 0.5,
        });
      }
      j.proximoDisco = Math.max(4.5, 7.2 - niv * 0.25);
    } else {
      const esOleada = niv >= 2 || j.x > 110;
      const tope = niv >= 3 ? 8 : 5;
      const cantidad = esOleada ? Math.min(tope, 2 + Math.floor(azar() * (niv + 2))) : 1;
      const alturaLibre = 1.1 + azar() * (ALTO_PASILLO - 2.2);
      for (let i = 0; i < cantidad; i++) {
        let dy = 0.7 + azar() * (ALTO_PASILLO - 1.4);
        if (Math.abs(dy - alturaLibre) < 1.1) {
          dy = alturaLibre > ALTO_PASILLO / 2 ? 0.8 : ALTO_PASILLO - 0.8;
        }
        j.discos.push({
          x: j.x + ANCHO_VISTA + 0.8,
          y: dy,
          aviso: Math.max(1.0, 1.5 - niv * 0.06) + i * 0.14,
          velocidad: j.velocidad + 7.5 + niv * 0.6,
        });
      }
      j.proximoDisco = Math.max(3.6, 6.5 - niv * 0.3) + azar() * 2.5;
    }
  }

  // Batería de láseres fijos en pantalla (dejan al menos una franja segura amplia)
  j.proximoLaser -= paso;
  if (j.proximoLaser <= 0 && j.laseres.length === 0) {
    const franjaSegura = 1.2 + azar() * (ALTO_PASILLO - 2.4);
    const total = Math.min(4, 2 + Math.floor(niv / 2));
    for (let i = 0; i < total; i++) {
      const candY = 0.7 + ((i + 0.5) / total) * (ALTO_PASILLO - 1.4);
      if (Math.abs(candY - franjaSegura) >= 1.45) {
        j.laseres.push({ y: candY, carga: 1.4, activo: 1.2 });
      }
    }
    // Empuja los rayos normales un poco adelante para no encimarlos con los láseres fijos
    j.proximaOla = Math.max(j.proximaOla, j.x + ANCHO_VISTA + 8);
    j.proximoLaser = Math.max(12, 20 - niv * 1.1) + azar() * 5;
  }

  const py = j.y + RADIO_JUGADOR;

  // Actualizar rayos (rotación si aplica) y colisión
  for (const r of j.rayos) {
    if (r.velGiro !== 0) {
      const cx = (r.x1 + r.x2) / 2;
      const cy = (r.y1 + r.y2) / 2;
      const medio = Math.hypot(r.x2 - r.x1, r.y2 - r.y1) / 2;
      r.angulo += r.velGiro * paso;
      r.x1 = cx - Math.cos(r.angulo) * medio;
      r.y1 = cy - Math.sin(r.angulo) * medio;
      r.x2 = cx + Math.cos(r.angulo) * medio;
      r.y2 = cy + Math.sin(r.angulo) * medio;
    }
    const dist = distanciaPuntoSegmento(j.x, py, r.x1, r.y1, r.x2, r.y2);
    if (dist < RADIO_JUGADOR + 0.14) recibirGolpe(j);
  }

  // Actualizar discos voladores
  for (const d of j.discos) {
    if (d.aviso > 0) {
      d.aviso = Math.max(0, d.aviso - paso);
      d.x = j.x + ANCHO_VISTA - 0.5;
      d.y += clamp(py - d.y, -1.6 * paso, 1.6 * paso);
    } else {
      d.x -= (d.velocidad - j.velocidad) * paso;
      if (Math.hypot(j.x - d.x, py - d.y) < RADIO_JUGADOR + 0.32) recibirGolpe(j);
    }
  }

  // Scoops (con atracción si el imán está activo)
  for (const s of j.scoops) {
    if (s.recogido) continue;
    if (j.iman > 0) {
      const distIman = Math.hypot(j.x - s.x, py - s.y);
      if (distIman < 5.0 && distIman > 0.01) {
        const velIman = 13 * paso;
        s.x += ((j.x - s.x) / distIman) * velIman;
        s.y += ((py - s.y) / distIman) * velIman;
      }
    }
    if (Math.hypot(j.x - s.x, py - s.y) < RADIO_JUGADOR + 0.34) {
      s.recogido = true;
      j.scoopsTomados++;
    }
  }

  // Cápsulas de vehículo / imán / escudo
  for (const c of j.capsulas) {
    if (c.recogida) continue;
    if (Math.hypot(j.x - c.x, py - c.y) < RADIO_JUGADOR + 0.44) {
      c.recogida = true;
      if (c.tipo === "iman") {
        j.iman = DURACION_IMAN;
      } else if (c.tipo === "escudo") {
        j.escudo = true;
      } else {
        j.vehiculo = c.tipo;
        if (!j.vehiculosTomados.includes(c.tipo)) j.vehiculosTomados.push(c.tipo);
        j.gravedadInvertida = false;
        j.animVehiculo = DURACION_ANIM_VEHICULO;
        j.camaraLenta = DURACION_CAMARA_LENTA;
      }
    }
  }

  // Actualizar láseres fijos y móviles en pantalla
  for (const l of j.laseres) {
    if (l.vy) {
      const min = l.yMin ?? 0.6;
      const max = l.yMax ?? ALTO_PASILLO - 0.6;
      l.y += l.vy * paso;
      if (l.y <= min) { l.y = min; l.vy = Math.abs(l.vy); }
      else if (l.y >= max) { l.y = max; l.vy = -Math.abs(l.vy); }
    }
    if (l.carga > 0) {
      l.carga = Math.max(0, l.carga - paso);
    } else if (l.activo > 0) {
      l.activo = Math.max(0, l.activo - paso);
      if (Math.abs(py - l.y) < RADIO_JUGADOR + 0.16) recibirGolpe(j);
    }
  }
  j.laseres = j.laseres.filter((l) => l.carga > 0 || l.activo > 0);

  // Objetos ambientales en el piso (cajas, mancuernas, personitas del gym)
  if (j.x + ANCHO_VISTA >= j.proximoObjetoPiso) {
    const rTipo = azar();
    const tipo: TipoObjetoPiso = rTipo < 0.42 ? "persona" : rTipo < 0.72 ? "caja" : "mancuerna";
    j.objetosPiso.push({
      x: j.x + ANCHO_VISTA + 1,
      y: 0,
      vx: tipo === "persona" ? (azar() < 0.5 ? -0.9 : 0.9) : 0,
      vy: 0,
      rot: 0,
      vRot: 0,
      tipo,
      empujado: false,
    });
    j.proximoObjetoPiso = j.x + ANCHO_VISTA + 4.5 + azar() * 4.5;
  }

  // Física e interacción del chorro líquido / paso del personaje con objetos del piso
  for (const o of j.objetosPiso) {
    const golpeChorro = j.vehiculo === null && j.propulsando && Math.abs(o.x - (j.x - 0.55)) < 1.15;
    const golpeRoce = Math.abs(o.x - j.x) < 0.75 && j.y < 0.75;
    if (!o.empujado && (golpeChorro || golpeRoce)) {
      o.empujado = true;
      o.vy = 5.5 + azar() * 4.5;
      o.vx = (o.x < j.x ? -1 : 1) * (1.8 + azar() * 3.0);
      o.vRot = (azar() < 0.5 ? -1 : 1) * (6 + azar() * 6);
    }
    o.x += o.vx * paso;
    if (o.y > 0 || o.vy > 0) {
      o.y += o.vy * paso;
      o.vy -= GRAVEDAD * 0.75 * paso;
      o.rot += o.vRot * paso;
      if (o.y <= 0) {
        o.y = 0;
        if (Math.abs(o.vy) > 2.5) {
          o.vy = -o.vy * 0.35;
          o.vx *= 0.6;
          o.vRot *= 0.5;
        } else {
          o.vy = 0;
          o.vx = 0;
          o.vRot = 0;
        }
      }
    }
  }

  const limite = j.x - 4;
  j.rayos = j.rayos.filter((r) => Math.max(r.x1, r.x2) > limite);
  j.discos = j.discos.filter((d) => d.aviso > 0 || d.x > limite);
  j.scoops = j.scoops.filter((s) => !s.recogido && s.x > limite);
  j.capsulas = j.capsulas.filter((c) => !c.recogida && c.x > limite);
  j.objetosPiso = j.objetosPiso.filter((o) => o.x > limite);
}

export function revivir(j: JuegoTurboShake): void {
  j.muriendo = false;
  j.muerto = false;
  j.anguloMuerte = 0;
  j.velocidadMuerte = 0;
  j.tiempoMuerte = 0;
  j.invulnerable = INVULNERABLE_REVIVIR;
  j.vy = 0;
  const zonaSegura = j.x + 6;
  j.rayos = j.rayos.filter((r) => Math.min(r.x1, r.x2) > zonaSegura);
  j.discos = j.discos.filter((d) => d.aviso > 0 || d.x > zonaSegura);
  j.laseres = [];
}
