/**
 * Con el teclado abierto, la barra de abajo se esconde (entrenador, 2026-12-10). En iPhone, al
 * escribir (p. ej. en el buscador de ejercicios), Safari deja lo fijo al fondo flotando a media
 * pantalla mientras se desplaza; en Android se queda encima del teclado comiéndose lo que se ve.
 *
 * Se marca `<html class="teclado">` mientras un campo de texto tiene el foco, solo en pantallas
 * táctiles (en la computadora no hay teclado en pantalla). Al pasar de un campo a otro no
 * parpadea: el foco se revisa después de soltarlo.
 */

const NO_ESCRIBEN = new Set(["button", "checkbox", "radio", "range", "color", "file", "submit", "reset", "image", "hidden"]);

/** Si ese elemento abre el teclado al enfocarlo. */
export function abreTeclado(el: Element | null): boolean {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly;
  if (el instanceof HTMLInputElement) return !el.readOnly && !NO_ESCRIBEN.has(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

let vigilando = false;

export function vigilarTeclado(doc: Document = document, tactil = globalThis.matchMedia?.("(pointer: coarse)").matches ?? false): void {
  if (!tactil || vigilando) return;
  vigilando = true;
  const raiz = doc.documentElement;
  const win = doc.defaultView;
  let abierto = false;
  const revisar = () => {
    const ahora = abreTeclado(doc.activeElement);
    raiz.classList.toggle("teclado", ahora);
    if (abierto && !ahora) reasentarVista(win);
    abierto = ahora;
  };
  doc.addEventListener("focusin", revisar);
  doc.addEventListener("focusout", () => setTimeout(revisar, 0));
  // Si la vista visible vuelve a su tamaño completo sin teclado (cerrado con "OK" o deslizando),
  // también se reasienta.
  win?.visualViewport?.addEventListener("resize", () => {
    const v = win.visualViewport;
    if (v && !abierto && Math.abs(v.height - win.innerHeight) < 2) reasentarVista(win);
  });
}

/**
 * iPhone (página instalada): al cerrarse el teclado Safari a veces deja la vista de diseño
 * encogida y lo fijo al fondo (la barra de abajo) queda a media pantalla, con el contenido
 * pasando por debajo (clienta, 2026-12-17). Mover el scroll 1 px y devolverlo lo obliga a
 * recalcularla. Se repite porque la animación del teclado tarda en terminar.
 */
export function reasentarVista(win: Window | null | undefined): void {
  if (!win) return;
  for (const ms of [50, 350, 800]) {
    setTimeout(() => {
      const y = win.scrollY;
      win.scrollTo(win.scrollX, y + 1);
      win.scrollTo(win.scrollX, y);
    }, ms);
  }
}
