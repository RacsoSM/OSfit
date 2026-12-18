import type { Unidad } from "../barras";
import { etiquetaUnidad } from "../barras";

/**
 * La hoja con dos ruedas para anotar una serie (entrenador, 2026-12-14): kg, barras o lb a la
 * izquierda y repeticiones a la derecha, en vez de teclear. Se abre al tocar el peso o las reps de
 * una serie, ya puesta en lo que recomienda la app; "Otro valor" deja escribir uno que no esté en
 * la rueda. Los valores y de dónde parte salen de `selectorSerie.ts`; esto solo los pinta.
 */

export interface Rueda { valores: number[]; indice: number }

export interface PedidoSelector {
  titulo: string;
  /** null en los de solo reps o segundos (corporales y de tiempo sin peso extra). */
  peso: { unidad: Unidad; unidades: readonly Unidad[]; rueda: Rueda; nota?: string } | null;
  reps: { rueda: Rueda; etiqueta: string };
  /** Cambia la unidad (convierte lo ya anotado) y devuelve la rueda nueva, parada en el mismo peso. */
  cambiarUnidad(unidad: Unidad, valorActual: number): Rueda;
  /** "+ Peso extra", solo en corporales y de tiempo sin peso extra. */
  agregarExtra?: () => void;
  alListo(r: { peso: string | null; reps: string; unidad: Unidad }): void;
  alCerrar(): void;
}

const ALTO = 48;
const NOMBRE_UNIDAD: Record<Unidad, string> = { kg: "Kg", lb: "Lb", barras: "Barras" };

const texto = (n: number): string => String(Math.round(n * 100) / 100);

function pintarRueda(el: HTMLElement, r: Rueda): void {
  el.innerHTML = r.valores.map((v) => `<div class="sel-valor">${texto(v)}</div>`).join("");
  // Después de pintarla: antes de eso la rueda no tiene alto y el scroll se pierde.
  el.scrollTop = r.indice * ALTO;
  requestAnimationFrame(() => { el.scrollTop = r.indice * ALTO; });
}

/** Cada vez que la rueda cae en otro valor: "toc" en el número y una vibración corta (si el teléfono la tiene). */
function sentirCambios(el: HTMLElement, rueda: () => Rueda): void {
  let ultimo = -1;
  el.addEventListener("scroll", () => {
    const n = rueda().valores.length;
    const i = Math.min(n - 1, Math.max(0, Math.round(el.scrollTop / ALTO)));
    if (ultimo === -1) { ultimo = i; return; }
    if (i === ultimo) return;
    ultimo = i;
    const v = el.children[i] as HTMLElement | undefined;
    if (v) { v.classList.remove("toc"); void v.offsetWidth; v.classList.add("toc"); }
    navigator.vibrate?.(6);
  }, { passive: true });
}

const valorDe = (el: HTMLElement, r: Rueda): number => r.valores[Math.min(r.valores.length - 1, Math.max(0, Math.round(el.scrollTop / ALTO)))];

export function abrirSelector(p: PedidoSelector): void {
  document.querySelector("#selector-serie")?.remove();
  let unidad: Unidad | null = p.peso?.unidad ?? null;
  let ruedaPeso = p.peso?.rueda ?? null;
  const unidades = p.peso?.unidades ?? [];
  const botonesUnidad = unidades.length > 1
    ? `<div class="sel-unidad" role="group" aria-label="Unidad del peso">${unidades.map((u) =>
      `<button type="button" data-sel-unidad="${u}" aria-pressed="${u === unidad}" class="${u === unidad ? "activa" : ""}">${NOMBRE_UNIDAD[u]}</button>`).join("")}</div>`
    : `<span class="sel-cab-texto">${p.peso ? etiquetaUnidad(p.peso.unidad) : ""}</span>`;
  document.body.insertAdjacentHTML("beforeend", `
    <div id="selector-serie" class="sel-velo" role="dialog" aria-modal="true" aria-label="${p.titulo.replace(/"/g, "&quot;")}">
      <div class="sel-hoja">
        <div class="sel-asa"></div>
        <p class="sel-titulo">${p.titulo.replace(/</g, "&lt;")}</p>
        <div class="sel-ruedas">
          <div class="sel-marco"></div>
          ${p.peso ? `<div class="sel-col"><div class="sel-cab" id="sel-cab-peso">${botonesUnidad}</div><div class="sel-rueda" id="sel-peso" tabindex="0" aria-label="Peso"></div></div><div class="sel-por">×</div>` : ""}
          <div class="sel-col"><div class="sel-cab"><span class="sel-cab-texto">${p.reps.etiqueta}</span></div><div class="sel-rueda" id="sel-reps" tabindex="0" aria-label="${p.reps.etiqueta}"></div></div>
        </div>
        ${p.peso?.nota ? `<p class="sel-nota">${p.peso.nota.replace(/</g, "&lt;")}</p>` : ""}
        <div class="sel-otros">
          <button type="button" class="sel-enlace" id="sel-otro">Otro valor</button>
          ${p.agregarExtra ? `<button type="button" class="sel-enlace" id="sel-extra">+ Peso extra</button>` : ""}
        </div>
        <div class="sel-escribir" id="sel-escribir" hidden>
          ${p.peso ? `<input id="sel-escr-peso" inputmode="decimal" autocomplete="off" placeholder="peso" aria-label="Peso">` : ""}
          <input id="sel-escr-reps" inputmode="numeric" autocomplete="off" placeholder="${p.reps.etiqueta}" aria-label="${p.reps.etiqueta}">
        </div>
        <button type="button" class="sel-listo" id="sel-listo">Listo</button>
      </div>
    </div>`);
  const velo = document.querySelector<HTMLElement>("#selector-serie")!;
  const wPeso = velo.querySelector<HTMLElement>("#sel-peso");
  const wReps = velo.querySelector<HTMLElement>("#sel-reps")!;
  if (wPeso && ruedaPeso) pintarRueda(wPeso, ruedaPeso);
  pintarRueda(wReps, p.reps.rueda);
  // Primero se deja que las ruedas se coloquen en su valor inicial, luego se empieza a sentir.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (wPeso) sentirCambios(wPeso, () => ruedaPeso!);
    sentirCambios(wReps, () => p.reps.rueda);
  }));

  const cerrar = () => { velo.remove(); p.alCerrar(); };
  velo.addEventListener("click", (ev) => {
    const el = ev.target as HTMLElement;
    if (el === velo) { cerrar(); return; }
    const u = el.closest<HTMLElement>("[data-sel-unidad]")?.dataset.selUnidad as Unidad | undefined;
    if (u && wPeso && ruedaPeso && unidad && u !== unidad) {
      ruedaPeso = p.cambiarUnidad(u, valorDe(wPeso, ruedaPeso));
      unidad = u;
      pintarRueda(wPeso, ruedaPeso);
      velo.querySelectorAll<HTMLElement>("[data-sel-unidad]").forEach((b) => {
        const on = b.dataset.selUnidad === u;
        b.classList.toggle("activa", on);
        b.setAttribute("aria-pressed", String(on));
      });
      return;
    }
    if (el.closest("#sel-otro")) {
      const caja = velo.querySelector<HTMLElement>("#sel-escribir")!;
      caja.hidden = !caja.hidden;
      if (!caja.hidden) caja.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    if (el.closest("#sel-extra")) { velo.remove(); p.agregarExtra?.(); return; }
    if (el.closest("#sel-listo")) {
      const escrito = (id: string) => velo.querySelector<HTMLInputElement>(id)?.value.trim().replace(",", ".") ?? "";
      const pesoEscrito = escrito("#sel-escr-peso"), repsEscritas = escrito("#sel-escr-reps");
      const peso = !wPeso || !ruedaPeso ? null : pesoEscrito !== "" ? pesoEscrito : texto(valorDe(wPeso, ruedaPeso));
      const reps = repsEscritas !== "" ? repsEscritas : texto(valorDe(wReps, p.reps.rueda));
      velo.remove();
      p.alListo({ peso, reps, unidad: unidad ?? "kg" });
    }
  });
}
