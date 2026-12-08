import { FieldPath, FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";
import { EDIFICIOS, ES_EDIFICIO, motivoPosicion, type Edificio } from "./mapaEspacio";

/**
 * La tienda de Mi espacio (entrenador, 2026-11-29; backlog 2, punto 29, fase 3): comprar con
 * monedas decoración para la pradera (árboles, fuentes, flores, muebles de afuera, el estilo del
 * pasto y la luz del día), guardarla en un inventario y decidir qué se coloca y dónde.
 *
 * Todo lo decide el servidor: el precio, si alcanza el saldo y que solo se coloque lo que se
 * tiene. Las colecciones `monedas/` y `espacios/` solo las escriben estas funciones.
 *
 * Mientras se prueba, solo la usa quien tiene `pruebasEspacio` en su perfil. Los precios son de
 * prueba (al azar); `monedas/{id}.infinitas` deja comprar sin gastar (la cuenta de Said).
 *
 * INACTIVO (entrenador, 2026-12-08): Mi espacio es una idea en pausa que probablemente no se
 * publique. Estas funciones se quedan desplegadas pero cerradas a quien no tenga `pruebasEspacio`;
 * ver `docs/backlog-2.md`, punto 29.
 */

export type TipoObjeto = "objeto" | "suelo" | "ambiente" | "mascota";

/**
 * El catálogo: precio y tipo de cada cosa (y `segundos`: lo que tarda en construirse la primera
 * vez que se coloca, para fuentes y muebles). Los nombres y dibujos están en la web.
 */
/** `paquete`: se compra de a varios (las baldosas). */
export const CATALOGO: Readonly<Record<string, { precio: number; tipo: TipoObjeto; segundos?: number; paquete?: boolean }>> = {
  // Árboles
  pino: { precio: 18, tipo: "objeto" }, roble: { precio: 22, tipo: "objeto" }, cerezo: { precio: 40, tipo: "objeto" },
  palmera: { precio: 35, tipo: "objeto" }, abedul: { precio: 20, tipo: "objeto" }, naranjo: { precio: 28, tipo: "objeto" },
  // Fuentes y agua
  fuentePiedra: { precio: 60, tipo: "objeto", segundos: 90 }, fuenteModerna: { precio: 85, tipo: "objeto", segundos: 120 }, estanque: { precio: 70, tipo: "objeto", segundos: 90 },
  // Flores y plantas
  macizoFlores: { precio: 9, tipo: "objeto" }, arbusto: { precio: 7, tipo: "objeto" }, girasoles: { precio: 12, tipo: "objeto" },
  rosal: { precio: 14, tipo: "objeto" }, maceta: { precio: 6, tipo: "objeto" },
  // Para afuera
  banca: { precio: 25, tipo: "objeto", segundos: 45 }, farol: { precio: 16, tipo: "objeto", segundos: 30 }, roca: { precio: 5, tipo: "objeto" },
  cerca: { precio: 4, tipo: "objeto", segundos: 15 }, buzon: { precio: 11, tipo: "objeto", segundos: 20 }, estatuaKettlebell: { precio: 120, tipo: "objeto", segundos: 180 },
  letreroOsfit: { precio: 45, tipo: "objeto", segundos: 60 },
  // Baldosas de piedra para hacer senderos propios (entrenador, 2026-12-01): baratas y de a varias.
  baldosa: { precio: 1, tipo: "objeto", paquete: true },
  // El pasto (uno a la vez)
  pastoPrimavera: { precio: 30, tipo: "suelo" }, pastoOtono: { precio: 30, tipo: "suelo" }, pastoTropical: { precio: 35, tipo: "suelo" },
  pastoNieve: { precio: 50, tipo: "suelo" }, pastoEstadio: { precio: 40, tipo: "suelo" },
  // La luz del día (una a la vez)
  amanecer: { precio: 25, tipo: "ambiente" }, atardecer: { precio: 25, tipo: "ambiente" }, noche: { precio: 30, tipo: "ambiente" },
  aurora: { precio: 75, tipo: "ambiente" },
  // Mascotas (entrenador, 2026-11-29): una de cada una; andan contigo donde estés.
  gato: { precio: 50, tipo: "mascota" }, perro: { precio: 50, tipo: "mascota" }, perico: { precio: 40, tipo: "mascota" },
  tigre: { precio: 150, tipo: "mascota" },
};

/**
 * Lo que ya trae la pradera y cuesta quitar (entrenador, 2026-11-29: "que quitar cada árbol
 * cueste una moneda [...] vegetación tipo pastos altos e incómodos [...] para limpiarlos
 * necesites monedas"): los árboles de siempre (`ARBOLES` en web/src/ui/pradera.ts) y los
 * matorrales de maleza del principio (`MALEZA` en web/src/ui/espacioMaleza.ts). Aquí solo
 * cuántos hay y lo que cuesta; dónde están, en la web.
 */
export const NUM_ARBOLES = 120;
export const NUM_MALEZA = 142;
export const PRECIO_QUITAR_ARBOL = 1;
export const PRECIO_LIMPIAR_MALEZA = 2;
/** Los 4 lugares secundarios y las 4 restauraciones de la aldea que se abren con monedas. */
export const PRECIOS_LUGARES: Readonly<Record<string, number>> = {
  // Al principio solo está la casa: el gimnasio se compra, barato pero no gratis (entrenador, 2026-12-01).
  gimnasio: 40,
  mansion: 250,
  zoologico: 200,
  muelle: 150,
  spa: 180,
  casaArreglada: 70,
  plaza: 80,
  puentes: 60,
  // (Ya no hay "Faroles y Flores": los faroles y bancas se compran sueltos; entrenador, 2026-12-01.)
};
/**
 * Las mejoras de los 4 lugares secundarios (entrenador, 2026-12-01: "que no sean entrables, que
 * sean visualmente bonitos desde el mapa y que podamos comprar cosas para hacerlos más bonitos").
 * Se compran sueltas, en el orden que se quiera, salvo las que cuelgan de otra (`requiere`). Los
 * nombres y dibujos están en la web (`lugaresMejoras.ts`, `lugaresDibujo.ts`).
 */
export const MEJORAS_LUGARES: Readonly<Record<string, Readonly<Record<string, { precio: number; requiere?: string }>>>> = {
  mansion: { avenida: { precio: 50 }, fuente: { precio: 70 }, rosas: { precio: 50 }, laberinto: { precio: 60 }, estanque: { precio: 70 }, topiarios: { precio: 40 } },
  zoologico: { sabana: { precio: 60 }, selva: { precio: 60 }, artico: { precio: 70 }, flamencos: { precio: 60 }, plaza: { precio: 50 }, arco: { precio: 40 } },
  muelle: { pasarela: { precio: 40 }, luces: { precio: 50, requiere: "pasarela" }, velero: { precio: 80 }, kayaks: { precio: 30 }, playa: { precio: 70 }, columpio: { precio: 40 } },
  spa: { poza: { precio: 60 }, terrazas: { precio: 70, requiere: "poza" }, deck: { precio: 40 }, pergola: { precio: 50, requiere: "deck" }, jardin: { precio: 50 }, cerezos: { precio: 40 } },
};

/**
 * Si se puede comprar esa mejora: el lugar abierto, que exista, que no se tenga y que esté lo que
 * requiere. Devuelve el motivo si no.
 */
export function mejoraPermitida(lugar: string, mejora: string, lugares: readonly string[], tiene: Readonly<Record<string, readonly string[]>>): string | null {
  const m = MEJORAS_LUGARES[lugar]?.[mejora];
  if (!m) return "mejora_desconocida";
  if (!lugares.includes(lugar)) return "lugar_cerrado";
  if (tiene[lugar]?.includes(mejora)) return "ya_la_tienes";
  if (m.requiere && !tiene[lugar]?.includes(m.requiere)) return "requiere_otra";
  return null;
}

/**
 * Lo que tarda (entrenador, 2026-11-29: "que quitar una maleza tenga que esperar un minuto con un
 * cronómetro [...] igual para la construcción de fuentes y muebles"): se cobra al empezar y queda
 * hecho cuando pasa el tiempo (lo calcula `estadoDe` con la hora).
 */
export const SEGUNDOS_MALEZA = 60;
export const SEGUNDOS_ARBOL = 30;

/**
 * Monedas sueltas (entrenador, 2026-12-01: "que al eliminar alguna maleza o árbol exista una
 * probabilidad de que suelten una o dos monedas, y que queden girando en el mapa hasta que el
 * usuario las seleccione"). La suerte se echa aquí, al empezar a limpiar, y la moneda aparece
 * cuando termina el cronómetro. Recogerla (`recogerMonedas`) la suma al saldo una sola vez.
 * Probabilidades (entrenador, 2026-12-01): 10% una moneda, 10% dos y 80% nada. En promedio sueltan
 * 0.3 monedas, menos de lo que cuesta limpiar, para que limpiar no sea una forma de ganar monedas.
 */
export const PROBABILIDAD_UNA = 0.1;
export const PROBABILIDAD_DOS = 0.1;

/** Cuántas monedas suelta una limpieza: 0, 1 o 2, con `azar` entre 0 y 1. */
export function monedasQueSuelta(azar: () => number = Math.random): number {
  const x = azar();
  if (x < PROBABILIDAD_UNA) return 1;
  if (x < PROBABILIDAD_UNA + PROBABILIDAD_DOS) return 2;
  return 0;
}

/** Una moneda (o dos) en el lugar de un árbol o una maleza; se ve desde que termina la limpieza. */
export interface Suelta { tipo: "arbol" | "maleza"; n: number; cantidad: number; termina: number }

/** Hasta dónde se puede colocar algo en la pradera (en cuadros) y cuántas cosas como máximo. */
export const LIMITES = { min: -22, max: 32, colocados: 400 } as const;
/** Cuántas de un paquete se pueden comprar de una vez. */
export const MAX_PAQUETE = 50;
/**
 * Los regalos al limpiar (entrenador, 2026-12-01): 5% de probabilidad, y solo objetos de la
 * pradera que cuesten menos de 50 monedas.
 */
export const PROBABILIDAD_REGALO = 0.05;
export const PRECIO_MAX_REGALO = 50;
export const REGALOS_LIMPIEZA: readonly string[] = Object.entries(CATALOGO)
  .filter(([, o]) => o.tipo === "objeto" && o.precio < PRECIO_MAX_REGALO).map(([id]) => id);

/** El regalo de una limpieza, o undefined (casi siempre). */
export function regaloQueSuelta(azar: () => number = Math.random): string | undefined {
  if (azar() >= PROBABILIDAD_REGALO) return undefined;
  return REGALOS_LIMPIEZA[Math.min(REGALOS_LIMPIEZA.length - 1, Math.floor(azar() * REGALOS_LIMPIEZA.length))];
}

export interface Colocado { item: string; i: number; j: number }
/** Una construcción en curso (de un objeto que se colocó por primera vez) y cuándo termina (ms). */
export interface Obra { item: string; termina: number }
/** Un árbol que se está quitando o una maleza que se está limpiando, y cuándo termina (ms). */
export interface Espera { tipo: "arbol" | "maleza"; n: number; termina: number }
export interface EstadoEspacio {
  saldo: number;
  infinitas: boolean;
  inventario: Record<string, number>;
  colocados: Colocado[];
  suelo: string | null;
  ambiente: string | null;
  /** Las mascotas que andan contigo (de las que tienes). */
  mascotas: string[];
  precios: Record<string, number>;
  /** Los árboles de siempre que ya quitó y los matorrales de maleza que ya limpió (por número). */
  quitados: number[];
  limpios: number[];
  precioArbol: number;
  precioMaleza: number;
  /** Los lugares secundarios desbloqueados (`mansion`, `zoologico`, `muelle`, `spa`) y sus precios. */
  lugares: string[];
  preciosLugares: Record<string, number>;
  /** Lo que sigue en curso: construcciones y limpiezas. */
  obras: Obra[];
  esperas: Espera[];
  /** El nombre de cada mascota (se pone al adoptarla y no cambia). */
  nombres: Record<string, string>;
  /** Las mejoras compradas de cada lugar secundario, y sus precios. */
  mejoras: Record<string, string[]>;
  preciosMejoras: Record<string, Record<string, number>>;
  /**
   * Dónde está cada edificio que tiene (la casa siempre; los demás, si los compró). Sin posición
   * guardada, en su lugar de inicio.
   */
  posiciones: Partial<Record<Edificio, { i: number; j: number }>>;
  /** Las monedas sueltas que faltan por recoger (las que tienen `termina` futuro aún no se ven). */
  sueltas: Suelta[];
  /** La hora del servidor (ms), para que la web cuente bien los cronómetros. */
  ahora: number;
}

function precios(): Record<string, number> {
  return Object.fromEntries(Object.entries(CATALOGO).map(([id, o]) => [id, o.precio]));
}

/** Un nombre de mascota válido: sin espacios de más ni caracteres raros, de 1 a 14 letras. */
export function limpiarNombre(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const n = x.replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim();
  const largo = [...n].length;
  return largo >= 1 && largo <= 14 ? n : null;
}

function estadoDe(monedas: Record<string, unknown> | undefined, espacio: Record<string, unknown> | undefined, ahora = Date.now()): EstadoEspacio {
  const inv = (espacio?.inventario ?? {}) as Record<string, unknown>;
  const inventario: Record<string, number> = {};
  for (const [id, n] of Object.entries(inv)) if (CATALOGO[id] && typeof n === "number" && n > 0) inventario[id] = Math.floor(n);
  const colocados = Array.isArray(espacio?.colocados) ? (espacio!.colocados as Colocado[]).filter((c) => CATALOGO[c?.item]) : [];
  const texto = (x: unknown) => (typeof x === "string" && CATALOGO[x] ? x : null);
  const numeros = (x: unknown, max: number) => (Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < max))] : []);
  // Las limpiezas: las que ya terminaron cuentan como hechas; las demás siguen en espera.
  const quitados = numeros(espacio?.quitados, NUM_ARBOLES), limpios = numeros(espacio?.limpios, NUM_MALEZA);
  const esperas: Espera[] = [];
  for (const [k, termina] of Object.entries((espacio?.esperas ?? {}) as Record<string, unknown>)) {
    const [tipo, num] = k.split(":"), n = Number(num);
    if ((tipo !== "arbol" && tipo !== "maleza") || !Number.isInteger(n) || n < 0 || n >= (tipo === "arbol" ? NUM_ARBOLES : NUM_MALEZA) || typeof termina !== "number") continue;
    const lista = tipo === "arbol" ? quitados : limpios;
    if (lista.includes(n)) continue;
    if (termina <= ahora) lista.push(n); else esperas.push({ tipo, n, termina });
  }
  const obras = Array.isArray(espacio?.obras) ? (espacio!.obras as Obra[]).filter((o) => CATALOGO[o?.item] && typeof o.termina === "number" && o.termina > ahora) : [];
  const sueltas: Suelta[] = [];
  for (const [k, x] of Object.entries((espacio?.sueltas ?? {}) as Record<string, unknown>)) {
    const s = clave(k), { cantidad, termina } = (x ?? {}) as { cantidad?: unknown; termina?: unknown };
    if (!s || (cantidad !== 1 && cantidad !== 2) || typeof termina !== "number") continue;
    sueltas.push({ ...s, cantidad, termina });
  }
  const mejoras: Record<string, string[]> = {};
  for (const [l, lista] of Object.entries((espacio?.mejoras ?? {}) as Record<string, unknown>)) {
    if (!MEJORAS_LUGARES[l] || !Array.isArray(lista)) continue;
    mejoras[l] = [...new Set(lista.filter((x): x is string => typeof x === "string" && !!MEJORAS_LUGARES[l]![x]))];
  }
  const preciosMejoras = Object.fromEntries(Object.entries(MEJORAS_LUGARES).map(([l, ms]) => [l, Object.fromEntries(Object.entries(ms).map(([id, m]) => [id, m.precio]))]));
  const nombres: Record<string, string> = {};
  for (const [id, n] of Object.entries((espacio?.nombres ?? {}) as Record<string, unknown>)) if (CATALOGO[id]?.tipo === "mascota" && inventario[id] && typeof n === "string") nombres[id] = n;
  return {
    saldo: typeof monedas?.saldo === "number" ? monedas.saldo : 0,
    infinitas: monedas?.infinitas === true,
    inventario, colocados, suelo: texto(espacio?.suelo), ambiente: texto(espacio?.ambiente), precios: precios(),
    mascotas: Array.isArray(espacio?.mascotas) ? [...new Set((espacio!.mascotas as unknown[]).filter((x): x is string => typeof x === "string" && CATALOGO[x]?.tipo === "mascota" && (inventario[x] ?? 0) > 0))] : [],
    quitados, limpios,
    precioArbol: PRECIO_QUITAR_ARBOL, precioMaleza: PRECIO_LIMPIAR_MALEZA,
    lugares: Array.isArray(espacio?.lugares) ? [...new Set((espacio!.lugares as unknown[]).filter((x): x is string => typeof x === "string" && x in PRECIOS_LUGARES))] : [],
    preciosLugares: { ...PRECIOS_LUGARES },
    obras, esperas, nombres, sueltas, mejoras, preciosMejoras, ahora,
    posiciones: posicionesDe(espacio),
  };
}

/** Los edificios que tiene (la casa siempre) y dónde están. */
function posicionesDe(espacio: Record<string, unknown> | undefined): Partial<Record<Edificio, { i: number; j: number }>> {
  const lugares = Array.isArray(espacio?.lugares) ? (espacio!.lugares as unknown[]) : [];
  const guardadas = (espacio?.posiciones ?? {}) as Record<string, { i?: unknown; j?: unknown }>;
  const res: Partial<Record<Edificio, { i: number; j: number }>> = {};
  for (const id of Object.keys(EDIFICIOS) as Edificio[]) {
    if (id !== "casa" && !lugares.includes(id)) continue;
    const g = guardadas[id];
    res[id] = g && typeof g.i === "number" && typeof g.j === "number" ? { i: g.i, j: g.j } : { i: EDIFICIOS[id].inicio[0], j: EDIFICIOS[id].inicio[1] };
  }
  return res;
}

/** La lista de edificios con su posición, para `motivoPosicion`. */
function listaEdificios(pos: Partial<Record<Edificio, { i: number; j: number }>>): { id: Edificio; i: number; j: number }[] {
  return (Object.entries(pos) as [Edificio, { i: number; j: number }][]).map(([id, p]) => ({ id, ...p }));
}

/** Revisa todos los edificios juntos (entre sí y contra lo colocado); el primer motivo, o null. */
export function motivoAcomodo(pos: Partial<Record<Edificio, { i: number; j: number }>>, colocados: readonly { i: number; j: number }[]): string | null {
  const lista = listaEdificios(pos);
  for (const e of lista) {
    const m = motivoPosicion(e.id, e.i, e.j, lista, colocados);
    if (m) return m;
  }
  return null;
}

/** "arbol:5" → { tipo, n }, o null si no es un árbol o una maleza que exista. */
function clave(k: string): { tipo: "arbol" | "maleza"; n: number } | null {
  const [tipo, num] = k.split(":"), n = Number(num);
  if ((tipo !== "arbol" && tipo !== "maleza") || !Number.isInteger(n) || n < 0 || n >= (tipo === "arbol" ? NUM_ARBOLES : NUM_MALEZA)) return null;
  return { tipo, n };
}

/**
 * Revisa un acomodo: que cada cosa colocada exista, sea un objeto, esté dentro de la pradera y
 * no se coloquen más de las que se tienen; que el pasto y la luz sean suyos. Devuelve el acomodo
 * limpio o el motivo del rechazo.
 */
export function acomodoValido(x: unknown, inventario: Readonly<Record<string, number>>): { colocados: Colocado[]; suelo: string | null; ambiente: string | null; mascotas?: string[] } | string {
  if (!x || typeof x !== "object") return "acomodo_invalido";
  const { colocados, suelo, ambiente, mascotas } = x as Record<string, unknown>;
  if (!Array.isArray(colocados) || colocados.length > LIMITES.colocados) return "demasiados";
  const usados: Record<string, number> = {};
  const limpios: Colocado[] = [];
  for (const c of colocados) {
    const { item, i, j } = (c ?? {}) as Record<string, unknown>;
    if (typeof item !== "string" || CATALOGO[item]?.tipo !== "objeto") return "objeto_desconocido";
    if (typeof i !== "number" || typeof j !== "number" || !Number.isFinite(i) || !Number.isFinite(j)) return "posicion_invalida";
    if (i < LIMITES.min || i > LIMITES.max || j < LIMITES.min || j > LIMITES.max) return "fuera_de_la_pradera";
    usados[item] = (usados[item] ?? 0) + 1;
    if (usados[item]! > (inventario[item] ?? 0)) return "no_lo_tienes";
    limpios.push({ item, i: Math.round(i * 4) / 4, j: Math.round(j * 4) / 4 });
  }
  const propio = (v: unknown, tipo: TipoObjeto): string | null | false => {
    if (v === null || v === undefined || v === "") return null;
    return typeof v === "string" && CATALOGO[v]?.tipo === tipo && (inventario[v] ?? 0) > 0 ? v : false;
  };
  const s = propio(suelo, "suelo"), a = propio(ambiente, "ambiente");
  if (s === false || a === false) return "no_lo_tienes";
  // Las mascotas que andan contigo: opcional (si no viene, se quedan como estaban).
  if (mascotas === undefined) return { colocados: limpios, suelo: s, ambiente: a };
  if (!Array.isArray(mascotas) || mascotas.some((m) => typeof m !== "string" || CATALOGO[m]?.tipo !== "mascota")) return "objeto_desconocido";
  if (mascotas.some((m) => (inventario[m as string] ?? 0) <= 0)) return "no_lo_tienes";
  return { colocados: limpios, suelo: s, ambiente: a, mascotas: [...new Set(mascotas as string[])] };
}

/**
 * Las construcciones: cada pieza de un objeto se construye una sola vez, la primera vez que se
 * coloca (si se guarda en el inventario y se vuelve a poner, ya está hecha). `construidos` cuenta
 * cuántas piezas de cada cosa ya se construyeron o se están construyendo.
 */
export function nuevasObras(colocados: readonly Colocado[], antes: readonly Colocado[], construidos0: Readonly<Record<string, number>>, obras0: readonly Obra[], ahora: number): { construidos: Record<string, number>; obras: Obra[] } {
  const cuenta = (l: readonly Colocado[]) => l.reduce<Record<string, number>>((a, c) => ({ ...a, [c.item]: (a[c.item] ?? 0) + 1 }), {});
  const ahoraHay = cuenta(colocados), habia = cuenta(antes);
  const construidos: Record<string, number> = {};
  for (const [k, n] of Object.entries(construidos0)) if (CATALOGO[k] && Number.isInteger(n) && n >= 0) construidos[k] = n;
  const obras = obras0.filter((o) => o.termina > ahora);
  for (const [item, n] of Object.entries(ahoraHay)) {
    // Lo que ya estaba colocado antes de que hubiera construcciones cuenta como construido.
    const hechos = construidos[item] ?? habia[item] ?? 0;
    if (n <= hechos) { construidos[item] = hechos; continue; }
    const seg = CATALOGO[item]?.segundos ?? 0;
    if (seg > 0) for (let k = hechos; k < n; k++) obras.push({ item, termina: ahora + seg * 1000 });
    construidos[item] = n;
  }
  return { construidos, obras };
}

async function sesionConEspacio(request: Parameters<typeof clienteDeLaSesion>[0]): Promise<string> {
  const clienteId = await clienteDeLaSesion(request);
  const cliente = await db().collection("clientes").doc(clienteId).get();
  if (cliente.get("pruebasEspacio") !== true) throw new HttpsError("permission-denied", "sin_mi_espacio");
  return clienteId;
}

/** Lo de Mi espacio: saldo, inventario, acomodo y los precios de la tienda. */
export const miEspacio = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const [m, e] = await Promise.all([db().collection("monedas").doc(id).get(), db().collection("espacios").doc(id).get()]);
  return estadoDe(m.data(), e.data());
});

/** Compra una cosa de la tienda: si alcanza el saldo (o son infinitas), la suma al inventario. */
export const comprarEspacio = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const { item, nombre: nombreCrudo, cantidad: cantCruda } = (request.data ?? {}) as { item?: unknown; nombre?: unknown; cantidad?: unknown };
  if (typeof item !== "string" || !CATALOGO[item]) throw new HttpsError("invalid-argument", "objeto_desconocido");
  const cantidad = CATALOGO[item]!.paquete && Number.isInteger(cantCruda) && (cantCruda as number) >= 1 && (cantCruda as number) <= MAX_PAQUETE ? (cantCruda as number) : 1;
  // Las mascotas se adoptan con nombre (entrenador, 2026-11-29: "te debe pedir un nombre [...] no se podrá cambiar").
  const nombre = CATALOGO[item]!.tipo === "mascota" ? limpiarNombre(nombreCrudo) : null;
  if (CATALOGO[item]!.tipo === "mascota" && !nombre) throw new HttpsError("invalid-argument", "nombre_invalido");
  const precio = CATALOGO[item]!.precio * cantidad;
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const antes = estadoDe(m.data(), e.data());
    // El pasto, la luz y las mascotas se compran una sola vez.
    if (CATALOGO[item]!.tipo !== "objeto" && (antes.inventario[item] ?? 0) > 0) throw new HttpsError("already-exists", "ya_lo_tienes");
    if (!antes.infinitas && antes.saldo < precio) throw new HttpsError("failed-precondition", "saldo_insuficiente");
    if (!antes.infinitas) tx.set(refM, { saldo: FieldValue.increment(-precio) }, { merge: true });
    tx.set(refE, { inventario: { [item]: FieldValue.increment(cantidad) }, ...(nombre ? { nombres: { [item]: nombre } } : {}), actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return {
      ...antes,
      saldo: antes.infinitas ? antes.saldo : antes.saldo - precio,
      inventario: { ...antes.inventario, [item]: (antes.inventario[item] ?? 0) + cantidad },
      nombres: nombre ? { ...antes.nombres, [item]: nombre } : antes.nombres,
    };
  });
});

/** Guarda el acomodo de la pradera: qué se colocó y dónde, y qué pasto y luz se usan. */
export const guardarEspacio = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const e = await tx.get(refE);
    const ahora = Date.now();
    const antes = estadoDe(undefined, e.data(), ahora);
    const ok = acomodoValido(request.data, antes.inventario);
    if (typeof ok === "string") throw new HttpsError("invalid-argument", ok);
    // Los edificios: los que manda (si manda) sobre los que tiene; nada más se mueve lo que es suyo.
    const pedidas = ((request.data ?? {}) as { posiciones?: unknown }).posiciones;
    const posiciones = { ...antes.posiciones };
    if (pedidas && typeof pedidas === "object") {
      for (const [k, v] of Object.entries(pedidas as Record<string, unknown>)) {
        const { i, j } = (v ?? {}) as { i?: unknown; j?: unknown };
        if (!ES_EDIFICIO(k) || !posiciones[k] || typeof i !== "number" || typeof j !== "number") continue;
        posiciones[k] = { i: Math.round(i * 4) / 4, j: Math.round(j * 4) / 4 };
      }
    }
    const motivo = motivoAcomodo(posiciones, ok.colocados);
    if (motivo) throw new HttpsError("invalid-argument", motivo);
    const { construidos, obras } = nuevasObras(ok.colocados, antes.colocados, (e.get("construidos") ?? {}) as Record<string, number>, antes.obras, ahora);
    tx.set(refE, { ...ok, posiciones, construidos, obras, actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return { mascotas: antes.mascotas, ...ok, posiciones, obras, ahora };
  });
});

/**
 * Quita un árbol de los de siempre o limpia un matorral de maleza: cuesta monedas (salvo las
 * infinitas) y queda guardado para siempre. Si ya estaba quitado, no se cobra otra vez.
 */
export const limpiarEspacio = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const { tipo, n } = (request.data ?? {}) as { tipo?: unknown; n?: unknown };
  const esArbol = tipo === "arbol";
  if ((tipo !== "arbol" && tipo !== "maleza") || !Number.isInteger(n) || (n as number) < 0 || (n as number) >= (esArbol ? NUM_ARBOLES : NUM_MALEZA)) {
    throw new HttpsError("invalid-argument", "que_limpiar");
  }
  const precio = esArbol ? PRECIO_QUITAR_ARBOL : PRECIO_LIMPIAR_MALEZA;
  const campo = esArbol ? "quitados" : "limpios";
  const segundos = esArbol ? SEGUNDOS_ARBOL : SEGUNDOS_MALEZA;
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const ahora = Date.now();
    const antes = estadoDe(m.data(), e.data(), ahora);
    // Ya hecho, o ya empezado: no se cobra otra vez.
    if (antes[campo].includes(n as number) || antes.esperas.some((x) => x.tipo === tipo && x.n === n)) return antes;
    if (!antes.infinitas && antes.saldo < precio) throw new HttpsError("failed-precondition", "saldo_insuficiente");
    if (!antes.infinitas) tx.set(refM, { saldo: FieldValue.increment(-precio) }, { merge: true });
    const termina = ahora + segundos * 1000;
    const regalo = regaloQueSuelta();
    const cantidad = monedasQueSuelta();
    tx.set(refE, {
      esperas: { [`${tipo}:${n}`]: termina },
      ...(cantidad > 0 ? { sueltas: { [`${tipo}:${n}`]: { cantidad, termina } } } : {}),
      ...(regalo ? { inventario: { [regalo]: FieldValue.increment(1) } } : {}),
      actualizado: FieldValue.serverTimestamp(),
    }, { merge: true });
    const inventario = regalo ? { ...antes.inventario, [regalo]: (antes.inventario[regalo] ?? 0) + 1 } : antes.inventario;
    return {
      ...antes,
      inventario,
      saldo: antes.infinitas ? antes.saldo : antes.saldo - precio,
      esperas: [...antes.esperas, { tipo: tipo as "arbol" | "maleza", n: n as number, termina }],
      sueltas: cantidad > 0 ? [...antes.sueltas, { tipo: tipo as "arbol" | "maleza", n: n as number, cantidad, termina }] : antes.sueltas,
      ...(regalo ? { regalo } : {}),
    };
  });
});

/**
 * Recoge las monedas sueltas de un árbol o una maleza ya limpios: las suma al saldo y las borra,
 * así no se cobran dos veces. Antes de que termine el cronómetro no se pueden recoger.
 */
export const recogerMonedas = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const { tipo, n } = (request.data ?? {}) as { tipo?: unknown; n?: unknown };
  const k = typeof tipo === "string" ? clave(`${tipo}:${String(n)}`) : null;
  if (!k || !Number.isInteger(n)) throw new HttpsError("invalid-argument", "que_recoger");
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const ahora = Date.now();
    const antes = estadoDe(m.data(), e.data(), ahora);
    const s = antes.sueltas.find((x) => x.tipo === k.tipo && x.n === k.n);
    if (!s) return { ...antes, recogidas: 0 };
    if (s.termina > ahora) throw new HttpsError("failed-precondition", "todavia_no");
    tx.set(refM, { saldo: FieldValue.increment(s.cantidad) }, { merge: true });
    tx.update(refE, new FieldPath("sueltas", `${k.tipo}:${k.n}`), FieldValue.delete());
    return { ...antes, saldo: antes.saldo + s.cantidad, sueltas: antes.sueltas.filter((x) => x !== s), recogidas: s.cantidad };
  });
});

/** Pone nombre a una mascota que no tiene (las adoptadas antes de que se pidiera). No se cambia. */
export const nombrarMascota = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const { item, nombre: crudo } = (request.data ?? {}) as { item?: unknown; nombre?: unknown };
  const nombre = limpiarNombre(crudo);
  if (typeof item !== "string" || CATALOGO[item]?.tipo !== "mascota") throw new HttpsError("invalid-argument", "objeto_desconocido");
  if (!nombre) throw new HttpsError("invalid-argument", "nombre_invalido");
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const antes = estadoDe(m.data(), e.data());
    if (!antes.inventario[item]) throw new HttpsError("failed-precondition", "no_lo_tienes");
    if (antes.nombres[item]) throw new HttpsError("already-exists", "ya_tiene_nombre");
    tx.set(refE, { nombres: { [item]: nombre } }, { merge: true });
    return { ...antes, nombres: { ...antes.nombres, [item]: nombre } };
  });
});

/** Abre uno de los 4 lugares secundarios de la pradera (`mansion`, `zoologico`, `muelle`, `spa`) con monedas. */
export const desbloquearLugar = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const { lugar, i, j } = (request.data ?? {}) as { lugar?: unknown; i?: unknown; j?: unknown };
  if (typeof lugar !== "string" || !(lugar in PRECIOS_LUGARES)) throw new HttpsError("invalid-argument", "lugar_desconocido");
  // Un edificio se compra ya con su lugar en el mapa (que la web buscó libre).
  const edificio = ES_EDIFICIO(lugar) ? lugar : null;
  if (edificio && (typeof i !== "number" || typeof j !== "number")) throw new HttpsError("invalid-argument", "falta_posicion");
  const precio = PRECIOS_LUGARES[lugar]!;
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const antes = estadoDe(m.data(), e.data());
    if (antes.lugares.includes(lugar)) return antes;
    const posiciones = { ...antes.posiciones };
    if (edificio) {
      posiciones[edificio] = { i: Math.round((i as number) * 4) / 4, j: Math.round((j as number) * 4) / 4 };
      const motivo = motivoAcomodo(posiciones, antes.colocados);
      if (motivo) throw new HttpsError("failed-precondition", motivo);
    }
    if (!antes.infinitas && antes.saldo < precio) throw new HttpsError("failed-precondition", "saldo_insuficiente");
    if (!antes.infinitas) tx.set(refM, { saldo: FieldValue.increment(-precio) }, { merge: true });
    tx.set(refE, { lugares: FieldValue.arrayUnion(lugar), ...(edificio ? { posiciones } : {}), actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return { ...antes, saldo: antes.infinitas ? antes.saldo : antes.saldo - precio, lugares: [...antes.lugares, lugar], posiciones };
  });
});

/** Compra una mejora de un lugar secundario abierto (ver `MEJORAS_LUGARES`). */
export const mejorarLugar = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const { lugar, mejora } = (request.data ?? {}) as { lugar?: unknown; mejora?: unknown };
  if (typeof lugar !== "string" || typeof mejora !== "string") throw new HttpsError("invalid-argument", "mejora_desconocida");
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const antes = estadoDe(m.data(), e.data());
    const motivo = mejoraPermitida(lugar, mejora, antes.lugares, antes.mejoras);
    if (motivo === "ya_la_tienes") return antes;
    if (motivo) throw new HttpsError("failed-precondition", motivo);
    const precio = MEJORAS_LUGARES[lugar]![mejora]!.precio;
    if (!antes.infinitas && antes.saldo < precio) throw new HttpsError("failed-precondition", "saldo_insuficiente");
    if (!antes.infinitas) tx.set(refM, { saldo: FieldValue.increment(-precio) }, { merge: true });
    tx.set(refE, { mejoras: { [lugar]: FieldValue.arrayUnion(mejora) }, actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return {
      ...antes,
      saldo: antes.infinitas ? antes.saldo : antes.saldo - precio,
      mejoras: { ...antes.mejoras, [lugar]: [...(antes.mejoras[lugar] ?? []), mejora] },
    };
  });
});
