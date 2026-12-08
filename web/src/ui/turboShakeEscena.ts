import {
  ALTO_PASILLO,
  DURACION_ANIM_GRAVEDAD,
  DURACION_ANIM_VEHICULO,
  NOMBRES_VEHICULO,
  RADIO_JUGADOR,
  nivelDe,
  nuevoJuego,
  puntos,
  type JuegoTurboShake,
  type NombreZona,
  type TipoCapsula,
  zonaDe,
} from "../turboShake";
import { aspectoActual } from "./aspectosJuego";

/**
 * Renderizado horizontal panorámico y multicapa de Turbo Shake (entrenador, 2026-12-06):
 * escala al 100% del alto de la pantalla para aprovechar todo el formato horizontal y cambia
 * de escenario cada nivel (Arcade Neón → Forja → Terminal CRT → Cómic → Atardecer).
 */

interface TemaZona {
  cieloTop: string;
  cieloBot: string;
  techo: string;
  piso: string;
  lineaBorde: string;
  acentoBorde: string;
  detalleFondo: "ventanas" | "vigas" | "matrix" | "arcos";
  colorRayo: string;
  nucleoRayo: string;
  colorScoop: string;
  bordeScoop: string;
  colorChorroA: string;
  colorChorroB: string;
  colorCuerpo: string;
  bordeCuerpo: string;
  colorTermo: string;
  colorOjo: string;
  colorAlerta: string;
  contornoComic: boolean;
}

const TEMAS: Readonly<Record<NombreZona, TemaZona>> = {
  "Arcade Neón": {
    cieloTop: "#090517",
    cieloBot: "#1b1035",
    techo: "#0b0718",
    piso: "#0b0718",
    lineaBorde: "#00e5ff",
    acentoBorde: "#b388ff",
    detalleFondo: "ventanas",
    colorRayo: "#ff2e93",
    nucleoRayo: "#ffffff",
    colorScoop: "#ffe600",
    bordeScoop: "#ffffff",
    colorChorroA: "#00e5ff",
    colorChorroB: "#b388ff",
    colorCuerpo: "#2d254c",
    bordeCuerpo: "#b388ff",
    colorTermo: "#7c4dff",
    colorOjo: "#ffffff",
    colorAlerta: "#ff2e93",
    contornoComic: false,
  },
  Forja: {
    cieloTop: "#140605",
    cieloBot: "#3b0f08",
    techo: "#1b100d",
    piso: "#1b100d",
    lineaBorde: "#ff5400",
    acentoBorde: "#ffbd00",
    detalleFondo: "vigas",
    colorRayo: "#ff5400",
    nucleoRayo: "#fff3b0",
    colorScoop: "#ffbd00",
    bordeScoop: "#ffffff",
    colorChorroA: "#ff5400",
    colorChorroB: "#ffbd00",
    colorCuerpo: "#4b5563",
    bordeCuerpo: "#9ca3af",
    colorTermo: "#b91c1c",
    colorOjo: "#ffbd00",
    colorAlerta: "#ff5400",
    contornoComic: false,
  },
  "Terminal CRT": {
    cieloTop: "#030b05",
    cieloBot: "#081c0d",
    techo: "#040d06",
    piso: "#040d06",
    lineaBorde: "#00ff66",
    acentoBorde: "#0f3818",
    detalleFondo: "matrix",
    colorRayo: "#ff3b5c",
    nucleoRayo: "#ffd6de",
    colorScoop: "#b7ffd8",
    bordeScoop: "#00ff66",
    colorChorroA: "#00ff66",
    colorChorroB: "#b7ffd8",
    colorCuerpo: "#0f3818",
    bordeCuerpo: "#00ff66",
    colorTermo: "#0a2a12",
    colorOjo: "#b7ffd8",
    colorAlerta: "#ff3b5c",
    contornoComic: false,
  },
  Atardecer: {
    cieloTop: "#3d2c5e",
    cieloBot: "#f7b267",
    techo: "#1b1526",
    piso: "#1b1526",
    lineaBorde: "#fff1d0",
    acentoBorde: "#d96b6b",
    detalleFondo: "arcos",
    colorRayo: "#1b1526",
    nucleoRayo: "#fff1d0",
    colorScoop: "#fff1d0",
    bordeScoop: "#d96b6b",
    colorChorroA: "#fff1d0",
    colorChorroB: "#f7b267",
    colorCuerpo: "#1b1526",
    bordeCuerpo: "#fff1d0",
    colorTermo: "#2c223d",
    colorOjo: "#fff1d0",
    colorAlerta: "#1b1526",
    contornoComic: false,
  },
};

const CAPSULA_ESTILO: Readonly<Record<TipoCapsula, { color: string; fondo: string }>> = {
  bici: { color: "#00e5ff", fondo: "#042f40" },
  gravedad: { color: "#c084fc", fondo: "#2e1065" },
  pajaro: { color: "#ff8a3d", fondo: "#431407" },
  teletransporte: { color: "#9dff5c", fondo: "#143601" },
  iman: { color: "#ffbe0b", fondo: "#422006" },
  escudo: { color: "#38bdf8", fondo: "#082f49" },
};

const DURACION_TRANSICION = 2.4;
let zonaAct: NombreZona = "Arcade Neón";
let zonaPrev: NombreZona = "Arcade Neón";
let inicioTransicion = -10;

function lerpHex(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

function mezclarTema(a: TemaZona, b: TemaZona, t: number): TemaZona {
  if (t >= 1) return b;
  return {
    ...b,
    cieloTop: lerpHex(a.cieloTop, b.cieloTop, t),
    cieloBot: lerpHex(a.cieloBot, b.cieloBot, t),
    techo: lerpHex(a.techo, b.techo, t),
    piso: lerpHex(a.piso, b.piso, t),
    lineaBorde: lerpHex(a.lineaBorde, b.lineaBorde, t),
    acentoBorde: lerpHex(a.acentoBorde, b.acentoBorde, t),
    colorRayo: lerpHex(a.colorRayo, b.colorRayo, t),
    nucleoRayo: lerpHex(a.nucleoRayo, b.nucleoRayo, t),
    colorScoop: lerpHex(a.colorScoop, b.colorScoop, t),
    bordeScoop: lerpHex(a.bordeScoop, b.bordeScoop, t),
    colorChorroA: lerpHex(a.colorChorroA, b.colorChorroA, t),
    colorChorroB: lerpHex(a.colorChorroB, b.colorChorroB, t),
    colorCuerpo: lerpHex(a.colorCuerpo, b.colorCuerpo, t),
    bordeCuerpo: lerpHex(a.bordeCuerpo, b.bordeCuerpo, t),
    colorTermo: lerpHex(a.colorTermo, b.colorTermo, t),
    colorOjo: lerpHex(a.colorOjo, b.colorOjo, t),
    colorAlerta: lerpHex(a.colorAlerta, b.colorAlerta, t),
  };
}

export function temaDe(j: Pick<JuegoTurboShake, "x" | "scoopsTomados">): TemaZona {
  return TEMAS[zonaDe(nivelDe(puntos(j)))];
}

export function pintarEscena(
  c: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  j: JuegoTurboShake,
): void {
  const objetivo = zonaDe(nivelDe(puntos(j)));
  if (j.tiempo < 0.08) {
    zonaAct = objetivo;
    zonaPrev = objetivo;
    inicioTransicion = -10;
  } else if (objetivo !== zonaAct) {
    zonaPrev = zonaAct;
    zonaAct = objetivo;
    inicioTransicion = j.tiempo;
  }
  const tTrans = Math.max(0, Math.min(1, (j.tiempo - inicioTransicion) / DURACION_TRANSICION));
  // Suavizado cúbico (ease-in-out) para un cambio gradual de escenario
  const p = tTrans * tTrans * (3 - 2 * tTrans);
  const tema = mezclarTema(TEMAS[zonaPrev], TEMAS[zonaAct], p);
  const escala = alto / (ALTO_PASILLO + 0.85);
  const altoMundo = ALTO_PASILLO * escala;
  const margenSup = (alto - altoMundo) * 0.44;
  const pisoY = margenSup + altoMundo;

  const pxDeX = (mx: number): number => (mx - j.x + 3.0) * escala;
  const pxDeY = (my: number): number => pisoY - my * escala;

  // 1. Cielo / pared base
  const grad = c.createLinearGradient(0, 0, 0, alto);
  grad.addColorStop(0, tema.cieloTop);
  grad.addColorStop(1, tema.cieloBot);
  c.fillStyle = grad;
  c.fillRect(0, 0, ancho, alto);

  // 2. Fondo multicapa con crossfade suave si está cambiando de zona
  if (p < 1 && zonaPrev !== zonaAct) {
    c.save();
    c.globalAlpha = 1 - p;
    pintarFondoZona(c, ancho, margenSup, pisoY, j.x * escala, j.tiempo, TEMAS[zonaPrev]);
    c.globalAlpha = p;
    pintarFondoZona(c, ancho, margenSup, pisoY, j.x * escala, j.tiempo, TEMAS[zonaAct]);
    c.restore();
  } else {
    pintarFondoZona(c, ancho, margenSup, pisoY, j.x * escala, j.tiempo, tema);
  }

  // 3. Techo y piso con zócalo industrial/neón
  pintarBordesPasillo(c, ancho, alto, margenSup, pisoY, j.x * escala, escala, tema);

  // 3b. Objetos tirados en el piso y personitas que reaccionan al chorro
  pintarObjetosPiso(c, ancho, escala, j, pxDeX, pxDeY);

  // 4. Scoops de proteína
  pintarScoops(c, ancho, escala, j, tema, pxDeX, pxDeY);

  // 5. Cápsulas grandes y notorias de vehículos / imán
  pintarCapsulas(c, ancho, escala, j, tema, pxDeX, pxDeY);

  // 6. Rayos electrificados detallados
  pintarRayos(c, ancho, escala, j, tema, pxDeX, pxDeY);

  // 7. Discos voladores olímpicos + línea de advertencia
  pintarDiscos(c, ancho, escala, j, tema, pxDeX, pxDeY);

  // 7b. Láseres fijos de pantalla completa (carga → disparo letal)
  pintarLaseresFijos(c, ancho, escala, j, tema, pxDeY);

  // 8. Mira y destello de teletransporte
  if (j.vehiculo === "teletransporte") {
    pintarTeletransporte(c, pxDeX(j.x), pxDeY(j.miraY + RADIO_JUGADOR), pxDeY(j.teleOrigenY + RADIO_JUGADOR), pxDeY(j.y + RADIO_JUGADOR), escala, j);
  }

  // 9. Protagonista, líquido del propulsor y vehículo
  if (j.invulnerable <= 0 || Math.floor(j.tiempo * 16) % 2 === 0) {
    pintarJugador(c, pxDeX(j.x), pxDeY(j.y + RADIO_JUGADOR), pisoY, escala, j, tema);
  }

  // 10. Animación al obtener un vehículo
  if (j.animVehiculo > 0 && j.vehiculo) {
    pintarAnimacionVehiculo(c, ancho, alto, pxDeX(j.x), pxDeY(j.y + RADIO_JUGADOR), escala, j);
  }

  // 11. Scanlines CRT en Terminal (con desvanecimiento suave en transición)
  if (tema.detalleFondo === "matrix") {
    c.fillStyle = `rgba(0,0,0,${(0.18 * (zonaPrev === "Terminal CRT" && p < 1 ? 1 - p : p)).toFixed(2)})`;
    for (let y = 0; y < alto; y += 4) c.fillRect(0, y, ancho, 1);
  }
}

function pintarBordesPasillo(
  c: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  margenSup: number,
  pisoY: number,
  scrollPx: number,
  escala: number,
  tema: TemaZona,
): void {
  c.fillStyle = tema.techo;
  c.fillRect(0, 0, ancho, margenSup);
  c.fillStyle = tema.piso;
  c.fillRect(0, pisoY, ancho, alto - pisoY);

  const pasoPanel = escala * 3.2;
  const offPanel = scrollPx % pasoPanel;
  c.strokeStyle = "rgba(255,255,255,0.08)";
  c.lineWidth = 1.5;
  for (let x = -offPanel; x < ancho + pasoPanel; x += pasoPanel) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, margenSup);
    c.stroke();
  }

  const pasoPiso = escala * 1.4;
  const offPiso = scrollPx % pasoPiso;
  c.strokeStyle = tema.contornoComic ? "rgba(0,187,249,0.45)" : "rgba(255,255,255,0.14)";
  c.lineWidth = 2.5;
  const altoPiso = Math.max(12, alto - pisoY);
  for (let x = -offPiso; x < ancho + pasoPiso; x += pasoPiso) {
    c.beginPath();
    c.moveTo(x, pisoY);
    c.lineTo(x - escala * 0.5, pisoY + altoPiso);
    c.stroke();
  }

  const pasoLuz = escala * 4.5;
  const offLuz = scrollPx % pasoLuz;
  c.fillStyle = tema.acentoBorde;
  for (let x = -offLuz + pasoLuz * 0.5; x < ancho + pasoLuz; x += pasoLuz) {
    c.fillRect(x - 10, margenSup - 6, 20, 4);
  }

  c.strokeStyle = tema.lineaBorde;
  c.lineWidth = Math.max(2, escala * 0.06);
  c.beginPath();
  c.moveTo(0, margenSup);
  c.lineTo(ancho, margenSup);
  c.moveTo(0, pisoY);
  c.lineTo(ancho, pisoY);
  c.stroke();
}

function pintarFondoZona(
  c: CanvasRenderingContext2D,
  ancho: number,
  margenSup: number,
  pisoY: number,
  scrollPx: number,
  tiempo: number,
  tema: TemaZona,
): void {
  const altoPasillo = pisoY - margenSup;

  // Tubería horizontal superior con válvulas y manómetros
  const tuboY = margenSup + altoPasillo * 0.12;
  c.fillStyle = tema.contornoComic ? "rgba(17,17,17,0.14)" : "rgba(255,255,255,0.07)";
  c.fillRect(0, tuboY, ancho, 8);
  const pasoValvula = 220;
  const offValv = (scrollPx * 0.28) % pasoValvula;
  for (let x = -offValv; x < ancho + pasoValvula; x += pasoValvula) {
    c.fillRect(x, tuboY - 5, 14, 18);
    c.beginPath();
    c.arc(x + 7, tuboY - 12, 6, 0, Math.PI * 2);
    c.fill();
  }

  if (tema.detalleFondo === "ventanas") {
    // Ventanales amplios + ciudad nocturna lejana + máquinas arcade y racks de pesas en el gym
    const pasoVent = 220;
    const off = (scrollPx * 0.35) % pasoVent;
    for (let x = -off; x < ancho + pasoVent; x += pasoVent) {
      c.fillStyle = "rgba(179,136,255,0.06)";
      c.fillRect(x + 14, margenSup + 26, 152, altoPasillo - 68);
      // Siluetas de edificios tras la ventana
      c.fillStyle = "rgba(15,10,36,0.55)";
      c.fillRect(x + 24, pisoY - 115, 28, 73);
      c.fillRect(x + 58, pisoY - 145, 34, 103);
      c.fillRect(x + 98, pisoY - 98, 26, 56);
      c.fillRect(x + 130, pisoY - 128, 26, 86);
      // Ventanitas encendidas en edificios
      c.fillStyle = "rgba(0,229,255,0.28)";
      c.fillRect(x + 66, pisoY - 134, 5, 5);
      c.fillRect(x + 78, pisoY - 120, 5, 5);
      c.fillRect(x + 138, pisoY - 114, 5, 5);

      c.strokeStyle = "rgba(0,229,255,0.24)";
      c.lineWidth = 2;
      c.strokeRect(x + 14, margenSup + 26, 152, altoPasillo - 68);
      c.beginPath();
      c.moveTo(x + 90, margenSup + 26);
      c.lineTo(x + 90, pisoY - 42);
      c.stroke();

      // Rack de mancuernas y letrero neón entre ventanales
      c.fillStyle = "rgba(0,229,255,0.12)";
      c.fillRect(x + 174, pisoY - 56, 36, 56);
      c.fillStyle = "rgba(255,46,147,0.28)";
      c.fillRect(x + 176, pisoY - 46, 32, 6);
      c.fillRect(x + 176, pisoY - 28, 32, 6);
      // Cartel neón "GYM"
      c.strokeStyle = "rgba(255,46,147,0.38)";
      c.strokeRect(x + 174, margenSup + 34, 36, 20);
      c.fillStyle = "rgba(255,46,147,0.45)";
      c.font = "bold 10px system-ui";
      c.fillText("OSFIT", x + 178, margenSup + 48);
    }
    const offLuz = (scrollPx * 0.5) % 280;
    for (let x = -offLuz + 120; x < ancho + 280; x += 280) {
      const gLuz = c.createLinearGradient(x, margenSup, x, pisoY);
      gLuz.addColorStop(0, "rgba(0,229,255,0.11)");
      gLuz.addColorStop(1, "rgba(0,229,255,0)");
      c.fillStyle = gLuz;
      c.beginPath();
      c.moveTo(x - 16, margenSup);
      c.lineTo(x + 16, margenSup);
      c.lineTo(x + 76, pisoY);
      c.lineTo(x - 76, pisoY);
      c.closePath();
      c.fill();
    }
  } else if (tema.detalleFondo === "vigas") {
    // Columnas remachadas + calderos de magma + tuberías verticales + cadenas + brasas
    const paso = 190;
    const off = (scrollPx * 0.45) % paso;
    for (let x = -off; x < ancho + paso; x += paso) {
      c.fillStyle = "rgba(0,0,0,0.44)";
      c.fillRect(x, margenSup, 26, altoPasillo);
      c.fillStyle = "rgba(255,189,0,0.2)";
      for (let y = margenSup + 20; y < pisoY - 20; y += 34) {
        c.fillRect(x + 5, y, 4, 4);
        c.fillRect(x + 17, y, 4, 4);
      }
      // Crisol / horno en el fondo
      c.fillStyle = "rgba(255,84,0,0.16)";
      c.fillRect(x + 54, pisoY - 68, 56, 68);
      c.fillStyle = "rgba(255,189,0,0.35)";
      c.fillRect(x + 62, pisoY - 54, 40, 22);
      // Tubería vertical
      c.fillStyle = "rgba(156,163,175,0.14)";
      c.fillRect(x + 132, margenSup, 10, altoPasillo);
      // Cadena colgante
      c.strokeStyle = "rgba(156,163,175,0.24)";
      c.lineWidth = 2;
      c.setLineDash([5, 4]);
      c.beginPath();
      c.moveTo(x + 82, margenSup);
      c.lineTo(x + 82, margenSup + altoPasillo * 0.42);
      c.stroke();
      c.setLineDash([]);
    }
    c.fillStyle = "#ffbd00";
    for (let i = 0; i < 24; i++) {
      const bx = (((i * 53 - scrollPx * 0.4) % ancho) + ancho) % ancho;
      const by = pisoY - 10 - ((tiempo * 52 + i * 27) % Math.max(40, altoPasillo - 20));
      c.fillRect(bx, by, 3, 3);
    }
  } else if (tema.detalleFondo === "matrix") {
    // Servidores + ventanas de telemetría + onda senoidal + lluvia de bits
    const paso = 190;
    const off = (scrollPx * 0.32) % paso;
    for (let x = -off; x < ancho + paso; x += paso) {
      c.strokeStyle = "rgba(0,255,102,0.14)";
      c.lineWidth = 1.5;
      c.strokeRect(x + 16, margenSup + 28, 126, 72);
      c.fillStyle = "rgba(0,255,102,0.1)";
      c.fillRect(x + 24, margenSup + 40, 68, 6);
      c.fillRect(x + 24, margenSup + 54, 96, 6);
      c.fillRect(x + 24, margenSup + 68, 48, 6);
      // Rack de servidor con LEDs
      c.fillStyle = "rgba(0,255,102,0.06)";
      c.fillRect(x + 152, pisoY - 110, 28, 110);
      c.fillStyle = "rgba(0,255,102,0.38)";
      for (let ly = pisoY - 98; ly < pisoY - 12; ly += 16) {
        c.fillRect(x + 158, ly, 6, 4);
      }
    }
    c.fillStyle = "rgba(0,255,102,0.2)";
    c.font = "12px monospace";
    const cols = Math.ceil(ancho / 34);
    for (let i = 0; i < cols; i++) {
      const y = margenSup + 18 + ((tiempo * 54 + i * 33) % Math.max(40, altoPasillo - 24));
      c.fillText(i % 2 === 0 ? "01" : "10", i * 34 + 6, y);
    }
  } else if (tema.detalleFondo === "arcos") {
    // Sol suave + nubes + montañas lejanas + arcos + siluetas de gym
    c.fillStyle = "rgba(255,241,208,0.28)";
    c.beginPath();
    c.arc(ancho * 0.78, margenSup + altoPasillo * 0.32, Math.min(50, altoPasillo * 0.2), 0, Math.PI * 2);
    c.fill();

    // Nubes suaves
    const offNube = (scrollPx * 0.14) % 280;
    c.fillStyle = "rgba(255,241,208,0.14)";
    for (let x = -offNube; x < ancho + 280; x += 280) {
      c.beginPath();
      c.roundRect(x + 40, margenSup + 38, 92, 22, 11);
      c.fill();
    }

    const pasoCol = 220;
    const offCol = (scrollPx * 0.2) % pasoCol;
    c.fillStyle = "rgba(27,21,38,0.15)";
    c.beginPath();
    c.moveTo(0, pisoY);
    for (let x = -offCol; x <= ancho + pasoCol; x += pasoCol) {
      c.lineTo(x + pasoCol * 0.5, pisoY - altoPasillo * 0.26);
      c.lineTo(x + pasoCol, pisoY);
    }
    c.closePath();
    c.fill();

    const pasoArco = 200;
    const off = (scrollPx * 0.4) % pasoArco;
    c.fillStyle = "rgba(27,21,38,0.2)";
    for (let x = -off; x < ancho + pasoArco; x += pasoArco) {
      c.fillRect(x, margenSup, 24, altoPasillo);
      c.fillRect(x + 88, pisoY - 36, 46, 36);
    }
  }
}

function pintarObjetosPiso(
  c: CanvasRenderingContext2D,
  ancho: number,
  escala: number,
  j: JuegoTurboShake,
  pxDeX: (mx: number) => number,
  pxDeY: (my: number) => number,
): void {
  const r = escala * 0.28;
  for (const o of j.objetosPiso) {
    const ox = pxDeX(o.x);
    const oy = pxDeY(o.y);
    if (ox < -50 || ox > ancho + 50) continue;

    c.save();
    if (o.tipo === "caja") {
      c.translate(ox, oy - r * 0.85);
      c.rotate(o.rot);
      c.fillStyle = "#d97706";
      c.strokeStyle = "#78350f";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-r * 0.9, -r * 0.85, r * 1.8, r * 1.7, 3);
      c.fill();
      c.stroke();
      c.fillStyle = "#fef3c7";
      c.fillRect(-r * 0.9, -r * 0.2, r * 1.8, r * 0.35);
    } else if (o.tipo === "mancuerna") {
      c.translate(ox, oy - r * 0.45);
      c.rotate(o.rot);
      c.fillStyle = "#94a3b8";
      c.fillRect(-r * 0.8, -r * 0.14, r * 1.6, r * 0.28);
      c.fillStyle = "#1e293b";
      c.strokeStyle = "#cbd5e1";
      c.lineWidth = 1.5;
      c.fillRect(-r * 1.05, -r * 0.45, r * 0.4, r * 0.9);
      c.strokeRect(-r * 1.05, -r * 0.45, r * 0.4, r * 0.9);
      c.fillRect(r * 0.65, -r * 0.45, r * 0.4, r * 0.9);
      c.strokeRect(r * 0.65, -r * 0.45, r * 0.4, r * 0.9);
    } else {
      // Mini cliente/entrenador del gym caminando (y agitando brazos si salió volando)
      c.translate(ox, oy - r * 1.15);
      c.rotate(o.rot);
      const paso = o.empujado ? 0 : Math.sin(j.tiempo * 12 + o.x) * r * 0.25;
      // Piernas
      c.strokeStyle = "#1e293b";
      c.lineWidth = Math.max(2, r * 0.24);
      c.beginPath();
      c.moveTo(-r * 0.2, r * 0.45);
      c.lineTo(-r * 0.25 + paso, r * 1.12);
      c.moveTo(r * 0.2, r * 0.45);
      c.lineTo(r * 0.25 - paso, r * 1.12);
      c.stroke();
      // Torso
      c.fillStyle = "#38bdf8";
      c.beginPath();
      c.roundRect(-r * 0.36, -r * 0.32, r * 0.72, r * 0.85, 4);
      c.fill();
      // Cabeza
      c.fillStyle = "#fde68a";
      c.beginPath();
      c.arc(0, -r * 0.66, r * 0.34, 0, Math.PI * 2);
      c.fill();
      // Brazos arriba si va volando
      c.strokeStyle = "#fde68a";
      c.lineWidth = Math.max(2, r * 0.2);
      c.beginPath();
      if (o.empujado) {
        c.moveTo(-r * 0.32, -r * 0.15);
        c.lineTo(-r * 0.75, -r * 0.75);
        c.moveTo(r * 0.32, -r * 0.15);
        c.lineTo(r * 0.75, -r * 0.75);
      } else {
        c.moveTo(-r * 0.32, -r * 0.1);
        c.lineTo(-r * 0.55, r * 0.3);
        c.moveTo(r * 0.32, -r * 0.1);
        c.lineTo(r * 0.55, r * 0.3);
      }
      c.stroke();
    }
    c.restore();
  }
}

function pintarScoops(
  c: CanvasRenderingContext2D,
  ancho: number,
  escala: number,
  j: JuegoTurboShake,
  tema: TemaZona,
  pxDeX: (mx: number) => number,
  pxDeY: (my: number) => number,
): void {
  const r = escala * 0.24;
  for (const s of j.scoops) {
    if (s.recogido) continue;
    const sx = pxDeX(s.x);
    const sy = pxDeY(s.y) + Math.sin(j.tiempo * 5 + s.x) * 2.5;
    if (sx < -30 || sx > ancho + 30) continue;

    c.save();
    c.translate(sx, sy);
    c.fillStyle = tema.colorScoop;
    c.globalAlpha = 0.22;
    c.beginPath();
    c.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;

    c.fillStyle = tema.colorScoop;
    c.strokeStyle = tema.bordeScoop;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-r * 0.8, -r * 0.65, r * 1.6, r * 1.35, r * 0.45);
    c.fill();
    c.stroke();
    c.fillRect(r * 0.65, -r * 0.18, r * 0.55, r * 0.36);

    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(-r * 0.28, -r * 0.22, r * 0.25, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}

/** Pequeños dibujos vectoriales (sin letras) para cada vehículo o poder en el mapa. */
function pintarDibujoCapsula(
  c: CanvasRenderingContext2D,
  tipo: TipoCapsula,
  r: number,
  color: string,
): void {
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";

  if (tipo === "bici") {
    // Mini moto-bici chopper: dos ruedas neón, cuadro inclinado, manubrio y faro
    const wR = r * 0.25;
    c.strokeStyle = "#ffffff";
    c.lineWidth = Math.max(2, r * 0.1);
    c.beginPath();
    c.arc(-r * 0.34, r * 0.22, wR, 0, Math.PI * 2);
    c.moveTo(r * 0.36 + wR, r * 0.22);
    c.arc(r * 0.36, r * 0.22, wR, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = color;
    c.lineWidth = Math.max(2.2, r * 0.11);
    c.beginPath();
    c.moveTo(-r * 0.34, r * 0.22);
    c.lineTo(-r * 0.05, -r * 0.12);
    c.lineTo(r * 0.2, -r * 0.12);
    c.lineTo(r * 0.36, r * 0.22);
    c.moveTo(r * 0.2, -r * 0.12);
    c.lineTo(r * 0.26, -r * 0.34);
    c.lineTo(r * 0.14, -r * 0.38);
    c.stroke();

    c.fillStyle = "#fff59d";
    c.beginPath();
    c.arc(r * 0.34, -r * 0.22, r * 0.09, 0, Math.PI * 2);
    c.fill();
  } else if (tipo === "gravedad") {
    // Núcleo orbital con dos flechas opuestas arriba/abajo
    c.strokeStyle = color;
    c.lineWidth = Math.max(2, r * 0.09);
    c.beginPath();
    c.ellipse(0, 0, r * 0.48, r * 0.18, -0.35, 0, Math.PI * 2);
    c.stroke();

    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    c.fill();

    // Flecha arriba y flecha abajo
    c.strokeStyle = "#ffffff";
    c.lineWidth = Math.max(2, r * 0.1);
    c.beginPath();
    c.moveTo(-r * 0.22, -r * 0.2);
    c.lineTo(-r * 0.22, -r * 0.48);
    c.moveTo(-r * 0.34, -r * 0.36);
    c.lineTo(-r * 0.22, -r * 0.48);
    c.lineTo(-r * 0.1, -r * 0.36);

    c.moveTo(r * 0.22, r * 0.2);
    c.lineTo(r * 0.22, r * 0.48);
    c.moveTo(r * 0.1, r * 0.36);
    c.lineTo(r * 0.22, r * 0.48);
    c.lineTo(r * 0.34, r * 0.36);
    c.stroke();
  } else if (tipo === "pajaro") {
    // Pájaro estilizado con alas desplegadas y pico
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(-r * 0.04, r * 0.06, r * 0.34, r * 0.24, -0.15, 0, Math.PI * 2);
    c.fill();

    // Ala elevada
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(-r * 0.18, 0);
    c.quadraticCurveTo(-r * 0.42, -r * 0.48, r * 0.04, -r * 0.32);
    c.quadraticCurveTo(r * 0.08, -r * 0.08, -r * 0.02, r * 0.04);
    c.closePath();
    c.fill();

    // Pico
    c.fillStyle = "#ffd54f";
    c.beginPath();
    c.moveTo(r * 0.26, -r * 0.02);
    c.lineTo(r * 0.48, r * 0.06);
    c.lineTo(r * 0.24, r * 0.14);
    c.closePath();
    c.fill();

    // Ojo
    c.fillStyle = "#111827";
    c.beginPath();
    c.arc(r * 0.14, -r * 0.02, r * 0.06, 0, Math.PI * 2);
    c.fill();
  } else if (tipo === "teletransporte") {
    // Portal cuántico con destello central en cruz
    c.strokeStyle = color;
    c.lineWidth = Math.max(2, r * 0.09);
    c.beginPath();
    c.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    c.stroke();

    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(0, -r * 0.34);
    c.lineTo(r * 0.1, -r * 0.1);
    c.lineTo(r * 0.34, 0);
    c.lineTo(r * 0.1, r * 0.1);
    c.lineTo(0, r * 0.34);
    c.lineTo(-r * 0.1, r * 0.1);
    c.lineTo(-r * 0.34, 0);
    c.lineTo(-r * 0.1, -r * 0.1);
    c.closePath();
    c.fill();
  } else if (tipo === "escudo") {
    // Escudo azul brillante con borde neón y reflejo diagonal
    c.fillStyle = "rgba(56, 189, 248, 0.28)";
    c.strokeStyle = color;
    c.lineWidth = Math.max(2.2, r * 0.11);
    c.beginPath();
    c.moveTo(0, -r * 0.42);
    c.lineTo(r * 0.34, -r * 0.26);
    c.quadraticCurveTo(r * 0.36, r * 0.18, 0, r * 0.44);
    c.quadraticCurveTo(-r * 0.36, r * 0.18, -r * 0.34, -r * 0.26);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = "#e0f2fe";
    c.lineWidth = Math.max(1.5, r * 0.07);
    c.beginPath();
    c.moveTo(-r * 0.16, -r * 0.16);
    c.lineTo(r * 0.14, r * 0.14);
    c.stroke();
  } else {
    // Imán de herradura con puntas plateadas y ondas
    c.strokeStyle = "#ef4444";
    c.lineWidth = Math.max(3, r * 0.17);
    c.beginPath();
    c.arc(0, -r * 0.04, r * 0.3, Math.PI, 0, false);
    c.moveTo(-r * 0.3, -r * 0.04);
    c.lineTo(-r * 0.3, r * 0.26);
    c.moveTo(r * 0.3, -r * 0.04);
    c.lineTo(r * 0.3, r * 0.26);
    c.stroke();

    c.strokeStyle = "#e5e7eb";
    c.beginPath();
    c.moveTo(-r * 0.3, r * 0.16);
    c.lineTo(-r * 0.3, r * 0.32);
    c.moveTo(r * 0.3, r * 0.16);
    c.lineTo(r * 0.3, r * 0.32);
    c.stroke();

    c.strokeStyle = color;
    c.lineWidth = Math.max(1.5, r * 0.06);
    c.beginPath();
    c.arc(0, r * 0.36, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
  }
  c.restore();
}

function pintarCapsulas(
  c: CanvasRenderingContext2D,
  ancho: number,
  escala: number,
  j: JuegoTurboShake,
  tema: TemaZona,
  pxDeX: (mx: number) => number,
  pxDeY: (my: number) => number,
): void {
  const r = escala * 0.56;
  for (const cap of j.capsulas) {
    if (cap.recogida) continue;
    const cx = pxDeX(cap.x);
    const cy = pxDeY(cap.y) + Math.sin(j.tiempo * 5 + cap.x) * 6;
    if (cx < -60 || cx > ancho + 60) continue;

    const est = CAPSULA_ESTILO[cap.tipo];
    c.save();
    c.translate(cx, cy);

    // Aura pulsante grande para que destaque en el mapa
    const pulso = 1.25 + Math.sin(j.tiempo * 8) * 0.14;
    c.fillStyle = est.color;
    c.globalAlpha = 0.2;
    c.beginPath();
    c.arc(0, 0, r * pulso, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;

    // Anillo orbital giratorio
    c.strokeStyle = est.color;
    c.lineWidth = 2.5;
    c.setLineDash([7, 5]);
    c.rotate(j.tiempo * 2.5);
    c.beginPath();
    c.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.rotate(-j.tiempo * 2.5);

    // Caja tecnológica redondeada de alto contraste
    c.fillStyle = est.fondo;
    c.strokeStyle = est.color;
    c.lineWidth = tema.contornoComic ? 3.5 : 3;
    c.beginPath();
    c.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.38);
    c.fill();
    c.stroke();

    // Dibujo representativo centrado (sin letras)
    pintarDibujoCapsula(c, cap.tipo, r * 1.05, est.color);
    c.restore();
  }
}

function pintarRayos(
  c: CanvasRenderingContext2D,
  ancho: number,
  escala: number,
  j: JuegoTurboShake,
  tema: TemaZona,
  pxDeX: (mx: number) => number,
  pxDeY: (my: number) => number,
): void {
  for (const r of j.rayos) {
    const x1 = pxDeX(r.x1);
    const y1 = pxDeY(r.y1);
    const x2 = pxDeX(r.x2);
    const y2 = pxDeY(r.y2);
    if (Math.max(x1, x2) < -45 || Math.min(x1, x2) > ancho + 45) continue;

    c.save();
    c.lineCap = "round";
    if (tema.contornoComic) {
      c.strokeStyle = "#111111";
      c.lineWidth = escala * 0.36;
      c.beginPath();
      c.moveTo(x1 + 2, y1 + 2);
      c.lineTo(x2 + 2, y2 + 2);
      c.stroke();
    }

    c.strokeStyle = tema.colorRayo;
    c.lineWidth = escala * 0.25;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();

    const pasos = 7;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    c.strokeStyle = tema.nucleoRayo;
    c.lineWidth = Math.max(2, escala * 0.075);
    c.beginPath();
    c.moveTo(x1, y1);
    for (let i = 1; i < pasos; i++) {
      const t = i / pasos;
      const amp = Math.sin(j.tiempo * 28 + i * 2.4 + r.x1) * escala * 0.13;
      c.lineTo(x1 + dx * t + nx * amp, y1 + dy * t + ny * amp);
    }
    c.lineTo(x2, y2);
    c.stroke();

    const re = escala * 0.22;
    for (const [px, py] of [
      [x1, y1],
      [x2, y2],
    ]) {
      c.fillStyle = "#2b303c";
      c.strokeStyle = tema.bordeCuerpo;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(px, py, re, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = tema.colorRayo;
      c.beginPath();
      c.arc(px, py, re * 0.42, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}

function pintarDiscos(
  c: CanvasRenderingContext2D,
  ancho: number,
  escala: number,
  j: JuegoTurboShake,
  tema: TemaZona,
  pxDeX: (mx: number) => number,
  pxDeY: (my: number) => number,
): void {
  for (const d of j.discos) {
    const dy = pxDeY(d.y);
    if (d.aviso > 0) {
      c.save();
      c.strokeStyle = tema.colorAlerta;
      c.globalAlpha = 0.28;
      c.lineWidth = 2;
      c.setLineDash([8, 8]);
      c.beginPath();
      c.moveTo(0, dy);
      c.lineTo(ancho, dy);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;

      if (Math.sin(j.tiempo * 22) > -0.2) {
        const ax = ancho - escala * 0.9;
        const tam = escala * 0.72;
        c.fillStyle = tema.colorAlerta;
        c.strokeStyle = "#ffffff";
        c.lineWidth = 2.2;
        c.beginPath();
        c.roundRect(ax, dy - tam / 2, tam, tam, 7);
        c.fill();
        c.stroke();
        c.fillStyle = "#ffffff";
        c.font = `900 ${Math.round(tam * 0.65)}px system-ui`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("!", ax + tam / 2, dy + 1);
      }
      c.restore();
    } else {
      const dx = pxDeX(d.x);
      if (dx < -70 || dx > ancho + 90) continue;
      const rd = escala * 0.38;

      c.save();
      // Nubes de humo detrás del cohete que se expanden y desvanecen
      for (let h = 1; h <= 7; h++) {
        const frac = h / 7;
        const hx = dx + rd * (1.2 + frac * 4.2) + Math.sin(j.tiempo * 12 + h * 1.9 + d.y) * rd * 0.18;
        const hy = dy + Math.cos(j.tiempo * 14 + h * 2.1 + d.y) * rd * 0.22;
        const hr = rd * (0.28 + frac * 0.42);
        c.fillStyle = h % 2 === 0 ? "#cbd5e1" : "#94a3b8";
        c.globalAlpha = (1 - frac * 0.82) * 0.65;
        c.beginPath();
        c.arc(hx, hy, hr, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;

      c.translate(dx, dy);

      // Llama pulsante de la boquilla trasera
      const llama = rd * (0.9 + Math.sin(j.tiempo * 34 + d.x) * 0.25);
      c.fillStyle = "#ff5400";
      c.beginPath();
      c.moveTo(rd * 0.9, -rd * 0.34);
      c.lineTo(rd * 0.9 + llama, 0);
      c.lineTo(rd * 0.9, rd * 0.34);
      c.closePath();
      c.fill();
      c.fillStyle = "#ffbe0b";
      c.beginPath();
      c.moveTo(rd * 0.9, -rd * 0.18);
      c.lineTo(rd * 0.9 + llama * 0.55, 0);
      c.lineTo(rd * 0.9, rd * 0.18);
      c.closePath();
      c.fill();

      // Aletas traseras
      c.fillStyle = tema.colorAlerta;
      c.beginPath();
      c.moveTo(rd * 0.4, -rd * 0.45);
      c.lineTo(rd * 1.05, -rd * 0.95);
      c.lineTo(rd * 0.95, -rd * 0.45);
      c.closePath();
      c.moveTo(rd * 0.4, rd * 0.45);
      c.lineTo(rd * 1.05, rd * 0.95);
      c.lineTo(rd * 0.95, rd * 0.45);
      c.closePath();
      c.fill();

      // Cuerpo cilíndrico metálico del cohete
      c.fillStyle = "#e2e8f0";
      c.strokeStyle = "#1e293b";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-rd * 0.55, -rd * 0.48, rd * 1.5, rd * 0.96, 4);
      c.fill();
      c.stroke();

      // Franja de advertencia en el cuerpo
      c.fillStyle = tema.colorAlerta;
      c.fillRect(rd * 0.15, -rd * 0.44, rd * 0.28, rd * 0.88);

      // Punta cónica roja/alerta apuntando a la izquierda
      c.fillStyle = tema.colorAlerta;
      c.beginPath();
      c.moveTo(-rd * 1.35, 0);
      c.lineTo(-rd * 0.48, -rd * 0.52);
      c.lineTo(-rd * 0.48, rd * 0.52);
      c.closePath();
      c.fill();
      c.stroke();

      // Brillo superior sobre el fuselaje
      c.fillStyle = "rgba(255,255,255,0.65)";
      c.fillRect(-rd * 0.35, -rd * 0.3, rd * 1.1, rd * 0.16);
      c.restore();
    }
  }
}

function pintarLaseresFijos(
  c: CanvasRenderingContext2D,
  ancho: number,
  escala: number,
  j: JuegoTurboShake,
  tema: TemaZona,
  pxDeY: (my: number) => number,
): void {
  if (j.laseres.length === 0) return;
  const tamEmisor = escala * 0.45;
  for (const l of j.laseres) {
    const ly = pxDeY(l.y);
    c.save();
    if (l.carga > 0) {
      // Fase de carga: línea guía parpadeante que avisa dónde no quedarse
      const parpadeo = 0.25 + Math.abs(Math.sin(j.tiempo * 18)) * 0.45;
      c.strokeStyle = tema.colorAlerta;
      c.globalAlpha = parpadeo;
      c.lineWidth = 3;
      c.setLineDash([10, 8]);
      c.beginPath();
      c.moveTo(0, ly);
      c.lineTo(ancho, ly);
      c.stroke();
      c.setLineDash([]);
    } else {
      // Fase activa: haz grueso letal de extremo a extremo
      c.strokeStyle = tema.colorAlerta;
      c.globalAlpha = 0.4;
      c.lineWidth = escala * 0.56;
      c.beginPath();
      c.moveTo(0, ly);
      c.lineTo(ancho, ly);
      c.stroke();

      c.globalAlpha = 1;
      c.strokeStyle = tema.colorAlerta;
      c.lineWidth = escala * 0.3;
      c.beginPath();
      c.moveTo(0, ly);
      c.lineTo(ancho, ly);
      c.stroke();

      c.strokeStyle = "#ffffff";
      c.lineWidth = Math.max(3, escala * 0.11);
      c.beginPath();
      c.moveTo(0, ly);
      c.lineTo(ancho, ly);
      c.stroke();
    }

    // Emisores fijos en los bordes izquierdo y derecho
    c.globalAlpha = 1;
    c.fillStyle = "#1f2430";
    c.strokeStyle = tema.colorAlerta;
    c.lineWidth = 2.5;
    c.fillRect(0, ly - tamEmisor / 2, tamEmisor * 0.85, tamEmisor);
    c.strokeRect(0, ly - tamEmisor / 2, tamEmisor * 0.85, tamEmisor);
    c.fillRect(ancho - tamEmisor * 0.85, ly - tamEmisor / 2, tamEmisor * 0.85, tamEmisor);
    c.strokeRect(ancho - tamEmisor * 0.85, ly - tamEmisor / 2, tamEmisor * 0.85, tamEmisor);
    c.restore();
  }
}

function pintarTeletransporte(
  c: CanvasRenderingContext2D,
  px: number,
  miraPy: number,
  origenPy: number,
  actualPy: number,
  escala: number,
  j: JuegoTurboShake,
): void {
  const miraX = px + escala * 1.45;
  const r = RADIO_JUGADOR * escala;

  c.save();
  c.strokeStyle = "rgba(157, 255, 92, 0.55)";
  c.lineWidth = 2.2;
  c.setLineDash([6, 5]);
  c.beginPath();
  c.moveTo(px, actualPy);
  c.lineTo(miraX, miraPy);
  c.stroke();
  c.setLineDash([]);

  // Doble mira holográfica giratoria
  const giro = j.tiempo * 2.4;
  c.save();
  c.translate(miraX, miraPy);
  c.rotate(giro);
  c.strokeStyle = "#9dff5c";
  c.lineWidth = 2.8;
  c.setLineDash([7, 5]);
  c.beginPath();
  c.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.moveTo(-r * 1.45, 0);
  c.lineTo(-r * 0.55, 0);
  c.moveTo(r * 0.55, 0);
  c.lineTo(r * 1.45, 0);
  c.moveTo(0, -r * 1.45);
  c.lineTo(0, -r * 0.55);
  c.moveTo(0, r * 0.55);
  c.lineTo(0, r * 1.45);
  c.stroke();
  c.restore();

  c.fillStyle = "rgba(157, 255, 92, 0.25)";
  c.beginPath();
  c.arc(miraX, miraPy, r * 0.55, 0, Math.PI * 2);
  c.fill();

  if (j.teleDestello > 0) {
    c.strokeStyle = "#ffffff";
    c.globalAlpha = j.teleDestello / 0.25;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(px, origenPy);
    c.lineTo(px, actualPy);
    c.stroke();
  }
  c.restore();
}

function pintarAnimacionVehiculo(
  c: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  px: number,
  py: number,
  escala: number,
  j: JuegoTurboShake,
): void {
  if (!j.vehiculo) return;
  const progreso = 1 - j.animVehiculo / DURACION_ANIM_VEHICULO;
  const est = CAPSULA_ESTILO[j.vehiculo];
  const info = NOMBRES_VEHICULO[j.vehiculo];

  c.save();

  // Tinte sutil de cámara lenta en los bordes durante los 0.5 s de transformación
  if (j.camaraLenta > 0) {
    const tLento = Math.min(1, j.camaraLenta / 0.25);
    const vig = c.createRadialGradient(px, py, escala * 1.5, px, py, Math.max(ancho, alto) * 0.75);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, est.color);
    c.globalAlpha = 0.22 * tLento;
    c.fillStyle = vig;
    c.fillRect(0, 0, ancho, alto);
  }

  // Destello de ensamble y rayos radiales alrededor del jugador al equipar el vehículo
  if (progreso < 0.65) {
    const k = 1 - progreso / 0.65;
    c.globalAlpha = 0.55 * k;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(px, py, escala * (0.7 + (1 - k) * 0.9), 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = est.color;
    c.lineWidth = 3;
    c.globalAlpha = 0.85 * k;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + progreso * 3;
      const r1 = escala * (0.65 + progreso * 1.8);
      const r2 = r1 + escala * (0.45 * k);
      c.beginPath();
      c.moveTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1);
      c.lineTo(px + Math.cos(a) * r2, py + Math.sin(a) * r2);
      c.stroke();
    }
  }

  for (let i = 0; i < 2; i++) {
    const p = Math.max(0, Math.min(1, progreso * 1.4 - i * 0.2));
    c.strokeStyle = est.color;
    c.globalAlpha = 1 - p;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(px, py, escala * (0.55 + p * 2.5), 0, Math.PI * 2);
    c.stroke();
  }

  const alphaTexto = progreso < 0.2 ? progreso / 0.2 : progreso > 0.75 ? (1 - progreso) / 0.25 : 1;
  c.globalAlpha = Math.max(0, Math.min(1, alphaTexto));
  const yCartel = alto * 0.22 - progreso * 14;
  c.fillStyle = "rgba(10, 10, 18, 0.85)";
  c.beginPath();
  c.roundRect(ancho / 2 - 160, yCartel - 26, 320, 56, 12);
  c.fill();
  c.strokeStyle = est.color;
  c.lineWidth = 2.5;
  c.stroke();

  c.save();
  c.translate(ancho / 2 - 124, yCartel + 2);
  pintarDibujoCapsula(c, j.vehiculo, 26, est.color);
  c.restore();

  c.textAlign = "center";
  c.fillStyle = est.color;
  c.font = "900 18px system-ui";
  c.fillText(info.titulo, ancho / 2 + 16, yCartel - 2);
  c.fillStyle = "#ffffff";
  c.font = "600 13px system-ui";
  c.fillText(info.pista, ancho / 2 + 16, yCartel + 18);
  c.restore();
}

function pintarChorroLiquido(
  c: CanvasRenderingContext2D,
  boquillaX: number,
  boquillaY: number,
  pisoY: number,
  r: number,
  j: JuegoTurboShake,
  tema: TemaZona,
): void {
  c.save();
  // El líquido (o estela equipada) siempre cae desde la boquilla hasta el piso.
  const estela = aspectoActual("estela");
  const largo = Math.max(0, pisoY - boquillaY);
  const desvX = Math.min(r * 2.2, largo * 0.28);

  if (estela === "es-arcoiris") {
    const colores = ["#ef4444", "#f59e0b", "#eab308", "#22c55e", "#3b82f6", "#a855f7"];
    c.lineCap = "round";
    for (let i = 0; i < colores.length; i++) {
      const ox = (i - 2.5) * r * 0.14;
      const onda = Math.sin(j.tiempo * 12 + i * 0.5) * r * 0.35;
      c.strokeStyle = colores[i]!;
      c.globalAlpha = 0.85;
      c.lineWidth = Math.max(2.5, r * 0.16);
      c.beginPath();
      c.moveTo(boquillaX + ox, boquillaY);
      c.bezierCurveTo(
        boquillaX - desvX * 0.35 + ox + onda, boquillaY + largo * 0.35,
        boquillaX - desvX * 0.7 + ox - onda, boquillaY + largo * 0.7,
        boquillaX - desvX + ox * 1.4, pisoY,
      );
      c.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const age = (j.tiempo * 5 + k * 0.17) % 1;
      const sx = boquillaX - desvX * age + Math.sin(k * 3.2 + j.tiempo * 8) * r * 0.5;
      const sy = boquillaY + largo * age;
      c.globalAlpha = 1 - age * 0.7;
      c.fillStyle = "#ffffff";
      c.beginPath(); c.arc(sx, sy, Math.max(1.5, r * 0.1), 0, Math.PI * 2); c.fill();
    }
    c.restore();
    return;
  }

  if (estela === "es-monedas") {
    for (let i = 0; i < 12; i++) {
      const age = (j.tiempo * 9 + i * 0.19) % 1;
      const mx = boquillaX - desvX * age + Math.sin(i * 4.1 + j.tiempo * 7) * r * 0.48;
      const my = boquillaY + largo * age;
      const rad = Math.max(3.5, r * 0.25);
      const giro = Math.max(0.28, Math.abs(Math.cos(j.tiempo * 10 + i * 1.1)));
      c.globalAlpha = 1 - age * 0.25;
      c.fillStyle = "#d97706";
      c.strokeStyle = "#fff9db";
      c.lineWidth = 1.4;
      c.beginPath(); c.ellipse(mx, my, rad * giro, rad, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#ffd43b";
      c.beginPath(); c.ellipse(mx, my, rad * 0.68 * giro, rad * 0.68, 0, 0, Math.PI * 2); c.fill();
      if (giro > 0.55) {
        c.fillStyle = "#fff9db";
        c.fillRect(mx - rad * 0.12 * giro, my - rad * 0.35, Math.max(1, rad * 0.24 * giro), rad * 0.7);
      }
    }
    c.restore();
    return;
  }

  if (estela === "es-rayo") {
    c.lineCap = "round";
    c.lineJoin = "round";
    // Halo eléctrico en la boquilla
    c.fillStyle = "rgba(0, 229, 255, 0.35)";
    c.beginPath(); c.arc(boquillaX, boquillaY, r * 0.55, 0, Math.PI * 2); c.fill();
    for (let ram = 0; ram < 2; ram++) {
      const pts: Array<[number, number]> = [[boquillaX, boquillaY]];
      for (let k = 1; k <= 6; k++) {
        const f = k / 6;
        const amp = ram === 0 ? 0.45 : 0.65;
        const jx = k === 6 ? 0 : Math.sin(j.tiempo * 42 + k * 7.3 + ram * 3.1) * r * amp;
        pts.push([boquillaX - desvX * f + jx, boquillaY + largo * f]);
      }
      c.strokeStyle = ram === 0 ? "#00e5ff" : "#a855f7";
      c.globalAlpha = ram === 0 ? 0.95 : 0.65;
      c.lineWidth = Math.max(3, r * (ram === 0 ? 0.28 : 0.16));
      c.beginPath();
      c.moveTo(pts[0]![0], pts[0]![1]);
      for (let k = 1; k < pts.length; k++) c.lineTo(pts[k]![0], pts[k]![1]);
      c.stroke();
      if (ram === 0) {
        c.strokeStyle = "#ffffff";
        c.lineWidth = Math.max(1.6, r * 0.1);
        c.stroke();
      }
    }
    c.restore();
    return;
  }

  if (estela === "es-fuego") {
    const flamaGrad = c.createLinearGradient(boquillaX, boquillaY, boquillaX - desvX, pisoY);
    flamaGrad.addColorStop(0, "#ffffff");
    flamaGrad.addColorStop(0.22, "#fef08a");
    flamaGrad.addColorStop(0.55, "#ff6b00");
    flamaGrad.addColorStop(1, "rgba(220, 38, 38, 0.25)");
    const onda = Math.sin(j.tiempo * 28) * r * 0.22;
    c.fillStyle = flamaGrad;
    c.beginPath();
    c.moveTo(boquillaX - r * 0.22, boquillaY);
    c.lineTo(boquillaX + r * 0.22, boquillaY);
    c.quadraticCurveTo(boquillaX - desvX * 0.45 + r * 0.5 + onda, boquillaY + largo * 0.5, boquillaX - desvX + r * 0.15, pisoY);
    c.quadraticCurveTo(boquillaX - desvX * 0.45 - r * 0.55 - onda, boquillaY + largo * 0.5, boquillaX - r * 0.22, boquillaY);
    c.fill();
    for (let i = 0; i < 12; i++) {
      const age = (j.tiempo * 12 + i * 0.21) % 1;
      const fx = boquillaX - desvX * age + Math.sin(j.tiempo * 20 + i * 2.1) * r * 0.42;
      const fy = boquillaY + largo * age;
      c.globalAlpha = (1 - age) * 0.9;
      c.fillStyle = i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#ff6b00" : "#ef4444";
      c.beginPath(); c.arc(fx, fy, Math.max(2, r * 0.2 * (1 - age * 0.4)), 0, Math.PI * 2); c.fill();
    }
    c.restore();
    return;
  }

  if (estela === "es-galaxia") {
    const neb = c.createLinearGradient(boquillaX, boquillaY, boquillaX - desvX, pisoY);
    neb.addColorStop(0, "rgba(233, 213, 255, 0.92)");
    neb.addColorStop(0.35, "rgba(168, 85, 247, 0.72)");
    neb.addColorStop(0.75, "rgba(56, 189, 248, 0.48)");
    neb.addColorStop(1, "rgba(49, 46, 129, 0.15)");
    c.fillStyle = neb;
    c.beginPath();
    c.moveTo(boquillaX - r * 0.18, boquillaY);
    c.lineTo(boquillaX + r * 0.18, boquillaY);
    c.lineTo(boquillaX - desvX + r * 0.55, pisoY);
    c.lineTo(boquillaX - desvX - r * 0.65, pisoY);
    c.closePath();
    c.fill();
    for (let i = 0; i < 14; i++) {
      const age = (j.tiempo * 8 + i * 0.19) % 1;
      const sx = boquillaX - desvX * age + Math.sin(j.tiempo * 9 + i * 2.7) * r * 0.52;
      const sy = boquillaY + largo * age;
      const rad = Math.max(1.8, r * (i % 3 === 0 ? 0.2 : 0.11));
      c.globalAlpha = 1 - age * 0.5;
      c.fillStyle = i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#fde047" : "#7ef3ff";
      c.beginPath();
      c.moveTo(sx, sy - rad); c.lineTo(sx + rad * 0.35, sy - rad * 0.35);
      c.lineTo(sx + rad, sy); c.lineTo(sx + rad * 0.35, sy + rad * 0.35);
      c.lineTo(sx, sy + rad); c.lineTo(sx - rad * 0.35, sy + rad * 0.35);
      c.lineTo(sx - rad, sy); c.lineTo(sx - rad * 0.35, sy - rad * 0.35);
      c.closePath(); c.fill();
    }
    c.restore();
    return;
  }

  if (estela === "es-copos") {
    const niebla = c.createLinearGradient(boquillaX, boquillaY, boquillaX - desvX, pisoY);
    niebla.addColorStop(0, "rgba(224, 242, 254, 0.85)");
    niebla.addColorStop(0.5, "rgba(125, 211, 252, 0.45)");
    niebla.addColorStop(1, "rgba(186, 230, 253, 0.1)");
    c.fillStyle = niebla;
    c.beginPath();
    c.moveTo(boquillaX - r * 0.16, boquillaY);
    c.lineTo(boquillaX + r * 0.16, boquillaY);
    c.lineTo(boquillaX - desvX + r * 0.48, pisoY);
    c.lineTo(boquillaX - desvX - r * 0.56, pisoY);
    c.closePath(); c.fill();
    c.strokeStyle = "#ffffff";
    c.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const age = (j.tiempo * 7 + i * 0.19) % 1;
      const cx = boquillaX - desvX * age + Math.sin(i * 3.1 + j.tiempo * 5) * r * 0.5;
      const cy = boquillaY + largo * age;
      const cr = Math.max(3, r * 0.22);
      const ang = j.tiempo * 2.5 + i;
      c.globalAlpha = 1 - age * 0.35;
      c.lineWidth = Math.max(1.4, r * 0.06);
      for (let b = 0; b < 3; b++) {
        const a = ang + (b * Math.PI) / 3;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr);
        c.lineTo(cx - Math.cos(a) * cr, cy - Math.sin(a) * cr);
        c.stroke();
      }
    }
    c.restore();
    return;
  }

  const gChorro = c.createLinearGradient(boquillaX, boquillaY, boquillaX - desvX, pisoY);
  gChorro.addColorStop(0, "#ffffff");
  gChorro.addColorStop(0.25, tema.colorChorroA);
  gChorro.addColorStop(0.85, tema.colorChorroB);
  gChorro.addColorStop(1, tema.colorChorroA);

  c.globalAlpha = 0.88;
  c.fillStyle = gChorro;
  c.beginPath();
  c.moveTo(boquillaX - r * 0.16, boquillaY);
  c.lineTo(boquillaX + r * 0.16, boquillaY);
  c.lineTo(boquillaX - desvX + r * 0.36, pisoY);
  c.lineTo(boquillaX - desvX - r * 0.52, pisoY);
  c.closePath();
  c.fill();

  // Gotitas y espuma cayendo a lo largo de todo el trayecto hasta el piso
  for (let i = 0; i < 14; i++) {
    const age = (j.tiempo * 14 + i * 0.23) % 1;
    const gx = boquillaX - age * desvX + Math.sin(j.tiempo * 25 + i * 2.3) * r * 0.35;
    const gy = boquillaY + age * largo;
    c.fillStyle = i % 2 === 0 ? tema.colorChorroA : tema.colorChorroB;
    c.globalAlpha = (1 - age * 0.45) * 0.92;
    c.beginPath();
    c.arc(gx, gy, (1 - age * 0.4) * r * 0.22 + 1.5, 0, Math.PI * 2);
    c.fill();
  }

  // Salpicadura continua sobre el piso donde impacta el líquido
  c.globalAlpha = 0.85;
  c.fillStyle = tema.colorChorroA;
  const impactoX = boquillaX - desvX - r * 0.08;
  for (let s = -2; s <= 2; s++) {
    const sx = impactoX + s * r * 0.4;
    const sy = pisoY - Math.abs(Math.sin(j.tiempo * 22 + s * 1.4)) * r * 0.38;
    c.beginPath();
    c.arc(sx, sy, r * 0.16, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function pintarJugador(
  c: CanvasRenderingContext2D,
  px: number,
  py: number,
  pisoY: number,
  escala: number,
  j: JuegoTurboShake,
  tema: TemaZona,
): void {
  const r = RADIO_JUGADOR * escala;

  if (j.vehiculo === null && j.propulsando) {
    pintarChorroLiquido(c, px - r * 0.85, py + r * 0.62, pisoY, r, j, tema);
  }

  c.save();
  c.translate(px, py);
  if (j.muriendo || j.muerto) c.rotate(j.anguloMuerte);
  if (j.vehiculo === "gravedad") {
    const fin = j.gravedadInvertida ? -1 : 1;
    if (j.animGravedad > 0) {
      // Transición breve de volteo vertical (como el Traje de Gravedad original)
      const pG = 1 - j.animGravedad / DURACION_ANIM_GRAVEDAD;
      const escalaY = Math.cos(pG * Math.PI) * -fin;
      c.scale(1, Math.abs(escalaY) < 0.2 ? (escalaY < 0 ? -0.2 : 0.2) : escalaY);
    } else if (j.gravedadInvertida) {
      c.scale(1, -1);
    }
  }

  if (j.iman > 0) {
    c.strokeStyle = "#ffbe0b";
    c.lineWidth = 2.5;
    c.setLineDash([5, 4]);
    c.beginPath();
    c.arc(0, 0, r * 1.75, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }

  if (j.vehiculo === "bici") {
    // Bici Turbo / Chopper de gimnasio: ruedas con rayos giratorios, tanque, manubrio, faro y escape
    const giroRueda = j.x * 3.2;
    for (const wx of [-r * 1.18, r * 1.18]) {
      c.fillStyle = "#090d16";
      c.strokeStyle = "#1e293b";
      c.lineWidth = Math.max(4, r * 0.28);
      c.beginPath();
      c.arc(wx, r * 0.82, r * 0.64, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.strokeStyle = "#00e5ff";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(wx, r * 0.82, r * 0.45, 0, Math.PI * 2);
      for (let s = 0; s < 3; s++) {
        const a = giroRueda + (s * Math.PI) / 3;
        c.moveTo(wx - Math.cos(a) * r * 0.42, r * 0.82 - Math.sin(a) * r * 0.42);
        c.lineTo(wx + Math.cos(a) * r * 0.42, r * 0.82 + Math.sin(a) * r * 0.42);
      }
      c.stroke();
    }

    // Llama de escape trasera
    const llama = r * (0.65 + Math.sin(j.tiempo * 30) * 0.25);
    c.fillStyle = "#ff5400";
    c.beginPath();
    c.moveTo(-r * 1.45, r * 0.42);
    c.lineTo(-r * 1.45 - llama, r * 0.56);
    c.lineTo(-r * 1.45, r * 0.7);
    c.closePath();
    c.fill();

    // Escape metálico y chasis
    c.fillStyle = "#64748b";
    c.fillRect(-r * 1.5, r * 0.42, r * 0.75, r * 0.28);
    c.strokeStyle = "#00e5ff";
    c.lineWidth = Math.max(3.5, r * 0.25);
    c.beginPath();
    c.moveTo(-r * 1.18, r * 0.82);
    c.lineTo(-r * 0.2, r * 0.22);
    c.lineTo(r * 0.65, r * 0.05);
    c.lineTo(r * 1.18, r * 0.82);
    c.moveTo(r * 0.65, r * 0.05);
    c.lineTo(r * 0.95, -r * 0.62);
    c.lineTo(r * 0.65, -r * 0.7);
    c.stroke();

    // Tanque aerodinámico y faro delantero con haz de luz
    c.fillStyle = "#0284c7";
    c.strokeStyle = "#e0f2fe";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-r * 0.45, -r * 0.05, r * 1.15, r * 0.45, r * 0.2);
    c.fill();
    c.stroke();

    c.fillStyle = "#fde047";
    c.beginPath();
    c.arc(r * 0.98, -r * 0.3, r * 0.18, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(253, 224, 71, 0.16)";
    c.beginPath();
    c.moveTo(r * 1.08, -r * 0.35);
    c.lineTo(r * 3.4, -r * 0.9);
    c.lineTo(r * 3.4, r * 0.3);
    c.closePath();
    c.fill();
  } else if (j.vehiculo === "pajaro") {
    // Pájaro Fit detallado: cresta, cola de 3 plumas, pecho claro, ala articulada y pico
    const aleteo = Math.sin(j.tiempo * 18) * r * 0.6;
    // Cola de 3 plumas
    c.fillStyle = "#ea580c";
    c.strokeStyle = "#fff7ed";
    c.lineWidth = 1.8;
    for (const ang of [-0.32, 0, 0.32]) {
      c.save();
      c.translate(-r * 1.25, 0);
      c.rotate(ang);
      c.beginPath();
      c.ellipse(-r * 0.45, 0, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }

    // Cuerpo principal y pecho claro
    c.fillStyle = "#f97316";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(0, 0, r * 1.48, r * 1.16, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = "#fed7aa";
    c.beginPath();
    c.ellipse(r * 0.35, r * 0.38, r * 0.92, r * 0.58, -0.15, 0, Math.PI * 2);
    c.fill();

    // Cresta de plumas arriba
    c.fillStyle = "#fbbf24";
    c.beginPath();
    c.moveTo(-r * 0.25, -r * 1.05);
    c.lineTo(-r * 0.55, -r * 1.55);
    c.lineTo(r * 0.05, -r * 1.15);
    c.lineTo(r * 0.25, -r * 1.55);
    c.lineTo(r * 0.45, -r * 1.05);
    c.closePath();
    c.fill();

    // Pico en dos tonos
    c.fillStyle = "#facc15";
    c.beginPath();
    c.moveTo(r * 1.25, -r * 0.28);
    c.lineTo(r * 2.05, 0);
    c.lineTo(r * 1.25, r * 0.12);
    c.closePath();
    c.fill();
    c.fillStyle = "#ca8a04";
    c.beginPath();
    c.moveTo(r * 1.25, r * 0.12);
    c.lineTo(r * 1.85, r * 0.12);
    c.lineTo(r * 1.25, r * 0.38);
    c.closePath();
    c.fill();

    // Ala articulada
    c.fillStyle = "#fde047";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(-r * 0.2, aleteo * 0.55, r * 0.88, r * 0.45, -0.25 + aleteo * 0.01, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  } else if (j.vehiculo === "gravedad") {
    // Exoesqueleto / Traje de Gravedad: hombreras, núcleo energético y botas magnéticas
    c.fillStyle = "rgba(124, 58, 237, 0.28)";
    c.strokeStyle = "#c084fc";
    c.lineWidth = 3.2;
    c.beginPath();
    c.roundRect(-r * 1.18, -r * 1.18, r * 2.4, r * 2.3, r * 0.58);
    c.fill();
    c.stroke();

    // Hombreras metálicas
    c.fillStyle = "#4c1d95";
    c.strokeStyle = "#e9d5ff";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-r * 1.15, -r * 1.05, r * 0.65, r * 0.48, 5);
    c.roundRect(r * 0.55, -r * 1.05, r * 0.65, r * 0.48, 5);
    c.fill();
    c.stroke();

    // Botas magnéticas con pulso cian
    c.fillStyle = "#1e1b4b";
    c.fillRect(-r * 0.72, r * 0.78, r * 0.62, r * 0.45);
    c.fillRect(r * 0.22, r * 0.78, r * 0.62, r * 0.45);
    c.fillStyle = "#00e5ff";
    c.fillRect(-r * 0.72, r * 1.1, r * 0.62, r * 0.16);
    c.fillRect(r * 0.22, r * 1.1, r * 0.62, r * 0.16);

    // Visor futurista sobre los ojos
    c.fillStyle = "rgba(0, 229, 255, 0.24)";
    c.strokeStyle = "#00e5ff";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-r * 0.15, -r * 0.42, r * 1.12, r * 0.62, 6);
    c.fill();
    c.stroke();
  } else if (j.vehiculo === "teletransporte") {
    // Armadura cuántica: bobinas arriba/abajo + anillo giroscópico + chispas verdes
    c.save();
    c.rotate(j.tiempo * 3);
    c.strokeStyle = "#9dff5c";
    c.lineWidth = 2.6;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.arc(0, 0, r * 1.48, 0, Math.PI * 2);
    c.stroke();
    c.restore();

    c.fillStyle = "rgba(157, 255, 92, 0.14)";
    c.strokeStyle = "#bef264";
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Bobinas cuánticas en espalda y frente
    c.fillStyle = "#1a2e05";
    c.strokeStyle = "#9dff5c";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-r * 1.32, -r * 0.75, r * 0.45, r * 1.5, 5);
    c.fill();
    c.stroke();
    c.fillStyle = "#d9f99d";
    c.beginPath();
    c.arc(-r * 1.1, -r * 0.85, r * 0.2, 0, Math.PI * 2);
    c.arc(-r * 1.1, r * 0.85, r * 0.2, 0, Math.PI * 2);
    c.fill();
  }

  const aspPers = j.vehiculo === null ? aspectoActual("turboshake") : null;

  if (aspPers === "ts-cohete") {
    // Cohete espacial completo con aletas, cabina iluminada y tobera
    c.fillStyle = "#dc2626";
    c.beginPath(); c.moveTo(-r * 0.7, -r * 0.45); c.lineTo(-r * 1.15, -r * 0.95); c.lineTo(-r * 0.2, -r * 0.5); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-r * 0.7, r * 0.45); c.lineTo(-r * 1.15, r * 0.95); c.lineTo(-r * 0.2, r * 0.5); c.closePath(); c.fill();
    c.fillStyle = "#475569";
    c.beginPath(); c.moveTo(-r * 0.85, -r * 0.35); c.lineTo(-r * 1.12, -r * 0.5); c.lineTo(-r * 1.12, r * 0.5); c.lineTo(-r * 0.85, r * 0.35); c.closePath(); c.fill();
    const fus = c.createLinearGradient(0, -r * 0.62, 0, r * 0.62);
    fus.addColorStop(0, "#ffffff"); fus.addColorStop(1, "#cbd5e1");
    c.fillStyle = fus; c.strokeStyle = "#334155"; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-r * 0.86, -r * 0.5);
    c.quadraticCurveTo(r * 0.3, -r * 0.68, r * 1.12, 0);
    c.quadraticCurveTo(r * 0.3, r * 0.68, -r * 0.86, r * 0.5);
    c.closePath(); c.fill(); c.stroke();
    // Punta roja del cohete
    c.fillStyle = "#ef4444";
    c.beginPath();
    c.moveTo(r * 0.46, -r * 0.43);
    c.quadraticCurveTo(r * 0.86, -r * 0.24, r * 1.12, 0);
    c.quadraticCurveTo(r * 0.86, r * 0.24, r * 0.46, r * 0.43);
    c.closePath(); c.fill();
    // Escotilla circular
    c.fillStyle = "#0284c7"; c.strokeStyle = "#38bdf8"; c.lineWidth = 2.2;
    c.beginPath(); c.arc(r * 0.08, 0, r * 0.36, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#bae6fd";
    c.beginPath(); c.arc(r * 0.0, -r * 0.12, r * 0.12, 0, Math.PI * 2); c.fill();
  } else if (aspPers === "ts-alien") {
    // Tanque de plasma morado + alien verde con antenas dentro de cúpula espacial
    c.fillStyle = "#9333ea"; c.strokeStyle = "#e9d5ff"; c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(-r * 1.16, -r * 0.55, r * 0.56, r * 1.16, 6); c.fill(); c.stroke();
    c.fillStyle = "#d1d5db"; c.fillRect(-r * 1.0, r * 0.58, r * 0.28, r * 0.16);
    // Antenas
    c.strokeStyle = "#84cc16"; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-r * 0.05, -r * 0.55); c.lineTo(-r * 0.22, -r * 0.98); c.stroke();
    c.beginPath(); c.moveTo(r * 0.38, -r * 0.55); c.lineTo(r * 0.52, -r * 0.98); c.stroke();
    c.fillStyle = "#00e5ff";
    c.beginPath(); c.arc(-r * 0.22, -r * 0.98, r * 0.11, 0, Math.PI * 2); c.arc(r * 0.52, -r * 0.98, r * 0.11, 0, Math.PI * 2); c.fill();
    // Cuerpo y cabeza alienígena
    c.fillStyle = "#84cc16"; c.strokeStyle = "#4d7c0f"; c.lineWidth = 2;
    c.beginPath(); c.arc(r * 0.18, -r * 0.04, r * 0.66, 0, Math.PI * 2); c.fill(); c.stroke();
    // Ojos grandes negros con brillo blanco
    if (j.muriendo || j.muerto) {
      c.strokeStyle = "#0f172a"; c.lineWidth = 2.4;
      for (const ox of [r * 0.0, r * 0.45]) {
        c.beginPath(); c.moveTo(ox - r * 0.13, -r * 0.18); c.lineTo(ox + r * 0.13, r * 0.08);
        c.moveTo(ox + r * 0.13, -r * 0.18); c.lineTo(ox - r * 0.13, r * 0.08); c.stroke();
      }
    } else {
      c.fillStyle = "#0f172a";
      c.beginPath(); c.ellipse(r * 0.0, -r * 0.06, r * 0.16, r * 0.22, -0.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(r * 0.46, -r * 0.06, r * 0.16, r * 0.22, 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath(); c.arc(-r * 0.04, -r * 0.14, r * 0.06, 0, Math.PI * 2); c.arc(r * 0.42, -r * 0.14, r * 0.06, 0, Math.PI * 2); c.fill();
    }
    // Cúpula de vidrio brillante
    c.fillStyle = "rgba(125, 211, 252, 0.22)"; c.strokeStyle = "#7dd3fc"; c.lineWidth = 2.2;
    c.beginPath(); c.arc(r * 0.18, -r * 0.04, r * 0.94, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255, 255, 255, 0.65)"; c.lineWidth = 2;
    c.beginPath(); c.arc(r * 0.18, -r * 0.04, r * 0.78, Math.PI * 1.15, Math.PI * 1.55); c.stroke();
  } else if (aspPers === "ts-robot") {
    // Robot retro metálico con antena LED, visor escáner y remaches
    c.fillStyle = "#475569"; c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(-r * 1.16, -r * 0.56, r * 0.56, r * 1.2, 4); c.fill(); c.stroke();
    c.fillStyle = "#f59f00"; c.fillRect(-r * 1.0, r * 0.58, r * 0.28, r * 0.16);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(r * 0.15, -r * 0.75); c.lineTo(r * 0.15, -r * 1.08); c.stroke();
    c.fillStyle = Math.sin(j.tiempo * 8) > 0 ? "#ef4444" : "#fca5a5";
    c.beginPath(); c.arc(r * 0.15, -r * 1.12, r * 0.11, 0, Math.PI * 2); c.fill();
    const chasis = c.createLinearGradient(0, -r * 0.78, 0, r * 0.7);
    chasis.addColorStop(0, "#64748b"); chasis.addColorStop(1, "#1e293b");
    c.fillStyle = chasis; c.strokeStyle = "#94a3b8"; c.lineWidth = 2.2;
    c.beginPath(); c.roundRect(-r * 0.52, -r * 0.76, r * 1.38, r * 1.46, r * 0.2); c.fill(); c.stroke();
    // Visor horizontal LED
    c.fillStyle = "#090d16"; c.strokeStyle = "#00e5ff"; c.lineWidth = 1.6;
    c.beginPath(); c.roundRect(-r * 0.22, -r * 0.34, r * 0.94, r * 0.42, r * 0.14); c.fill(); c.stroke();
    if (j.muriendo || j.muerto) {
      c.strokeStyle = "#ef4444"; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(r * 0.05, -r * 0.24); c.lineTo(r * 0.45, -r * 0.02);
      c.moveTo(r * 0.45, -r * 0.24); c.lineTo(r * 0.05, -r * 0.02); c.stroke();
    } else {
      const scan = Math.sin(j.tiempo * 5) * r * 0.2;
      c.fillStyle = "#ef4444";
      c.beginPath(); c.arc(r * 0.25 + scan, -r * 0.13, r * 0.13, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fecaca";
      c.beginPath(); c.arc(r * 0.25 + scan, -r * 0.13, r * 0.05, 0, Math.PI * 2); c.fill();
    }
    // Rejilla de boca / altavoz
    c.fillStyle = "#94a3b8";
    for (let k = 0; k < 4; k++) c.fillRect(-r * 0.12 + k * r * 0.2, r * 0.28, r * 0.1, r * 0.22);
  } else if (aspPers === "ts-metalslug") {
    // Mini-tanque SV-001 estilo Metal Slug: cañón frontal, escotilla, chasis remachado y orugas animadas
    // Escape trasero conectado al propulsor
    c.fillStyle = "#475569"; c.strokeStyle = "#1e293b"; c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(-r * 1.14, -r * 0.35, r * 0.48, r * 0.96, 4); c.fill(); c.stroke();
    c.fillStyle = "#94a3b8"; c.fillRect(-r * 1.0, r * 0.58, r * 0.28, r * 0.16);

    // Escotilla superior y antena
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-r * 0.2, -r * 0.78); c.lineTo(-r * 0.3, -r * 1.12); c.stroke();
    c.fillStyle = "#475569"; c.strokeStyle = "#1e293b"; c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(-r * 0.22, -r * 0.92, r * 0.64, r * 0.26, 4); c.fill(); c.stroke();

    // Cañón frontal grueso con boca de disparo
    c.fillStyle = "#64748b"; c.strokeStyle = "#1e293b"; c.lineWidth = 2;
    c.beginPath(); c.roundRect(r * 0.55, -r * 0.36, r * 0.78, r * 0.34, 4); c.fill(); c.stroke();
    c.fillStyle = "#94a3b8";
    c.beginPath(); c.roundRect(r * 1.2, -r * 0.43, r * 0.22, r * 0.48, 3); c.fill(); c.stroke();

    // Chasis redondeado verde-oliva metálico
    const casco = c.createLinearGradient(0, -r * 0.74, 0, r * 0.46);
    casco.addColorStop(0, "#94a684"); casco.addColorStop(0.55, "#6b7b5c"); casco.addColorStop(1, "#3f4a36");
    c.fillStyle = casco; c.strokeStyle = "#1e293b"; c.lineWidth = 2.2;
    c.beginPath(); c.roundRect(-r * 0.68, -r * 0.74, r * 1.42, r * 1.1, r * 0.36); c.fill(); c.stroke();

    // Franja roja-amarilla y remaches
    c.fillStyle = "#ef4444"; c.fillRect(-r * 0.54, r * 0.08, r * 1.14, r * 0.12);
    c.fillStyle = "#ffd43b"; c.fillRect(-r * 0.54, r * 0.2, r * 1.14, r * 0.06);
    c.fillStyle = "#cbd5e1";
    for (const rx of [-r * 0.5, r * 0.55]) {
      c.beginPath(); c.arc(rx, -r * 0.54, r * 0.05, 0, Math.PI * 2); c.fill();
    }

    // Visor blindado con ojos del piloto
    c.fillStyle = "#0f172a"; c.strokeStyle = "#334155"; c.lineWidth = 1.6;
    c.beginPath(); c.roundRect(-r * 0.16, -r * 0.48, r * 0.68, r * 0.32, r * 0.1); c.fill(); c.stroke();
    if (j.muriendo || j.muerto) {
      c.strokeStyle = "#ef4444"; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(0, -r * 0.4); c.lineTo(r * 0.35, -r * 0.24);
      c.moveTo(r * 0.35, -r * 0.4); c.lineTo(0, -r * 0.24); c.stroke();
    } else {
      c.fillStyle = "#ffd43b";
      c.beginPath(); c.arc(r * 0.08, -r * 0.32, r * 0.08, 0, Math.PI * 2); c.arc(r * 0.34, -r * 0.32, r * 0.08, 0, Math.PI * 2); c.fill();
    }

    // Orugas inferiores con 3 ruedas girando
    c.fillStyle = "#1e293b"; c.strokeStyle = "#475569"; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-r * 0.78, r * 0.26, r * 1.66, r * 0.54, r * 0.26); c.fill(); c.stroke();
    for (const wx of [-r * 0.46, r * 0.05, r * 0.56]) {
      c.fillStyle = "#94a3b8";
      c.beginPath(); c.arc(wx, r * 0.53, r * 0.17, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#334155";
      const gx = Math.cos(j.tiempo * 18) * r * 0.06;
      const gy = Math.sin(j.tiempo * 18) * r * 0.06;
      c.beginPath(); c.arc(wx + gx, r * 0.53 + gy, r * 0.05, 0, Math.PI * 2); c.fill();
    }
  } else if (aspPers === "ts-trineo") {
    // Trineo de Santa (Navidad): patines dorados, carrocería roja, saco de regalos y gorro navideño
    c.fillStyle = "#b91c1c"; c.strokeStyle = "#ffd43b"; c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(-r * 1.12, -r * 0.25, r * 0.45, r * 0.88, 4); c.fill(); c.stroke();
    c.fillStyle = "#ffffff"; c.fillRect(-r * 0.98, r * 0.58, r * 0.26, r * 0.16);
    // Saco de regalos atrás
    c.fillStyle = "#92400e"; c.strokeStyle = "#fde68a"; c.lineWidth = 1.6;
    c.beginPath(); c.arc(-r * 0.28, -r * 0.48, r * 0.42, 0, Math.PI * 2); c.fill(); c.stroke();
    // Piloto con gorro de Santa
    c.fillStyle = "#fde68a";
    c.beginPath(); c.arc(r * 0.28, -r * 0.42, r * 0.34, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#dc2626";
    c.beginPath(); c.moveTo(r * 0.0, -r * 0.58); c.lineTo(r * 0.28, -r * 1.1); c.lineTo(r * 0.56, -r * 0.58); c.closePath(); c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath(); c.roundRect(-r * 0.02, -r * 0.66, r * 0.6, r * 0.16, r * 0.08); c.fill();
    c.beginPath(); c.arc(r * 0.28, -r * 1.12, r * 0.12, 0, Math.PI * 2); c.fill();
    // Carrocería del trineo
    c.fillStyle = "#dc2626"; c.strokeStyle = "#ffd43b"; c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-r * 0.72, -r * 0.36); c.lineTo(r * 0.86, -r * 0.16);
    c.quadraticCurveTo(r * 1.05, r * 0.36, r * 0.62, r * 0.48);
    c.lineTo(-r * 0.68, r * 0.48);
    c.closePath(); c.fill(); c.stroke();
    // Patín dorado inferior
    c.strokeStyle = "#ffd43b"; c.lineWidth = 3.2; c.lineCap = "round";
    c.beginPath();
    c.moveTo(-r * 0.85, r * 0.74); c.lineTo(r * 0.82, r * 0.74);
    c.quadraticCurveTo(r * 1.15, r * 0.74, r * 1.06, r * 0.42);
    c.stroke();
  } else {
    // Termo propulsor con tapa y boquilla (cuando va con jetpack normal o Termo Dorado)
    if (j.vehiculo === null) {
      c.fillStyle = aspPers === "ts-oro" ? "#d97706" : tema.colorTermo;
      c.strokeStyle = aspPers === "ts-oro" ? "#fff9db" : tema.bordeCuerpo;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-r * 1.18, -r * 0.58, r * 0.62, r * 1.22, 4);
      c.fill();
      c.stroke();
      c.fillStyle = aspPers === "ts-oro" ? "#fff3bf" : "#d1d5db";
      c.fillRect(-r * 1.0, r * 0.58, r * 0.3, r * 0.16);
    }

    if (aspPers === "ts-oro") {
      const gOro = c.createLinearGradient(-r * 0.5, -r * 0.78, r * 0.85, r * 0.7);
      gOro.addColorStop(0, "#fff9db"); gOro.addColorStop(0.45, "#ffd43b"); gOro.addColorStop(1, "#b45309");
      c.fillStyle = gOro;
      c.strokeStyle = "#fff9db";
    } else {
      c.fillStyle = tema.colorCuerpo;
      c.strokeStyle = tema.bordeCuerpo;
    }
    c.lineWidth = tema.contornoComic ? 3 : 2.2;
    c.beginPath();
    c.roundRect(-r * 0.5, -r * 0.78, r * 1.35, r * 1.48, r * 0.35);
    c.fill();
    c.stroke();

    if (aspPers === "ts-oro") {
      // Corona pequeña en la parte superior + destellos
      c.fillStyle = "#ffd43b"; c.strokeStyle = "#fff9db"; c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-r * 0.18, -r * 0.76); c.lineTo(-r * 0.22, -r * 1.08); c.lineTo(r * 0.02, -r * 0.9);
      c.lineTo(r * 0.2, -r * 1.16); c.lineTo(r * 0.38, -r * 0.9);
      c.lineTo(r * 0.6, -r * 1.08); c.lineTo(r * 0.54, -r * 0.76);
      c.closePath(); c.fill(); c.stroke();
    }

    if (j.muriendo || j.muerto) {
      c.strokeStyle = tema.colorOjo;
      c.lineWidth = Math.max(2, r * 0.12);
      c.lineCap = "round";
      for (const ox of [r * 0.15, r * 0.62]) {
        const s = r * 0.15;
        c.beginPath();
        c.moveTo(ox - s, -r * 0.08 - s);
        c.lineTo(ox + s, -r * 0.08 + s);
        c.moveTo(ox + s, -r * 0.08 - s);
        c.lineTo(ox - s, -r * 0.08 + s);
        c.stroke();
      }
    } else {
      c.fillStyle = aspPers === "ts-oro" ? "#fff9db" : tema.colorOjo;
      c.beginPath();
      c.arc(r * 0.15, -r * 0.08, r * 0.22, 0, Math.PI * 2);
      c.arc(r * 0.62, -r * 0.08, r * 0.22, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#111111";
      c.beginPath();
      c.arc(r * 0.22, -r * 0.08, r * 0.1, 0, Math.PI * 2);
      c.arc(r * 0.69, -r * 0.08, r * 0.1, 0, Math.PI * 2);
      c.fill();
    }
  }

  c.restore();

  // Animación de cambio de gravedad (onda violeta y estelas en la nueva dirección)
  if (j.vehiculo === "gravedad" && j.animGravedad > 0 && !j.muriendo && !j.muerto) {
    const pG = 1 - j.animGravedad / DURACION_ANIM_GRAVEDAD;
    const dirY = j.gravedadInvertida ? -1 : 1;
    c.save();
    c.strokeStyle = "#c084fc";
    c.globalAlpha = (1 - pG) * 0.9;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(px, py, r * (1.1 + pG * 1.9), 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = "#e9d5ff";
    c.lineWidth = 2.5;
    for (let i = -2; i <= 2; i++) {
      const sx = px + i * r * 0.55;
      const sy0 = py - dirY * r * (0.4 + pG * 1.2);
      const sy1 = sy0 + dirY * r * 1.1;
      c.beginPath();
      c.moveTo(sx, sy0);
      c.lineTo(sx, sy1);
      c.stroke();
    }
    c.restore();
  }

  // Escudo azul protector cubriendo todo el personaje (y su vehículo si trae uno)
  if (j.escudo && !j.muriendo && !j.muerto) {
    const radioEscudo = (j.vehiculo !== null ? 2.15 : 1.85) * r + Math.sin(j.tiempo * 7) * 2.5;
    c.save();
    c.fillStyle = "rgba(56, 189, 248, 0.14)";
    c.beginPath();
    c.arc(px, py, radioEscudo, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = "#38bdf8";
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(px, py, radioEscudo, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = "#bae6fd";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(px, py, radioEscudo - 3, Math.PI * 1.1, Math.PI * 1.65);
    c.stroke();
    c.restore();
  }

  // Chispas de impacto al momento de chocar
  if (j.muriendo && j.tiempoMuerte < 0.35) {
    const p = j.tiempoMuerte / 0.35;
    c.save();
    c.strokeStyle = "#ffbe0b";
    c.globalAlpha = 1 - p;
    c.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const d1 = r * (0.6 + p * 1.4);
      const d2 = d1 + r * 0.55;
      c.beginPath();
      c.moveTo(px + Math.cos(a) * d1, py + Math.sin(a) * d1);
      c.lineTo(px + Math.cos(a) * d2, py + Math.sin(a) * d2);
      c.stroke();
    }
    c.restore();
  }
}

/** Vista previa real en Canvas para la tienda. */
export function pintarVistaPreviaTurboShake(c: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const j = nuevoJuego();
  j.x = t * 6.4;
  j.y = 2.6 + Math.sin(t * 2.5) * 0.9;
  j.propulsando = true;
  j.tiempo = t;
  pintarEscena(c, W, H, j);
}
