import { registrarPremioPartidaHoy, type TipoPremioPartida } from "../monedaPartida";
import { reclamarPremioPartida } from "../acciones";
import { recargarTiendaArcade } from "./tiendaArcade";
import type { EstadoVidas } from "./vidasJuego";

/**
 * Dibujo y animaciones de los premios raros (moneda dorada o vida extra) en los 5 juegos del Arcade:
 * muy brillantes y notorios en el mapa, aviso grande en el centro al iniciar, y pausa con
 * transición hacia tu cuenta al recogerlos.
 */

export const DURACION_AVISO_MONEDA = 3.0;
export const DURACION_ANIM_MONEDA = 0.9;

/** Reclama el premio de inmediato en el servidor y actualiza la bolsa/tienda local. */
export function cobrarPremioPartida(
  tipo: TipoPremioPartida,
  vidas?: { estado: EstadoVidas },
): void {
  registrarPremioPartidaHoy(tipo);
  if (vidas?.estado.bolsa) {
    if (tipo === "vida") vidas.estado.bolsa.vidas += 1;
    else vidas.estado.bolsa.monedas += 1;
  }
  void reclamarPremioPartida({ tipo })
    .then((r) => {
      if (r.data.ok) recargarTiendaArcade();
    })
    .catch(() => {
      /* si falla la red, el servidor lo intenta de nuevo al terminar la partida */
    });
}

function pintarAuraYDestellos(
  c: CanvasRenderingContext2D,
  r: number,
  t: number,
  color0: string,
  color1: string,
  color2: string,
  colorAnillo: string,
): void {
  const pulso = 2.35 + Math.sin(t * 7) * 0.35;
  const gradExt = c.createRadialGradient(0, 0, r * 0.25, 0, 0, r * pulso);
  gradExt.addColorStop(0, color0);
  gradExt.addColorStop(0.38, color1);
  gradExt.addColorStop(0.7, color2);
  gradExt.addColorStop(1, "rgba(0, 0, 0, 0)");
  c.fillStyle = gradExt;
  c.beginPath();
  c.arc(0, 0, r * pulso, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = colorAnillo;
  c.lineWidth = Math.max(2, r * 0.14);
  c.beginPath();
  c.arc(0, 0, r * (1.38 + Math.sin(t * 9) * 0.14), 0, Math.PI * 2);
  c.stroke();

  c.fillStyle = "#ffffff";
  for (let i = 0; i < 4; i++) {
    const a = t * 2.8 + (i * Math.PI) / 2;
    const dx = Math.cos(a) * r * 1.55;
    const dy = Math.sin(a) * r * 1.55;
    const s = r * (0.36 + 0.16 * Math.sin(t * 9 + i));
    c.beginPath();
    c.moveTo(dx, dy - s);
    c.lineTo(dx + s * 0.3, dy - s * 0.3);
    c.lineTo(dx + s, dy);
    c.lineTo(dx + s * 0.3, dy + s * 0.3);
    c.lineTo(dx, dy + s);
    c.lineTo(dx - s * 0.3, dy + s * 0.3);
    c.lineTo(dx - s, dy);
    c.lineTo(dx - s * 0.3, dy - s * 0.3);
    c.closePath();
    c.fill();
  }
}

/** Moneda dorada o corazón de vida extra muy grande y brillante con aura doble y destellos. */
export function pintarPremioBrillante(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rBase: number,
  t: number,
  tipo: TipoPremioPartida = "moneda",
): void {
  const r = rBase * 1.42;
  c.save();
  c.translate(x, y);

  if (tipo === "vida") {
    pintarAuraYDestellos(
      c, r, t,
      "rgba(255, 210, 225, 0.95)",
      "rgba(255, 77, 125, 0.62)",
      "rgba(255, 45, 85, 0.25)",
      "rgba(255, 190, 210, 0.78)",
    );
    const latido = 1 + Math.sin(t * 8) * 0.08;
    c.scale(latido, latido);
    c.fillStyle = "#ff2d55";
    c.strokeStyle = "#fff0f5";
    c.lineWidth = Math.max(2, r * 0.14);
    c.beginPath();
    c.moveTo(0, r * 0.82);
    c.bezierCurveTo(-r * 1.15, r * 0.12, -r * 1.05, -r * 0.88, -r * 0.42, -r * 0.88);
    c.bezierCurveTo(-r * 0.1, -r * 0.88, 0, -r * 0.52, 0, -r * 0.42);
    c.bezierCurveTo(0, -r * 0.52, r * 0.1, -r * 0.88, r * 0.42, -r * 0.88);
    c.bezierCurveTo(r * 1.05, -r * 0.88, r * 1.15, r * 0.12, 0, r * 0.82);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = "rgba(255, 255, 255, 0.65)";
    c.beginPath();
    c.ellipse(-r * 0.36, -r * 0.36, r * 0.18, r * 0.1, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
    return;
  }

  pintarAuraYDestellos(
    c, r, t,
    "rgba(255, 250, 190, 0.95)",
    "rgba(255, 212, 59, 0.58)",
    "rgba(255, 175, 0, 0.24)",
    "rgba(255, 243, 160, 0.72)",
  );

  // Giro 3D horizontal
  const escalaX = Math.max(0.24, Math.abs(Math.cos(t * 4.5)));
  c.scale(escalaX, 1);

  c.fillStyle = "#f59f00";
  c.strokeStyle = "#fff9db";
  c.lineWidth = Math.max(1.8, r * 0.14);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = "#ffd43b";
  c.beginPath();
  c.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#fff3bf";
  c.fillRect(-r * 0.13, -r * 0.42, r * 0.26, r * 0.84);

  c.restore();
}

export const pintarMonedaBrillante = (c: CanvasRenderingContext2D, x: number, y: number, rBase: number, t: number): void =>
  pintarPremioBrillante(c, x, y, rBase, t, "moneda");

/**
 * Animación de pausa + transición: estallido luminoso, vuelo del premio hacia la esquina
 * superior derecha y letrero de que ya se sumó a tus cosas.
 */
export function pintarAnimacionPremio(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  progreso: number,
  tipo: TipoPremioPartida = "moneda",
  ancho?: number,
  alto?: number,
): void {
  const p = Math.max(0, Math.min(1, progreso));
  const esVida = tipo === "vida";
  c.save();

  // Breve oscurecimiento de pausa para que resalte el cobro
  if (ancho && alto) {
    const aFondo = p < 0.2 ? (p / 0.2) * 0.38 : (1 - p) * 0.45;
    c.fillStyle = `rgba(6, 4, 14, ${Math.max(0, aFondo)})`;
    c.fillRect(0, 0, ancho, alto);
  }

  for (let i = 0; i < 2; i++) {
    const q = Math.max(0, Math.min(1, p * 1.3 - i * 0.2));
    c.strokeStyle = i === 0 ? (esVida ? "#fff0f5" : "#fff9db") : (esVida ? "#ff4d7d" : "#ffd43b");
    c.globalAlpha = 1 - q;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(x, y, r * (0.8 + q * 3.8), 0, Math.PI * 2);
    c.stroke();
  }

  c.fillStyle = esVida ? "#ff6b93" : "#ffe066";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + p * 0.8;
    const dist = r * (0.6 + p * 3.6);
    c.globalAlpha = Math.max(0, 1 - p);
    c.beginPath();
    c.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, Math.max(2, r * 0.24 * (1 - p)), 0, Math.PI * 2);
    c.fill();
  }

  // Premio volando hacia la esquina superior derecha (transición a tu cuenta)
  if (ancho && alto && p > 0.15) {
    const q = (p - 0.15) / 0.85;
    const ease = 1 - (1 - q) * (1 - q);
    const tx = x + (ancho - 44 - x) * ease;
    const ty = y + (34 - y) * ease - Math.sin(q * Math.PI) * 45;
    c.globalAlpha = q > 0.85 ? (1 - q) / 0.15 : 1;
    pintarPremioBrillante(c, tx, ty, r * (1.15 - 0.35 * ease), p * 5, tipo);
  }

  const etiqueta = esVida ? "+1 ❤️ ¡Vida sumada!" : "+1 🪙 ¡Moneda sumada!";
  c.globalAlpha = p < 0.15 ? p / 0.15 : p > 0.78 ? (1 - p) / 0.22 : 1;
  c.font = `900 ${Math.max(18, Math.round(r * 1.25))}px system-ui`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineWidth = 5;
  c.strokeStyle = esVida ? "#4a0518" : "#422006";
  const cx = ancho ? ancho / 2 : x;
  const cy = (alto ? alto * 0.42 : y - r * 1.4) - p * 26;
  c.strokeText(etiqueta, cx, cy);
  c.fillStyle = esVida ? "#ff8aa8" : "#ffd43b";
  c.fillText(etiqueta, cx, cy);

  c.restore();
}

export const pintarAnimacionMoneda = (c: CanvasRenderingContext2D, x: number, y: number, r: number, progreso: number): void =>
  pintarAnimacionPremio(c, x, y, r, progreso, "moneda");

/** Aviso grande y muy llamativo en el centro de la pantalla al inicio de la partida. */
export function pintarAvisoPremio(
  c: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  t: number,
  tipo: TipoPremioPartida = "moneda",
): void {
  if (t < 0 || t >= DURACION_AVISO_MONEDA) return;
  const p = t / DURACION_AVISO_MONEDA;
  const alpha = p < 0.12 ? p / 0.12 : p > 0.8 ? (1 - p) / 0.2 : 1;
  const escala = p < 0.14 ? 0.85 + (p / 0.14) * 0.15 : 1;
  const cy = alto * 0.46;
  const esVida = tipo === "vida";

  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  c.translate(ancho / 2, cy);
  c.scale(escala, escala);

  const w = Math.min(ancho - 24, 340);
  const h = 76;

  // Resplandor exterior
  const grad = c.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.72);
  grad.addColorStop(0, esVida ? "rgba(255, 77, 125, 0.36)" : "rgba(255, 212, 59, 0.36)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  c.fillStyle = grad;
  c.beginPath();
  c.arc(0, 0, w * 0.72, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = esVida ? "rgba(38, 6, 20, 0.94)" : "rgba(28, 18, 4, 0.94)";
  c.strokeStyle = esVida ? "#ff4d7d" : "#ffd43b";
  c.lineWidth = 3.2;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 20);
  c.fill();
  c.stroke();

  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#ffffff";
  c.font = `800 ${ancho < 380 ? 13 : 14}px system-ui`;
  c.fillText(
    esVida ? "💖 Hay una vida extra tirada en algún lado" : "🪙 Hay una moneda tirada en algún lado",
    0,
    -11,
  );
  c.fillStyle = esVida ? "#ff8aa8" : "#ffd43b";
  c.fillText(esVida ? "de esta partida 💖" : "de esta partida ✨", 0, 13);
  c.restore();
}

export const pintarAvisoMoneda = (c: CanvasRenderingContext2D, ancho: number, alto: number, t: number): void =>
  pintarAvisoPremio(c, ancho, alto, t, "moneda");
