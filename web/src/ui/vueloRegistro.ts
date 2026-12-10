/**
 * La animación de Registro al elegir un ejercicio: su GIF despega del grid, se eleva, vuela en
 * arco y aterriza en la miniatura de la tarjeta nueva del entrenamiento, mientras la pantalla
 * nueva aparece debajo. Al llegar, la tarjeta se ilumina un instante.
 *
 * Se hace con un clon del GIF fijo en pantalla (`position: fixed`, colgado de `body`): el grid
 * desaparece en cuanto se repinta, y el clon tiene que sobrevivir a ese repintado. La
 * trayectoria es una cuenta pura (`trayectoria`) para poder probarla sin DOM.
 *
 * Con "reducir movimiento" activado en el teléfono no hay vuelo: la tarjeta solo aparece.
 */

export interface Caja { left: number; top: number; width: number; height: number; }
export interface Punto { x: number; y: number; escala: number; }

/** Cuánto sube el arco sobre la recta, en px. Con tope para que un recorrido largo no salga volando. */
const ALTURA_ARCO = 40;

/**
 * Los desplazamientos (con origen en la esquina superior izquierda del clon) a medio camino y
 * al final. El punto medio va por encima de la recta: así el GIF describe un arco y no una
 * línea, que es lo que hace que se lea como "lo lancé hacia allá".
 */
export function trayectoria(desde: Caja, hasta: Caja): { medio: Punto; fin: Punto } {
  const fin: Punto = {
    x: hasta.left - desde.left,
    y: hasta.top - desde.top,
    escala: hasta.width / desde.width,
  };
  const arco = Math.min(ALTURA_ARCO, Math.abs(fin.y) * 0.25 + 20);
  return {
    medio: { x: fin.x / 2, y: fin.y / 2 - arco, escala: (1 + fin.escala) / 2 },
    fin,
  };
}

function sinMovimiento(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const ELEVADO = 1.06;
const SOMBRA = "0 18px 40px rgba(0, 0, 0, 0.45)";

/**
 * Despega el GIF tocado: deja un clon fijo exactamente encima y lo eleva un poco. Devuelve el
 * clon para `aterrizar`, o null si no hay animación (reducir movimiento, sin `animate`).
 */
export function despegar(origen: HTMLElement | null): HTMLElement | null {
  if (!origen || sinMovimiento() || typeof origen.animate !== "function") return null;
  const r = origen.getBoundingClientRect();
  const clon = origen.cloneNode(true) as HTMLElement;
  clon.removeAttribute("loading");
  clon.classList.add("registro-vuelo");
  Object.assign(clon.style, {
    position: "fixed", left: `${r.left}px`, top: `${r.top}px`,
    width: `${r.width}px`, height: `${r.height}px`, margin: "0",
  });
  document.body.appendChild(clon);
  clon.animate(
    [{ transform: "scale(1)", boxShadow: "none" }, { transform: `scale(${ELEVADO})`, boxShadow: SOMBRA }],
    { duration: 140, easing: "ease-out", fill: "forwards" }
  );
  return clon;
}

/**
 * Lleva el clon hasta el GIF de la tarjeta activa (la recién elegida en el grid, o la que se
 * abrió desde su fila comprimida). El destino se esconde mientras el clon vuela
 * y aparece justo cuando aterriza, para que se vea como el mismo objeto. Si no hubo despegue,
 * solo trae la tarjeta a la vista.
 */
export function aterrizar(
  clon: HTMLElement | null,
  tarjeta: HTMLElement | null,
  desdeAbajo = true,
  lateral = false
): void {
  const destino = tarjeta?.querySelector<HTMLElement>(".registro-ej-gif") ?? null;
  // Instantáneo y antes de medir: el clon está fijo en pantalla, así que mover la página no
  // lo afecta, y el destino tiene que estar ya donde va a quedar. Lo justo para que se vea el
  // GIF de la tarjeta, y luego la tira de arriba: antes se llevaba la tarjeta hasta arriba y la
  // pantalla brincaba, dejando la tira y el reloj cortados (entrenador, 2026-12-10).
  destino?.scrollIntoView({ block: "nearest" });
  tarjeta?.closest("#registro")?.querySelector(".registro-tira")?.scrollIntoView({ block: "nearest" });

  if (!clon || !tarjeta || !destino) {
    clon?.remove();
    return;
  }

  const desde: Caja = {
    left: parseFloat(clon.style.left), top: parseFloat(clon.style.top),
    width: parseFloat(clon.style.width), height: parseFloat(clon.style.height),
  };
  const { medio, fin } = trayectoria(desde, destino.getBoundingClientRect());
  // El redondeo se escala junto con el clon: para que al aterrizar coincida con el del destino
  // hay que dividirlo entre la escala. Sin esto, un GIF chico que crece se vuelve un círculo.
  const radioDestino = parseFloat(getComputedStyle(destino).borderRadius) || 10;
  const radioOrigen = parseFloat(getComputedStyle(clon).borderRadius) || 10;
  destino.style.visibility = "hidden";

  // Una sola cosa en movimiento: el GIF. La pantalla nueva solo aparece (sin que la tarjeta
  // se deslice a la vez), salvo al deslizar de lado, que sí entra de lado como un carrusel.
  const contenido = tarjeta.closest<HTMLElement>("#registro");
  contenido?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  if (lateral) {
    tarjeta.animate(
      [{ opacity: 0, transform: `translateX(${desdeAbajo ? 40 : -40}px)` }, { opacity: 1, transform: "none" }],
      { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
  }
  const miniatura = contenido?.querySelector<HTMLElement>(
    `.registro-tira-ej[data-activar="${tarjeta.dataset.indice}"] .registro-tira-gif`
  );

  const vuelo = clon.animate(
    [
      { transform: `translate(0, 0) scale(${ELEVADO})`, boxShadow: SOMBRA, borderRadius: `${radioOrigen}px` },
      {
        transform: `translate(${medio.x}px, ${medio.y}px) scale(${medio.escala})`, boxShadow: SOMBRA,
        borderRadius: `${(radioOrigen + radioDestino) / 2 / medio.escala}px`, offset: 0.55,
      },
      {
        transform: `translate(${fin.x}px, ${fin.y}px) scale(${fin.escala})`, boxShadow: "none",
        borderRadius: `${radioDestino / fin.escala}px`,
      },
    ],
    { duration: 480, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
  );
  const terminar = () => {
    destino.style.visibility = "";
    clon.remove();
    tarjeta.animate(
      [
        { boxShadow: "0 0 0 0 color-mix(in srgb, var(--primario) 55%, transparent)" },
        { boxShadow: "0 0 0 10px color-mix(in srgb, var(--primario) 0%, transparent)" },
      ],
      { duration: 650, easing: "ease-out" }
    );
    // Su miniatura en la tira hace un pequeño "pop": ahí quedó.
    miniatura?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }],
      { duration: 320, easing: "ease-out" }
    );
  };
  vuelo.onfinish = terminar;
  vuelo.oncancel = terminar;
}

const PALOMITA = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

/**
 * Opción A del entrenador (2026-12-10), al elegir del banco: primero una palomita sobre lo que
 * tocó, para confirmar. Devuelve false si no hay animación (reducir movimiento): entonces se
 * pasa directo al entrenamiento.
 */
export function marcarElegidos(elegidos: (HTMLElement | null)[]): boolean {
  const hay = elegidos.filter((x): x is HTMLElement => !!x);
  if (hay.length === 0 || sinMovimiento()) return false;
  for (const el of hay) {
    el.insertAdjacentHTML("beforeend", `<span class="registro-elegido-ok" aria-hidden="true"><span>${PALOMITA}</span></span>`);
  }
  return true;
}

/**
 * Y luego, ya en el entrenamiento: la pantalla aparece, la tarjeta sube desde abajo como una
 * hoja y, si el ejercicio es nuevo, su miniatura entra en la tira deslizándose. Nada vuela.
 */
export function subirDesdeBanco(tarjeta: HTMLElement | null, nueva: boolean): void {
  tarjeta?.querySelector<HTMLElement>(".registro-ej-gif")?.scrollIntoView({ block: "nearest" });
  const contenido = tarjeta?.closest<HTMLElement>("#registro") ?? null;
  contenido?.querySelector(".registro-tira")?.scrollIntoView({ block: "nearest" });
  if (!tarjeta || sinMovimiento() || typeof tarjeta.animate !== "function") return;

  const suave = "cubic-bezier(.2,.85,.25,1)";
  contenido?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  const distancia = Math.max(160, innerHeight - tarjeta.getBoundingClientRect().top);
  // Por encima de los botones de abajo mientras sube, como hoja.
  tarjeta.style.position = "relative";
  tarjeta.style.zIndex = "2";
  const subida = tarjeta.animate(
    [{ transform: `translateY(${distancia}px)` }, { transform: "none" }],
    { duration: 440, delay: 80, easing: suave, fill: "backwards" }
  );
  subida.onfinish = subida.oncancel = () => { tarjeta.style.position = ""; tarjeta.style.zIndex = ""; };
  if (!nueva) return;
  // La miniatura (o la pareja de la biserie) abre su lugar en la tira y entra desde la derecha.
  const boton = contenido?.querySelector<HTMLElement>(`.registro-tira-ej[data-activar="${tarjeta.dataset.indice}"]`);
  const mini = boton?.closest<HTMLElement>(".registro-tira-bis") ?? boton;
  if (!mini) return;
  const ancho = mini.offsetWidth;
  mini.animate(
    [
      { width: "0px", opacity: 0, transform: "translateX(18px)", overflow: "hidden" },
      { width: `${ancho}px`, opacity: 1, transform: "none", overflow: "hidden" },
    ],
    { duration: 380, delay: 260, easing: suave, fill: "backwards" }
  );
}
