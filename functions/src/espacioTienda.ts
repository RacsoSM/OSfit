import { FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { REGION, clienteDeLaSesion, db } from "./comun";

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
 */

export type TipoObjeto = "objeto" | "suelo" | "ambiente" | "mascota";

/** El catálogo: precio y tipo de cada cosa. Los nombres y dibujos están en la web. */
export const CATALOGO: Readonly<Record<string, { precio: number; tipo: TipoObjeto }>> = {
  // Árboles
  pino: { precio: 18, tipo: "objeto" }, roble: { precio: 22, tipo: "objeto" }, cerezo: { precio: 40, tipo: "objeto" },
  palmera: { precio: 35, tipo: "objeto" }, abedul: { precio: 20, tipo: "objeto" }, naranjo: { precio: 28, tipo: "objeto" },
  // Fuentes y agua
  fuentePiedra: { precio: 60, tipo: "objeto" }, fuenteModerna: { precio: 85, tipo: "objeto" }, estanque: { precio: 70, tipo: "objeto" },
  // Flores y plantas
  macizoFlores: { precio: 9, tipo: "objeto" }, arbusto: { precio: 7, tipo: "objeto" }, girasoles: { precio: 12, tipo: "objeto" },
  rosal: { precio: 14, tipo: "objeto" }, maceta: { precio: 6, tipo: "objeto" },
  // Para afuera
  banca: { precio: 25, tipo: "objeto" }, farol: { precio: 16, tipo: "objeto" }, roca: { precio: 5, tipo: "objeto" },
  cerca: { precio: 4, tipo: "objeto" }, buzon: { precio: 11, tipo: "objeto" }, estatuaKettlebell: { precio: 120, tipo: "objeto" },
  letreroOsfit: { precio: 45, tipo: "objeto" },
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
export const NUM_ARBOLES = 38;
export const NUM_MALEZA = 24;
export const PRECIO_QUITAR_ARBOL = 1;
export const PRECIO_LIMPIAR_MALEZA = 2;

/** Hasta dónde se puede colocar algo en la pradera (en cuadros) y cuántas cosas como máximo. */
export const LIMITES = { min: -9, max: 18, colocados: 150 } as const;

export interface Colocado { item: string; i: number; j: number }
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
}

function precios(): Record<string, number> {
  return Object.fromEntries(Object.entries(CATALOGO).map(([id, o]) => [id, o.precio]));
}

function estadoDe(monedas: Record<string, unknown> | undefined, espacio: Record<string, unknown> | undefined): EstadoEspacio {
  const inv = (espacio?.inventario ?? {}) as Record<string, unknown>;
  const inventario: Record<string, number> = {};
  for (const [id, n] of Object.entries(inv)) if (CATALOGO[id] && typeof n === "number" && n > 0) inventario[id] = Math.floor(n);
  const colocados = Array.isArray(espacio?.colocados) ? (espacio!.colocados as Colocado[]).filter((c) => CATALOGO[c?.item]) : [];
  const texto = (x: unknown) => (typeof x === "string" && CATALOGO[x] ? x : null);
  const numeros = (x: unknown, max: number) => (Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < max))] : []);
  return {
    saldo: typeof monedas?.saldo === "number" ? monedas.saldo : 0,
    infinitas: monedas?.infinitas === true,
    inventario, colocados, suelo: texto(espacio?.suelo), ambiente: texto(espacio?.ambiente), precios: precios(),
    mascotas: Array.isArray(espacio?.mascotas) ? [...new Set((espacio!.mascotas as unknown[]).filter((x): x is string => typeof x === "string" && CATALOGO[x]?.tipo === "mascota" && (inventario[x] ?? 0) > 0))] : [],
    quitados: numeros(espacio?.quitados, NUM_ARBOLES), limpios: numeros(espacio?.limpios, NUM_MALEZA),
    precioArbol: PRECIO_QUITAR_ARBOL, precioMaleza: PRECIO_LIMPIAR_MALEZA,
  };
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
  const item = (request.data as { item?: unknown } | undefined)?.item;
  if (typeof item !== "string" || !CATALOGO[item]) throw new HttpsError("invalid-argument", "objeto_desconocido");
  const precio = CATALOGO[item]!.precio;
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const antes = estadoDe(m.data(), e.data());
    // El pasto, la luz y las mascotas se compran una sola vez.
    if (CATALOGO[item]!.tipo !== "objeto" && (antes.inventario[item] ?? 0) > 0) throw new HttpsError("already-exists", "ya_lo_tienes");
    if (!antes.infinitas && antes.saldo < precio) throw new HttpsError("failed-precondition", "saldo_insuficiente");
    if (!antes.infinitas) tx.set(refM, { saldo: FieldValue.increment(-precio) }, { merge: true });
    tx.set(refE, { inventario: { [item]: FieldValue.increment(1) }, actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return {
      ...antes,
      saldo: antes.infinitas ? antes.saldo : antes.saldo - precio,
      inventario: { ...antes.inventario, [item]: (antes.inventario[item] ?? 0) + 1 },
    };
  });
});

/** Guarda el acomodo de la pradera: qué se colocó y dónde, y qué pasto y luz se usan. */
export const guardarEspacio = onCall({ region: REGION }, async (request) => {
  const id = await sesionConEspacio(request);
  const refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const e = await tx.get(refE);
    const antes = estadoDe(undefined, e.data());
    const ok = acomodoValido(request.data, antes.inventario);
    if (typeof ok === "string") throw new HttpsError("invalid-argument", ok);
    tx.set(refE, { ...ok, actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return { mascotas: antes.mascotas, ...ok };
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
  const refM = db().collection("monedas").doc(id), refE = db().collection("espacios").doc(id);
  return db().runTransaction(async (tx) => {
    const [m, e] = await Promise.all([tx.get(refM), tx.get(refE)]);
    const antes = estadoDe(m.data(), e.data());
    if (antes[campo].includes(n as number)) return antes;
    if (!antes.infinitas && antes.saldo < precio) throw new HttpsError("failed-precondition", "saldo_insuficiente");
    if (!antes.infinitas) tx.set(refM, { saldo: FieldValue.increment(-precio) }, { merge: true });
    tx.set(refE, { [campo]: FieldValue.arrayUnion(n), actualizado: FieldValue.serverTimestamp() }, { merge: true });
    return { ...antes, saldo: antes.infinitas ? antes.saldo : antes.saldo - precio, [campo]: [...antes[campo], n as number] };
  });
});
