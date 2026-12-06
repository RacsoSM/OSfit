import { CASILLAS, GRADOS_POR_CASILLA, SECTORES, arcoDelSector } from "./ruletaGiro";

/**
 * La ruleta del atraco de Robos (entrenador, 2026-12-06; maqueta en
 * `docs/propuestas/robos-ruleta-atraco.html`): 4 gajos de ROBO y 4 de ATRAPADO, alternados. Usa la
 * MISMA geometría que la ruleta de la racha (`SECTORES` de `ruletaGiro.ts`, centro en 100,100),
 * así gira y frena con `girarLibre` y `frenar`: los gajos "rojo" son ROBO y los "negro" ATRAPADO.
 * El resultado lo decide el servidor (50/50 exacto); la rueda solo frena en un gajo de ese tipo.
 *
 * Al caer, todos los gajos se llenan del resultado, uno por uno desde el que quedó bajo el
 * puntero (como en la ruleta de la racha al ganar).
 */

export type Lado = "robo" | "atrapado";
export const ladoDe = (color: "rojo" | "negro"): Lado => (color === "rojo" ? "robo" : "atrapado");

/** Un punto a `r` del centro; 0° son las 12 y crece en horario. */
function punto(grados: number, r: number): [number, number] {
  const rad = ((grados - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(rad), 100 + r * Math.sin(rad)];
}

const BOLSA = `<path d="M-6.5 -2.5c-3.2 2.2-5 5.2-5 8.2 0 4.6 5 7 11.5 7s11.5-2.4 11.5-7c0-3-1.8-6-5-8.2z" fill="#5a3a06"/><path d="M-5 -3.2h10l2.6-5.4c-2.4-1.4-5-2-7.6-2s-5.2.6-7.6 2z" fill="#5a3a06"/><rect x="-5.6" y="-4.4" width="11.2" height="2.4" rx="1.2" fill="#3a2504"/><text y="8.4" text-anchor="middle" font-size="9.5" font-weight="900" fill="#ffd45c" font-family="system-ui,sans-serif">$</text>`;
const ESPOSAS = `<g fill="none" stroke="#9ec1ff" stroke-width="2.6"><circle cx="-5.6" cy="2" r="5"/><circle cx="5.6" cy="2" r="5"/></g><path d="M-1.5 -2.4h3" stroke="#9ec1ff" stroke-width="2.4"/>`;

const robo0 = (l: Lado) => l === "robo";

/** El dibujo de un gajo (fondo, icono y letrero) del lado que toca, girado a su ángulo. */
function gajo(i: number, lado: Lado, clase: string, extra = ""): string {
  const s = SECTORES[i]!;
  const medio = (s.desde + s.hasta) / 2;
  const [ix, iy] = punto(medio, 68);
  const [tx, ty] = punto(medio, robo0(lado) ? 47 : 51);
  const robo = lado === "robo";
  return `<g class="${clase} ${lado}"${extra}>
    <path class="rb-gajo" d="${arcoDelSector(s)}"></path>
    <g transform="translate(${ix.toFixed(2)} ${iy.toFixed(2)}) rotate(${medio})">${robo ? BOLSA : ESPOSAS}</g>
    <text class="rb-letrero" transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${medio})" text-anchor="middle" dominant-baseline="middle" font-size="${robo ? 9.5 : 6.1}">${robo ? "ROBO" : "ATRAPADO"}</text>
  </g>`;
}

/** Qué gajo queda bajo el puntero con la rueda girada `angulo` grados. */
export function gajoBajoElPuntero(angulo: number): number {
  const enLaRueda = (((360 - angulo) % 360) + 360) % 360;
  return Math.floor(enLaRueda / GRADOS_POR_CASILLA) % CASILLAS;
}

/** El orden del llenado: el gajo que cayó primero, luego hacia los dos lados. */
export function retrasoDelGajo(i: number, cayo: number): number {
  const d = Math.abs(i - cayo);
  return Math.min(d, CASILLAS - d);
}

/**
 * La rueda. `angulo`: dónde quedó (para que un repintado no la regrese a cero). `resultado`: si ya
 * cayó, el lado con el que se llenan todos los gajos.
 */
export function ruedaAtraco(angulo: number, resultado: Lado | null): string {
  const gajos = SECTORES.map((s, i) => gajo(i, s.color === "rojo" ? "robo" : "atrapado", "rb-casilla")).join("");
  const cayo = gajoBajoElPuntero(angulo);
  const llenos = resultado
    ? SECTORES.map((_, i) => gajo(i, resultado, "rb-lleno", ` style="animation-delay:${retrasoDelGajo(i, cayo) * 140}ms"`)).join("")
    : "";
  const varillas = SECTORES.map((s) => {
    const [x, y] = punto(s.desde, 84);
    return `<line x1="100" y1="100" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}" stroke="#2b1d04" stroke-width="1.6"></line>`;
  }).join("");
  const focos = Array.from({ length: 24 }, (_, i) => {
    const [x, y] = punto(i * 15 + 7.5, 91);
    return `<circle class="rb-foco ${i % 2 ? "impar" : "par"}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.4"></circle>`;
  }).join("");
  return `
    <svg class="rb-svg" viewBox="-14 -24 228 238" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rb-oro" x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0%" stop-color="#fff2a8"/><stop offset="35%" stop-color="#f6c534"/><stop offset="60%" stop-color="#c98a0c"/><stop offset="100%" stop-color="#f7cf45"/></linearGradient>
        <radialGradient id="rb-g-robo" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#ffe08a"/><stop offset="100%" stop-color="#c88a10"/></radialGradient>
        <radialGradient id="rb-g-atrapado" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#3a1630"/><stop offset="100%" stop-color="#150a1c"/></radialGradient>
        <filter id="rb-sombra" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.55"/></filter>
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#rb-oro)" filter="url(#rb-sombra)"></circle>
      <circle cx="100" cy="100" r="86" fill="#1a1208"></circle>
      <g class="ruleta-rueda rb-rueda" id="rb-rueda" style="transform: rotate(${angulo}deg)">
        ${gajos}${varillas}${llenos}
      </g>
      <circle cx="100" cy="100" r="84.5" fill="none" stroke="#2b1d04" stroke-width="2"></circle>
      ${focos}
      <g filter="url(#rb-sombra)"><path d="M100 22 L89.5 -1 Q100 -9 110.5 -1 Z" fill="url(#rb-oro)" stroke="#2a1b02" stroke-width="1.6"></path><circle cx="100" cy="4" r="3.6" fill="#fff" opacity="0.85"></circle></g>
    </svg>`;
}
