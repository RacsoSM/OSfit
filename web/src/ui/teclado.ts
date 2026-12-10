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
  const revisar = () => raiz.classList.toggle("teclado", abreTeclado(doc.activeElement));
  doc.addEventListener("focusin", revisar);
  doc.addEventListener("focusout", () => setTimeout(revisar, 0));
}
