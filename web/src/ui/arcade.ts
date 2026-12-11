import { escapar } from "./tarjetaDia";
import { botonAtras } from "./botonAtras";
import type { TablaDiscos } from "./juegoDiscos";
import { conectarTiendaArcade, htmlTiendaArcade, type ApiTienda } from "./tiendaArcade";
export { recargarTiendaArcade, restarMonedasTienda } from "./tiendaArcade";
import { ICONO_ROBOS, abrirRobos, precargarRobos, type ApiRobos } from "./robosArcade";
import { abrirMisiones, botonMisiones, porReclamar, precargarMisiones, type ApiMisiones } from "./misionesArcade";
export { misionesDesactualizadas } from "./misionesArcade";

/**
 * El Arcade (entrenador, 2026-11-24, diseño "B · Arcade neón"): la ventana del menú que reúne los
 * minijuegos, a toda la pantalla. Cada juego es una pantalla de maquinita con su imagen y su
 * "CAMPEÓN" (el #1 de sus Records) en grande, con su puntuación, y tu propio récord. Tocarla abre el juego,
 * que es una subventana del Arcade ("atrás" regresa aquí).
 *
 * Las tablas se piden al entrar (`cargarArcade`) y se recuerdan en el teléfono, en las mismas
 * llaves que usan los juegos: así el Arcade y cada juego se ven al día sin esperar.
 */

export interface JuegoArcade {
  /** La ventana del juego. */
  ventana: "juego" | "kettlebell" | "boxjump" | "pesarun" | "turboshake" | "hitit";
  nombre: string;
  imagen: string;
  /** Dónde guarda el teléfono su tabla. */
  llave: string;
  /** El color del neón de su marco. */
  neon: "cian" | "rosa" | "lima" | "naranja" | "morado";
  nuevo?: boolean;
  /** En pruebas: solo la ve quien tiene `esAdministrador` (Hit It, 2026-12-11). */
  soloAdministrador?: boolean;
}

/** Del más nuevo al más viejo (entrenador, 2026-12-10): el juego recién salido va hasta arriba. */
export const JUEGOS_ARCADE: readonly JuegoArcade[] = [
  { ventana: "hitit", nombre: "Hit It", imagen: "/arcade/hitit.svg", llave: "osfit:hitit-tabla", neon: "rosa", soloAdministrador: true },
  { ventana: "turboshake", nombre: "Turbo Shake", imagen: "/arcade/turboshake.svg", llave: "osfit:turboshake-tabla", neon: "morado", nuevo: true },
  { ventana: "pesarun", nombre: "Correle pa", imagen: "/arcade/pesarun.webp", llave: "osfit:pesarun-tabla", neon: "naranja" },
  { ventana: "boxjump", nombre: "Jumper", imagen: "/arcade/boxjump.webp?v=3", llave: "osfit:boxjump-tabla", neon: "lima" },
  { ventana: "kettlebell", nombre: "Fit Bird", imagen: "/arcade/kettlebell.webp?v=3", llave: "osfit:kettlebell-tabla", neon: "rosa" },
  { ventana: "juego", nombre: "Torre de discos", imagen: "/arcade/torre.webp", llave: "osfit:torre-tabla", neon: "cian" },
];

function tablaDe(llave: string): TablaDiscos | null {
  try {
    const t = JSON.parse(globalThis.localStorage?.getItem(llave) ?? "null") as TablaDiscos | null;
    return t && Array.isArray(t.filas) && typeof t.tuMejor === "number" ? t : null;
  } catch { return null; }
}

/** Cuántas letras del nombre del campeón caben en la tarjeta. */
export const MAX_NOMBRE = 18;

/** Hasta 18 letras del nombre completo (entrenador, 2026-11-25); antes era "Jose J.". */
function nombreCorto(nombre: string): string {
  return nombre.trim().replace(/\s+/g, " ").slice(0, MAX_NOMBRE).trimEnd();
}

/**
 * Los renglones del campeón ("👑 Jessica Morales Ib") y su puntuación, o la invitación a
 * estrenarlo. Con empate en el primer lugar (entrenador, 2026-11-27) salen los dos, cada uno en
 * su renglón con su nombre hasta 18 letras; si empatan más de dos, el segundo lleva "+1", "+2".
 */
export function hiScore(t: TablaDiscos | null): { quien: string[]; puntos: string } {
  const campeon = t?.filas[0];
  if (!campeon) return { quien: [t ? "¡Sé el primer campeón!" : "Cargando…"], puntos: "" };
  const primeros = t!.filas.filter((f) => f.puesto === 1);
  const quien = primeros.slice(0, 2).map((f) => `👑 ${nombreCorto(f.nombre)}`);
  if (primeros.length > 2) quien[1] += ` +${primeros.length - 2}`;
  return { quien, puntos: String(campeon.puntos) };
}

/**
 * La corona azul del campeón de la semana (entrenador, 2026-12-07): dibujada, porque el emoji
 * no se puede pintar de otro color.
 */
const CORONA_AZUL = `<svg class="ar-corona-azul" viewBox="0 0 24 18" aria-hidden="true" focusable="false"><path d="M2 16 1 4l6 5 5-8 5 8 6-5-1 12z" fill="#4aa8ff" stroke="#bfe2ff" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

/**
 * Los campeones de la semana, debajo de los de siempre (entrenador, 2026-12-07): con empate
 * salen los dos, igual que en `hiScore`. Sin tabla de la semana no hay renglón.
 */
export function hiSemana(t: TablaDiscos | null): { quien: string[]; puntos: string } | null {
  const s = t?.semana;
  if (!s) return null;
  const primeros = s.filas.filter((f) => f.puesto === 1);
  if (primeros.length === 0) return { quien: ["Nadie esta semana"], puntos: "" };
  const quien = primeros.slice(0, 2).map((f) => nombreCorto(f.nombre));
  if (primeros.length > 2) quien[1] += ` +${primeros.length - 2}`;
  return { quien, puntos: String(primeros[0].puntos) };
}

/**
 * `tienda`: el nombre de quien ve la tienda (por ahora solo el administrador), o null sin
 * tienda. Con ella, el ☰ no sale en el Arcade y en su lugar van las monedas.
 */
export function ventanaArcade(tablas: Readonly<Record<string, TablaDiscos | null>> = {}, tienda: string | null = null, esAdministrador = false): string {
  const tarjetas = JUEGOS_ARCADE.filter((j) => !j.soloAdministrador || esAdministrador).map((j) => {
    const t = tablas[j.llave] ?? tablaDe(j.llave);
    const hi = hiScore(t);
    const sem = hiSemana(t);
    const tuyo = t && t.tuMejor > 0
      ? `Tu récord ${t.tuMejor}${t.filas.find((f) => f.esTuyo) ? ` · #${t.filas.find((f) => f.esTuyo)!.puesto}` : ""}`
      : "Todavía no juegas";
    return `
      <button type="button" class="ar-maquina ${j.neon}" data-arcade="${j.ventana}" aria-label="Jugar ${escapar(j.nombre)}">
        ${j.nuevo ? `<span class="ar-nuevo">¡NUEVO!</span>` : ""}
        <span class="ar-pantalla"><img src="${j.imagen}" alt="" loading="lazy" decoding="async"></span>
        <span class="ar-nombre">${escapar(j.nombre)}</span>
        <span class="ar-titulo-campeon">CAMPEÓN</span>
        <span class="ar-hi"><span class="ar-campeones">${hi.quien.map((q) => `<span>${escapar(q)}</span>`).join("")}</span><b>${hi.puntos}</b></span>
        ${sem ? `<span class="ar-hi ar-semana" aria-label="Campeón de la semana"><span class="ar-campeones">${sem.quien.map((q) => `<span>${CORONA_AZUL}${escapar(q)}</span>`).join("")}</span><b>${sem.puntos}</b></span>` : ""}
        <span class="ar-tuyo"><span>${escapar(tuyo)}</span><span class="ar-jugar">JUGAR ▶</span></span>
      </button>`;
  }).join("");
  return `
    <div class="arcade${tienda !== null ? " con-tienda" : ""}">
      ${botonAtras(`data-arcade-inicio`)}
      ${tienda !== null ? htmlTiendaArcade(tienda, `<button type="button" class="ar-barra-boton ar-robos-boton" data-robos-abrir aria-label="Robos">${ICONO_ROBOS}<small>ROBOS</small></button>`, botonMisiones(porReclamar())) : ""}
      <div class="ar-marquesina"><b>ARCADE</b><span>OSFIT · INSERT COIN</span></div>
      ${tarjetas}
    </div>`;
}

/**
 * `alInicio`: la flecha de arriba a la izquierda regresa a Inicio (entrenador, 2026-12-01; sin
 * la barra de abajo en el Arcade no había un camino a la vista).
 */
export function conectarArcade(abrir: (ventana: JuegoArcade["ventana"]) => void, alInicio: () => void = () => {}, tienda: Omit<ApiTienda, "alPonerBanner"> | null = null, robos: ApiRobos | null = null, misiones: ApiMisiones | null = null): void {
  if (tienda) conectarTiendaArcade({ ...tienda, alPonerBanner: bannerEnLasTablas });
  // Robos (entrenador, 2026-12-06): el cuadrito debajo del de la tienda, solo con la tienda.
  if (robos) {
    precargarRobos(robos);
    document.querySelector<HTMLElement>("#contenido [data-robos-abrir]")?.addEventListener("click", () => abrirRobos(robos));
  }
  // Misiones (entrenador, 2026-12-08): el cuadrito arriba de la tienda, con su puntito.
  if (misiones) {
    precargarMisiones(misiones);
    document.querySelector<HTMLElement>("#contenido [data-misiones-abrir]")?.addEventListener("click", () => abrirMisiones(misiones));
  }
  document.querySelectorAll<HTMLElement>("#contenido [data-arcade]").forEach((b) =>
    b.addEventListener("click", () => abrir(b.dataset.arcade as JuegoArcade["ventana"])));
  document.querySelector<HTMLElement>("#contenido [data-arcade-inicio]")?.addEventListener("click", alInicio);
}

/** Pide las tablas de todos los juegos, las recuerda en el teléfono y repinta. */
export async function cargarArcade(pedir: Readonly<Record<string, () => Promise<TablaDiscos>>>, repintar: () => void): Promise<void> {
  await Promise.all(JUEGOS_ARCADE.map(async (j) => {
    const f = pedir[j.llave];
    if (!f) return;
    try {
      const t = await f();
      globalThis.localStorage?.setItem(j.llave, JSON.stringify(t));
    } catch { /* se queda la que ya tenía el teléfono */ }
  }));
  repintar();
}

/** Al ponerse o quitarse un banner, el renglón propio de cada marcador guardado ya lo trae. */
function bannerEnLasTablas(banner: string | null): void {
  for (const j of JUEGOS_ARCADE) {
    const t = tablaDe(j.llave);
    if (!t) continue;
    for (const f of t.filas) if (f.esTuyo) { if (banner) f.banner = banner; else delete f.banner; }
    try { globalThis.localStorage?.setItem(j.llave, JSON.stringify(t)); } catch { /* modo privado */ }
  }
}
