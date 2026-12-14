import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { REGION, clienteDeLaSesion, db, hoyEnMazatlan } from "./comun";
import { BOX_JUMP, HIT_IT, KETTLEBELL_BIRD, PESA_RUN, TORRE_DISCOS, TURBO_SHAKE, registroDesdeDoc, type Juego } from "./juegoDiscos";
import { rachaPoderesDe } from "./poderesMascota";
import { clasificar, type AsistenciaParaPoderes } from "./rachaPoderes";
import { mesAnterior } from "./reglasRuleta";
import { PRIMERA_SEMANA, premiosDeLaSemana, semanaAnterior } from "./semanaArcade";
import { carteraDesdeDoc, exclusivosDe, refCartera, type Cartera, type PremioCofre } from "./tiendaArcade";
import { anotarMovimiento, movimientosDelCofre } from "./movimientosMonedas";
import { MONEDAS_SI_TIENE_TODOS, elegirBanner } from "./hitIt";

/**
 * El cofre de premios (entrenador, 2026-12-06: "me gusta la idea del cofre y que se entregue la
 * siguiente vez que abran el arcade, sin fecha límite"). Los premios se juntan en
 * `tiendaArcade/{id}.cofre` y se cobran todos juntos con `abrirCofre`.
 *
 * Qué entra (plan en `docs/backlog-2.md`, sección 29):
 * - La tabla semanal de cada juego del Arcade (`semanaArcade.ts`): 10, 6 y 3 monedas, y una vida
 *   al 4º y 5º.
 * - El gym: 1 moneda por entrenamiento, 3 por semana sin faltas y 20 por mes sin faltas. Una falta
 *   revivida (comodín o ruleta) o justificada por el entrenador no quita el bono, igual que en la
 *   racha de poderes (`rachaPoderes.ts`).
 *
 * Cada premio tiene un id único y se recuerda en `cobrados`, así que repartir dos veces no paga
 * doble: `repartirPremios` corre cada noche y vuelve a revisar los últimos días por si el
 * entrenador marcó una asistencia tarde.
 */

export const MONEDAS_ENTRENO = 1;
export const BONO_SEMANA = 3;
export const BONO_MES = 20;
/** El primer mes con bono de mes sin faltas. */
export const PRIMER_MES = "2026-12";
/** Cuántos ids cobrados se recuerdan (más de un año de entrenamientos diarios). */
const COBRADOS_GUARDADOS = 600;
/** Cuántos días atrás revisa cada noche (cubre el mes anterior completo). */
const DIAS_REVISADOS = 45;

export const JUEGOS_SEMANA: readonly Juego[] = [TORRE_DISCOS, KETTLEBELL_BIRD, BOX_JUMP, PESA_RUN, TURBO_SHAKE, HIT_IT];

function moverDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const esDiaHabil = (fecha: string): boolean => {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return dia !== 0 && dia !== 6;
};

const NOMBRE_LUGAR = ["", "1º", "2º", "3º", "4º", "5º"];

/** Los premios de la tabla semanal de un juego, como van al cofre de cada quien. */
export function premiosArcade(juego: Juego, semana: string, puntajes: { clienteId: string; puntos: number }[]): { clienteId: string; premio: PremioCofre }[] {
  const lugares = premiosDeLaSemana(puntajes);
  return lugares.map((l) => {
    const empate = lugares.filter((o) => o.puesto === l.puesto).length > 1;
    return {
      clienteId: l.clienteId,
      premio: {
        id: `arcade_${semana}_${juego.clave}`, tipo: "arcade" as const,
        texto: `${NOMBRE_LUGAR[l.puesto]} en ${juego.nombre}${empate ? " (empate)" : ""}`,
        monedas: l.premio.monedas, vidas: l.premio.vidas,
      },
    };
  });
}

/** Cómo quedó cada día hábil: el mejor registro del día (venir, luego neutro, luego falta). */
function dias(asistencias: readonly AsistenciaParaPoderes[]): Map<string, "suma" | "neutro" | "rompe"> {
  const orden = { suma: 2, neutro: 1, rompe: 0 } as const;
  const m = new Map<string, "suma" | "neutro" | "rompe">();
  for (const a of asistencias) {
    const d = clasificar(a), antes = m.get(a.fecha);
    if (antes === undefined || orden[d] > orden[antes]) m.set(a.fecha, d);
  }
  return m;
}

/** Sin faltas entre `desde` y `hasta` (incluidos): cada día hábil vino o quedó cubierto, y vino al menos una vez. */
function sinFaltas(asistencias: readonly AsistenciaParaPoderes[], desde: string, hasta: string): boolean {
  const m = dias(asistencias);
  let vino = false;
  for (let f = desde; f <= hasta; f = moverDias(f, 1)) {
    const d = m.get(f);
    if (d === "suma") vino = true;
    if (esDiaHabil(f) && d !== "suma" && d !== "neutro") return false;
  }
  return vino;
}

export const semanaSinFaltas = (asistencias: readonly AsistenciaParaPoderes[], lunes: string): boolean =>
  sinFaltas(asistencias, lunes, moverDias(lunes, 6));

export function mesSinFaltas(asistencias: readonly AsistenciaParaPoderes[], mes: string): boolean {
  const [a, n] = mes.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a!, n!, 0)).getUTCDate();
  return sinFaltas(asistencias, `${mes}-01`, `${mes}-${String(ultimo).padStart(2, "0")}`);
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Los premios del gym de un cliente que ya se pueden dar hoy (los repetidos los descarta `agregarAlCofre`). */
export function premiosGym(asistencias: readonly AsistenciaParaPoderes[], hoy: string): PremioCofre[] {
  const r: PremioCofre[] = [];
  const fechas = [...new Set(asistencias.filter((a) => a.asistio && a.fecha >= PRIMERA_SEMANA && a.fecha <= hoy).map((a) => a.fecha))].sort();
  for (const f of fechas) r.push({ id: `entreno_${f}`, tipo: "entreno", texto: "Entrenamiento", monedas: MONEDAS_ENTRENO, vidas: 0 });
  const semana = semanaAnterior(hoy);
  if (semana >= PRIMERA_SEMANA && semanaSinFaltas(asistencias, semana)) {
    r.push({ id: `semana_${semana}`, tipo: "semana", texto: "Semana sin faltas", monedas: BONO_SEMANA, vidas: 0 });
  }
  const mes = mesAnterior(hoy.slice(0, 7));
  if (mes >= PRIMER_MES && mesSinFaltas(asistencias, mes)) {
    r.push({ id: `mes_${mes}`, tipo: "mes", texto: `Mes sin faltas (${MESES[Number(mes.slice(5)) - 1]})`, monedas: BONO_MES, vidas: 0 });
  }
  return r;
}

/** Mete al cofre los premios que todavía no tiene ni cobró. */
export function agregarAlCofre(c: Cartera, premios: readonly PremioCofre[]): { cartera: Cartera; nuevos: PremioCofre[] } {
  const cofre = [...(c.cofre ?? [])], ya = new Set([...cofre.map((p) => p.id), ...(c.cobrados ?? [])]);
  const nuevos: PremioCofre[] = [];
  for (const p of premios) {
    if (ya.has(p.id)) continue;
    ya.add(p.id); cofre.push(p); nuevos.push(p);
  }
  return { cartera: { ...c, cofre }, nuevos };
}

/**
 * Abre el cofre: suma todo a la cartera y lo recuerda como cobrado. Los banners de los premios de
 * jefe se sortean aquí (uno al azar de los que no tiene); si ya los tiene todos, dan monedas.
 */
export function abrirCofreEn(c: Cartera, azar: () => number = Math.random, solo?: "jefe" | "otros"): { cartera: Cartera; abiertos: PremioCofre[] } {
  const tiene: string[] = [...c.banners];
  let extraMonedas = 0;
  // `solo`: los cofres de jefe de Hit It se abren dentro del juego; los demás premios, en el Arcade.
  const sigue = (c.cofre ?? []).filter((p) => solo !== undefined && (solo === "jefe") !== (p.tipo === "jefe"));
  const abiertos = (c.cofre ?? []).filter((p) => !sigue.includes(p)).map((p) => {
    if (!p.banners) return p;
    const dados: string[] = [];
    for (let i = 0; i < p.banners; i++) {
      const b = elegirBanner(tiene, azar);
      if (b) { dados.push(b); tiene.push(b); } else extraMonedas += MONEDAS_SI_TIENE_TODOS;
    }
    return { ...p, bannersDados: dados };
  });
  const monedas = abiertos.reduce((s, p) => s + p.monedas, 0) + extraMonedas, vidas = abiertos.reduce((s, p) => s + p.vidas, 0);
  const comodines = abiertos.reduce((s, p) => s + (p.comodines ?? 0), 0);
  const cobrados = [...(c.cobrados ?? []), ...abiertos.map((p) => p.id)].slice(-COBRADOS_GUARDADOS);
  const banners = tiene.length !== c.banners.length ? { banners: tiene as Cartera["banners"] } : {};
  return { cartera: { ...c, ...banners, monedas: c.monedas + monedas, vidas: c.vidas + vidas, comodines: c.comodines + comodines, cofre: sigue, cobrados }, abiertos };
}

/** El aviso de que hay premios en su cofre (solo por los de la semana o el mes, no por cada entrenamiento). */
export function avisoCofre(nuevos: readonly PremioCofre[]): { titulo: string; texto: string } | null {
  const importantes = nuevos.filter((p) => p.tipo !== "entreno");
  if (!importantes.length) return null;
  const arcade = importantes.find((p) => p.tipo === "arcade" && p.monedas > 0);
  const titulo = arcade ? `Quedaste ${arcade.texto.replace(" (empate)", "")} esta semana` : importantes.some((p) => p.tipo === "mes") ? "¡Un mes sin faltas!" : "Tienes premios en tu cofre";
  return { titulo, texto: "Abre el Arcade para reclamar tu cofre." };
}

function asistenciaDesdeDoc(d: FirebaseFirestore.QueryDocumentSnapshot): AsistenciaParaPoderes & { clienteId: string } {
  return {
    clienteId: String(d.get("clienteId") ?? ""),
    fecha: String(d.get("fecha") ?? ""),
    asistio: d.get("asistio") === true,
    justificada: d.get("justificada") === true,
    justificadaPorCliente: d.get("justificadaPorCliente") === true,
    comodinTienda: d.get("comodinTienda") === true,
    ganadaEnRuleta: d.get("ganadaEnRuleta") === true,
  };
}

/** Junta los premios de hoy de todos y los mete a sus cofres. Exportada para correrla a mano si hiciera falta. */
export async function repartir(hoy: string = hoyEnMazatlan()): Promise<{ clientes: number; premios: number; avisos: number }> {
  const porCliente = new Map<string, PremioCofre[]>();
  const poner = (id: string, p: PremioCofre): void => { if (id) porCliente.set(id, [...(porCliente.get(id) ?? []), p]); };

  // La tabla semanal de la semana que acaba de cerrar.
  const semana = semanaAnterior(hoy);
  if (semana >= PRIMERA_SEMANA) {
    for (const juego of JUEGOS_SEMANA) {
      const snap = await db().collection(juego.coleccion).get();
      const puntajes = snap.docs.map((d) => ({ clienteId: d.id, puntos: registroDesdeDoc(d.id, d.data()).semanal?.[semana] ?? 0 }));
      for (const g of premiosArcade(juego, semana, puntajes)) poner(g.clienteId, g.premio);
    }
  }

  // El gym: los últimos días (por si el entrenador marcó tarde) y la semana y el mes que cerraron.
  const snap = await db().collection("asistencias").where("fecha", ">=", moverDias(hoy, -DIAS_REVISADOS)).get();
  const asistencias = new Map<string, AsistenciaParaPoderes[]>();
  for (const d of snap.docs) {
    const a = asistenciaDesdeDoc(d);
    if (a.clienteId) asistencias.set(a.clienteId, [...(asistencias.get(a.clienteId) ?? []), a]);
  }
  for (const [id, lista] of asistencias) for (const p of premiosGym(lista, hoy)) poner(id, p);

  let total = 0, avisos = 0;
  for (const [clienteId, premios] of porCliente) {
    try {
      const nuevos = await db().runTransaction(async (tx) => {
        const r = agregarAlCofre(carteraDesdeDoc((await tx.get(refCartera(clienteId))).data()), premios);
        if (r.nuevos.length) tx.set(refCartera(clienteId), { cofre: r.cartera.cofre }, { merge: true });
        return r.nuevos;
      });
      total += nuevos.length;
      const aviso = avisoCofre(nuevos);
      if (aviso) {
        const id = `auto_cofre_${clienteId}_${hoy}`;
        await db().collection("notificaciones").doc(id).set({
          id, titulo: aviso.titulo, texto: aviso.texto,
          destino: "elegidas", clientesElegidos: [clienteId],
          creada: FieldValue.serverTimestamp(), estado: "pendiente", enviadas: 0, fallidas: 0,
          automatico: "cofre", abrir: { ventana: "arcade" },
        });
        avisos++;
      }
    } catch (error) {
      logger.error("No se pudo llenar el cofre", { clienteId, error });
    }
  }
  return { clientes: porCliente.size, premios: total, avisos };
}

/**
 * Cada noche a las 00:10 de Mazatlán: el lunes reparte la tabla semanal y el bono de la semana, el
 * día 1 el del mes, y cada noche los entrenamientos. Lo ya dado no se vuelve a dar.
 */
export const repartirPremios = onSchedule(
  { schedule: "10 0 * * *", timeZone: "America/Mazatlan", region: REGION, timeoutSeconds: 540 },
  async () => {
    const r = await repartir();
    logger.info("Premios repartidos", r);
  }
);

/** Abrir el cofre: cobra todo lo que tenga y devuelve la cartera con lo que traía. */
export const abrirCofre = onCall({ region: REGION }, async (request) => {
  const clienteId = await clienteDeLaSesion(request);
  const racha = rachaPoderesDe(clienteId);
  const admin = (await db().collection("clientes").doc(clienteId).get()).get("esAdministrador") === true;
  const pedido = (request.data as { solo?: unknown } | null)?.solo;
  const solo = pedido === "jefe" || pedido === "otros" ? pedido : undefined;
  return db().runTransaction(async (tx) => {
    const r = abrirCofreEn(carteraDesdeDoc((await tx.get(refCartera(clienteId))).data()), Math.random, solo);
    if (!r.abiertos.length) throw new HttpsError("failed-precondition", "cofre_vacio");
    tx.set(refCartera(clienteId), { monedas: r.cartera.monedas, vidas: r.cartera.vidas, comodines: r.cartera.comodines, banners: r.cartera.banners, cofre: r.cartera.cofre ?? [], cobrados: r.cartera.cobrados }, { merge: true });
    for (const m of movimientosDelCofre(r.abiertos)) anotarMovimiento(tx, clienteId, m.monedas, m.texto);
    return { ...r.cartera, abiertos: r.abiertos, exclusivos: exclusivosDe(admin), rachaPoderes: await racha, hoy: hoyEnMazatlan() };
  });
});
