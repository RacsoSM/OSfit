/**
 * Vidas extra en los juegos del Arcade (entrenador, 2026-12-06): al morir, seguir la misma
 * partida gastando una vida guardada (comprada antes en la tienda) o comprando una ahí mismo.
 * Lo que cuenta vidas y monedas es el servidor (`usarVida` y `comprarVida` en functions); aquí
 * solo se pinta el botón y se lleva la cuenta de cuántas veces se siguió en esta partida.
 *
 * Mientras la tienda se prueba solo la ve el administrador: los juegos de los demás no reciben
 * `ApiVidas` y no muestran nada.
 */
import { MONEDA } from "../semanaArcade";

/** GEMELO: `PRECIO_VIDA` en `functions/src/tiendaArcade.ts`. */
export const PRECIO_VIDA = 3;
/** Para que el marcador no se gane a puro comprar: hasta 3 vidas por partida. */
export const MAX_CONTINUAR = 3;

export interface Bolsa {
  vidas: number; monedas: number;
  /** Pug activo con la revivida gratis de hoy sin usar (poderes de las mascotas). */
  siesta?: boolean;
}
export interface ApiVidas {
  cargar: () => Promise<Bolsa>;
  /** Gasta una guardada o, con `comprar`, paga una y la usa. Devuelve cómo queda la bolsa. */
  usar: (comprar: boolean) => Promise<Bolsa>;
}

export interface EstadoVidas {
  bolsa: Bolsa | null;
  /** Cuántas se usaron en esta partida. */
  usadas: number;
  ocupado: boolean;
  error: string;
}

const MENSAJES: Record<string, string> = {
  sin_monedas: "No te alcanzan las monedas.",
  sin_vidas: "Ya no tienes vidas guardadas.",
};

/** El bloque "seguir" de la pantalla de fin; `attr` es el `data-*` de los botones del juego. */
export function htmlSeguir(e: EstadoVidas, attr: string): string {
  if (!e.bolsa) return "";
  if (e.usadas >= MAX_CONTINUAR) return `<p class="jd-capa-nota vidas">Ya usaste ${MAX_CONTINUAR} vidas en esta partida.</p>`;
  const error = e.error ? `<p class="jd-capa-nota error">${e.error}</p>` : "";
  const { vidas, monedas } = e.bolsa;
  const espera = e.ocupado ? " disabled" : "";
  // La Siesta del Pug va antes que las vidas guardadas: el servidor también la usa primero.
  if (e.bolsa.siesta) {
    return `${error}<button type="button" class="jd-boton vida" data-${attr}="usar-vida"${espera}>❤️ Revivir gratis (Siesta)</button>
      <p class="jd-capa-nota vidas">Tu Pug te regala una revivida al día</p>`;
  }
  if (vidas > 0) {
    return `${error}<button type="button" class="jd-boton vida" data-${attr}="usar-vida"${espera}>❤️ Revivir</button>
      <p class="jd-capa-nota vidas">Te ${vidas === 1 ? "queda 1 vida" : `quedan ${vidas} vidas`}</p>`;
  }
  if (monedas >= PRECIO_VIDA) {
    return `${error}<button type="button" class="jd-boton vida" data-${attr}="comprar-vida"${espera}>❤️ Revivir · ${MONEDA} ${PRECIO_VIDA}</button>
      <p class="jd-capa-nota vidas">Compra una vida y sigue esta partida</p>`;
  }
  return `${error}<p class="jd-capa-nota vidas">Sin vidas ni monedas para revivir.</p>`;
}

/**
 * Lo que comparte cada juego: cargar la bolsa al abrirlo, reiniciar la cuenta en cada partida y
 * gastar una vida. `revivir` solo corre si sigue siendo la misma partida cuando el servidor
 * contesta (si en eso tocó Reintentar, la vida ya se cobró pero no revive otra partida).
 */
export function crearVidas(alCambiar: () => void) {
  let api: ApiVidas | undefined;
  const e: EstadoVidas = { bolsa: null, usadas: 0, ocupado: false, error: "" };
  let partida = 0;
  const cargar = () => {
    const a = api;
    a?.cargar().then((b) => { if (a === api) { e.bolsa = b; alCambiar(); } }, () => {});
  };
  return {
    estado: e,
    /** Se llama en cada repintado (llega un objeto nuevo cada vez): solo carga al conectarse. */
    conectar(a: ApiVidas | undefined): void {
      const antes = api;
      api = a;
      if (!a) { e.bolsa = null; return; }
      if (!antes) cargar();
    },
    nuevaPartida(): void { partida++; e.usadas = 0; e.error = ""; },
    /** Al morir se vuelve a pedir la bolsa: pudo comprar vidas en la tienda con el juego abierto. */
    alMorir(): void { e.error = ""; cargar(); },
    html(attr: string): string { return api ? htmlSeguir(e, attr) : ""; },
    async usar(comprar: boolean, revivir: () => void): Promise<void> {
      if (!api || e.ocupado || e.usadas >= MAX_CONTINUAR) return;
      const mia = partida;
      e.ocupado = true; e.error = "";
      alCambiar();
      try {
        e.bolsa = await api.usar(comprar);
        if (mia === partida) { e.usadas++; revivir(); }
      } catch (err) {
        const codigo = (err as { message?: string })?.message ?? "";
        e.error = MENSAJES[codigo] ?? "No se pudo usar la vida. Intenta de nuevo.";
        cargar();
      } finally {
        e.ocupado = false;
        alCambiar();
      }
    },
  };
}
export type Vidas = ReturnType<typeof crearVidas>;
