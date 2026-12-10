import { ESTADOS, etiquetaEstado, type EstadoDia } from "../estadoDia";
import { escapar } from "./tarjetaDia";

/**
 * La hoja de "¿Cómo llegas hoy?" (entrenador, 2026-12-10): tres caritas de color y "Saltar por
 * hoy", desde abajo, al empezar a entrenar. Un toque y listo: no hay botón de confirmar ni más
 * preguntas ("se puede hacer tedioso"). Se cuelga de `body`, como `confirmar.ts`, para sobrevivir
 * a los repintados, y responde con una promesa.
 *
 * Las caritas son dibujos y no emojis: así se ven iguales en todos los teléfonos y con el color
 * de cada una (rojo, ámbar y verde de la paleta).
 */

/** La boca de cada carita: hacia abajo, recta, hacia arriba. */
const BOCA: Record<EstadoDia, string> = {
  cansado: "M19 43 Q30 33 41 43",
  normal: "M20 40 L40 40",
  energia: "M18 36 Q30 48 42 36",
};

export function carita(estado: EstadoDia): string {
  return `<svg class="carita carita-${estado}" viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="27"/><circle class="ojo" cx="21" cy="25" r="3.6"/><circle class="ojo" cx="39" cy="25" r="3.6"/>
    <path class="boca" d="${BOCA[estado]}"/></svg>`;
}

export function htmlHojaEstado(sexo: "H" | "M" | null | undefined): string {
  const botones = ESTADOS.map((e) => `
          <button type="button" class="estado-opcion" data-estado="${e}">${carita(e)}<span>${escapar(etiquetaEstado(e, sexo))}</span></button>`).join("");
  return `
    <div class="estado-velo entrando" data-estado="cerrar">
      <div class="estado-hoja" role="dialog" aria-modal="true" aria-labelledby="estado-titulo">
        <div class="estado-asa" aria-hidden="true"></div>
        <p class="estado-titulo" id="estado-titulo">¿Cómo llegas hoy?</p>
        <div class="estado-opciones">${botones}
        </div>
        <button type="button" class="estado-saltar" data-estado="saltar">Saltar por hoy</button>
      </div>
    </div>`;
}

/** La carita que tocó, "saltar", o null si cerró la hoja (tocar fuera o Escape): no se empieza. */
export function preguntarEstado(sexo: "H" | "M" | null | undefined): Promise<EstadoDia | "saltar" | null> {
  document.querySelector(".estado-velo")?.remove();
  document.body.insertAdjacentHTML("beforeend", htmlHojaEstado(sexo));
  const velo = document.querySelector<HTMLElement>(".estado-velo")!;
  return new Promise((resolver) => {
    const cerrar = (r: EstadoDia | "saltar" | null) => {
      velo.remove();
      document.removeEventListener("keydown", teclas);
      resolver(r);
    };
    const teclas = (ev: KeyboardEvent) => { if (ev.key === "Escape") cerrar(null); };
    document.addEventListener("keydown", teclas);
    velo.addEventListener("click", (ev) => {
      const t = ev.target as HTMLElement;
      const boton = t.closest<HTMLElement>("[data-estado]");
      // Dentro de la hoja, fuera de los botones, no hace nada.
      if (!boton || (boton === velo && t !== velo)) return;
      const v = boton.dataset.estado;
      cerrar(v === "cerrar" ? null : (v as EstadoDia | "saltar"));
    });
  });
}
