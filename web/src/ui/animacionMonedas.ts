/**
 * Animaciones de dar y recibir monedas (entrenador, 2026-12-08: "que se note que perdiste una
 * moneda si la diste o que ganaste una moneda y que te aceptaron tu propuesta"). A pantalla
 * completa, encima de todo; se cierran solas o con un toque. Quien da la ve al tocar "Enviar" en el
 * pop-up (`pedidoPopup.ts`); quien pidió, al abrir o volver a la app, una vez por pedido aceptado.
 */
import { escapar } from "./tarjetaDia";
import { MONEDA } from "../semanaArcade";

export interface DatosAnimacion {
  tipo: "diste" | "recibiste"; monedas: number; nombre: string; mensaje?: string;
  /** Para usarla con otro motivo (una misión): el título y la línea de abajo, ya escritos. */
  titulo?: string; sub?: string;
}

/** Lo que dura en pantalla si no se toca. */
const MS_ANIMACION = 2800;
/** Compartida por teléfono: los pedidos aceptados que ya se celebraron. */
const LLAVE_CELEBRADOS = "osfit:pedidos-celebrados";

export interface MiPedido { para: string; nombre: string; cuantas: number; estado: string; dadas: number; gracias: boolean; creado?: string; mensaje?: string }

/** El primer pedido mío que me dieron y todavía no se celebró; lo marca como celebrado. */
export function celebracionPendiente(mios: readonly MiPedido[]): MiPedido | null {
  try {
    const vistos = JSON.parse(globalThis.localStorage?.getItem(LLAVE_CELEBRADOS) ?? "[]") as string[];
    const clave = (p: MiPedido) => `${p.para}_${p.creado ?? ""}`;
    const p = mios.find((x) => x.estado === "dado" && x.dadas > 0 && !vistos.includes(clave(x)));
    if (!p) return null;
    globalThis.localStorage?.setItem(LLAVE_CELEBRADOS, JSON.stringify([...vistos, clave(p)].slice(-50)));
    return p;
  } catch {
    return null;
  }
}

const plural = (n: number) => `${n} ${n === 1 ? "moneda" : "monedas"}`;

export function htmlAnimacionMonedas(d: DatosAnimacion): string {
  // Unas cuantas monedas para que se vea el movimiento: entre 3 y 8.
  const cuantas = Math.max(3, Math.min(8, d.monedas));
  const monedas = Array.from({ length: cuantas }, (_, i) =>
    `<span class="am-moneda" style="--i:${i};--x:${Math.round((i - (cuantas - 1) / 2) * 34)}px">${MONEDA}</span>`).join("");
  const diste = d.tipo === "diste";
  const titulo = d.titulo ? escapar(d.titulo) : diste
    ? `Le diste ${plural(d.monedas)} a <b>${escapar(d.nombre)}</b>`
    : `<b>${escapar(d.nombre)}</b> aceptó tu pedido`;
  const sub = d.sub !== undefined ? escapar(d.sub) : (diste ? "Salieron de tu cartera del Arcade." : `Ganaste ${plural(d.monedas)}`);
  return `
    <div class="am-fondo am-${d.tipo}" role="status" aria-live="polite" data-am-cerrar>
      <div class="am-escena">
        <div class="am-monedas">${monedas}</div>
        <p class="am-cifra">${diste ? "−" : "+"}${d.monedas}</p>
        <p class="am-titulo">${titulo}</p>
        <p class="am-sub">${sub}</p>
        ${d.mensaje ? `<p class="am-mensaje">«${escapar(d.mensaje)}»</p>` : ""}
      </div>
    </div>`;
}

const ID_RAIZ = "animacion-monedas";

/** Muestra la animación encima de todo; se quita sola o con un toque. */
export function mostrarAnimacionMonedas(d: DatosAnimacion): void {
  document.getElementById(ID_RAIZ)?.remove();
  const raiz = document.createElement("div");
  raiz.id = ID_RAIZ;
  raiz.innerHTML = htmlAnimacionMonedas(d);
  document.body.appendChild(raiz);
  navigator.vibrate?.(d.tipo === "diste" ? 30 : [20, 40, 20]);
  const quitar = () => raiz.remove();
  raiz.addEventListener("click", quitar);
  setTimeout(quitar, MS_ANIMACION);
}
