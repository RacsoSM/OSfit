import type { DatosAdministrador, FilaUso } from "../acciones";
import { escapar } from "./tarjetaDia";

/**
 * Administrador (entrenador, 2026-12-03): solo para quien tiene `esAdministrador` en su perfil.
 * Cuántas veces entra cada quien a la app y al Arcade y en qué juego lleva más intentos, y quién ha entrado
 * a Mi rutina, y cuánto jugó cada quien por fecha. Los datos los junta `datosAdministrador` en functions; se piden al entrar y con
 * "Actualizar".
 */

type Estado =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "listo"; datos: DatosAdministrador };

let estado: Estado = { estado: "cargando" };
let pedido = 0;

export function pedirAdministrador(cargar: () => Promise<DatosAdministrador>, repintar: () => void): void {
  const este = ++pedido;
  if (estado.estado === "error") estado = { estado: "cargando" };
  cargar().then(
    (datos) => { if (este === pedido) { estado = { estado: "listo", datos }; repintar(); } },
    () => { if (este === pedido && estado.estado !== "listo") { estado = { estado: "error" }; repintar(); } },
  );
}

/** Para las pruebas. */
export function _ponerAdministrador(e: Estado): void {
  estado = e;
}

export function cuando(ms: number | null): string {
  if (ms === null) return "—";
  return new Date(ms).toLocaleString("es-MX", {
    timeZone: "America/Mazatlan", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
}

const totalIntentos = (f: FilaUso): number => Object.values(f.intentos).reduce((a, b) => a + b, 0);

/** El juego con más intentos de esta persona (con empate, el primero de la lista de juegos). */
export function juegoFavorito(f: FilaUso, juegos: DatosAdministrador["juegos"]): { nombre: string; intentos: number } | null {
  let mejor: { nombre: string; intentos: number } | null = null;
  for (const j of juegos) {
    const n = f.intentos[j.clave] ?? 0;
    if (n > 0 && (!mejor || n > mejor.intentos)) mejor = { nombre: j.nombre, intentos: n };
  }
  return mejor;
}

/** Cuántos días salen en "Por fecha". */
export const DIAS_POR_FECHA = 14;

/** "mié 3 dic" de una fecha AAAA-MM-DD (a mediodía UTC: el mismo día en Mazatlán). */
export function fechaCorta(fecha: string): string {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-MX", { timeZone: "America/Mazatlan", weekday: "short", day: "numeric", month: "short" });
}

/** Los días con partidas, del más reciente al más viejo, con quién jugó y cuánto. */
export function intentosPorFecha(datos: DatosAdministrador, cuantos = DIAS_POR_FECHA) {
  const fechas = [...new Set(datos.filas.flatMap((f) => Object.keys(f.porDia)))].sort().reverse().slice(0, cuantos);
  return fechas.map((fecha) => {
    const personas = datos.filas
      .map((f) => {
        const dia = f.porDia[fecha] ?? {};
        const juegos = datos.juegos.map((j) => ({ nombre: j.nombre, intentos: dia[j.clave] ?? 0 }))
          .filter((j) => j.intentos > 0).sort((a, b) => b.intentos - a.intentos);
        return { nombre: f.nombre, total: juegos.reduce((s, j) => s + j.intentos, 0), juegos };
      })
      .filter((p) => p.total > 0)
      .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"));
    return { fecha, total: personas.reduce((s, p) => s + p.total, 0), personas };
  });
}

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

function dato(valor: number | string, texto: string): string {
  return `<div class="adm-dato"><strong>${escapar(String(valor))}</strong><small>${escapar(texto)}</small></div>`;
}

export function ventanaAdministrador(): string {
  if (estado.estado === "cargando") return `<div class="tarjeta vacio"><p>Cargando…</p></div>`;
  if (estado.estado === "error") {
    return `
      <div class="tarjeta vacio">
        <p>No se pudieron cargar los datos.</p>
        <button type="button" class="boton secundario" id="adm-actualizar">Reintentar</button>
      </div>`;
  }
  const { juegos, filas } = estado.datos;
  const arcade = filas.filter((f) => f.arcade.veces > 0 || totalIntentos(f) > 0)
    .sort((a, b) => b.arcade.veces - a.arcade.veces || totalIntentos(b) - totalIntentos(a));
  const app = filas.filter((f) => f.app.veces > 0).sort((a, b) => b.app.veces - a.app.veces || a.nombre.localeCompare(b.nombre, "es"));
  const miRutina = filas.filter((f) => f.miRutina.veces > 0)
    .sort((a, b) => (b.miRutina.ultima ?? 0) - (a.miRutina.ultima ?? 0));
  const porJuego = juegos.map((j) => {
    const jugadores = filas.filter((f) => (f.intentos[j.clave] ?? 0) > 0)
      .sort((a, b) => (b.intentos[j.clave] ?? 0) - (a.intentos[j.clave] ?? 0));
    return { ...j, total: jugadores.reduce((s, f) => s + (f.intentos[j.clave] ?? 0), 0), jugadores };
  }).sort((a, b) => b.total - a.total);

  return `
    <div class="administrador">
      <div class="tarjeta adm-resumen">
        ${dato(filas.reduce((s, f) => s + f.app.veces, 0), "entradas a la app")}
        ${dato(filas.reduce((s, f) => s + f.arcade.veces, 0), "entradas al Arcade")}
        ${dato(filas.reduce((s, f) => s + totalIntentos(f), 0), "intentos en juegos")}
        ${dato(miRutina.length, miRutina.length === 1 ? "persona en Mi rutina" : "personas en Mi rutina")}
      </div>
      <p class="adm-nota">Las entradas a la app se cuentan desde octubre de 2026; las del Arcade y Mi rutina y los intentos por fecha, desde el 3 de diciembre; los intentos por juego, desde que existe cada juego.</p>

      <p class="accion-subtitulo">Entradas a la app</p>
      <div class="tarjeta adm-lista">
        ${app.length === 0 ? `<p class="adm-vacio">Nadie ha entrado todavía.</p>` : app.map((f) => `
          <div class="adm-fila">
            <div class="adm-fila-texto">
              <b>${escapar(f.nombre)}</b>
              <small>Última entrada: ${escapar(cuando(f.app.ultima))}</small>
            </div>
            <span class="adm-numero">${f.app.veces}<small>${f.app.veces === 1 ? "entrada" : "entradas"}</small></span>
          </div>`).join("")}
      </div>

      <p class="accion-subtitulo">Arcade por persona</p>
      <div class="tarjeta adm-lista">
        ${arcade.length === 0 ? `<p class="adm-vacio">Nadie ha entrado todavía.</p>` : arcade.map((f) => {
          const fav = juegoFavorito(f, juegos);
          return `
          <div class="adm-fila">
            <div class="adm-fila-texto">
              <b>${escapar(f.nombre)}</b>
              <small>${fav ? `Más intentos: ${escapar(fav.nombre)} (${fav.intentos})` : "Sin partidas"} · ${plural(totalIntentos(f), "intento", "intentos")}</small>
              <small>Última entrada: ${escapar(cuando(f.arcade.ultima))}</small>
            </div>
            <span class="adm-numero">${f.arcade.veces}<small>${f.arcade.veces === 1 ? "entrada" : "entradas"}</small></span>
          </div>`;
        }).join("")}
      </div>

      <p class="accion-subtitulo">Intentos por juego</p>
      <div class="tarjeta adm-lista">
        ${porJuego.map((j) => `
          <div class="adm-fila">
            <div class="adm-fila-texto">
              <b>${escapar(j.nombre)}</b>
              <small>${j.jugadores.length > 0 ? `${plural(j.jugadores.length, "persona", "personas")} · más intentos: ${escapar(j.jugadores[0].nombre)} (${j.jugadores[0].intentos[j.clave]})` : "Nadie lo ha jugado"}</small>
            </div>
            <span class="adm-numero">${j.total}<small>intentos</small></span>
          </div>`).join("")}
      </div>

      <p class="accion-subtitulo">Intentos por fecha</p>
      ${(() => {
        const dias = intentosPorFecha(estado.datos);
        if (dias.length === 0) return `<div class="tarjeta adm-lista"><p class="adm-vacio">Todavía no hay partidas por fecha.</p></div>`;
        return `<div class="tarjeta adm-lista">${dias.map((d, i) => `
          <details class="adm-dia"${i === 0 ? " open" : ""}>
            <summary class="adm-fila">
              <span class="adm-fila-texto"><b>${escapar(fechaCorta(d.fecha))}</b><small>${plural(d.personas.length, "persona", "personas")}</small></span>
              <span class="adm-numero">${d.total}<small>intentos</small></span>
              <span class="mr-flecha" aria-hidden="true">›</span>
            </summary>
            ${d.personas.map((p) => `
              <div class="adm-fila adm-sub">
                <span class="adm-fila-texto"><b>${escapar(p.nombre)}</b><small>${escapar(p.juegos.map((j) => `${j.nombre} ${j.intentos}`).join(" · "))}</small></span>
                <span class="adm-numero">${p.total}</span>
              </div>`).join("")}
          </details>`).join("")}</div>`;
      })()}

      <p class="accion-subtitulo">Mi rutina</p>
      <div class="tarjeta adm-lista">
        ${miRutina.length === 0 ? `<p class="adm-vacio">Nadie ha entrado todavía.</p>` : miRutina.map((f) => `
          <div class="adm-fila">
            <div class="adm-fila-texto">
              <b>${escapar(f.nombre)}</b>
              <small>Última entrada: ${escapar(cuando(f.miRutina.ultima))}</small>
            </div>
            <span class="adm-numero">${f.miRutina.veces}<small>${f.miRutina.veces === 1 ? "entrada" : "entradas"}</small></span>
          </div>`).join("")}
      </div>

      <button type="button" class="boton secundario" id="adm-actualizar">Actualizar</button>
    </div>`;
}

export function conectarAdministrador(recargar: () => void): void {
  document.querySelector("#adm-actualizar")?.addEventListener("click", () => {
    estado = { estado: "cargando" };
    recargar();
  });
}
