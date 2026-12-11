/**
 * Los premios del cofre de jefe de Hit It (entrenador, 2026-12-11): justo después de abrirlo, cada
 * cosa que salió tiene su propia celebración a pantalla completa, una tras otra: las monedas que
 * llegan, la vida extra, el comodín y el banner nuevo. Se cierran solas o con un toque.
 */
import type { PremioCofre } from "../acciones";
import { CORAZON } from "../semanaArcade";
import { escapar } from "./tarjetaDia";
import { CARTA, nombreDeBanner, renglon } from "./tiendaArcade";
import { mostrarAnimacionMonedas } from "./animacionMonedas";

/** Lo que dura cada celebración si no se toca. */
export const MS_PREMIO = 2600;

export type PasoPremio =
  | { tipo: "monedas"; n: number }
  | { tipo: "vidas"; n: number }
  | { tipo: "comodines"; n: number }
  | { tipo: "banner"; id: string };

/** Las celebraciones que tocan, en orden: monedas, vidas, comodines y al final cada banner nuevo. */
export function pasosDePremios(premios: readonly PremioCofre[]): PasoPremio[] {
  const suma = (f: (p: PremioCofre) => number): number => premios.reduce((s, p) => s + f(p), 0);
  const pasos: PasoPremio[] = [];
  const monedas = suma((p) => p.monedas), vidas = suma((p) => p.vidas), comodines = suma((p) => p.comodines ?? 0);
  if (monedas > 0) pasos.push({ tipo: "monedas", n: monedas });
  if (vidas > 0) pasos.push({ tipo: "vidas", n: vidas });
  if (comodines > 0) pasos.push({ tipo: "comodines", n: comodines });
  for (const p of premios) for (const id of p.bannersDados ?? []) pasos.push({ tipo: "banner", id });
  return pasos;
}

const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;

export function htmlPremio(p: Exclude<PasoPremio, { tipo: "monedas" }>, nombre: string): string {
  if (p.tipo === "vidas") {
    const flotan = Array.from({ length: 7 }, (_, i) => `<span class="pc-mini" style="--i:${i}">${CORAZON}</span>`).join("");
    return `<div class="pc-escena pc-vida"><div class="pc-aura"></div>${flotan}<span class="pc-grande pc-corazon">${CORAZON}</span>
      <p class="pc-cifra">+${p.n}</p><p class="pc-titulo">${p.n === 1 ? "¡Vida extra!" : "¡Vidas extra!"}</p>
      <p class="pc-sub">Para seguir cuando choques.</p></div>`;
  }
  if (p.tipo === "comodines") {
    return `<div class="pc-escena pc-comodin"><div class="pc-aura"></div><span class="pc-grande pc-carta">${CARTA}</span>
      <p class="pc-cifra">+${p.n}</p><p class="pc-titulo">${p.n === 1 ? "¡Comodín!" : "¡Comodines!"}</p>
      <p class="pc-sub">Sirve para revivir tu racha.</p></div>`;
  }
  return `<div class="pc-escena pc-banner"><div class="pc-aura"></div>
    <p class="pc-titulo">¡Banner nuevo!</p>
    <div class="pc-muestra">${renglon(p.id, nombre.trim() || "Tu nombre")}</div>
    <p class="pc-sub">${escapar(nombreDeBanner(p.id))}</p></div>`;
}

let corriendo = false;

/** Muestra las celebraciones una tras otra y avisa al terminar. Una nueva llamada mientras corre se ignora. */
export function mostrarPremiosCofre(premios: readonly PremioCofre[], nombre: string, alTerminar?: () => void): void {
  const pasos = pasosDePremios(premios);
  if (corriendo || pasos.length === 0) { alTerminar?.(); return; }
  corriendo = true;
  let i = 0;
  const siguiente = (): void => {
    const p = pasos[i++];
    if (!p) { corriendo = false; alTerminar?.(); return; }
    if (p.tipo === "monedas") {
      mostrarAnimacionMonedas({ tipo: "recibiste", monedas: p.n, nombre: "", titulo: "¡Monedas del cofre!", sub: `Ganaste ${plural(p.n, "moneda", "monedas")}` });
      const espera = (): void => { if (document.getElementById("animacion-monedas")) setTimeout(espera, 120); else siguiente(); };
      setTimeout(espera, 200);
      return;
    }
    const raiz = document.createElement("div");
    raiz.className = "pc-fondo";
    raiz.setAttribute("role", "status");
    raiz.innerHTML = htmlPremio(p, nombre);
    document.body.appendChild(raiz);
    navigator.vibrate?.(p.tipo === "banner" ? [20, 30, 20, 30, 40] : [20, 40, 20]);
    let listo = false;
    const quitar = (): void => { if (listo) return; listo = true; raiz.remove(); siguiente(); };
    raiz.addEventListener("click", quitar);
    setTimeout(quitar, MS_PREMIO);
  };
  siguiente();
}
