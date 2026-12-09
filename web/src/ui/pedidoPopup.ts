/**
 * El pop-up de "te están pidiendo monedas" (entrenador, 2026-12-08: "cuando la persona a la que se
 * le pidió la moneda ingrese, que le salga un pop-up que diga eso, y el menú de rechazar o dar
 * menos y enviar un mensaje"). Sale en cualquier pantalla. Es el único lugar para responder (la
 * hoja de monedas ya no muestra lo que te piden): al abrir la app sale mientras siga pendiente, y
 * al volver a ella solo si es nuevo. Quien pide y quien da pueden mandar un mensaje.
 *
 * Vive en su propio contenedor dentro de `body`, fuera de `#contenido`: los repintados de la app
 * no lo borran. Usa los estilos de la hoja de monedas (`ar-mn-*`).
 */
import { escapar } from "./tarjetaDia";
import { celebracionPendiente, mostrarAnimacionMonedas, type MiPedido } from "./animacionMonedas";

export interface PedidoParaMi { de: string; nombre: string; cuantas: number; vence: string; mensaje?: string }

export interface ApiPopupPedido {
  /** Los pedidos que me hicieron y mi saldo (`misPedidos`). */
  cargar: () => Promise<{ paraMi: PedidoParaMi[]; mios?: MiPedido[]; monedas?: number }>;
  responder: (de: string, dar: number, mensaje: string) => Promise<{ dadas: number }>;
  /** Tras responder, con las que dio: para bajar el contador del Arcade y recargar su cartera. */
  alResponder?: (dadas: number) => void;
}

/** GEMELO: `TOPE_MENSAJE` en `functions/src/pedidosMonedas.ts`. */
const TOPE_MENSAJE = 80;
/** Compartida con la hoja de monedas (`ui/tiendaArcade.ts`): un pedido que ya salió no vuelve a abrir nada. */
const LLAVE_VISTOS = "osfit:pedidos-vistos";

const claveDe = (p: PedidoParaMi) => `${p.de}_${p.vence}`;

/**
 * El pedido por mostrar, y lo marca como visto; null si no hay. `aunqueVisto` (al abrir la app):
 * el primero pendiente; si no, el primero que todavía no se ha mostrado.
 */
export function pedidoPorMostrar(paraMi: readonly PedidoParaMi[], aunqueVisto = false): PedidoParaMi | null {
  try {
    const vistos = JSON.parse(globalThis.localStorage?.getItem(LLAVE_VISTOS) ?? "[]") as string[];
    const nuevo = aunqueVisto ? paraMi[0] : paraMi.find((p) => !vistos.includes(claveDe(p)));
    if (nuevo && vistos.includes(claveDe(nuevo))) return nuevo;
    if (!nuevo) return null;
    globalThis.localStorage?.setItem(LLAVE_VISTOS, JSON.stringify([...vistos, claveDe(nuevo)].slice(-50)));
    return nuevo;
  } catch {
    return null;
  }
}

interface Estado { pedido: PedidoParaMi; saldo: number; dar: number; mensaje: string; enviando: boolean; error: string | null }
let estado: Estado | null = null;
let pendientes: PedidoParaMi[] = [];
let animar = false;

/** Para las pruebas. */
export function _ponerPopup(e: { pedido: PedidoParaMi; saldo: number } | null): void {
  estado = e ? { ...e, dar: Math.min(e.pedido.cuantas, e.saldo), mensaje: "", enviando: false, error: null } : null;
  animar = !!e;
}

const tope = (e: Estado) => Math.min(e.pedido.cuantas, e.saldo);

export function htmlPopupPedido(): string {
  if (!estado) return "";
  const e = estado, max = tope(e), n = Math.max(0, Math.min(e.dar, max));
  const entra = animar;
  animar = false;
  const ocupado = e.enviando ? " disabled" : "";
  const monedas = (x: number) => `${x} ${x === 1 ? "moneda" : "monedas"}`;
  return `
    <div class="ar-mn-fondo" data-pp="cerrar">
      <section class="ar-mn-hoja${entra ? " entra" : ""}" role="dialog" aria-modal="true" aria-label="Te piden monedas">
        <header><h3>Te piden monedas</h3>
          <button type="button" class="ar-mn-cerrar" data-pp="cerrar" aria-label="Cerrar">✕</button></header>
        <div class="ar-mn-pedido">
          <p><b>${escapar(e.pedido.nombre)}</b> te está pidiendo ${monedas(e.pedido.cuantas)}${e.pedido.mensaje ? `<small class="ar-mn-mensaje">«${escapar(e.pedido.mensaje)}»</small>` : ""}</p>
          ${max > 0 ? `<div class="ar-mn-cuantas grande">
            <button type="button" data-pp="menos"${n <= 1 ? " disabled" : ""} aria-label="Menos">−</button>
            <b data-pp-n>${n}</b>
            <button type="button" data-pp="mas"${n >= max ? " disabled" : ""} aria-label="Más">+</button>
          </div>` : `<p class="ar-mn-nota">No tienes monedas para darle.</p>`}
          <input class="pp-mensaje" type="text" data-pp-mensaje maxlength="${TOPE_MENSAJE}" placeholder="Mensaje (opcional)" value="${escapar(e.mensaje)}" aria-label="Mensaje para ${escapar(e.pedido.nombre)}">
          ${e.error ? `<p class="ar-mn-aviso" role="status">${escapar(e.error)}</p>` : ""}
          <div class="ar-mn-pedido-botones">
            <button type="button" class="ar-mn-boton" data-pp="no"${ocupado}>Ahora no</button>
            ${max > 0 ? `<button type="button" class="ar-mn-boton si" data-pp="dar"${ocupado}>Enviar ${n}</button>` : ""}
          </div>
        </div>
        <p class="ar-mn-nota">Si lo cierras, te lo volvemos a mostrar la próxima vez que entres a la app.</p>
      </section>
    </div>`;
}

const ID_RAIZ = "pedido-popup";

function pintar(api: ApiPopupPedido): void {
  let raiz = document.getElementById(ID_RAIZ);
  if (!estado) { raiz?.remove(); return; }
  if (!raiz) { raiz = document.createElement("div"); raiz.id = ID_RAIZ; document.body.appendChild(raiz); }
  raiz.innerHTML = htmlPopupPedido();
  raiz.querySelector<HTMLInputElement>("[data-pp-mensaje]")?.addEventListener("input", (ev) => {
    if (estado) estado.mensaje = (ev.target as HTMLInputElement).value;
  });
  // El fondo cierra solo si el toque empezó y terminó en él: uno que empieza en la hoja (p. ej.
  // al seleccionar el mensaje) y se suelta afuera no lo cierra.
  const fondo = raiz.querySelector<HTMLElement>(".ar-mn-fondo");
  let empezoEnFondo = false;
  fondo?.addEventListener("pointerdown", (ev) => { empezoEnFondo = ev.target === fondo; });
  raiz.querySelectorAll<HTMLElement>("[data-pp]").forEach((el) => el.addEventListener("click", (ev) => {
    const que = el.dataset.pp;
    if (el === fondo && (ev.target !== fondo || !empezoEnFondo)) return;
    ev.stopPropagation();
    if (!estado) return;
    if (que === "cerrar") { siguiente(api); return; }
    if (que === "menos" || que === "mas") {
      estado.dar = Math.max(1, Math.min(tope(estado), estado.dar + (que === "mas" ? 1 : -1)));
      // Sin repintar: rehacer la hoja quitaba el campo del mensaje con el teclado abierto, el
      // teclado se cerraba, la hoja bajaba y el siguiente toque caía en el fondo y la cerraba
      // (entrenador, 2026-12-09: "quiere dar menos y pone un mensaje, se cierra el pop-up").
      actualizarCuantas(raiz!, estado);
      return;
    }
    if (que === "dar" || que === "no") void responder(api, que === "dar");
  }));
}

/** Cambia solo la cifra y los botones de "cuántas"; el resto de la hoja (y el mensaje con su foco) se queda. */
function actualizarCuantas(raiz: HTMLElement, e: Estado): void {
  const max = tope(e), n = Math.max(0, Math.min(e.dar, max));
  const cifra = raiz.querySelector<HTMLElement>("[data-pp-n]");
  if (cifra) cifra.textContent = String(n);
  const enviar = raiz.querySelector<HTMLElement>('[data-pp="dar"]');
  if (enviar) enviar.textContent = `Enviar ${n}`;
  const menos = raiz.querySelector<HTMLButtonElement>('[data-pp="menos"]');
  const mas = raiz.querySelector<HTMLButtonElement>('[data-pp="mas"]');
  if (menos) menos.disabled = n <= 1;
  if (mas) mas.disabled = n >= max;
}

/** Cierra este y, si hay otro pedido sin mostrar, lo muestra. */
function siguiente(api: ApiPopupPedido): void {
  const saldo = estado?.saldo ?? 0;
  const otro = pedidoPorMostrar(pendientes);
  _ponerPopup(otro ? { pedido: otro, saldo } : null);
  pintar(api);
}

async function responder(api: ApiPopupPedido, dar: boolean): Promise<void> {
  if (!estado || estado.enviando) return;
  const e = estado;
  e.enviando = true; e.error = null; pintar(api);
  try {
    const r = await api.responder(e.pedido.de, dar ? Math.max(0, Math.min(e.dar, tope(e))) : 0, e.mensaje.trim());
    e.saldo -= r.dadas;
    // Que se note que salieron de tu cartera (entrenador, 2026-12-08).
    if (r.dadas > 0) mostrarAnimacionMonedas({ tipo: "diste", monedas: r.dadas, nombre: e.pedido.nombre });
    pendientes = pendientes.filter((p) => p.de !== e.pedido.de);
    api.alResponder?.(r.dadas);
    siguiente(api);
  } catch {
    e.enviando = false;
    e.error = "No se pudo. Revisa tu conexión e inténtalo otra vez.";
    pintar(api);
  }
}

/**
 * Al abrir la app (`alAbrir`: el primero pendiente) y al volver a ella (solo uno nuevo): pide
 * los pedidos y lo muestra. Si ya hay uno en pantalla, no hace nada.
 */
export function revisarPedidos(api: ApiPopupPedido, alAbrir = false): void {
  if (estado) return;
  api.cargar().then((r) => {
    if (estado) return;
    pendientes = r.paraMi;
    const nuevo = pedidoPorMostrar(r.paraMi, alAbrir);
    if (!nuevo) {
      // Sin nada que responder: si te aceptaron un pedido, se celebra (una vez por pedido).
      const dado = celebracionPendiente(r.mios ?? []);
      if (dado) mostrarAnimacionMonedas({ tipo: "recibiste", monedas: dado.dadas, nombre: dado.nombre, ...(dado.mensaje ? { mensaje: dado.mensaje } : {}) });
      return;
    }
    _ponerPopup({ pedido: nuevo, saldo: r.monedas ?? 0 });
    pintar(api);
  }, () => { /* sin conexión: ya saldrá la próxima vez */ });
}
