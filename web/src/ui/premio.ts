import { festejoDeConfeti } from "./confeti";

/**
 * El "premio" del resumen de un entrenamiento recién terminado (entrenador, 2026-12-03): las
 * partes entran escalonadas (`.con-premio` en `estilos.css`), sale una ráfaga de confeti desde
 * el título y los números suben contando. Solo la primera vez que se pinta el resumen, no en
 * cada repintado. Con "reducir movimiento" no hay nada de esto.
 */

/** Cuánto tarda en contar cada número. */
const MS_CONTAR = 900;
/** Lo que se tarda en entrar cada parte (lo mismo que `--premio-paso` en el CSS). */
const MS_PASO = 90;

const quieto = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

export function lanzarPremio(raiz: HTMLElement): void {
  if (quieto()) return;
  const titulo = raiz.querySelector<HTMLElement>(".resumen-titulo");
  if (titulo) {
    const r = titulo.getBoundingClientRect();
    const primario = getComputedStyle(document.documentElement).getPropertyValue("--primario").trim() || "#5AC8FA";
    const colores = [primario, primario, "#fab219", "#0ca30c", "#d03b3b", "#a78bfa", "#f0efec"];
    // Mucho confeti (entrenador, 2026-12-03): la ráfaga grande y, enseguida, una de cada lado.
    window.setTimeout(() => festejoDeConfeti(r.left + r.width / 2, r.top + r.height / 2, colores), 250);
    window.setTimeout(() => {
      festejoDeConfeti(window.innerWidth * 0.12, r.top + r.height, colores, 90);
      festejoDeConfeti(window.innerWidth * 0.88, r.top + r.height, colores, 90);
    }, 550);
  }
  subidaDeRango(raiz);
  const datos = raiz.querySelector<HTMLElement>(".resumen-datos");
  if (datos) {
    // Empieza cuando el bloque de los números ya entró.
    const orden = [...raiz.children].indexOf(datos);
    const espera = Math.max(0, orden) * MS_PASO + 200;
    datos.querySelectorAll<HTMLElement>("strong").forEach((el) => contar(el, espera));
  }
}

/** Los números del texto ("1,240 kg", "1 h 5 min") suben de 0 a su valor; el resto se queda. */
export function contar(el: HTMLElement, espera: number): void {
  const original = el.textContent ?? "";
  const partes = original.split(/(\d[\d,]*)/);
  if (partes.length === 1) return;
  const valores = partes.map((t, i) => (i % 2 === 1 ? Number(t.replace(/,/g, "")) : null));
  const conComas = partes.map((t) => t.includes(","));
  const escribir = (f: number) => {
    el.textContent = partes.map((t, i) => {
      const v = valores[i];
      if (v === null) return t;
      const n = Math.round(v * f);
      return conComas[i] || v >= 1000 ? n.toLocaleString("es-MX") : String(n);
    }).join("");
  };
  escribir(0);
  let inicio = 0;
  const paso = (ahora: number) => {
    if (!el.isConnected) return;
    if (inicio === 0) inicio = ahora;
    const t = Math.min(1, (ahora - inicio) / MS_CONTAR);
    escribir(1 - Math.pow(1 - t, 3));
    if (t < 1) requestAnimationFrame(paso); else el.textContent = original;
  };
  window.setTimeout(() => requestAnimationFrame(paso), espera);
}

/**
 * Si subió de rango, un segundo momento (entrenador, 2026-12-03): cuando ya entró la tarjeta
 * "¡Subiste de rango!", otra ráfaga desde ella y las insignias brillan (`.premio-brillo`).
 * Va después del confeti del título para que se sienta distinto a un entrenamiento normal.
 */
function subidaDeRango(raiz: HTMLElement): void {
  const tarjeta = raiz.querySelector<HTMLElement>(".resumen-subidas");
  if (!tarjeta) return;
  const orden = [...raiz.children].indexOf(tarjeta);
  const espera = Math.max(1300, Math.max(0, orden) * MS_PASO + 500);
  window.setTimeout(() => {
    if (!tarjeta.isConnected) return;
    tarjeta.classList.add("premio-brillo");
    const r = tarjeta.getBoundingClientRect();
    // Si quedó abajo de la pantalla, sale desde abajo de lo que se ve.
    const y = Math.min(r.top + 30, window.innerHeight - 40);
    const primario = getComputedStyle(document.documentElement).getPropertyValue("--primario").trim() || "#5AC8FA";
    const dorados = ["#fab219", "#ffd76a", "#f0efec", primario, "#fab219"];
    festejoDeConfeti(r.left + r.width / 2, y, dorados, 200);
    window.setTimeout(() => {
      festejoDeConfeti(window.innerWidth * 0.1, y, dorados, 80);
      festejoDeConfeti(window.innerWidth * 0.9, y, dorados, 80);
    }, 250);
  }, espera);
}
