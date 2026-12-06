// El gato en cinco estilos, para comparar: el mismo pelaje (gris atigrado, ojos verdes) y el
// mismo esqueleto de animación; cambian las proporciones y cómo se pinta cada pieza.
import * as THREE from "three";
import { AJUSTES, bola, bolaPeluda, doblar, esfera, extruir, grupo, lienzo, liso, malla, ojo, peluda, pelaje, rayasCabeza, rayasCuerpo, std, texturaIris } from "./animales.js";

const GRIS = "#7f8796", RAYA = "#4d5563", CREMA = "#eef0f3", ROSA = 0xe48a9c;

/** Huellas de dedo para la plastilina. */
/** Anillos para la cola (rayas a lo ancho). */
const rayasAnillos = (fondo, raya) => lienzo(64, 256, (x, W, H) => { x.fillStyle = fondo; x.fillRect(0, 0, W, H); x.fillStyle = raya; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64 + 20, W, 18); });

const huellas = () => lienzo(256, 256, (x, W) => {
  x.fillStyle = "#808080"; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 26; i++) {
    const cx = Math.random() * W, cy = Math.random() * W, r = 10 + Math.random() * 16;
    for (let k = 0; k < 6; k++) { x.strokeStyle = k % 2 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)"; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, Math.max(1, r - k * 2.2), Math.max(1, (r - k * 2.2) * 0.7), i, 0, Math.PI * 2); x.stroke(); }
  }
  for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? 0 : 255},0,0,0.04)`; x.fillRect(Math.random() * W, Math.random() * W, 2, 2); }
});

/**
 * Un "kit" por estilo: cómo se hace una bola o una pieza con un pelaje (`mapa`) dado.
 *  - pelo: capas de pelo (largo y densidad por estilo)
 *  - facetas: pocas caras y sombreado plano
 *  - arcilla: mate con huellas en relieve
 */
function kit(e) {
  const esfBaja = new THREE.SphereGeometry(1, 9, 6);
  const cache = new Map();
  const matPlano = (mapa) => {
    if (!cache.has(mapa)) cache.set(mapa, e.modo === "facetas"
      ? new THREE.MeshStandardMaterial({ map: mapa, flatShading: true, roughness: 0.85 })
      : new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.95, bumpMap: e.huellas, bumpScale: 3 }));
    return cache.get(mapa);
  };
  const pel = new Map();
  const pelajeDe = (mapa, largo) => { const k = mapa.uuid + largo; if (!pel.has(k)) pel.set(k, pelaje(mapa, largo, e.dens)); return pel.get(k); };
  return {
    bola(r, mapa, o = {}) {
      if (e.modo === "pelo") return bolaPeluda(r, pelajeDe(mapa, (o.largo ?? 1) * e.largo), { ...o, largo: (o.largo ?? 1) * e.largo, dens: e.dens });
      return malla(e.modo === "facetas" ? esfBaja : esfera, matPlano(mapa), { ...o, s: (o.s ?? [1, 1, 1]).map((v) => v * r) });
    },
    pieza(geo, mapa, o = {}) {
      if (e.modo === "pelo") return peluda(geo, pelajeDe(mapa, (o.largo ?? 1) * e.largo), { ...o, largo: (o.largo ?? 1) * e.largo, dens: e.dens });
      return malla(geo, matPlano(mapa), o);
    },
    capsula: (r, l) => e.modo === "facetas" ? new THREE.CapsuleGeometry(r, l, 2, 7) : new THREE.CapsuleGeometry(r, l, 8, 24),
  };
}

/** Ojos según el estilo. */
function ojos(e, R, sy, sz, x, y, lado) {
  if (e.ojos === "real") return ojo(R, sy, sz, x, y, { lado, iris: e.iris, r: e.ojoR, ancho: 1.12, alto: 0.92, linea: 0x2a2a2e });
  const yy = y / sy, z = sz * Math.sqrt(Math.max(0, R * R - x * x - yy * yy));
  const g = grupo([x, y, z + (e.ojos === "boton" ? R * 0.12 : -0.005)], [0, Math.atan2(x, z) * 0.7, 0]);
  const abrir = grupo(); g.add(abrir);
  const r = e.ojoR;
  if (e.ojos === "boton") {
    abrir.add(bola(r, new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.1, clearcoat: 1 }), { s: [1, 1, 0.55] }));
    abrir.add(bola(r * 0.25, new THREE.MeshBasicMaterial({ color: 0xffffff }), { p: [r * 0.35, r * 0.35, r * 0.45] }));
    // Hilo que lo cose (cruz chiquita).
    for (const a of [0.8, -0.8]) abrir.add(malla(new THREE.CylinderGeometry(r * 0.06, r * 0.06, r * 0.9, 5), std(0x333333), { p: [0, 0, r * 0.56], r: [0, 0, a] }));
  } else if (e.ojos === "facetas") {
    abrir.add(malla(new THREE.SphereGeometry(r, 7, 5), new THREE.MeshStandardMaterial({ color: 0x8cc63f, flatShading: true, roughness: 0.4 }), { s: [1.1, 0.95, 0.45] }));
    abrir.add(malla(new THREE.SphereGeometry(r * 0.3, 4, 4), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, flatShading: true }), { s: [0.5, 2.6, 0.5], p: [0, 0, r * 0.32] }));
  } else {
    // Plastilina: bolita blanca con pupila negra encima y un brillo.
    abrir.add(bola(r, std(0xf4f4ee, { roughness: 0.6 }), { s: [1, 1, 0.6] }));
    abrir.add(bola(r * 0.62, std(0x8cc63f, { roughness: 0.6 }), { s: [1, 1, 0.5], p: [0, -r * 0.05, r * 0.38] }));
    abrir.add(bola(r * 0.3, std(0x111111, { roughness: 0.4 }), { s: [0.55, 1.4, 0.5], p: [0, -r * 0.05, r * 0.6] }));
    abrir.add(bola(r * 0.12, new THREE.MeshBasicMaterial({ color: 0xffffff }), { p: [r * 0.25, r * 0.25, r * 0.66] }));
  }
  return { g, abrir };
}

/**
 * El gato. `e.cuerpo` da las proporciones: cabeza (radio), largo del cuerpo, alto de la cadera.
 * El rig es el mismo de `animales.js` (cadera, cuello, cabeza, orejas, patas, cola).
 */
export function gato(e) {
  AJUSTES.capas = e.capas ?? 12;
  const K = kit(e);
  const pCuerpo = e.mapas.cuerpo, pCabeza = e.mapas.cabeza, pCrema = e.mapas.crema, pCola = e.mapas.cola;
  const { R, largo, alto, grueso } = e.cuerpo;
  const raiz = grupo();
  const cadera = grupo([0, alto, 0]); raiz.add(cadera);
  const torso = grupo(); cadera.add(torso);
  // Cuerpo: pecho, cadera y lomo que los une.
  torso.add(K.bola(grueso, pCuerpo, { s: [0.92, 0.9, (largo / 2 + grueso) / grueso * 0.92], p: [0, 0.03, 0] }));
  torso.add(K.bola(grueso * 0.85, pCuerpo, { s: [0.95, 1, 1], p: [0, 0.05, largo * 0.38] }));
  torso.add(K.bola(grueso * 0.85, pCuerpo, { s: [0.98, 0.95, 1], p: [0, 0.04, -largo * 0.36] }));
  torso.add(K.bola(grueso * 0.72, pCrema, { s: [0.85, 0.7, 1.4], p: [0, -grueso * 0.35, 0.02] }));
  torso.add(K.bola(grueso * 0.6, pCrema, { s: [0.9, 1.05, 0.6], p: [0, -0.02, largo * 0.42 + grueso * 0.55] }));
  // Patas: largas (pierna + pata), las de atrás con muslo.
  const patas = [];
  const largoPata = alto - 0.06;
  for (const [x, z, atras] of [[-0.55, 0.42, 0], [0.55, 0.42, 0], [-0.6, -0.42, 1], [0.6, -0.42, 1]]) {
    const p = grupo([x * grueso, -grueso * 0.25, z * largo]); p.userData.y0 = -grueso * 0.25; cadera.add(p);
    const rp = grueso * (atras ? 0.3 : 0.27);
    if (atras) p.add(K.bola(grueso * 0.55, e.mapas.pata, { s: [0.7, 1, 1], p: [0, 0.02, 0.01] }));
    p.add(K.pieza(K.capsula(rp, largoPata - grueso * 0.25 - rp * 2 + 0.06), e.mapas.pata, { p: [0, -(largoPata - grueso * 0.25) / 2 + 0.02, 0], largo: 0.6 }));
    p.add(K.bola(rp * 1.2, pCrema, { s: [1, 0.65, 1.3], p: [0, -(alto - grueso * 0.25) + rp * 0.75, rp * 0.4], largo: 0.5 }));
    patas.push({ g: p, atras });
  }
  // Cuello y cabeza.
  const cuello = grupo([0, grueso * 0.55, largo * 0.42 + grueso * 0.35]); cadera.add(cuello);
  cuello.add(K.bola(grueso * 0.62, pCuerpo, { s: [0.9, 1, 0.9], p: [0, 0.04, 0.02] }));
  const cabeza = grupo([0, R * 0.95, R * 0.35]); cuello.add(cabeza);
  const SY = 0.88, SZ = 0.9;
  cabeza.add(K.bola(R, pCabeza, { s: [1.05, SY, SZ] }));
  // Cachetes esponjados, cojinetes de los bigotes, barbilla, nariz.
  for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.42, pCabeza, { s: [1, 0.85, 0.8], p: [s * R * 0.58, -R * 0.38, R * 0.32], largo: 1.4 }));
  for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.2, pCrema, { s: [1, 0.85, 0.85], p: [s * R * 0.16, -R * 0.38, R * 0.8], largo: 0.4 }));
  cabeza.add(K.bola(R * 0.16, pCrema, { s: [1.1, 0.7, 0.9], p: [0, -R * 0.58, R * 0.7], largo: 0.4 }));
  const quijada = grupo([0, -R * 0.55, R * 0.6]); cabeza.add(quijada);
  const boca = bola(R * 0.12, std(0x5a1e22, { roughness: 0.5 }), { s: [1.1, 0.4, 0.5], p: [0, -R * 0.55, R * 0.82] }); cabeza.add(boca);
  const nariz = new THREE.Shape(); nariz.moveTo(-R * 0.1, 0); nariz.lineTo(R * 0.1, 0); nariz.lineTo(0, -R * 0.11); nariz.lineTo(-R * 0.1, 0);
  cabeza.add(malla(new THREE.ExtrudeGeometry(nariz, { depth: R * 0.05, bevelEnabled: true, bevelThickness: R * 0.03, bevelSize: R * 0.03, bevelSegments: 3 }), e.modo === "facetas" ? new THREE.MeshStandardMaterial({ color: ROSA, flatShading: true }) : new THREE.MeshPhysicalMaterial({ color: e.nariz ?? ROSA, roughness: 0.4, clearcoat: 0.3 }), { p: [0, -R * 0.2, R * 0.86], r: [-0.3, 0, 0] }));
  if (e.costuras) cabeza.add(malla(new THREE.CylinderGeometry(R * 0.015, R * 0.015, R * 0.2, 5), std(0x333333), { p: [0, -R * 0.38, R * 0.93], r: [0.3, 0, 0] }));
  if (e.bigotes) for (const s of [-1, 1]) for (const dy of [-0.03, 0, 0.03]) cabeza.add(malla(new THREE.CylinderGeometry(R * 0.008, R * 0.004, R * 1.4, 4), std(0xf6f2ea, { roughness: 0.4 }), { p: [s * R * 0.62, -R * 0.36 + dy * R * 2, R * 0.82], r: [0, -s * 0.3, Math.PI / 2 + s * dy * 5] }));
  // Ojos.
  const ojosR = [-1, 1].map((s) => ojos(e, R, SY, SZ, s * R * e.ojoX, R * 0.06, s));
  ojosR.forEach((o) => cabeza.add(o.g));
  // Orejas: triángulo curvo con su interior rosa y mechones.
  const orejas = [];
  for (const s of [-1, 1]) {
    const piv = grupo([s * R * 0.55, R * 0.62, -R * 0.05], [-0.15, s * -0.25, -s * 0.38]);
    const w = R * e.oreja[0], h = R * e.oreja[1];
    const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.quadraticCurveTo(-w * 0.45, h * 0.55, -w * 0.05, h * 0.98); sh.quadraticCurveTo(0, h * 1.03, w * 0.08, h * 0.96); sh.quadraticCurveTo(w * 0.6, h * 0.5, w, 0); sh.lineTo(-w, 0);
    piv.add(K.pieza(doblar(extruir(sh, R * 0.05, R * 0.035, e.modo === "facetas" ? 2 : 24), 0, -1.2 / R), pCabeza, { largo: 0.6 }));
    const si = new THREE.Shape(); si.moveTo(-w * 0.62, h * 0.06); si.quadraticCurveTo(-w * 0.25, h * 0.5, 0, h * 0.82); si.quadraticCurveTo(w * 0.3, h * 0.45, w * 0.62, h * 0.06); si.lineTo(-w * 0.62, h * 0.06);
    piv.add(malla(doblar(extruir(si, R * 0.01, R * 0.01, e.modo === "facetas" ? 2 : 20), 0, -1.2 / R), e.modo === "facetas" ? new THREE.MeshStandardMaterial({ color: 0xf0a7b5, flatShading: true }) : std(0xf0a7b5, { roughness: 0.7 }), { p: [0, 0, R * 0.05] }));
    if (e.modo === "pelo") piv.add(peluda(doblar(extruir(si, R * 0.004, R * 0.004), 0, -1.2 / R), pelaje(liso("#ffffff"), R * 0.25, [8, 8]), { p: [0, -h * 0.02, R * 0.07], s: [0.7, 0.6, 1], largo: R * 0.25, dens: [8, 8] }));
    cabeza.add(piv);
    orejas.push({ g: piv, s, base: piv.rotation.z, baseX: piv.rotation.x, ang: 0, vel: 0 });
  }
  // Cola larga.
  const cola = [];
  let padre = grupo([0, grueso * 0.35, -largo * 0.4 - grueso * 0.8]); cadera.add(padre);
  const nSeg = 11, segL = e.cola * 0.09;
  for (let i = 0; i < nSeg; i++) {
    const seg = grupo(i === 0 ? [0, 0, 0] : [0, segL, 0]);
    const rc = grueso * 0.19 * (1 - i * 0.03) * (e.colaGruesa ?? 1);
    seg.add(K.bola(rc, pCola, { s: [1, (segL * 0.75) / rc + 0.6, 1], p: [0, segL / 2, 0], largo: 1.2 }));
    padre.add(seg); cola.push(seg); padre = seg;
  }
  return { raiz, cadera, torso, cuello, cabeza, quijada, boca, ojos: ojosR, cejas: [], orejas, patas, cola, tipo: "cuadrupedo", colaBase: -1.0, colaCurva: 0.2, alturaCadera: alto };
}

// ── Los cinco estilos ────────────────────────────────────────────────────────
const mapas = (fondo = GRIS, raya = RAYA, crema = CREMA) => ({
  cuerpo: rayasCuerpo(fondo, raya, 9, 0.26, crema), cabeza: rayasCabeza(fondo, raya, { frente: "gato", cachetes: false }),
  cola: rayasAnillos(fondo, raya), crema: liso(crema), pata: liso(fondo),
});
const iris = () => texturaIris({ fuera: "#4f8f25", dentro: "#d8c64a", pupila: "rendija", tam: 0.45 });

export const ESTILOS = {
  realista: {
    nombre: "Semi-realista", nota: "Proporciones de gato de verdad: cabeza chica, cuerpo largo, patas largas, cachetes esponjados. Pelo corto en capas y ojos con iris y córnea.",
    hacer: () => gato({ modo: "pelo", largo: 0.03, dens: [7, 4], capas: 16, mapas: mapas(), cuerpo: { R: 0.22, largo: 0.62, alto: 0.5, grueso: 0.22 }, ojos: "real", iris: iris(), ojoR: 0.075, ojoX: 0.42, oreja: [0.42, 0.75], cola: 1.1, bigotes: true, nariz: 0xd08090 }),
    camara: 1.15,
  },
  animacion: {
    nombre: "Película animada", nota: "Como de película de animación: cabeza grande y redonda, ojos grandes y expresivos, cuerpo regordete. Pelo suave y corto.",
    hacer: () => gato({ modo: "pelo", largo: 0.025, dens: [6, 4], capas: 12, mapas: mapas("#848c9b", "#4f5765"), cuerpo: { R: 0.32, largo: 0.48, alto: 0.36, grueso: 0.24 }, ojos: "real", iris: iris(), ojoR: 0.1, ojoX: 0.4, oreja: [0.4, 0.72], cola: 0.95, bigotes: true }),
    camara: 1,
  },
  peluche: {
    nombre: "Peluche", nota: "Felpa larga y esponjosa, ojos de botón cosidos, costura en el hocico. Como el peluche de la tienda.",
    hacer: () => gato({ modo: "pelo", largo: 0.045, dens: [9, 6], capas: 18, mapas: mapas("#8f97a5", "#6b7381", "#eeeef2"), cuerpo: { R: 0.34, largo: 0.4, alto: 0.3, grueso: 0.26 }, ojos: "boton", ojoR: 0.06, ojoX: 0.38, oreja: [0.38, 0.62], cola: 0.8, colaGruesa: 1.3, costuras: true, nariz: 0xe48a9c }),
    camara: 1,
  },
  facetas: {
    nombre: "Low-poly", nota: "Facetado y geométrico, como figura de papel. Sin pelo: el atigrado va en las caras. Ligero para el teléfono.",
    hacer: () => gato({ modo: "facetas", mapas: mapas(), cuerpo: { R: 0.27, largo: 0.56, alto: 0.44, grueso: 0.23 }, ojos: "facetas", ojoR: 0.065, ojoX: 0.42, oreja: [0.45, 0.85], cola: 1.05 }),
    camara: 1.1,
  },
  arcilla: {
    nombre: "Plastilina", nota: "Como de stop-motion: plastilina mate con huellitas de dedo, ojos de bolita. Cálido y hecho a mano.",
    hacer: () => gato({ modo: "arcilla", huellas: huellas(), mapas: mapas("#858d9b", "#525a68"), cuerpo: { R: 0.3, largo: 0.5, alto: 0.38, grueso: 0.25 }, ojos: "arcilla", ojoR: 0.075, ojoX: 0.4, oreja: [0.42, 0.7], cola: 0.95, colaGruesa: 1.15 }),
    camara: 1,
  },
};
