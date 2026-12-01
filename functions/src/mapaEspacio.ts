/**
 * El mapa de Mi espacio para acomodar los edificios (entrenador, 2026-12-01: "que todo se pueda
 * reacomodar [...] menos el río y el camino"). Puro, sin Firebase: el servidor valida con esto, y
 * la web tiene una copia idéntica (`web/src/ui/edificios.ts`; una prueba de la web revisa que
 * sean iguales).
 *
 * Cada edificio ocupa una caja en el piso alrededor de su posición (i, j). No se puede encimar con
 * otro edificio ni con lo que la clienta colocó, ni pisar el camino ni el río; el muelle, al
 * revés, tiene que quedar sobre el río (su lago es el río que se abre).
 */

export type Edificio = "casa" | "gimnasio" | "plaza" | "mansion" | "zoologico" | "muelle" | "spa";

/** La caja de cada edificio relativa a su posición [i0, i1, j0, j1], y dónde va al principio. */
export const EDIFICIOS: Readonly<Record<Edificio, { caja: readonly [number, number, number, number]; inicio: readonly [number, number] }>> = {
  casa: { caja: [-1.25, 1.25, -1.15, 1.15], inicio: [2.8, 6.5] },
  gimnasio: { caja: [-1.75, 1.75, -1.35, 1.35], inicio: [6.9, 2.5] },
  plaza: { caja: [-2.0, 2.0, -2.0, 2.0], inicio: [6.2, 6.2] },
  mansion: { caja: [-6.8, 6.9, -3.5, 6.0], inicio: [0.1, -15.0] },
  zoologico: { caja: [-4.4, 4.4, -5.0, 5.0], inicio: [25.5, 2.0] },
  muelle: { caja: [-4.8, 4.8, -3.9, 3.9], inicio: [-9.6, 16.0] },
  spa: { caja: [-4.0, 4.0, -3.9, 3.9], inicio: [-17.5, -0.5] },
};
export const ES_EDIFICIO = (x: string): x is Edificio => x in EDIFICIOS;

/** El centro del lago del muelle, relativo al muelle: tiene que caer sobre el río. */
export const LAGO_MUELLE: readonly [number, number] = [-1.0, 0];

/** Hasta dónde llega el mapa (donde se puede construir). */
export const LIMITES_MAPA = { i0: -23, i1: 33, j0: -19, j1: 25 } as const;

/** El río y el camino: fijos para todas (los mismos de `web/src/ui/pradera.ts`). */
export const RIO: readonly (readonly [number, number])[] = [
  [-22, -12], [-14, -6], [-7.0, -1.5], [-5.6, 3.5], [-8.5, 8.5], [-11, 13.5], [-10.5, 18.5],
  [-6.5, 21.8], [-1, 22.6], [4, 20.8], [8.5, 17.2], [13.5, 13.5], [20.5, 11.2], [32, 10],
];
export const CAMINOS: readonly (readonly [number, number, number, number])[] = [
  [38, 38, 6.2, 6.2], [6.2, 6.2, 4.1, 6.6], [6.2, 6.2, 6.8, 4.1], [6.2, 6.2, 0.2, -8.5],
  [2.5, -1.5, -9.0, 0.8], [4.1, 6.6, 1.5, 11.2], [6.8, 4.1, 13.8, 4.5],
  [13.8, 4.5, 20.9, 2.5], [1.5, 11.2, -5.6, 11.6], [-9, 0.8, -12.2, 0.9],
];

export type Caja = readonly [number, number, number, number];

export function cajaDe(id: Edificio, i: number, j: number): Caja {
  const [a, b, c, d] = EDIFICIOS[id].caja;
  return [i + a, i + b, j + c, j + d];
}

/** Distancia de un punto a un segmento. */
export function distPuntoSegmento(i: number, j: number, a0: number, b0: number, a1: number, b1: number): number {
  const di = a1 - a0, dj = b1 - b0, l2 = di * di + dj * dj;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((i - a0) * di + (j - b0) * dj) / l2));
  return Math.hypot(i - a0 - t * di, j - b0 - t * dj);
}

function dentro(i: number, j: number, [i0, i1, j0, j1]: Caja): boolean {
  return i >= i0 && i <= i1 && j >= j0 && j <= j1;
}

function cruzan(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): boolean {
  const o = (p: [number, number], q: [number, number], r: [number, number]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}

/** Distancia de una caja a un segmento (0 si lo toca o lo cruza). */
export function distCajaSegmento(caja: Caja, a0: number, b0: number, a1: number, b1: number): number {
  const [i0, i1, j0, j1] = caja;
  if (dentro(a0, b0, caja) || dentro(a1, b1, caja)) return 0;
  const esquinas: [number, number][] = [[i0, j0], [i1, j0], [i1, j1], [i0, j1]];
  for (let k = 0; k < 4; k++) if (cruzan([a0, b0], [a1, b1], esquinas[k]!, esquinas[(k + 1) % 4]!)) return 0;
  const aCaja = (i: number, j: number) => Math.hypot(Math.max(i0 - i, 0, i - i1), Math.max(j0 - j, 0, j - j1));
  return Math.min(aCaja(a0, b0), aCaja(a1, b1), ...esquinas.map(([i, j]) => distPuntoSegmento(i, j, a0, b0, a1, b1)));
}

export function distAlRio(i: number, j: number): number {
  let m = Infinity;
  for (let k = 0; k + 1 < RIO.length; k++) m = Math.min(m, distPuntoSegmento(i, j, RIO[k]![0], RIO[k]![1], RIO[k + 1]![0], RIO[k + 1]![1]));
  return m;
}

/**
 * Por qué no puede ir ese edificio ahí (o null si sí puede). `otros`: los demás edificios con su
 * posición; `objetos`: lo colocado en la pradera.
 */
export function motivoPosicion(
  id: Edificio, i: number, j: number,
  otros: readonly { id: Edificio; i: number; j: number }[],
  objetos: readonly { i: number; j: number }[] = [],
): string | null {
  if (!Number.isFinite(i) || !Number.isFinite(j)) return "posicion_invalida";
  const caja = cajaDe(id, i, j);
  const [i0, i1, j0, j1] = caja;
  if (i0 < LIMITES_MAPA.i0 || i1 > LIMITES_MAPA.i1 || j0 < LIMITES_MAPA.j0 || j1 > LIMITES_MAPA.j1) return "fuera_del_mapa";
  for (const o of otros) {
    if (o.id === id) continue;
    const [a0, a1, b0, b1] = cajaDe(o.id, o.i, o.j);
    if (i0 < a1 + 0.1 && i1 > a0 - 0.1 && j0 < b1 + 0.1 && j1 > b0 - 0.1) return "encima_de_otro";
  }
  if (objetos.some((o) => dentro(o.i, o.j, caja))) return "hay_cosas";
  // La plaza es empedrada: puede quedar sobre el camino. Lo demás, no.
  // (El camino puede rozar la orilla: entra hasta la puerta de la casa y del gimnasio.)
  const nucleo: Caja = [i0 + 0.4, i1 - 0.4, j0 + 0.4, j1 - 0.4];
  if (id !== "plaza" && CAMINOS.some(([a, b, c, d]) => distCajaSegmento(nucleo, a, b, c, d) <= 0)) return "sobre_el_camino";
  if (id === "muelle") {
    if (distAlRio(i + LAGO_MUELLE[0], j + LAGO_MUELLE[1]) > 1.2) return "lejos_del_rio";
  } else {
    for (let k = 0; k + 1 < RIO.length; k++) {
      if (distCajaSegmento(caja, RIO[k]![0], RIO[k]![1], RIO[k + 1]![0], RIO[k + 1]![1]) < 1.0) return "sobre_el_rio";
    }
  }
  return null;
}
