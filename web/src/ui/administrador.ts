import type { DatosAdministrador, FilaUso } from "../acciones";
import { escapar } from "./tarjetaDia";

/**
 * Administrador (entrenador, 2026-12-03): solo para quien tiene `esAdministrador` en su perfil.
 * Cuántas veces entra cada quien al Arcade y en qué juego lleva más intentos, y quién ha entrado
 * a Mi rutina. Los datos los junta `datosAdministrador` en functions; se piden al entrar y con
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
        ${dato(filas.reduce((s, f) => s + f.arcade.veces, 0), "entradas al Arcade")}
        ${dato(filas.reduce((s, f) => s + totalIntentos(f), 0), "intentos en juegos")}
        ${dato(miRutina.length, miRutina.length === 1 ? "persona en Mi rutina" : "personas en Mi rutina")}
      </div>
      <p class="adm-nota">Las entradas se cuentan desde el 3 de diciembre de 2026; los intentos, desde que existe cada juego.</p>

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
