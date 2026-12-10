/**
 * El aviso de misiones a mitad de la partida (entrenador, 2026-12-08: "que salga el aviso a mitad de
 * la partida, no al final"). El servidor cuenta y paga al guardar la partida; aquí la app se
 * adelanta con lo que ya sabe de las misiones (`misMisiones`):
 *
 * - las de jugar partidas, unos segundos después de empezar (esta partida ya cuenta);
 * - las de puntos (Alcanza X, superar tu récord), en el momento en que llegas;
 * - las de una sola partida (4 poderes, 4 vehículos, 3 dorados), con cada uno nuevo que agarras.
 *
 * Al terminar, lo que manda el servidor y ya se avisó con el mismo avance no se repite.
 */
import type { AvanceMision, MisionVista } from "../acciones";
import { datosMisiones } from "./misionesArcade";
import { avisarMisiones } from "./avisoMisiones";

/** Cuánto después de empezar sale el aviso de las de jugar partidas: ya jugando, no en el menú. */
export const MS_TRAS_EMPEZAR = 3000;

type Avisar = (a: AvanceMision[]) => void;

/** Lo ya avisado (`id:avance`), para no repetirlo al terminar. */
const avisadas = new Set<string>();
/** Las de puntos ya avisadas en esta partida. */
let enEstaPartida = new Set<string>();

/** Para las pruebas. */
export function _reiniciarEnJuego(): void { avisadas.clear(); enEstaPartida = new Set(); }

const vigentes = (): MisionVista[] => {
  const d = datosMisiones();
  return [...(d?.hoy ?? []), ...(d?.semana ?? [])].filter((m) => !m.cumplida && !m.reclamada);
};

/** Sube el avance (en la copia local, para que la siguiente partida siga contando) y arma el aviso. */
function avanzar(m: MisionVista): AvanceMision {
  m.avance = Math.min(m.meta, m.avance + 1);
  m.cumplida = m.avance >= m.meta;
  avisadas.add(`${m.id}:${m.avance}`);
  return { id: m.id, texto: m.texto, avance: m.avance, meta: m.meta, cumplida: m.cumplida };
}

/** Al empezar una partida: unos segundos después, las de jugar partidas que esta partida mueve. */
export function alEmpezarPartida(juego: string, avisar: Avisar = avisarMisiones): void {
  enEstaPartida = new Set();
  setTimeout(() => {
    const fecha = datosMisiones()?.fecha;
    const r: AvanceMision[] = [];
    for (const m of vigentes()) {
      const juegos = m.detalle?.juegos ?? [];
      if (m.id === "ochoPartidas" || m.id === "veintePartidas") r.push(avanzar(m));
      else if (m.id === "tresDelJuego" && m.detalle?.juego === juego) r.push(avanzar(m));
      else if (m.id === "cincoJuegos" && !juegos.includes(juego)) { juegos.push(juego); m.detalle = { ...m.detalle, juegos }; r.push(avanzar(m)); }
      else if (m.id === "cuatroDias" && fecha && !juegos.includes(fecha)) { juegos.push(fecha); m.detalle = { ...m.detalle, juegos }; r.push(avanzar(m)); }
    }
    if (r.length) avisar(r);
  }, MS_TRAS_EMPEZAR);
}

/**
 * Con cada cambio de puntos: Alcanza X en el juego del día y superar tu récord, en el momento en
 * que llegas. `mejor`: tu récord en ese juego; sin él no se adivina nada de récords.
 */
export function alPuntos(juego: string, puntos: number, mejor: number | undefined, avisar: Avisar = avisarMisiones): void {
  const r: AvanceMision[] = [];
  for (const m of vigentes()) {
    if (enEstaPartida.has(m.id)) continue;
    const juegos = m.detalle?.juegos ?? [];
    const record = mejor !== undefined && puntos > mejor;
    const toca = (m.id === "alcanzaX" && m.detalle?.juego === juego && puntos >= (m.detalle.umbral ?? Infinity))
      || (m.id === "recordDia" && record)
      || (m.id === "recordTres" && record && !juegos.includes(juego));
    if (!toca) continue;
    enEstaPartida.add(m.id);
    if (m.id === "recordTres") m.detalle = { ...m.detalle, juegos: [...juegos, juego] };
    r.push(avanzar(m));
  }
  if (r.length) avisar(r);
}

/**
 * Las de una sola partida (2026-12-10): `cuantos` es lo que lleva en esta partida (poderes o
 * vehículos distintos, resortes dorados). Avisa cuando pasa de lo mejor de hoy.
 */
export function alHazana(id: "todosPoderes" | "todosVehiculos" | "tresDorados", cuantos: number, avisar: Avisar = avisarMisiones): void {
  const m = vigentes().find((x) => x.id === id);
  if (!m || cuantos <= m.avance) return;
  m.avance = Math.min(m.meta, cuantos);
  m.cumplida = m.avance >= m.meta;
  avisadas.add(`${m.id}:${m.avance}`);
  avisar([{ id: m.id, texto: m.texto, avance: m.avance, meta: m.meta, cumplida: m.cumplida }]);
}

/** Lo que manda el servidor al terminar, sin lo que ya se avisó durante la partida. */
export function quitarYaAvisados(avances: readonly AvanceMision[] | undefined): AvanceMision[] {
  return (avances ?? []).filter((a) => !avisadas.has(`${a.id}:${a.avance}`));
}
