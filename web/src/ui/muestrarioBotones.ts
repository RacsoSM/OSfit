/**
 * Muestrario de botones (entrenador, 2026-12-03): las 10 propuestas de estilo de botón, todas
 * en una pantalla y presionables, para escoger una antes de cambiar los botones de toda la app.
 * Solo la ven las cuentas de prueba (`soloCon: "pruebasMiRutina"`). Cuando se escoja, este
 * archivo, su entrada en `VENTANAS` y los estilos `mb-` se borran.
 *
 * Usa clases propias (`mb-`) y no `.boton`: así ni la prueba táctil (`body.estilo-tactil`) ni
 * los estilos de siempre se mezclan con las propuestas.
 */

const ICONOS: Record<string, string> = {
  lapiz: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  ok: '<path d="M5 12l5 5 9-10"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  play: '<path d="M7 5l12 7-12 7Z" fill="currentColor"/>',
};

function svg(nombre: string): string {
  return `<svg class="mb-svg" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre] ?? ""}</svg>`;
}

function icono(nombre: string, extra = ""): string {
  return `<button type="button" class="mb-i${extra ? ` ${extra}` : ""}" aria-label="${nombre}">${svg(nombre)}</button>`;
}

interface Propuesta {
  id: string;
  nombre: string;
  que: string;
  /** El principal y el secundario, por si llevan algo más que el texto. */
  principal?: string;
  secundario?: string;
  iconos: string[];
  /** El ícono que va con el color del tema (si alguno). */
  iconoDestacado?: string;
}

export const PROPUESTAS: readonly Propuesta[] = [
  { id: "A", nombre: "Tonal", que: "Principal sólido; el secundario es un tinte suave del color del tema.", iconos: ["lapiz", "mas", "flecha"] },
  { id: "B", nombre: "Contorno fino", que: "Píldoras; el secundario es solo una línea fina. El más ligero.", iconos: ["lapiz", "mas", "flecha"] },
  {
    id: "C", nombre: "Píldora con flecha", que: "Píldoras altas con la flecha en un círculo, que avanza al tocar.",
    principal: `Conoce tu rutina ideal<span class="mb-bola">${svg("flecha")}</span>`,
    secundario: `Armar la mía<span class="mb-bola">${svg("mas")}</span>`,
    iconos: ["lapiz", "mas", "flecha"],
  },
  { id: "D", nombre: "Cristal", que: "Superficies translúcidas con borde finito y un brillo arriba.", iconos: ["lapiz", "mas", "flecha"] },
  { id: "E", nombre: "Cristal líquido", que: "Como iOS 26: cápsulas translúcidas, y ✓ / ✕ como círculos.", iconos: ["cerrar", "lapiz", "mas", "ok"], iconoDestacado: "ok" },
  { id: "F", nombre: "Expresivo", que: "Como Android: redondos que al tocarlos se vuelven más cuadrados.", iconos: ["lapiz", "mas", "play"], iconoDestacado: "play" },
  { id: "G", nombre: "Deportivo", que: "Alto contraste: blanco, mayúsculas espaciadas; el color solo en lo clave.", iconos: ["lapiz", "mas", "play"], iconoDestacado: "play" },
  {
    id: "H", nombre: "Monocromo", que: "Todo en grises; el color es solo un puntito de luz.",
    principal: `<span>Conoce tu rutina ideal</span><span class="mb-punto"></span>`,
    secundario: `<span>Armar la mía</span><span class="mb-tenue">›</span>`,
    iconos: ["lapiz", "mas", "flecha"],
  },
  { id: "I", nombre: "Táctil", que: "Con un canto abajo: al tocarlo se hunde, como una tecla.", iconos: ["lapiz", "mas", "ok"] },
  { id: "J", nombre: "Borde degradado", que: "Fondo oscuro con borde finito en degradado del color del tema.", iconos: ["lapiz", "mas", "flecha"] },
];

function seccion(p: Propuesta): string {
  return `
    <section class="tarjeta mb-propuesta mb-${p.id}" aria-labelledby="mb-t-${p.id}">
      <p class="mb-titulo" id="mb-t-${p.id}">${p.id} · ${p.nombre}</p>
      <p class="mb-que">${p.que}</p>
      <button type="button" class="mb-b mb-p">${p.principal ?? "Conoce tu rutina ideal"}</button>
      <button type="button" class="mb-b mb-s">${p.secundario ?? "Armar la mía"}</button>
      <button type="button" class="mb-b mb-t">Regresar a mi rutina anterior</button>
      <div class="mb-iconos">${p.iconos.map((n) => icono(n, n === p.iconoDestacado ? "mb-dest" : "")).join("")}</div>
      <button type="button" class="mb-b mb-d">Eliminar entrenamiento</button>
      <button type="button" class="mb-b mb-p" disabled>Guardando…</button>
    </section>`;
}

export function ventanaMuestrario(): string {
  return `
    <div class="mb-muestrario" id="mb-muestrario">
      <p class="mb-intro">Toca los botones para sentir cada estilo. Todos usan el color de tu tema.</p>
      ${PROPUESTAS.map(seccion).join("")}
    </div>`;
}

/**
 * Safari de iPhone no aplica `:active` si nadie escucha los toques: con un `touchstart` vacío
 * en el contenedor, cada botón se ve presionado mientras el dedo está encima.
 */
export function conectarMuestrario(): void {
  document.querySelector("#mb-muestrario")?.addEventListener("touchstart", () => {}, { passive: true });
}
