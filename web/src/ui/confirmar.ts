import { escapar } from "./tarjetaDia";

/**
 * La ventana de "¿estás seguro?" con el estilo de los demás pop-ups de la app (`.logro-velo`,
 * `.logro-aviso`), en lugar del `confirm()` del navegador, que sale gris y con el dominio
 * encima (entrenador, 2026-12-10). Se cuelga de `body` para sobrevivir a los repintados y
 * responde con una promesa: true si aceptó, false si canceló o tocó fuera.
 */
export interface OpcionesConfirmar {
  /** El texto del botón que acepta. */
  aceptar?: string;
  /** Para lo que borra: el botón de aceptar va en rojo. */
  peligro?: boolean;
}

export function ventanaConfirmar(texto: string, { aceptar = "Aceptar", peligro = false }: OpcionesConfirmar = {}): string {
  return `
    <div class="logro-velo confirmar-velo entrando" data-confirmar="no">
      <div class="logro-aviso tarjeta confirmar-aviso entrando" role="alertdialog" aria-modal="true" aria-labelledby="confirmar-texto">
        <p class="cd-titulo confirmar-texto" id="confirmar-texto">${escapar(texto)}</p>
        <div class="cd-botones">
          <button type="button" class="boton secundario" data-confirmar="no">Cancelar</button>
          <button type="button" class="boton${peligro ? " peligro" : ""}" data-confirmar="si">${escapar(aceptar)}</button>
        </div>
      </div>
    </div>`;
}

export function confirmar(texto: string, opciones: OpcionesConfirmar = {}): Promise<boolean> {
  document.querySelector(".confirmar-velo")?.remove();
  document.body.insertAdjacentHTML("beforeend", ventanaConfirmar(texto, opciones));
  const velo = document.querySelector<HTMLElement>(".confirmar-velo")!;
  return new Promise((resolver) => {
    const cerrar = (si: boolean) => {
      velo.remove();
      document.removeEventListener("keydown", teclas);
      resolver(si);
    };
    const teclas = (ev: KeyboardEvent) => { if (ev.key === "Escape") cerrar(false); };
    document.addEventListener("keydown", teclas);
    velo.addEventListener("click", (ev) => {
      const t = ev.target as HTMLElement;
      // Tocar fuera de la ventana cancela; tocar dentro (salvo los botones) no hace nada.
      const boton = t.closest<HTMLElement>("[data-confirmar]");
      if (!boton || (boton === velo && t !== velo)) return;
      cerrar(boton.dataset.confirmar === "si");
    });
    velo.querySelector<HTMLElement>('[data-confirmar="no"].boton')?.focus();
  });
}
