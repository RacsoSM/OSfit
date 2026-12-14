/**
 * Misiones del Arcade (entrenador, 2026-12-08; diseño en
 * `docs/superpowers/specs/2026-12-08-misiones-arcade-design.md`): para que se use más el Arcade y
 * Robos. 3 diarias (medianoche de Mazatlán; eran 2 hasta 2026-12-10) y 3 semanales (el lunes, con las tablas semanales),
 * iguales para todos: se sortean con la fecha como semilla. Premios chicos: "no quiero regalar
 * monedas a lo tonto". Más 2 semanales de entrenamiento, siempre las mismas (entrenador,
 * 2026-12-09): un récord en cualquier ejercicio y 5 horas de entrenamiento en la semana.
 *
 * Aquí las reglas puras: catálogo, sorteo, contadores y avance. Lo decide el servidor.
 */
import { cierreDe } from "./semanaArcade";
import { unoRm } from "./fuerza";

export type IdMision =
  | "cincoJuegos" | "ochoPartidas" | "recordDia" | "unRobo" | "tresDelJuego" | "alcanzaX" | "regaloDia"
  | "todosPoderes" | "todosVehiculos" | "tresDorados"
  | "lider8h" | "veintePartidas" | "dosRobos" | "recordTres" | "cuatroDias"
  | "recordEjercicio" | "horasSemana";

export const DIARIAS: readonly IdMision[] = [
  "cincoJuegos", "ochoPartidas", "recordDia", "unRobo", "tresDelJuego", "alcanzaX", "regaloDia",
  "todosPoderes", "todosVehiculos", "tresDorados",
];
/** Cuántas diarias salen cada día (entrenador, 2026-12-10: una más; eran 2). */
export const CUANTAS_DIARIAS = 3;
/** Desde cuándo entra cada diaria nueva al sorteo: así no cambian las misiones de un día ya empezado. */
const DIARIA_DESDE: Partial<Record<IdMision, string>> = {
  regaloDia: "2026-12-09", todosPoderes: "2026-12-11", todosVehiculos: "2026-12-11", tresDorados: "2026-12-11",
};
/**
 * Las de una sola partida (entrenador, 2026-12-10): todos los poderes en Correle pa, todos los
 * vehículos en Turbo Shake y 3 resortes dorados en Jumper. El juego las cuenta en la partida y
 * las manda al guardarla; cuenta la mejor partida del día.
 */
export const HAZANAS: Readonly<Partial<Record<IdMision, { juego: string; meta: number }>>> = {
  todosPoderes: { juego: "pesaRun", meta: 4 },
  todosVehiculos: { juego: "turboShake", meta: 4 },
  tresDorados: { juego: "boxJump", meta: 3 },
};
/** Las semanales del Arcade: de aquí se sortean 3. */
export const SEMANALES: readonly IdMision[] = ["lider8h", "veintePartidas", "dosRobos", "recordTres", "cuatroDias"];
/** Las de entrenamiento (entrenador, 2026-12-09): salen todas las semanas, además de las 3 del Arcade. */
export const SEMANALES_EJERCICIO: readonly IdMision[] = ["recordEjercicio", "horasSemana"];
/**
 * Minutos de entrenamiento de la semana (entrenador, 2026-12-09; antes eran 5,000 kg, "no es
 * suficiente"): 5 horas, unos 3 días de entrenamiento de hora y media o más.
 */
export const META_MINUTOS_SEMANA = 300;
/**
 * Lo más que cuenta un entrenamiento: si lo deja abierto y se le olvida terminarlo, no le regala
 * la misión de un jalón.
 */
export const MAX_MINUTOS_SESION = 180;

export interface Premio { monedas: number; vidas: number }
const VIDA: Premio = { monedas: 0, vidas: 1 }, UNA: Premio = { monedas: 1, vidas: 0 }, DOS: Premio = { monedas: 2, vidas: 0 };

export const PREMIOS: Readonly<Record<IdMision, Premio>> = {
  cincoJuegos: VIDA, ochoPartidas: UNA, recordDia: UNA, unRobo: UNA, tresDelJuego: UNA, alcanzaX: UNA, regaloDia: UNA,
  todosPoderes: UNA, todosVehiculos: UNA, tresDorados: UNA,
  lider8h: DOS, veintePartidas: VIDA, dosRobos: DOS, recordTres: DOS, cuatroDias: VIDA,
  recordEjercicio: DOS, horasSemana: DOS,
};

/** Los 6 juegos (sus `clave` de `juegoDiscos.ts`). */
export const JUEGOS_MISION: readonly { clave: string; nombre: string; coleccion: string }[] = [
  { clave: "torreDiscos", nombre: "Torre de discos", coleccion: "juegoDiscos" },
  { clave: "kettlebellBird", nombre: "Fit Bird", coleccion: "juegoKettlebell" },
  { clave: "boxJump", nombre: "Jumper", coleccion: "juegoBoxJump" },
  { clave: "pesaRun", nombre: "Correle pa", coleccion: "juegoPesaRun" },
  { clave: "turboShake", nombre: "Turbo Shake", coleccion: "juegoTurboShake" },
  { clave: "hitIt", nombre: "Hit It", coleccion: "juegoHitIt" },
];

/** Un número de 32 bits a partir del texto (FNV-1a), para sembrar el azar. */
function hash(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** Azar repetible (mulberry32). */
function azarCon(semilla: string): () => number {
  let a = hash(semilla);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `n` elementos al azar de la lista, sin repetir; los mismos con la misma semilla. */
export function sortear<T>(lista: readonly T[], n: number, semilla: string): T[] {
  const azar = azarCon(semilla), copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
  }
  return copia.slice(0, n);
}

export const misionesDelDia = (hoy: string): IdMision[] =>
  sortear(DIARIAS.filter((id) => !DIARIA_DESDE[id] || hoy >= DIARIA_DESDE[id]!), CUANTAS_DIARIAS, `dia:${hoy}`);
export const misionesDeLaSemana = (lunes: string): IdMision[] => [...sortear(SEMANALES, 3, `semana:${lunes}`), ...SEMANALES_EJERCICIO];
export const juegoDelDia = (hoy: string): { clave: string; nombre: string; coleccion: string } => sortear(JUEGOS_MISION, 1, `juego:${hoy}`)[0]!;

/** El promedio de los récords hecho número limpio: a 5 (<100), a 10 (<1000), a 50; mínimo 1. */
export function redondearUmbral(promedio: number): number {
  if (!Number.isFinite(promedio) || promedio <= 0) return 1;
  const paso = promedio < 100 ? 5 : promedio < 1000 ? 10 : 50;
  return Math.max(1, Math.round(promedio / paso) * paso);
}

/** Lo que lleva cada quien, en `misionesArcade/{clienteId}`. Lo del día y lo de la semana se reinician solos. */
export interface Contadores {
  dia: string; partidasDia: number; juegosDia: string[]; partidasPorJuegoDia: Record<string, number>;
  mejorDiaPorJuego: Record<string, number>; recordDia: number; robosDia: number;
  /** Veces que alguien le regaló monedas hoy (entrenador, 2026-12-08). */
  regalosDia: number;
  /** Lo mejor de hoy en una sola partida, por misión de `HAZANAS` (poderes, vehículos, dorados). */
  hazanasDia: Record<string, number>;
  semana: string; partidasSemana: number; juegosRecordSemana: string[]; diasSemana: string[];
  robosExitososSemana: number; lider8h: boolean;
  /** `"{fecha o lunes}:{id}"` de las ya reclamadas. */
  reclamadas: string[];
}

const delDia = (hoy: string) => ({ dia: hoy, partidasDia: 0, juegosDia: [], partidasPorJuegoDia: {}, mejorDiaPorJuego: {}, recordDia: 0, robosDia: 0, regalosDia: 0, hazanasDia: {} });
const deLaSemana = (lunes: string) => ({ semana: lunes, partidasSemana: 0, juegosRecordSemana: [], diasSemana: [], robosExitososSemana: 0, lider8h: false });

export function contadoresVacios(hoy: string, lunes: string): Contadores {
  return { ...delDia(hoy), ...deLaSemana(lunes), reclamadas: [] };
}

/** Pone en cero lo del día o de la semana si ya cambiaron; las reclamadas viejas se van. */
export function alDia(c: Contadores, hoy: string, lunes: string): Contadores {
  const r: Contadores = { ...c, ...(c.dia !== hoy ? delDia(hoy) : {}), ...(c.semana !== lunes ? deLaSemana(lunes) : {}) };
  r.reclamadas = c.reclamadas.filter((x) => x.startsWith(`${hoy}:`) || x.startsWith(`${lunes}:`));
  return r;
}

/**
 * Lo del gym en la semana, sacado de sus entrenamientos guardados (`ejercicioDeLaSemana`): no se
 * cuenta aparte, así que si corrige o borra uno, cambia solo. Sin él (tras una partida), en cero.
 */
export interface EjercicioSemana { minutos: number; records: number }

export interface Extra { juego: string; umbral: number; liderAhora8h: boolean; ejercicio?: EjercicioSemana }

/** Un entrenamiento guardado (`clientes/{cid}/sesiones`), lo que hace falta de él. */
export interface SesionMision {
  fecha: string;
  /** Cuándo lo terminó (ms); también ordena dos del mismo día. 0 si no se sabe. */
  creada: number;
  /** Cuándo lo empezó (ms); 0 si no se sabe (entonces no suma minutos). */
  iniciada: number;
  ejercicios: readonly { ejercicioId: string; series: readonly { reps: number; peso: number | null; calentamiento?: boolean; caidas?: readonly { reps: number; peso: number | null }[] }[] }[];
}

/**
 * Minutos entrenados en la semana: de "Iniciar" a "Terminar" de cada entrenamiento, como la
 * duración que va a la asistencia (`minutosDelDia`), con tope de `MAX_MINUTOS_SESION` cada uno.
 * Récords de la semana: récord, con la regla de la pastilla "Récord" del resumen
 * (`web/src/resumen.ts`): en uno con peso, su mejor serie (1RM de Epley) supera la mejor de sus
 * entrenamientos anteriores; en uno corporal, más reps. La primera vez que hace un ejercicio no
 * es récord (no hay con qué compararlo). Cardio y de tiempo no cuentan.
 */
export function ejercicioDeLaSemana(sesiones: readonly SesionMision[], tipos: ReadonlyMap<string, string>, lunes: string, hoy: string): EjercicioSemana {
  const orden = [...sesiones].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creada - b.creada);
  const mejor = new Map<string, number>();
  let minutos = 0, records = 0;
  for (const s of orden) {
    const semana = s.fecha >= lunes && s.fecha <= hoy;
    if (semana && s.iniciada > 0 && s.creada >= s.iniciada) minutos += Math.min(MAX_MINUTOS_SESION, Math.round((s.creada - s.iniciada) / 60_000));
    const enEsta = new Map<string, number>();
    for (const e of s.ejercicios) {
      const tipo = tipos.get(e.ejercicioId);
      if (tipo !== "peso" && tipo !== "corporal") continue;
      for (const serie of e.series) {
        if (serie.calentamiento) continue;
        const valor = tipo === "corporal" ? serie.reps : (serie.peso ?? 0) > 0 ? unoRm(serie.peso as number, serie.reps) : 0;
        if (valor > (enEsta.get(e.ejercicioId) ?? 0)) enEsta.set(e.ejercicioId, valor);
      }
    }
    for (const [id, valor] of enEsta) {
      const antes = mejor.get(id);
      if (semana && antes !== undefined && valor > antes + 0.01) records += 1;
      if (antes === undefined || valor > antes) mejor.set(id, valor);
    }
  }
  return { minutos, records };
}

const sinRepetir = (lista: readonly string[], x: string): string[] => (lista.includes(x) ? [...lista] : [...lista, x]);

/**
 * Lo que la partida logró para las misiones de `HAZANAS`, de lo que manda el juego: los poderes
 * distintos (Correle pa), los vehículos distintos (Turbo Shake) o los resortes dorados (Jumper).
 */
export function hazanasDePartida(juego: string, p: { poderes?: number; vehiculos?: number; dorados?: number }): Record<string, number> {
  const cuenta: Record<string, number | undefined> = { pesaRun: p.poderes, turboShake: p.vehiculos, boxJump: p.dorados };
  const r: Record<string, number> = {};
  for (const [id, h] of Object.entries(HAZANAS)) {
    const n = cuenta[juego];
    if (h && h.juego === juego && n && n > 0) r[id] = n;
  }
  return r;
}

/** Una partida guardada (de cualquiera de los 5 juegos), en el día y la semana en que se guarda. */
export function contarPartida(c: Contadores, p: { juego: string; puntos: number; record: boolean; hoy: string; lunes: string; hazanas?: Record<string, number> }): Contadores {
  const d = alDia(c, p.hoy, p.lunes);
  const hazanasDia = { ...d.hazanasDia };
  for (const [id, n] of Object.entries(p.hazanas ?? {})) hazanasDia[id] = Math.max(hazanasDia[id] ?? 0, n);
  return {
    ...d,
    hazanasDia,
    partidasDia: d.partidasDia + 1,
    juegosDia: sinRepetir(d.juegosDia, p.juego),
    partidasPorJuegoDia: { ...d.partidasPorJuegoDia, [p.juego]: (d.partidasPorJuegoDia[p.juego] ?? 0) + 1 },
    mejorDiaPorJuego: { ...d.mejorDiaPorJuego, [p.juego]: Math.max(d.mejorDiaPorJuego[p.juego] ?? 0, p.puntos) },
    recordDia: d.recordDia + (p.record ? 1 : 0),
    partidasSemana: d.partidasSemana + 1,
    juegosRecordSemana: p.record ? sinRepetir(d.juegosRecordSemana, p.juego) : d.juegosRecordSemana,
    diasSemana: sinRepetir(d.diasSemana, p.hoy),
  };
}

/** Un intento de robo: todos cuentan hoy; los exitosos, en la semana. */
export function contarRobo(c: Contadores, r: { exito: boolean; hoy: string; lunes: string }): Contadores {
  const d = alDia(c, r.hoy, r.lunes);
  return { ...d, robosDia: d.robosDia + 1, robosExitososSemana: d.robosExitososSemana + (r.exito ? 1 : 0) };
}

/** El motivo por el que no se puede reclamar, o null si se puede. Una por día (o por semana). */
export function puedeReclamar(id: IdMision, c: Contadores, vigentes: readonly IdMision[], cumplida: boolean): string | null {
  if (!vigentes.includes(id)) return "no_vigente";
  if (!cumplida) return "no_cumplida";
  if (c.reclamadas.includes(claveMision(id, c))) return "ya_reclamada";
  return null;
}

/** Cuándo se renuevan: medianoche de Mazatlán del día siguiente y del lunes que sigue (ISO). */
export function renovaciones(hoy: string, lunes: string): { dia: string; semana: string } {
  const [a, m, d] = hoy.split("-").map(Number) as [number, number, number];
  const manana = new Date(Date.UTC(a, m - 1, d + 1, 7)).toISOString();
  return { dia: manana, semana: cierreDe(lunes) };
}

/** 8 horas seguidas de 1er lugar semanal (entrenador, 2026-12-08). */
export const MS_LIDER = 8 * 3_600_000;

/** Quién va primero en la tabla semanal de un juego y desde cuándo (`lideresArcade/{juego}_{lunes}`). */
export interface Lider { lider: string; puntos: number; desde: string }

/**
 * El líder tras una partida. Cambia solo si lo **superan** (más puntos; un empate no). Si el que
 * pierde el lugar ya llevaba 8 h, `cumplioAnterior` es su id. Si el líder mejora su propio puntaje,
 * sigue contando desde que llegó.
 */
export function siguienteLider(previo: Lider | null, mejor: { clienteId: string; puntos: number } | null, ahora: string): { lider: Lider | null; cumplioAnterior: string | null } {
  if (!mejor || mejor.puntos <= 0) return { lider: previo, cumplioAnterior: null };
  if (!previo) return { lider: { lider: mejor.clienteId, puntos: mejor.puntos, desde: ahora }, cumplioAnterior: null };
  if (mejor.clienteId === previo.lider) return { lider: { ...previo, puntos: Math.max(previo.puntos, mejor.puntos) }, cumplioAnterior: null };
  if (mejor.puntos <= previo.puntos) return { lider: previo, cumplioAnterior: null };
  const duro = Date.parse(ahora) - Date.parse(previo.desde) >= MS_LIDER;
  return { lider: { lider: mejor.clienteId, puntos: mejor.puntos, desde: ahora }, cumplioAnterior: duro ? previo.lider : null };
}

/** Si alguien sigue de líder y ya lleva 8 h (sirve aunque nadie más juegue: se revisa al leer). */
export function lleva8h(l: Lider | null, clienteId: string, ahora: number): boolean {
  return !!l && l.lider === clienteId && ahora - Date.parse(l.desde) >= MS_LIDER;
}

/**
 * Cuándo se cumplen las 8 h de 1er lugar de alguien (ISO): del juego en que más tiempo lleva de
 * líder esta semana. Null si no va primero en ninguno (entrenador, 2026-12-08: "un contador de
 * cuánto tiempo te falta").
 */
export function completaLider(lideres: readonly (Lider | null)[], clienteId: string, _ahora: number): string | null {
  const desde = lideres.filter((l): l is Lider => !!l && l.lider === clienteId).map((l) => Date.parse(l.desde));
  return desde.length ? new Date(Math.min(...desde) + MS_LIDER).toISOString() : null;
}

/** Alguien le regaló monedas (respondió su pedido con al menos 1). */
export function contarRegalo(c: Contadores, r: { hoy: string; lunes: string }): Contadores {
  const d = alDia(c, r.hoy, r.lunes);
  return { ...d, regalosDia: d.regalosDia + 1 };
}

/** La clave de una misión en `reclamadas`: su día o su lunes. */
export const claveMision = (id: IdMision, c: Pick<Contadores, "dia" | "semana">): string => `${DIARIAS.includes(id) ? c.dia : c.semana}:${id}`;

export interface Avance { id: IdMision; texto: string; avance: number; meta: number; cumplida: boolean }

/**
 * Lo que se avisa tras una partida o un robo: las misiones vigentes que subieron y que no estaban
 * cumplidas ni reclamadas. `antes` ya va puesto al día.
 */
export function avancesEntre(antes: Contadores, despues: Contadores, ids: readonly IdMision[], extra: Extra & { juegoNombre: string }): Avance[] {
  const r: Avance[] = [];
  for (const id of ids) {
    if (despues.reclamadas.includes(claveMision(id, despues))) continue;
    const a = avanceDe(id, antes, extra), b = avanceDe(id, despues, extra);
    if (b.avance <= a.avance || a.avance >= a.meta) continue;
    r.push({ id, texto: textoDe(id, extra), avance: b.avance, meta: b.meta, cumplida: b.avance >= b.meta });
  }
  return r;
}

/** Cuánto lleva de la misión y cuánto pide (el avance no pasa de la meta). */
export function avanceDe(id: IdMision, c: Contadores, extra: Extra): { avance: number; meta: number } {
  const v = (avance: number, meta: number) => ({ avance: Math.min(meta, Math.max(0, avance)), meta });
  switch (id) {
    case "cincoJuegos": return v(c.juegosDia.length, 5);
    case "ochoPartidas": return v(c.partidasDia, 8);
    case "recordDia": return v(c.recordDia, 1);
    case "unRobo": return v(c.robosDia, 1);
    case "tresDelJuego": return v(c.partidasPorJuegoDia[extra.juego] ?? 0, 3);
    case "alcanzaX": return v((c.mejorDiaPorJuego[extra.juego] ?? 0) >= extra.umbral ? 1 : 0, 1);
    case "regaloDia": return v(c.regalosDia, 1);
    case "todosPoderes": case "todosVehiculos": case "tresDorados": return v(c.hazanasDia[id] ?? 0, HAZANAS[id]!.meta);
    case "lider8h": return v(c.lider8h || extra.liderAhora8h ? 1 : 0, 1);
    case "veintePartidas": return v(c.partidasSemana, 20);
    case "dosRobos": return v(c.robosExitososSemana, 2);
    case "recordTres": return v(c.juegosRecordSemana.length, 3);
    case "cuatroDias": return v(c.diasSemana.length, 4);
    case "recordEjercicio": return v(extra.ejercicio?.records ?? 0, 1);
    case "horasSemana": return v(extra.ejercicio?.minutos ?? 0, META_MINUTOS_SEMANA);
  }
}

/** Lo que la app necesita para avisar a mitad de la partida (entrenador, 2026-12-08). */
export interface Detalle { juego?: string; umbral?: number; juegos?: string[] }

export function detalleDe(id: IdMision, c: Contadores, extra: Extra): Detalle {
  switch (id) {
    case "alcanzaX": return { juego: extra.juego, umbral: extra.umbral };
    case "tresDelJuego": return { juego: extra.juego };
    case "cincoJuegos": return { juegos: [...c.juegosDia] };
    case "recordTres": return { juegos: [...c.juegosRecordSemana] };
    case "cuatroDias": return { juegos: [...c.diasSemana] };
    case "todosPoderes": case "todosVehiculos": case "tresDorados": return { juego: HAZANAS[id]!.juego };
    default: return {};
  }
}

export function textoDe(id: IdMision, extra: { juegoNombre: string; umbral: number }): string {
  switch (id) {
    case "cincoJuegos": return "Juega los 5 juegos al menos una vez";
    case "ochoPartidas": return "Juega 8 partidas en cualquier juego";
    case "recordDia": return "Supera tu récord en algún juego";
    case "unRobo": return "Intenta un robo";
    case "tresDelJuego": return `Juega 3 partidas de ${extra.juegoNombre}`;
    case "alcanzaX": return `Alcanza ${extra.umbral} puntos en ${extra.juegoNombre}`;
    case "regaloDia": return "Consigue que alguien te regale mínimo una moneda";
    case "todosPoderes": return "Agarra los 4 poderes en una sola partida de Correle pa";
    case "todosVehiculos": return "Súbete a los 4 vehículos en una sola partida de Turbo Shake";
    case "tresDorados": return "Rebota en 3 resortes dorados en una sola partida de Jumper";
    case "lider8h": return "Mantén el 1er lugar semanal en cualquier juego al menos 8 horas seguidas";
    case "veintePartidas": return "Juega 20 partidas en cualquier juego";
    case "dosRobos": return "Logra 2 robos exitosos";
    case "recordTres": return "Supera tu récord en 3 juegos distintos";
    case "cuatroDias": return "Juega el Arcade 4 días distintos de la semana";
    case "recordEjercicio": return "Haz un nuevo récord en cualquier ejercicio en tu entrenamiento";
    case "horasSemana": return "Acumula 5 horas de entrenamiento esta semana";
  }
}
