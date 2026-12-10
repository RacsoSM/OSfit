import type { Asistencia } from "../datos";
import { tieneReviveExtra } from "../cupo";
import { rachaActual } from "../racha";
import { OBJETIVO_SEMANAL } from "../registro";
import { mesDelCalendario } from "./calendario";

/**
 * La llama de la racha en dibujo (no emoji) para la pastilla de la cabecera. La azul es la misma
 * con el tono rotado (`.llama-azul`), igual que el 🔥 de la tarjeta que sustituyó.
 */
function flama(): string {
  return `<svg class="racha-flama" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="#ff7a1f" d="M12.6 2.2c.4 2.9 2.2 4.4 3.8 6.1 1.6 1.7 2.8 3.6 2.8 6.3A7.2 7.2 0 0 1 12 21.8a7.2 7.2 0 0 1-7.2-7.2c0-2.6 1.2-4.6 3-6.2-.1 1.6.4 3 1.6 3.8-.3-4 1.3-7.4 3.2-10z"/>
      <path fill="#ffd36b" d="M12.2 12.4c1.9 1.6 3 3 3 4.9a3.2 3.2 0 0 1-6.4 0c0-1.3.6-2.4 1.6-3.2.1.8.5 1.4 1.1 1.7-.2-1.2.1-2.3.7-3.4z"/>
    </svg>`;
}

/**
 * La racha junto al nombre del saludo, en lugar de la tarjeta "Tu racha" (entrenador,
 * 2026-12-10): la llama y el número. Con 0 la llama se apaga (gris) en vez de desaparecer.
 */
export function rachaCabecera(asistencias: Asistencia[], hoy: string, reviveExtraOtorgado = false): string {
  const racha = rachaActual(asistencias, hoy);
  const azul = tieneReviveExtra(asistencias, reviveExtraOtorgado);
  const clases = ["racha-cabecera-dentro", racha === 0 ? "apagada" : "", azul ? "llama-azul" : ""].filter(Boolean).join(" ");
  const etiqueta = racha === 1 ? "Racha de 1 día seguido sin faltar" : `Racha de ${racha} días seguidos sin faltar`;
  return `<span class="${clases}" role="img" aria-label="${etiqueta}">${flama()}<span class="racha-numero">${racha}</span></span>`;
}

const LETRAS = ["L", "M", "M", "J", "V", "S", "D"];
const NOMBRES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const PALOMITA = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const FLECHA = `<svg class="semana-flecha" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;

/** Las 7 fechas (lunes a domingo) de la semana de `hoy`. */
export function fechasDeLaSemana(hoy: string): string[] {
  const d = new Date(`${hoy}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const f = new Date(d);
    f.setUTCDate(d.getUTCDate() + i);
    return f.toISOString().slice(0, 10);
  });
}

/**
 * "Tu semana": los 7 días con palomita en los que vino, en lugar de la tarjeta "Esta semana" y
 * del calendario del mes, para que Inicio quepa en una pantalla (entrenador, 2026-12-10). Al
 * tocarla se despliega el mes completo, con sus flechas, y al volver a tocarla se cierra.
 * `entrenamientosSemana` es null mientras no llegan sus sesiones.
 */
export function tarjetaSemana(
  asistencias: Asistencia[],
  hoy: string,
  entrenamientosSemana: number | null,
  abierta: boolean,
  mesVisible: string
): string {
  const porFecha = new Map(asistencias.map((a) => [a.fecha, a]));
  const dias = fechasDeLaSemana(hoy).map((fecha, i) => {
    const r = porFecha.get(fecha);
    const estado = r?.asistio ? "ok" : r?.justificada ? "just" : r ? "no" : "";
    const dicho = estado === "ok" ? ", viniste" : estado === "just" ? ", justificada" : estado === "no" ? ", faltaste" : "";
    const clases = ["semana-circulo", estado, fecha === hoy ? "hoy" : ""].filter(Boolean).join(" ");
    return `<span class="semana-dia${fecha === hoy ? " es-hoy" : ""}">
        <span class="semana-letra" aria-hidden="true">${LETRAS[i]}</span>
        <span class="${clases}" role="img" aria-label="${NOMBRES[i]} ${Number(fecha.slice(8))}${dicho}">${estado === "ok" ? PALOMITA : Number(fecha.slice(8))}</span>
      </span>`;
  }).join("");
  const cuenta = entrenamientosSemana ?? "—";
  return `
    <div class="tarjeta tu-semana${abierta ? " abierta" : ""}">
      <button type="button" class="semana-boton" id="semana-boton" aria-expanded="${abierta}"
              aria-label="Tu semana: ${cuenta} de ${OBJETIVO_SEMANAL} entrenamientos. ${abierta ? "Ocultar" : "Ver"} el mes">
        <span class="semana-cab">
          <span class="tarjeta-titulo">Tu semana</span>
          <span class="semana-cuenta"><strong>${cuenta}</strong> de ${OBJETIVO_SEMANAL}${FLECHA}</span>
        </span>
        <span class="semana-dias">${dias}</span>
      </button>
      ${abierta ? `<div class="semana-mes">${mesDelCalendario(asistencias, mesVisible, hoy)}</div>` : ""}
      ${
        asistencias.length === 0
          ? `<p class="accion-nota" style="text-align: center">
               Todavía no tienes asistencias · tu entrenador las registra después de cada sesión.
             </p>`
          : ""
      }
    </div>`;
}
