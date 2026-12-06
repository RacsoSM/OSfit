// Mascotas chibi en 3D: modelos hechos con figuras simples, sombreado de caricatura (toon) y
// contorno (casco invertido), para que se vean como las propuestas B pero en 3D.
// Cada animal es un "rig" de grupos (cadera, cabeza, orejas, patas, cola) que se mueven con
// parámetros de pose. Los parámetros se acercan a su meta con amortiguamiento, así que pasar de
// una pose a otra siempre es suave. Encima va movimiento secundario: resortes en las orejas y una
// onda que recorre la cola.
import * as THREE from "three";

// ── Materiales ───────────────────────────────────────────────────────────────
const grad = (() => {
  const d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const cacheMat = new Map();
export function toon(color, map) {
  const k = color + (map ? map.uuid : "");
  if (!cacheMat.has(k)) cacheMat.set(k, new THREE.MeshToonMaterial({ color, gradientMap: grad, map: map ?? null }));
  return cacheMat.get(k);
}
const brillante = (color) => new THREE.MeshPhongMaterial({ color, shininess: 120, specular: 0x666666 });
const blanco = new THREE.MeshBasicMaterial({ color: 0xffffff });
const LINEA = 0x3a2210;
const matLinea = new Map();
function contornoMat(color) {
  if (!matLinea.has(color)) matLinea.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
  return matLinea.get(color);
}

const esfera = new THREE.SphereGeometry(1, 40, 28);
const esferaBaja = new THREE.SphereGeometry(1, 20, 14);

/** Una pieza: malla con contorno (una copia un poco más grande, por dentro). */
function pieza(geo, mat, { s = [1, 1, 1], p = [0, 0, 0], r = [0, 0, 0], borde = 0.06, linea = LINEA } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(...s); m.position.set(...p); m.rotation.set(...r);
  if (borde > 0) {
    const o = new THREE.Mesh(geo, contornoMat(linea));
    // El borde se mide en unidades del mundo: se compensa la escala de cada eje.
    o.scale.set(1 + borde / s[0], 1 + borde / s[1], 1 + borde / s[2]);
    m.add(o);
  }
  return m;
}
const bola = (radio, mat, o = {}) => pieza(esfera, mat, { ...o, s: (o.s ?? [1, 1, 1]).map((v) => v * radio), borde: o.borde ?? 0.035 });
function grupo(p = [0, 0, 0], r = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); return g; }

/** Textura de rayas (tigre, gato atigrado): franjas onduladas de arriba a abajo. */
function texturaRayas(fondo, raya, n = 14, grosor = 0.35) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = fondo; x.fillRect(0, 0, 512, 256);
  x.fillStyle = raya;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * (512 / n), w = (512 / n) * grosor * (0.7 + ((i * 37) % 10) / 20);
    x.beginPath();
    x.moveTo(cx - w * 0.2, 30 + ((i * 53) % 40));
    for (let y = 30; y <= 226; y += 8) x.lineTo(cx - w / 2 + Math.sin(y * 0.05 + i) * 6, y);
    for (let y = 226; y >= 30; y -= 8) x.lineTo(cx + w / 2 + Math.sin(y * 0.05 + i) * 6 - (y < 60 || y > 200 ? w * 0.4 : 0), y);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

// ── Ojos ─────────────────────────────────────────────────────────────────────
/** Un ojo en la superficie de la cabeza (radio R) en (x, y). Tipos: tierno, iris, amenaza. */
function ojo(R, x, y, tipo, iris, lado) {
  const z = Math.sqrt(Math.max(0, R * R - x * x - y * y)) * 0.95 + 0.005;
  const g = grupo([x, y, z], [-Math.asin(y / R) * 0.8, Math.atan2(x, z), 0]);
  const abrir = grupo(); g.add(abrir);
  if (tipo === "tierno") {
    abrir.add(bola(0.12, brillante(0x1e140c), { s: [0.9, 1.1, 0.45], borde: 0.02 }));
    abrir.add(bola(0.04, blanco, { p: [0.035, 0.05, 0.05], borde: 0 }));
    abrir.add(bola(0.018, blanco, { p: [-0.035, -0.045, 0.05], borde: 0 }));
  } else if (tipo === "iris") {
    abrir.add(bola(0.125, brillante(iris), { s: [0.9, 1.1, 0.42], borde: 0.02 }));
    abrir.add(bola(0.06, brillante(0x120c08), { s: [0.75, 1.5, 0.5], p: [0, 0, 0.02], borde: 0 }));
    abrir.add(bola(0.035, blanco, { p: [0.035, 0.05, 0.055], borde: 0 }));
    abrir.add(bola(0.015, blanco, { p: [-0.03, -0.05, 0.05], borde: 0 }));
  } else {
    // Amenaza: almendrado, pupila de rendija, un solo brillo chico.
    abrir.add(bola(0.1, brillante(iris), { s: [1.15, 0.78, 0.35], borde: 0.022 }));
    abrir.add(bola(0.05, brillante(0x0c0806), { s: [0.35, 1.5, 0.5], p: [0, 0, 0.02], borde: 0 }));
    abrir.add(bola(0.02, blanco, { p: [0.04, 0.035, 0.05], borde: 0 }));
  }
  return { g, abrir };
}

// ── Cuadrúpedo chibi (perro, gato, tigre) ────────────────────────────────────
export function cuadrupedo(o) {
  const raiz = grupo();
  const cadera = grupo([0, 0.32, 0]); raiz.add(cadera);
  const torso = grupo(); cadera.add(torso);
  const pelo = toon(0xffffff, o.textura) ;
  const matPelo = o.textura ? pelo : toon(o.pelo);
  const matCrema = toon(o.crema), matOscuro = toon(o.oscuro);
  const T = o.talla ?? 1;
  torso.add(bola(0.4 * T, matPelo, { s: [0.86, 0.8, 1.02], p: [0, 0.12, 0] }));
  torso.add(bola(0.24 * T, matCrema, { s: [0.9, 1.0, 0.7], p: [0, 0.08, 0.27 * T] }));
  // Patas: pivote en la cadera, caen hasta el piso.
  const patas = [];
  for (const [x, z, atras] of [[-0.19, 0.2, 0], [0.19, 0.2, 0], [-0.2, -0.2, 1], [0.2, -0.2, 1]]) {
    const p = grupo([x * T, 0.02, z * T]); cadera.add(p);
    p.add(pieza(new THREE.CapsuleGeometry(0.085 * T, 0.12, 6, 16), matPelo, { p: [0, -0.13, 0], borde: 0.035 }));
    p.add(bola(0.1 * T, matCrema, { s: [1, 0.72, 1.2], p: [0, -0.255, 0.03] }));
    if (o.garras) for (const dx of [-0.04, 0, 0.04]) p.add(pieza(new THREE.ConeGeometry(0.012, 0.05, 8), toon(0xfff6e8), { p: [dx, -0.27, 0.15], r: [1.6, 0, 0], borde: 0 }));
    patas.push({ g: p, atras });
  }
  // Collar.
  if (o.collar) {
    const col = pieza(new THREE.TorusGeometry(0.25 * T, 0.035, 10, 40), toon(o.collar), { p: [0, 0.34, 0.2 * T], r: [1.25, 0, 0], borde: 0.02 });
    cadera.add(col);
    cadera.add(bola(0.05, toon(0xffd84a), { p: [0, 0.2, 0.42 * T] }));
  }
  // Cabeza.
  const cuello = grupo([0, 0.3, 0.26 * T]); cadera.add(cuello);
  const cabeza = grupo([0, 0.36, 0.06]); cuello.add(cabeza);
  const R = 0.5 * (o.cabeza ?? 1);
  const matCabeza = o.peloCabeza ? toon(o.peloCabeza) : matPelo;
  cabeza.add(bola(R, matCabeza, { s: [1, 0.92, 0.95] }));
  // Hocico, nariz, boca (la quijada se abre).
  const hz = R * 0.83;
  cabeza.add(bola(0.19 * (o.hocico ?? 1), matCrema, { s: [1.25, 0.8, 0.85], p: [0, -0.13, hz] }));
  const quijada = grupo([0, -0.2, hz - 0.05]); cabeza.add(quijada);
  quijada.add(bola(0.13 * (o.hocico ?? 1), matCrema, { s: [1.2, 0.6, 0.9], p: [0, -0.02, 0.06] }));
  const boca = bola(0.1, toon(0x5a1e22), { s: [1.1, 0.5, 0.6], p: [0, -0.19, hz + 0.02], borde: 0 }); cabeza.add(boca);
  cabeza.add(bola(0.065 * (o.narizTam ?? 1), brillante(o.nariz ?? 0x24160d), { s: [1.35, 0.95, 0.9], p: [0, -0.06, hz + 0.14] }));
  if (o.colmillos) for (const s of [-1, 1]) cabeza.add(pieza(new THREE.ConeGeometry(0.032, 0.12, 10), toon(0xfffbf0), { p: [s * 0.08, -0.25, hz + 0.13], r: [Math.PI, 0, 0], borde: 0.012 }));
  // Ojos y párpados.
  const ojos = [ojo(R, -0.2, 0.05, o.ojos, o.iris), ojo(R, 0.2, 0.05, o.ojos, o.iris)];
  ojos.forEach((e) => cabeza.add(e.g));
  const cejas = [];
  if (o.cejas) for (const s of [-1, 1]) {
    const c = pieza(new THREE.CapsuleGeometry(0.03, 0.15, 4, 10), toon(0x1a110a), { p: [s * 0.19, 0.2, R * 0.86], r: [0, 0, s * (Math.PI / 2 - 0.45)], borde: 0 });
    cabeza.add(c); cejas.push({ c, s });
  }
  if (o.rubor) for (const s of [-1, 1]) {
    const m = new THREE.Mesh(esferaBaja, new THREE.MeshBasicMaterial({ color: 0xff7f9c, transparent: true, opacity: 0.55 }));
    m.scale.set(0.08, 0.045, 0.03); m.position.set(s * 0.3, -0.1, R * 0.8); m.rotation.y = s * 0.55; cabeza.add(m);
  }
  if (o.bigotes) for (const s of [-1, 1]) for (const dy of [-0.02, 0.03]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.28, 4), new THREE.MeshBasicMaterial({ color: 0x3a3030 }));
    b.position.set(s * 0.3, -0.1 + dy, hz + 0.02); b.rotation.z = Math.PI / 2 + s * dy * 3; cabeza.add(b);
  }
  if (o.marcaFrente) {
    const mm = toon(o.marcaFrente);
    for (const [x, rz, l] of [[0, 0, 0.16], [-0.1, 0.3, 0.12], [0.1, -0.3, 0.12]]) {
      const g = grupo([0, 0, 0], [-0.95 - (x ? 0.08 : 0), 0, 0]); cabeza.add(g);
      g.add(pieza(new THREE.CapsuleGeometry(0.024, l, 4, 8), mm, { p: [x, 0, R * 0.9], r: [0, 0, rz], borde: 0 }));
    }
    if (o.rayasCachete) for (const sx of [-1, 1]) for (const [dy, l] of [[0.0, 0.13], [-0.09, 0.1]]) {
      const g = grupo([0, 0, 0], [0, sx * 1.05, 0]); cabeza.add(g);
      g.add(pieza(new THREE.CapsuleGeometry(0.022, l, 4, 8), mm, { p: [0, dy, R * 0.92], r: [0, 0, Math.PI / 2 + sx * 0.25], borde: 0 }));
    }
  }
  // Orejas (con pivote, para los resortes).
  const orejas = [];
  for (const s of [-1, 1]) {
    let piv;
    if (o.oreja === "caida") {
      piv = grupo([s * 0.36, 0.26, 0.02]);
      piv.add(bola(0.22, matOscuro, { s: [0.42, 1, 0.75], p: [s * 0.05, -0.16, 0], r: [0, 0, s * 0.3] }));
    } else if (o.oreja === "punta") {
      piv = grupo([s * 0.26, 0.34, 0], [0, 0, -s * 0.35]);
      piv.add(pieza(new THREE.ConeGeometry(0.15, 0.3, 24), matCabeza, { p: [0, 0.13, 0], borde: 0.035 }));
      piv.add(pieza(new THREE.ConeGeometry(0.09, 0.2, 20), toon(o.interior), { p: [0, 0.11, 0.06], borde: 0 }));
    } else {
      piv = grupo([s * 0.32, 0.33, -0.03], [0, 0, -s * 0.3]);
      piv.add(bola(0.14, matCabeza, { s: [1, 1, 0.5], p: [0, 0.08, 0] }));
      piv.add(bola(0.075, toon(o.interior), { s: [1, 1, 0.4], p: [0, 0.08, 0.045], borde: 0 }));
      piv.add(bola(0.06, toon(0x1a110a), { s: [1, 0.6, 0.4], p: [0, 0.03, -0.05], borde: 0 }));
    }
    cabeza.add(piv);
    orejas.push({ g: piv, s, base: piv.rotation.z, ang: 0, vel: 0 });
  }
  // Cola: cadena de segmentos.
  const cola = [];
  let padre = grupo([0, 0.2, -0.36 * T]); cadera.add(padre);
  const nSeg = o.cola === "larga" ? 8 : 4;
  for (let i = 0; i < nSeg; i++) {
    const seg = grupo(i === 0 ? [0, 0, 0] : [0, 0.09, 0]);
    const r = 0.075 * (o.cola === "larga" ? 1 - i * 0.05 : 1.1 - i * 0.12);
    const punta = o.puntaCola && i >= nSeg - 2;
    seg.add(bola(r, punta ? toon(o.puntaCola) : matPelo, { p: [0, 0.045, 0] }));
    padre.add(seg); cola.push(seg); padre = seg;
  }
  return {
    raiz, cadera, torso, cuello, cabeza, quijada, boca, ojos, cejas, orejas, patas, cola, tipo: "cuadrupedo",
    colaBase: o.cola === "larga" ? -1.15 : -0.5, colaCurva: o.cola === "larga" ? 0.28 : 0.12,
    amenaza: !!o.cejas,
  };
}

// ── Perico ───────────────────────────────────────────────────────────────────
export function perico(o) {
  const raiz = grupo();
  const cadera = grupo([0, 0.1, 0]); raiz.add(cadera);
  const torso = grupo(); cadera.add(torso);
  const verde = toon(o.pluma), panza = toon(o.panza), ala = toon(o.ala);
  torso.add(bola(0.4, verde, { s: [0.92, 1.05, 0.88], p: [0, 0.42, 0] }));
  torso.add(bola(0.26, panza, { s: [0.95, 1.05, 0.6], p: [0, 0.38, 0.17] }));
  // Patas con dedos.
  const patas = [];
  for (const s of [-1, 1]) {
    const p = grupo([s * 0.12, 0.05, 0.05]); cadera.add(p);
    for (const ry of [-0.6, 0, 0.6]) p.add(pieza(new THREE.CapsuleGeometry(0.025, 0.08, 4, 8), toon(o.patas), { p: [Math.sin(ry) * 0.05, -0.1, Math.cos(ry) * 0.05], r: [1.4, ry, 0], borde: 0.015 }));
    p.add(pieza(new THREE.CapsuleGeometry(0.03, 0.06, 4, 8), toon(o.patas), { p: [0, -0.05, 0], borde: 0.015 }));
    patas.push({ g: p, atras: s > 0 ? 1 : 0 });
  }
  // Cola de plumas.
  const cola = [];
  const colaG = grupo([0, 0.2, -0.28], [-0.9, 0, 0]); cadera.add(colaG);
  [[-0.35, o.cola1], [0, o.cola2], [0.35, o.cola1]].forEach(([rz, c]) => {
    const f = grupo([0, 0, 0], [0, 0, rz]); colaG.add(f);
    f.add(bola(0.09, toon(c), { s: [0.9, 3, 0.35], p: [0, -0.24, 0] })); cola.push(f);
  });
  // Alas con pivote en el hombro.
  const alas = [];
  for (const s of [-1, 1]) {
    const piv = grupo([s * 0.34, 0.6, -0.02]); cadera.add(piv);
    const a = grupo([0, 0, 0], [0, 0, s * 0.12]); piv.add(a);
    a.add(bola(0.26, ala, { s: [0.32, 1, 0.68], p: [0, -0.18, 0] }));
    a.add(bola(0.12, toon(o.puntaAla), { s: [0.32, 1.2, 0.6], p: [0, -0.38, -0.03] }));
    alas.push({ g: piv, s });
  }
  // Cabeza.
  const cuello = grupo([0, 0.78, 0.02]); cadera.add(cuello);
  const cabeza = grupo([0, 0.32, 0.02]); cuello.add(cabeza);
  const R = 0.45;
  cabeza.add(bola(R, verde, { s: [1, 0.95, 0.95] }));
  for (const s of [-1, 1]) cabeza.add(bola(0.17, toon(o.cara), { s: [1, 1.1, 0.45], p: [s * 0.19, 0.03, 0.34], r: [0, s * 0.45, 0], borde: 0 }));
  const ojos = [ojo(R, -0.19, 0.05, "tierno"), ojo(R, 0.19, 0.05, "tierno")];
  ojos.forEach((e) => { e.g.position.z += 0.03; cabeza.add(e.g); });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(esferaBaja, new THREE.MeshBasicMaterial({ color: 0xff7f9c, transparent: true, opacity: 0.55 }));
    m.scale.set(0.07, 0.04, 0.03); m.position.set(s * 0.28, -0.12, 0.35); m.rotation.y = s * 0.6; cabeza.add(m);
  }
  // Pico (arriba ganchudo, abajo se abre).
  const pico = grupo([0, -0.06, 0.4]); cabeza.add(pico);
  pico.add(bola(0.1, toon(o.pico), { s: [1, 1.15, 1.1], p: [0, 0, 0.02], borde: 0.03 }));
  pico.add(pieza(new THREE.ConeGeometry(0.06, 0.12, 16), toon(o.pico), { p: [0, -0.1, 0.07], r: [Math.PI - 0.5, 0, 0], borde: 0.03 }));
  const quijada = grupo([0, -0.08, 0.02]); pico.add(quijada);
  quijada.add(bola(0.065, toon(o.picoB), { s: [1, 0.6, 1], p: [0, -0.02, 0.02] }));
  // Cresta.
  const orejas = [];
  [[-0.35, 0.2], [0, 0.26], [0.35, 0.2]].forEach(([rz, l], i) => {
    const piv = grupo([rz * 0.15, 0.38, -0.02], [-0.5, 0, rz]);
    piv.add(bola(0.05, toon(o.cresta), { s: [0.8, l / 0.05 / 2, 0.6], p: [0, l / 2, 0] }));
    cabeza.add(piv); orejas.push({ g: piv, s: i - 1, base: rz, ang: 0, vel: 0, cresta: true });
  });
  return { raiz, cadera, torso, cuello, cabeza, quijada, ojos, cejas: [], orejas, patas, cola, alas, tipo: "ave" };
}

// ── Las cuatro ───────────────────────────────────────────────────────────────
export const ANIMALES = {
  perro: () => cuadrupedo({ pelo: 0xd9a066, crema: 0xfff2dc, oscuro: 0x8a542a, oreja: "caida", ojos: "tierno", cola: "corta", collar: 0x4aa3ff, rubor: true }),
  gato: () => cuadrupedo({ textura: texturaRayas("#9aa3b2", "#7a8291", 12, 0.3), crema: 0xf4f5f8, oscuro: 0x5b6372, interior: 0xffb3c4, oreja: "punta", ojos: "iris", iris: 0x8bd35a, cola: "larga", collar: 0xff5f8a, rubor: true, bigotes: true, nariz: 0xff8fa8, hocico: 0.85, narizTam: 0.6, peloCabeza: 0x9aa3b2, marcaFrente: 0x6f7787 }),
  perico: () => perico({ pluma: 0x4cc35a, panza: 0xb8ec7a, ala: 0x2f9e3e, puntaAla: 0x2a6fd1, cara: 0xffe066, pico: 0xffe9b8, picoB: 0xc9a46a, cola1: 0x2a6fd1, cola2: 0xe23b3b, cresta: 0xe23b3b, patas: 0xff9e5a }),
  tigre: () => cuadrupedo({ textura: texturaRayas("#ff8a1e", "#1c120a", 13, 0.42), crema: 0xfff3e2, oscuro: 0x1c120a, interior: 0xffe2c4, oreja: "redonda", ojos: "amenaza", iris: 0xffc21a, cola: "larga", puntaCola: 0x1c120a, cejas: true, colmillos: true, garras: true, bigotes: true, nariz: 0x3a1c18, marcaFrente: 0x1c120a, rayasCachete: true, peloCabeza: 0xff8a1e, talla: 1.1, cabeza: 0.94, hocico: 1.05 }),
};

// ── Poses y animación ────────────────────────────────────────────────────────
// Cada pose da metas para unos cuantos parámetros; `animar` los acerca con amortiguamiento.
const BASE = { bajar: 0, inclinar: 0, cabezaX: 0, cabezaY: 0, cabezaZ: 0, camina: 0, dobla: 0, colaRapida: 0.3, colaAmp: 0.25, colaEnrosca: 0, ojos: 1, felices: 0, boca: 0, orejasAtras: 0, salta: 0, respira: 1, alas: 0, mira: 0 };
export const POSES = {
  reposo: { mira: 1 },
  camina: { camina: 1, colaRapida: 0.5, colaAmp: 0.3 },
  duerme: { bajar: 1, dobla: 1, cabezaX: 0.35, cabezaY: 0.55, cabezaZ: 0.25, colaEnrosca: 1, colaAmp: 0.04, colaRapida: 0.1, ojos: 0, respira: 1.8 },
  festeja: { salta: 1, colaRapida: 2.2, colaAmp: 0.45, felices: 1, boca: 0.8, alas: 1, cabezaX: -0.15 },
  caricia: { cabezaZ: 0.32, cabezaX: -0.1, felices: 1, colaRapida: 1.6, colaAmp: 0.4, boca: 0.3, orejasAtras: 0.5 },
  grune: { bajar: 0.35, inclinar: 0.18, cabezaX: 0.22, boca: 1, orejasAtras: 1, colaRapida: 0.7, colaAmp: 0.5, mira: 0 },
};

export function nuevoEstado() { return { p: { ...BASE }, meta: { ...BASE, ...POSES.reposo }, t: 0, fase: 0, parpadeo: 2, mirada: { x: 0, y: 0, hasta: 0 }, cabVel: 0, cabPrev: 0 }; }
export function ponerPose(e, nombre) { e.meta = { ...BASE, ...(POSES[nombre] ?? {}) }; e.pose = nombre; }

const acercar = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));

/** Avanza la animación `dt` segundos. */
export function animar(rig, e, dt) {
  e.t += dt; const t = e.t, p = e.p, m = e.meta;
  for (const k in p) p[k] = acercar(p[k], m[k], dt, k === "felices" || k === "ojos" ? 10 : 5);
  const amenaza = rig.amenaza;
  // Caminar: fase que avanza según qué tanto camina.
  e.fase += dt * 9 * p.camina;
  const f = e.fase;
  // Salto de festejo: brincos con aplastar y estirar.
  const ciclo = (t * 1.6) % 1, brinco = Math.max(0, Math.sin(ciclo * Math.PI * 2)) * p.salta;
  const altura = Math.sin(Math.min(1, ciclo * 2) * Math.PI) * 0.32 * p.salta * (ciclo < 0.5 ? 1 : 0);
  const aterriza = ciclo >= 0.5 ? Math.sin((ciclo - 0.5) * 2 * Math.PI) * p.salta : 0;
  const resp = Math.sin(t * (2.2 / p.respira)) * 0.02 * p.respira;
  rig.raiz.position.y = altura + Math.abs(Math.sin(f)) * 0.035 * p.camina;
  const estira = 1 + (ciclo < 0.5 ? brinco * 0.08 : -aterriza * 0.12);
  rig.raiz.scale.set(1 / Math.sqrt(estira), estira, 1 / Math.sqrt(estira));
  rig.torso.scale.set(1 + resp * 0.5, 1 + resp, 1 + resp * 0.5);
  if (rig.tipo === "cuadrupedo") {
    rig.cadera.position.y = 0.32 - p.bajar * 0.17 - (amenaza ? 0 : 0);
    rig.cadera.rotation.x = p.inclinar;
    // Patas: caminar en diagonal; dormido, dobladas debajo.
    for (const { g, atras } of rig.patas) {
      const lado = g.position.x > 0 ? 1 : 0;
      const ph = f + ((lado + atras) % 2) * Math.PI;
      const dobla = (atras ? -1.35 : 1.35) * p.dobla;
      g.rotation.x = Math.sin(ph) * 0.65 * p.camina + dobla;
      g.position.y = 0.02 + Math.max(0, -Math.cos(ph)) * 0.04 * p.camina;
    }
  } else {
    // Ave: brinquitos al caminar, se esponja al dormir.
    rig.cadera.position.y = 0.1 + Math.abs(Math.sin(f * 0.5)) * 0.08 * p.camina - p.bajar * 0.06;
    rig.patas.forEach(({ g }, i) => { g.rotation.x = Math.sin(f * 0.5 + i * Math.PI) * 0.3 * p.camina; g.scale.y = 1 - p.dobla * 0.5; });
    const esponja = 1 + p.dobla * 0.07; rig.torso.scale.multiplyScalar(esponja);
    // Alas: plegadas; aleteo al festejar; a ratos se acomoda.
    const acomoda = Math.max(0, Math.sin(t * 0.9) - 0.93) * 12;
    for (const { g, s } of rig.alas) g.rotation.z = s * (Math.max(0, Math.sin(t * 22)) * 1.1 * p.alas + acomoda * 0.4 + p.camina * Math.abs(Math.sin(f)) * 0.3);
  }
  // Mirada: de vez en cuando voltea a otro lado (solo en reposo).
  if (t > e.mirada.hasta) { e.mirada = { x: (Math.random() - 0.5) * 0.5, y: (Math.random() - 0.5) * 0.25, hasta: t + 1.5 + Math.random() * 3 }; }
  e.mx = acercar(e.mx ?? 0, e.mirada.x * p.mira, dt, 3); e.my = acercar(e.my ?? 0, e.mirada.y * p.mira, dt, 3);
  const cabeceo = Math.sin(f) * 0.05 * p.camina;
  rig.cuello.rotation.set(p.cabezaX + e.my + cabeceo + (rig.tipo === "ave" ? Math.sin(t * 1.3) * 0.03 : 0), p.cabezaY + e.mx, p.cabezaZ);
  // Gruñido: un temblor leve.
  if (m.boca === 1 && amenaza) rig.cabeza.position.x = Math.sin(t * 40) * 0.006; else rig.cabeza.position.x = 0;
  // Boca / pico.
  if (rig.tipo === "cuadrupedo") {
    rig.quijada.rotation.x = p.boca * 0.45;
    rig.boca.scale.set(0.11, 0.05 + p.boca * 0.07, 0.06);
  } else rig.quijada.rotation.x = p.boca * 0.5;
  // Parpadeo + ojos cerrados (dormido) + ojos felices (^ ^).
  e.parpadeo -= dt;
  let parp = 1;
  if (e.parpadeo < 0) { parp = Math.min(1, Math.abs(e.parpadeo + 0.08) / 0.08); if (e.parpadeo < -0.16) e.parpadeo = 2 + Math.random() * 3; }
  const abierto = Math.max(0.06, Math.min(p.ojos, 1 - p.felices * 0.8) * parp);
  for (const o of rig.ojos) o.abrir.scale.y = abierto * (amenaza ? 0.85 + 0.15 * (1 - p.boca) : 1);
  for (const { c, s } of rig.cejas) c.rotation.z = s * (Math.PI / 2 - 0.45 - p.boca * 0.15);
  // Velocidad de la cabeza → empuja los resortes de las orejas.
  const cab = rig.cuello.rotation.x + rig.raiz.position.y * 2;
  const vel = (cab - e.cabPrev) / Math.max(dt, 1e-3); e.cabPrev = cab;
  for (const o of rig.orejas) {
    const meta = -o.s * p.orejasAtras * 0.5 + (o.cresta ? -p.felices * 0.4 : 0);
    const k = 120, d = 9;
    o.vel += (-k * (o.ang - meta) - d * o.vel + vel * 6 * (o.s || 1)) * dt;
    o.ang += o.vel * dt;
    // Movimiento de oreja de vez en cuando.
    const tic = Math.max(0, Math.sin(t * 0.7 + o.s * 0.3) - 0.97) * 30;
    if (o.cresta) o.g.rotation.x = -0.5 + o.ang * 0.5 - tic * 0.1;
    else o.g.rotation.z = o.base + o.ang + tic * 0.15 * o.s;
    if (!o.cresta) o.g.rotation.x = -p.orejasAtras * 0.5;
  }
  // Cola: una onda que viaja de la base a la punta.
  if (rig.tipo === "cuadrupedo") {
    const n = rig.cola.length;
    rig.cola.forEach((s, i) => {
      const onda = Math.sin(t * (2 + p.colaRapida * 10) - i * 0.55) * p.colaAmp * (0.5 + i / n);
      const latigo = amenaza ? Math.sin(t * 1.7 - i * 0.4) * 0.15 * (i / n) : 0;
      s.rotation.set(
        i === 0 ? rig.colaBase + p.colaEnrosca * 0.9 : rig.colaCurva * (1 - p.colaEnrosca) + (p.colaEnrosca * 0.1),
        onda + latigo,
        i === 0 ? 0 : p.colaEnrosca * 0.38,
      );
    });
  } else {
    rig.cola.forEach((s, i) => { s.rotation.x = Math.sin(t * (1.5 + p.colaRapida * 6) - i) * 0.08 * (1 + p.colaAmp); });
  }
}
