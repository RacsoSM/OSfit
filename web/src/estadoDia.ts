import type { SemanaCiclo } from "./ciclo";

/**
 * Check-in "¿Cómo llegas hoy?" (entrenador, 2026-12-10; diseño en
 * `docs/superpowers/specs/2026-12-10-check-in-como-llegas-design.md`): antes de entrenar toca una
 * de tres caritas y la app ajusta sola el peso sugerido de ese día, moviendo el RPE objetivo con
 * que se calcula (`pesoSugerido.ts`). Series, ejercicios y rutina no cambian.
 *
 * Como el esfuerzo (`esfuerzo.ts`), se apunta primero en el teléfono y se borra cuando el
 * servidor contesta (`guardarEstadoDia`): sin internet no se pierde.
 *
 * Todo puro salvo el `localStorage`, para probarlo sin DOM.
 */

export type EstadoDia = "cansado" | "normal" | "energia";
export const ESTADOS: readonly EstadoDia[] = ["cansado", "normal", "energia"];

/** Cuánto baja el RPE con "Cansado", y el piso: menos de 5 ya no es entrenar. */
export const BAJA_CANSADO = 2;
export const RPE_MINIMO = 5;
/** Cuánto sube con "Con energía": poquito, para no empujar de más (opción M1 del entrenador). */
export const SUBE_ENERGIA = 0.5;

/** El RPE objetivo de ese día. En descarga "Con energía" no sube: es la semana de bajarle. */
export function objetivoDelDia(semana: Pick<SemanaCiclo, "objetivo" | "fase">, estado: EstadoDia | null | undefined): number {
  if (estado === "cansado") return Math.max(RPE_MINIMO, semana.objetivo - BAJA_CANSADO);
  if (estado === "energia" && semana.fase !== "descarga") return semana.objetivo + SUBE_ENERGIA;
  return semana.objetivo;
}

/** La semana con el objetivo de ese día, para el peso sugerido. */
export function semanaDelDia(semana: SemanaCiclo, estado: EstadoDia | null | undefined): SemanaCiclo {
  const objetivo = objetivoDelDia(semana, estado);
  return objetivo === semana.objetivo ? semana : { ...semana, objetivo };
}

export const TEXTO_AJUSTADO = "Se ha ajustado tu entrenamiento a tu estado actual";
export const TEXTO_SIN_CAMBIO = "Tu rutina permanecerá como estaba planeada";

/**
 * El aviso de la esquina. Con "Normal" también sale (entrenador): así sabe que se tomó en cuenta.
 * Si la carita no movió el RPE ("Con energía" en descarga) va el de "sin cambio", que es lo cierto.
 */
export function textoAvisoEstado(semana: Pick<SemanaCiclo, "objetivo" | "fase">, estado: EstadoDia): string {
  return objetivoDelDia(semana, estado) === semana.objetivo ? TEXTO_SIN_CAMBIO : TEXTO_AJUSTADO;
}

/** Los textos bajo las caritas (entrenador: "Cansado / Normal / Con energía"), en femenino para ellas. */
export function etiquetaEstado(estado: EstadoDia, sexo: "H" | "M" | null | undefined): string {
  if (estado === "cansado") return sexo === "M" ? "Cansada" : "Cansado";
  return estado === "normal" ? "Normal" : "Con energía";
}

/**
 * Su "¿Qué tan pesado estuvo?" corregido por la carita de ese día, para la sugerencia de la
 * semana (`ciclo.ts`): un día "Cansado" a RPE 6 bien hecho no debe contar como "muy ligero" y
 * sugerirle subir el peso. Se compara como si hubiera sido un día normal.
 */
export function esfuerzoCorregido(esfuerzo: number, semana: Pick<SemanaCiclo, "objetivo" | "fase">, estado: EstadoDia | null | undefined): number {
  return esfuerzo + semana.objetivo - objetivoDelDia(semana, estado);
}

// ── En el teléfono ───────────────────────────────────────────────────────────

const LLAVE_PENDIENTES = "osfit:estados-dia-pendientes";
/** La fecha en que tocó "Saltar por hoy": ese día ya no se le pregunta. */
const LLAVE_SALTADO = "osfit:estado-dia-saltado";

export type EnviarEstado = (d: { fecha: string; estado: EstadoDia }) => Promise<unknown>;

const esEstado = (x: unknown): x is EstadoDia => typeof x === "string" && (ESTADOS as readonly string[]).includes(x);

function leer(): Record<string, EstadoDia> {
  try {
    const x = JSON.parse(globalThis.localStorage?.getItem(LLAVE_PENDIENTES) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(x).filter((e): e is [string, EstadoDia] => esEstado(e[1])));
  } catch { return {}; }
}

function escribir(p: Record<string, EstadoDia>): void {
  try { globalThis.localStorage?.setItem(LLAVE_PENDIENTES, JSON.stringify(p)); } catch { /* sin almacenamiento */ }
}

/** Los que faltan por mandar, por fecha. */
export function estadosPendientes(): Record<string, EstadoDia> { return leer(); }

async function mandar(fecha: string, estado: EstadoDia, enviar: EnviarEstado): Promise<void> {
  try {
    await enviar({ fecha, estado });
    const p = leer();
    if (p[fecha] === estado) { delete p[fecha]; escribir(p); }
  } catch (e) {
    // El servidor solo acepta hoy o ayer: lo más viejo ya no entra y se tira para no reintentarlo siempre.
    if ((e as { message?: unknown } | null)?.message === "estado_invalido") {
      const p = leer();
      delete p[fecha];
      escribir(p);
    }
  }
}

export function anotarEstado(fecha: string, estado: EstadoDia, enviar: EnviarEstado): Promise<void> {
  escribir({ ...leer(), [fecha]: estado });
  return mandar(fecha, estado, enviar);
}

export function reenviarEstados(enviar: EnviarEstado): Promise<void> {
  return Promise.all(Object.entries(leer()).map(([f, e]) => mandar(f, e, enviar))).then(() => undefined);
}

export function saltarHoy(hoy: string): void {
  try { globalThis.localStorage?.setItem(LLAVE_SALTADO, hoy); } catch { /* sin almacenamiento: se le vuelve a preguntar */ }
}

export function saltoHoy(hoy: string): boolean {
  try { return globalThis.localStorage?.getItem(LLAVE_SALTADO) === hoy; } catch { return false; }
}

/** Si hoy ya no hay que preguntarle: contestó (aquí o en otro teléfono) o saltó. */
export function yaContestoHoy(hoy: string, estados: Readonly<Record<string, EstadoDia>>): boolean {
  return estados[hoy] !== undefined || saltoHoy(hoy);
}
