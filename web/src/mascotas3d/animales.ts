// @ts-nocheck
// Modelado y animación de las mascotas 3D (portado de docs/propuestas/mascotas-3d-src/animales.js).
// Mascotas chibi en 3D, más realistas: proporciones tiernas (cabeza grande) pero con pelaje de
// verdad (capas de pelo, "shell fur"), ojos con iris, pupila y córnea brillante, orejas con forma,
// plumas una por una en el perico. Cada animal es un "rig" de grupos (cadera, cabeza, orejas,
// patas, cola) que se mueven con parámetros de pose; los parámetros se acercan a su meta con
// amortiguamiento, así que pasar de una pose a otra siempre es suave. Encima va movimiento
// secundario: resortes en las orejas y una onda que recorre la cola.
import * as THREE from "three";

// ── Texturas generadas ───────────────────────────────────────────────────────
export function lienzo(w, h, pinta) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; pinta(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Ruido de pelos: cada pixel es un pelo con su altura (0..1). */
const RUIDO = (() => {
  const n = 128, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const v = Math.pow(Math.random(), 0.7) * 255; d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
export const liso = (color) => lienzo(4, 4, (x) => { x.fillStyle = color; x.fillRect(0, 0, 4, 4); });

/** Rayas para el cuerpo (franjas de arriba a abajo, onduladas). */
export function rayasCuerpo(fondo, raya, n, grosor, panza) {
  return lienzo(512, 256, (x, W, H) => {
    x.fillStyle = fondo; x.fillRect(0, 0, W, H);
    if (panza) { const g = x.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, fondo); g.addColorStop(1, panza); x.fillStyle = g; x.fillRect(0, H * 0.7, W, H * 0.3); }
    x.fillStyle = raya;
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * (W / n) + Math.sin(i * 7) * 6, w = (W / n) * grosor * (0.7 + ((i * 37) % 10) / 22), y0 = 20 + ((i * 53) % 30), y1 = H * (0.62 + ((i * 29) % 10) / 60);
      x.beginPath(); x.moveTo(cx, y0);
      for (let y = y0; y <= y1; y += 6) x.lineTo(cx - w / 2 * Math.sin(Math.PI * (y - y0) / (y1 - y0)) + Math.sin(y * 0.06 + i) * 5, y);
      for (let y = y1; y >= y0; y -= 6) x.lineTo(cx + w / 2 * Math.sin(Math.PI * (y - y0) / (y1 - y0)) + Math.sin(y * 0.06 + i) * 5, y);
      x.fill();
    }
  });
}
/**
 * La cara de una esfera de three: u=0.25 es el frente (+z), u=0 y 0.5 los lados; v=1 arriba.
 * Marcas en la frente, rayas en los cachetes y en la nuca.
 */
export function rayasCabeza(fondo, raya, { cachetes = true, nuca = true, frente = "tigre" } = {}) {
  return lienzo(512, 256, (x, W, H) => {
    x.fillStyle = fondo; x.fillRect(0, 0, W, H);
    x.fillStyle = raya; x.strokeStyle = raya; x.lineCap = "round";
    const U = (u) => u * W, V = (v) => (1 - v) * H;
    if (frente === "tigre") {
      for (const [du, l, w] of [[0, 0.16, 10], [-0.035, 0.11, 8], [0.035, 0.11, 8]]) { x.lineWidth = w; x.beginPath(); x.moveTo(U(0.25 + du), V(0.92)); x.lineTo(U(0.25 + du * 1.3), V(0.92 - l)); x.stroke(); }
      for (const s of [-1, 1]) { x.lineWidth = 7; x.beginPath(); x.moveTo(U(0.25 + s * 0.075), V(0.9)); x.quadraticCurveTo(U(0.25 + s * 0.1), V(0.82), U(0.25 + s * 0.085), V(0.74)); x.stroke(); }
    } else {
      x.lineWidth = 5; x.beginPath(); x.moveTo(U(0.2), V(0.74)); x.lineTo(U(0.215), V(0.88)); x.lineTo(U(0.25), V(0.8)); x.lineTo(U(0.285), V(0.88)); x.lineTo(U(0.3), V(0.74)); x.stroke();
    }
    if (cachetes) for (const u0 of [0.06, 0.44]) for (const [dv, l] of [[0, 0.09], [-0.08, 0.07], [0.08, 0.06]]) {
      const s = u0 < 0.25 ? 1 : -1;
      x.beginPath(); x.moveTo(U(u0 + s * 0.04), V(0.5 + dv) - 6); x.lineTo(U(u0 + s * 0.04), V(0.5 + dv) + 6); x.lineTo(U(u0 + s * (0.04 - l)), V(0.5 + dv)); x.fill();
    }
    if (nuca) for (let i = 0; i < 6; i++) { const u = 0.6 + i * 0.055; x.lineWidth = 9; x.beginPath(); x.moveTo(U(u), V(0.95)); x.quadraticCurveTo(U(u + 0.02), V(0.75), U(u - 0.01), V(0.55)); x.stroke(); }
  });
}
/** Plumas: escamitas encimadas, con su sombra. */
function texturaPlumas(base, claro) {
  return lienzo(256, 256, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let row = 0; row < 18; row++) for (let col = 0; col < 18; col++) {
      const cx = col * 15 + (row % 2) * 7.5, cy = row * 15;
      const g = x.createRadialGradient(cx, cy + 4, 1, cx, cy, 11);
      g.addColorStop(0, claro); g.addColorStop(0.75, base); g.addColorStop(1, "rgba(0,0,0,0.25)");
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 10, 0, Math.PI); x.fill();
    }
  });
}
/** Iris: degradado, fibras, pupila (redonda o rendija), anillo y un brillo pintado. */
export function texturaIris({ fuera, dentro, pupila = "redonda", tam = 0.42, brillo = true, anillo = "#0a0604" }) {
  return lienzo(256, 256, (x, W) => {
    const c = W / 2;
    x.fillStyle = anillo; x.fillRect(0, 0, W, W);
    const g = x.createRadialGradient(c, c, 10, c, c, c * 0.95);
    g.addColorStop(0, dentro); g.addColorStop(0.55, dentro); g.addColorStop(1, fuera);
    x.fillStyle = g; x.beginPath(); x.arc(c, c, c * 0.93, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2, r0 = c * (0.3 + Math.random() * 0.2), r1 = c * (0.7 + Math.random() * 0.22);
      x.strokeStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.16)"; x.lineWidth = 1 + Math.random() * 1.5;
      x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); x.stroke();
    }
    const s = x.createLinearGradient(0, 0, 0, W * 0.45); s.addColorStop(0, "rgba(0,0,0,0.45)"); s.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = s; x.fillRect(0, 0, W, W * 0.45);
    x.fillStyle = "#050302"; x.beginPath();
    if (pupila === "rendija") x.ellipse(c, c, c * tam * 0.28, c * tam * 1.9, 0, 0, Math.PI * 2);
    else x.arc(c, c, c * tam, 0, Math.PI * 2);
    x.fill();
    if (brillo) {
      x.fillStyle = "rgba(255,255,255,0.95)"; x.beginPath(); x.ellipse(c + c * 0.32, c - c * 0.36, c * 0.17, c * 0.14, -0.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = "rgba(255,255,255,0.7)"; x.beginPath(); x.arc(c - c * 0.3, c + c * 0.34, c * 0.07, 0, Math.PI * 2); x.fill();
    }
  });
}

// ── Materiales ───────────────────────────────────────────────────────────────
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
/** Una capa del pelaje: se infla sobre la normal y tira los pixeles donde ya no hay pelo. */
function matCapa(mapa, capa, largo, dens, huecos = []) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: mapa, roughness: 0.95 });
  m.onBeforeCompile = (sh) => {
    const hs = [0, 1].map((i) => huecos[i] ?? new THREE.Vector4(0, 0, 0, 0));
    Object.assign(sh.uniforms, { uCapa: { value: capa }, uLargo: { value: largo }, uRuido: { value: RUIDO }, uDens: { value: dens }, uHuecos: { value: hs } });
    sh.vertexShader = "uniform float uCapa; uniform float uLargo; varying vec3 vObj;\n" + sh.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n vObj = position; transformed += normalize(objectNormal) * uLargo * uCapa; transformed.y -= uLargo * 0.5 * uCapa * uCapa;");
    sh.fragmentShader = "uniform float uCapa; uniform sampler2D uRuido; uniform vec2 uDens; uniform vec4 uHuecos[2]; varying vec3 vObj;\n" + sh.fragmentShader.replace("#include <map_fragment>",
      "#include <map_fragment>\n float pelo = texture2D(uRuido, vMapUv * uDens).r;\n if (uCapa > 0.0 && pelo < uCapa * 0.92 + 0.06) discard;\n for (int i = 0; i < 2; i++) { if (uCapa > 0.0 && uHuecos[i].w > 0.0 && distance(vObj, uHuecos[i].xyz) < uHuecos[i].w * (0.8 + 0.45 * pelo)) discard; }\n diffuseColor.rgb *= mix(0.5, 1.08, uCapa);");
  };
  m.customProgramCacheKey = () => "capa-pelo";
  return m;
}
/** Cuántas capas de pelo (menos en la esquina del teléfono, para cuidar la batería). */
export const AJUSTES: { capas: number; tope?: number } = { capas: 12 };
export function pelaje(mapa, largo = 0.045, dens = [5, 3], huecos = []) {
  const cache = new Map();
  return {
    capa(i, d = dens, l = largo) { const k = i + "|" + d + "|" + l; if (!cache.has(k)) cache.set(k, matCapa(mapa, i / AJUSTES.capas, l, new THREE.Vector2(...d), huecos)); return cache.get(k); },
  };
}

export const esfera = new THREE.SphereGeometry(1, 48, 32);
export function grupo(p = [0, 0, 0], r = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); return g; }
export function malla(geo, mat, { s = [1, 1, 1], p = [0, 0, 0], r = [0, 0, 0] } = {}) {
  const m = new THREE.Mesh(geo, mat); m.scale.set(...s); m.position.set(...p); m.rotation.set(...r); return m;
}
/** Una pieza peluda: la base sólida más sus capas de pelo (todas comparten la geometría). */
export function peluda(geo, pel, o = {}) {
  const base = malla(geo, pel.capa(0, o.dens, o.largo), o);
  // El largo del pelo va en unidades del mundo: se compensa la escala de la pieza.
  const esc = Math.max(...(o.s ?? [1, 1, 1]));
  for (let i = 1; i <= AJUSTES.capas; i++) base.add(new THREE.Mesh(geo, pel.capa(i, o.dens, (o.largo ?? 0.045) / esc)));
  return base;
}
export const bolaPeluda = (radio, pel, o = {}) => peluda(esfera, pel, { ...o, s: (o.s ?? [1, 1, 1]).map((v) => v * radio) });
export const bola = (radio, mat, o = {}) => malla(esfera, mat, { ...o, s: (o.s ?? [1, 1, 1]).map((v) => v * radio) });

/** Doblar una geometría: z += k·y² + kx·x² (orejas que se curvan, conchitas). */
export function doblar(geo, k, kx = 0) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + k * p.getY(i) ** 2 + kx * p.getX(i) ** 2);
  geo.computeVertexNormals(); return geo;
}
export function extruir(shape, grueso, bisel, seg = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: grueso, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 4, curveSegments: seg });
  g.translate(0, 0, -grueso / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2);
  return g;
}

// ── Ojos ─────────────────────────────────────────────────────────────────────
/**
 * Un ojo sobre la cabeza (elipsoide de radio R con escalas sy, sz) en (x, y): globo oscuro,
 * iris pintado, córnea brillante encima y la línea del párpado alrededor.
 */
export function ojo(R, sy, sz, x, y, o) {
  const yy = y / sy, z = sz * Math.sqrt(Math.max(0, R * R - x * x - yy * yy));
  const n = new THREE.Vector3(x / (R * R), y / (sy * sy * R * R), z / (sz * sz * R * R)).normalize();
  const g = grupo([x, y, z - 0.01]);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n.lerp(new THREE.Vector3(0, 0, 1), 0.35).normalize());
  const abrir = grupo(); abrir.scale.set(o.ancho ?? 1, o.alto ?? 1, 1); g.add(abrir);
  const r = o.r ?? 0.12;
  abrir.add(bola(r, std(0x0c0807, { roughness: 0.4 }), { s: [1, 1, 0.5] }));
  abrir.add(malla(new THREE.CircleGeometry(r * 0.96, 48), new THREE.MeshStandardMaterial({ map: o.iris, roughness: 0.35 }), { p: [0, 0, r * 0.44] }));
  abrir.add(bola(r * 1.02, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02 }), { s: [1, 1, 0.62] }));
  abrir.add(malla(new THREE.TorusGeometry(r * 1.0, r * 0.065, 10, 48), std(o.linea ?? 0x1a100a, { roughness: 0.6 }), { p: [0, 0, r * 0.2] }));
  if (o.parpado) abrir.add(malla(new THREE.SphereGeometry(r * 1.14, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), std(o.parpado), { p: [0, 0, 0], r: [-0.42, 0, o.lado * -0.62] }));
  return { g, abrir };
}

// ── Cuadrúpedo chibi (perro, gato, tigre) ────────────────────────────────────
export function cuadrupedo(o) {
  const raiz = grupo();
  const cadera = grupo([0, 0.32, 0]); raiz.add(cadera);
  const torso = grupo(); cadera.add(torso);
  const T = o.talla ?? 1;
  const pCuerpo = pelaje(o.mapaCuerpo, o.largo ?? 0.045, [5, 3]);
  const pCabeza = pelaje(o.mapaCabeza ?? o.mapaCuerpo, (o.largo ?? 0.045) * 0.8, [6, 3]);
  const pCrema = pelaje(liso(o.crema), (o.largo ?? 0.045) * 0.9, [5, 3]);
  const pOscuro = pelaje(liso(o.oscuro), o.largoOreja ?? 0.05, [6, 6]);
  torso.add(bolaPeluda(0.4 * T, pCuerpo, { s: [0.86, 0.8, 1.02], p: [0, 0.12, 0] }));
  torso.add(bolaPeluda(0.24 * T, pCrema, { s: [0.95, 1.05, 0.72], p: [0, 0.1, 0.27 * T] }));
  const patas = [];
  for (const [x, z, atras] of [[-0.19, 0.2, 0], [0.19, 0.2, 0], [-0.2, -0.2, 1], [0.2, -0.2, 1]]) {
    const p = grupo([x * T, 0.02, z * T]); cadera.add(p);
    p.add(peluda(new THREE.CapsuleGeometry(0.085 * T, 0.12, 8, 24), pCuerpo, { p: [0, -0.13, 0], largo: 0.03 }));
    const pie = o.patasCrema ? pCrema : pCuerpo;
    p.add(bolaPeluda(0.1 * T, pie, { s: [1, 0.7, 1.2], p: [0, -0.255, 0.03], largo: 0.025 }));
    for (const dx of [-0.045, 0, 0.045]) p.add(bolaPeluda(0.038 * T, pie, { p: [dx * T, -0.27, 0.12 * T], largo: 0.018 }));
    if (o.garras) for (const dx of [-0.045, 0, 0.045]) p.add(malla(new THREE.ConeGeometry(0.012, 0.05, 8), std(0xf3ead8, { roughness: 0.4 }), { p: [dx * T, -0.285, 0.16 * T], r: [1.75, 0, 0] }));
    patas.push({ g: p, atras });
  }
  if (o.collar) {
    cadera.add(malla(new THREE.TorusGeometry(0.25 * T, 0.03, 12, 48), std(o.collar, { roughness: 0.5 }), { p: [0, 0.34, 0.2 * T], r: [1.25, 0, 0] }));
    cadera.add(bola(0.05, new THREE.MeshStandardMaterial({ color: 0xffcf3f, metalness: 0.9, roughness: 0.25 }), { p: [0, 0.2, 0.43 * T] }));
  }
  const cuello = grupo([0, 0.3, 0.26 * T]); cadera.add(cuello);
  const cabeza = grupo([0, 0.36, 0.06]); cuello.add(cabeza);
  const R = 0.5 * (o.cabeza ?? 1), SY = 0.92, SZ = 0.95;
  cabeza.add(bolaPeluda(R, pCabeza, { s: [1, SY, SZ] }));
  const hz = R * 0.8, H = o.hocico ?? 1;
  cabeza.add(bolaPeluda(0.19 * H, pCrema, { s: [1.25, 0.82, 0.95], p: [0, -0.13, hz], largo: 0.02 }));
  if (o.mejillas) for (const s of [-1, 1]) cabeza.add(bolaPeluda(0.13 * H, pCrema, { s: [1, 0.8, 0.8], p: [s * 0.13 * H, -0.15, hz - 0.03], largo: 0.035 }));
  const quijada = grupo([0, -0.2, hz - 0.05]); cabeza.add(quijada);
  quijada.add(bolaPeluda(0.12 * H, pCrema, { s: [1.2, 0.6, 0.95], p: [0, -0.02, 0.06], largo: 0.02 }));
  const boca = bola(0.1, std(0x5a1e22, { roughness: 0.5 }), { s: [1.1, 0.5, 0.6], p: [0, -0.19, hz + 0.02] }); cabeza.add(boca);
  cabeza.add(bola(0.065 * (o.narizTam ?? 1), new THREE.MeshPhysicalMaterial({ color: o.nariz ?? 0x1a1210, roughness: 0.35, clearcoat: 0.6 }), { s: [1.35, 0.95, 0.9], p: [0, -0.06, hz + 0.155 * H] }));
  if (o.colmillos) for (const s of [-1, 1]) cabeza.add(malla(new THREE.ConeGeometry(0.03, 0.12, 12), std(0xfffbf0, { roughness: 0.3 }), { p: [s * 0.08, -0.25, hz + 0.13], r: [Math.PI, 0, 0] }));
  const ojos = [-1, 1].map((s) => ojo(R, SY, SZ, s * 0.2, 0.05, { ...o.ojo, lado: s }));
  ojos.forEach((e) => cabeza.add(e.g));
  const cejas = [];
  if (o.cejas) for (const s of [-1, 1]) {
    const c = malla(new THREE.CapsuleGeometry(0.028, 0.14, 4, 10), std(0x150d08), { p: [s * 0.17, 0.15, R * 0.9], r: [0, 0, -s * (Math.PI / 2 - 0.62)] });
    cabeza.add(c); cejas.push({ c, s });
  }
  if (o.bigotes) for (const s of [-1, 1]) for (const dy of [-0.025, 0.01, 0.045]) {
    cabeza.add(malla(new THREE.CylinderGeometry(0.0035, 0.002, 0.32, 4), std(0xf6f2ea, { roughness: 0.4 }), { p: [s * 0.3, -0.1 + dy, hz + 0.05], r: [0, 0, Math.PI / 2 + s * dy * 4] }));
  }
  const orejas = [];
  for (const s of [-1, 1]) {
    let piv;
    if (o.oreja === "caida") {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.bezierCurveTo(0.17, 0.0, 0.2, -0.28, 0.08, -0.44); sh.bezierCurveTo(0.02, -0.5, -0.1, -0.48, -0.13, -0.36); sh.bezierCurveTo(-0.17, -0.2, -0.13, 0.0, 0, 0);
      const geo = doblar(extruir(sh, 0.025, 0.018), 0.55, 0.6);
      piv = grupo([s * 0.4, 0.22, 0.1]);
      const oreja = peluda(geo, pOscuro, { r: [0, s * Math.PI / 2, s * 0.15], largo: o.largoOreja ?? 0.05, dens: [6, 6] });
      piv.add(oreja);
    } else if (o.oreja === "punta") {
      const sh = new THREE.Shape(); sh.moveTo(-0.14, 0); sh.quadraticCurveTo(-0.07, 0.16, -0.01, 0.29); sh.quadraticCurveTo(0.01, 0.31, 0.03, 0.28); sh.quadraticCurveTo(0.09, 0.15, 0.14, 0); sh.lineTo(-0.14, 0);
      piv = grupo([s * 0.27, 0.32, 0], [0, 0, -s * 0.32]);
      piv.add(peluda(doblar(extruir(sh, 0.02, 0.014), 0, -1.6), pCabeza, { largo: 0.025, dens: [6, 6] }));
      const shi = new THREE.Shape(); shi.moveTo(-0.08, 0.02); shi.quadraticCurveTo(-0.03, 0.14, 0, 0.22); shi.quadraticCurveTo(0.04, 0.12, 0.08, 0.02); shi.lineTo(-0.08, 0.02);
      piv.add(malla(doblar(extruir(shi, 0.008, 0.006), 0, -1.6), std(o.interior, { roughness: 0.7 }), { p: [0, 0.01, 0.03] }));
      piv.add(peluda(doblar(extruir(shi, 0.004, 0.003), 0, -1.6), pelaje(liso("#ffffff"), 0.05, [8, 8]), { p: [0, 0.0, 0.035], s: [0.7, 0.6, 1], largo: 0.05, dens: [8, 8] }));
    } else {
      piv = grupo([s * 0.31, 0.32, -0.04], [0, 0, -s * 0.32]);
      piv.add(bolaPeluda(0.14, pCabeza, { s: [1, 1, 0.42], p: [0, 0.08, 0], largo: 0.03 }));
      piv.add(bola(0.075, std(o.interior, { roughness: 0.8 }), { s: [1, 1, 0.35], p: [0, 0.07, 0.05] }));
      piv.add(bola(0.09, std(0x150d08), { s: [1, 0.7, 0.3], p: [0, 0.1, -0.052] }));
      piv.add(bola(0.035, std(0xffffff), { s: [1, 0.8, 0.3], p: [0, 0.1, -0.075] }));
    }
    cabeza.add(piv);
    orejas.push({ g: piv, s, base: piv.rotation.z, baseX: piv.rotation.x, ang: 0, vel: 0 });
  }
  const cola = [];
  let padre = grupo([0, 0.2, -0.36 * T]); cadera.add(padre);
  const larga = o.cola === "larga", nSeg = larga ? 9 : 5;
  const pCola = pelaje(o.mapaCola ?? o.mapaCuerpo, o.largoCola ?? 0.05, [4, 4]);
  const pPunta = o.puntaCola ? pelaje(liso(o.puntaCola), o.largoCola ?? 0.05, [4, 4]) : null;
  for (let i = 0; i < nSeg; i++) {
    const seg = grupo(i === 0 ? [0, 0, 0] : [0, larga ? 0.08 : 0.07, 0]);
    const r = larga ? 0.065 * (1 - i * 0.04) : 0.07 * (1.05 - i * 0.12);
    seg.add(bolaPeluda(r, pPunta && i >= nSeg - 2 ? pPunta : pCola, { s: [1, 1.25, 1], p: [0, 0.04, 0], largo: o.largoCola ?? 0.05 }));
    padre.add(seg); cola.push(seg); padre = seg;
  }
  return { raiz, cadera, torso, cuello, cabeza, quijada, boca, ojos, cejas, orejas, patas, cola, tipo: "cuadrupedo", colaBase: larga ? -1.15 : -0.45, colaCurva: larga ? 0.24 : 0.14, amenaza: !!o.cejas };
}

// ── Perico ───────────────────────────────────────────────────────────────────
/** Una pluma: hoja delgada con degradado de la base a la punta y su raquis. */
function pluma(L, w, base, punta) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.quadraticCurveTo(w, L * 0.25, w * 0.7, L * 0.8); sh.quadraticCurveTo(w * 0.2, L * 1.04, 0, L); sh.quadraticCurveTo(-w * 0.2, L * 1.04, -w * 0.7, L * 0.8); sh.quadraticCurveTo(-w, L * 0.25, 0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 16 });
  doblar(geo, -0.25);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(base), b = new THREE.Color(punta), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, THREE.MathUtils.smoothstep(p.getY(i) / L, 0.35, 0.95)); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  return m;
}
export function perico(o) {
  const raiz = grupo();
  const cadera = grupo([0, 0.1, 0]); raiz.add(cadera);
  const torso = grupo(); cadera.add(torso);
  const pPluma = pelaje(texturaPlumas(o.pluma, o.plumaClara), 0.018, [3, 3]);
  const pPanza = pelaje(texturaPlumas(o.panza, o.panzaClara), 0.018, [3, 3]);
  const pCara = pelaje(liso(o.cara), 0.012, [6, 6]);
  torso.add(bolaPeluda(0.4, pPluma, { s: [0.92, 1.05, 0.88], p: [0, 0.42, 0], largo: 0.018 }));
  torso.add(bolaPeluda(0.27, pPanza, { s: [0.95, 1.05, 0.6], p: [0, 0.38, 0.16], largo: 0.018 }));
  // Cuello: une cabeza y cuerpo para que no parezca mono de nieve.
  torso.add(bolaPeluda(0.36, pPluma, { s: [1, 0.85, 0.92], p: [0, 0.76, 0.0], largo: 0.018 }));
  const patas = [];
  const piel = std(o.patas, { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const p = grupo([s * 0.12, 0.05, 0.05]); cadera.add(p);
    p.add(malla(new THREE.CapsuleGeometry(0.03, 0.06, 4, 10), piel, { p: [0, -0.04, 0] }));
    for (const [ry, l] of [[-0.35, 0.09], [0.35, 0.09], [Math.PI - 0.3, 0.07], [Math.PI + 0.3, 0.07]]) {
      const d = grupo([0, -0.09, 0], [0, ry, 0]); p.add(d);
      d.add(malla(new THREE.CapsuleGeometry(0.018, l, 4, 8), piel, { p: [0, 0, l / 2], r: [Math.PI / 2, 0, 0] }));
      d.add(malla(new THREE.ConeGeometry(0.01, 0.03, 6), std(0x2a2420, { roughness: 0.4 }), { p: [0, -0.008, l + 0.02], r: [Math.PI / 2 + 0.6, 0, 0] }));
    }
    patas.push({ g: p, atras: s > 0 ? 1 : 0 });
  }
  const cola = [];
  const colaG = grupo([0, 0.24, -0.3], [-1.95, 0, 0]); cadera.add(colaG);
  [[-0.34, 0.6, o.cola1], [-0.17, 0.75, o.cola2], [0, 0.85, o.cola2], [0.17, 0.75, o.cola2], [0.34, 0.6, o.cola1]].forEach(([rz, L, c], i) => {
    const f = grupo([rz * 0.15, 0, -i * 0.004], [0, 0, rz]); colaG.add(f);
    f.add(pluma(L, 0.075, o.pluma, c)); cola.push(f);
  });
  const alas = [];
  for (const s of [-1, 1]) {
    const piv = grupo([s * 0.34, 0.62, -0.02]); cadera.add(piv);
    const a = grupo([0, 0, 0], [0, 0, s * 0.1]); piv.add(a);
    a.add(bolaPeluda(0.24, pPluma, { s: [0.32, 1, 0.68], p: [0, -0.14, 0], largo: 0.015 }));
    for (let k = 0; k < 6; k++) {
      const f = pluma(0.34 - k * 0.025, 0.06, o.ala, o.puntaAla);
      f.position.set(s * 0.01, -0.12, 0.08 - k * 0.05); f.rotation.set(0.15 + k * 0.07, s * Math.PI / 2, Math.PI);
      a.add(f);
    }
    alas.push({ g: piv, s });
  }
  const cuello = grupo([0, 0.78, 0.02]); cadera.add(cuello);
  const cabeza = grupo([0, 0.32, 0.02]); cuello.add(cabeza);
  const R = 0.45;
  cabeza.add(bolaPeluda(R, pPluma, { s: [1, 0.95, 0.95], largo: 0.016 }));
  for (const s of [-1, 1]) cabeza.add(bolaPeluda(0.17, pCara, { s: [1, 1.1, 0.42], p: [s * 0.19, 0.0, 0.33], r: [0, s * 0.5, 0], largo: 0.012 }));
  const ojos = [-1, 1].map((s) => ojo(R, 0.95, 0.95, s * 0.2, 0.04, { ...o.ojo, lado: s }));
  ojos.forEach((e) => { e.g.position.z += 0.02; cabeza.add(e.g); });
  const pico = grupo([0, -0.04, 0.4]); pico.scale.setScalar(1.25); cabeza.add(pico);
  const sup = new THREE.Shape(); sup.moveTo(0, 0.07); sup.quadraticCurveTo(0.16, 0.09, 0.15, -0.08); sup.quadraticCurveTo(0.14, -0.13, 0.11, -0.1); sup.quadraticCurveTo(0.08, -0.01, 0, -0.02); sup.lineTo(0, 0.07);
  const gSup = new THREE.ExtrudeGeometry(sup, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 5, curveSegments: 20 }); gSup.translate(0, 0, -0.04);
  pico.add(malla(gSup, new THREE.MeshPhysicalMaterial({ color: o.pico, roughness: 0.35, clearcoat: 0.5 }), { r: [0, -Math.PI / 2, 0] }));
  const quijada = grupo([0, -0.03, 0.02]); pico.add(quijada);
  const inf = new THREE.Shape(); inf.moveTo(0, 0); inf.quadraticCurveTo(0.09, 0.0, 0.1, -0.03); inf.quadraticCurveTo(0.05, -0.07, 0, -0.05); inf.lineTo(0, 0);
  const gInf = new THREE.ExtrudeGeometry(inf, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4, curveSegments: 16 }); gInf.translate(0, 0, -0.03);
  quijada.add(malla(gInf, new THREE.MeshPhysicalMaterial({ color: o.picoB, roughness: 0.4, clearcoat: 0.4 }), { r: [0, -Math.PI / 2, 0] }));
  pico.add(bola(0.05, std(o.cera ?? 0xf3e6c8, { roughness: 0.7 }), { s: [1.4, 0.6, 1], p: [0, 0.07, 0.0] }));
  const orejas = [];
  [[-0.3, 0.2], [0, 0.26], [0.3, 0.2]].forEach(([rz, L], i) => {
    const piv = grupo([rz * 0.15, 0.38, -0.04], [-0.55, 0, rz]);
    piv.add(pluma(L, 0.05, o.pluma, o.cresta));
    cabeza.add(piv); orejas.push({ g: piv, s: i - 1, base: rz, ang: 0, vel: 0, cresta: true });
  });
  return { raiz, cadera, torso, cuello, cabeza, quijada, ojos, cejas: [], orejas, patas, cola, alas, tipo: "ave" };
}

// ── Las cuatro ───────────────────────────────────────────────────────────────
export const ANIMALES = {
  perro: () => cuadrupedo({
    mapaCuerpo: liso("#c98d55"), mapaCabeza: liso("#cf945c"), crema: "#f6e8d2", oscuro: "#7a4a26", oreja: "caida", cola: "corta",
    collar: 0x3b8de0, largo: 0.04, largoOreja: 0.06, largoCola: 0.06, patasCrema: true, mejillas: true,
    ojo: { iris: texturaIris({ fuera: "#3a2010", dentro: "#6b3c1c", tam: 0.5 }), r: 0.12 }, hocico: 1.05,
  }),
  gato: () => cuadrupedo({
    mapaCuerpo: rayasCuerpo("#9da5b3", "#6c7482", 12, 0.32, "#e9ebef"), mapaCabeza: rayasCabeza("#a1a9b6", "#6c7482", { frente: "gato", cachetes: false }),
    mapaCola: rayasCuerpo("#9da5b3", "#6c7482", 10, 0.5), crema: "#f1f2f5", oscuro: "#5b6372", interior: 0xf3a6b6, oreja: "punta", cola: "larga",
    collar: 0xe8507a, bigotes: true, nariz: 0xe07f95, narizTam: 0.55, hocico: 0.82, largo: 0.05, largoCola: 0.045, patasCrema: true, mejillas: true,
    ojo: { iris: texturaIris({ fuera: "#5f9a2a", dentro: "#d8c64a", pupila: "rendija", tam: 0.5 }), r: 0.12, ancho: 1.12, alto: 0.95, linea: 0x2a2a2e },
  }),
  perico: () => perico({
    pluma: "#3fae4c", plumaClara: "#6fd77a", panza: "#a7e06c", panzaClara: "#d4f59a", ala: "#2f9640", puntaAla: "#1f5fc8", cara: "#ffd84a",
    pico: 0xf0dcb4, picoB: 0x9e8a6a, cola1: "#1f5fc8", cola2: "#d9302f", cresta: "#d9302f", patas: 0x9aa0a8,
    ojo: { iris: texturaIris({ fuera: "#d9861c", dentro: "#ffc93a", tam: 0.5, anillo: "#f4efe4" }), r: 0.1, linea: 0xe9e3d3 },
  }),
  tigre: () => cuadrupedo({
    mapaCuerpo: rayasCuerpo("#f2861f", "#1a110a", 13, 0.4, "#fff1de"), mapaCabeza: rayasCabeza("#f2861f", "#1a110a"), mapaCola: rayasCuerpo("#f2861f", "#1a110a", 8, 0.45),
    crema: "#fff3e2", oscuro: "#1a110a", interior: 0xffe2c4, oreja: "redonda", cola: "larga", puntaCola: "#1a110a",
    cejas: true, colmillos: true, garras: true, bigotes: true, nariz: 0x4a2622, narizTam: 0.95, talla: 1.1, cabeza: 0.94, hocico: 1.05, largo: 0.04, mejillas: true, patasCrema: true,
    ojo: { iris: texturaIris({ fuera: "#c97a08", dentro: "#ffd23a", tam: 0.3 }), r: 0.11, ancho: 1.15, alto: 0.85, parpado: 0xe8801c },
  }),
};

// ── Poses y animación ────────────────────────────────────────────────────────
const BASE = { bajar: 0, inclinar: 0, cabezaX: 0, cabezaY: 0, cabezaZ: 0, camina: 0, dobla: 0, colaRapida: 0.3, colaAmp: 0.25, colaEnrosca: 0, ojos: 1, felices: 0, boca: 0, orejasAtras: 0, salta: 0, respira: 1, alas: 0, mira: 0, juega: 0, veloz: 0, sienta: 0, rasca: 0, sacude: 0, panza: 0, rueda: 0 };
export const POSES = {
  reposo: { mira: 1 },
  camina: { camina: 1, colaRapida: 0.5, colaAmp: 0.3 },
  duerme: { bajar: 1, dobla: 1, cabezaX: 0.35, cabezaY: 0.55, cabezaZ: 0.25, colaEnrosca: 1, colaAmp: 0.04, colaRapida: 0.1, ojos: 0, respira: 1.8 },
  festeja: { salta: 1, colaRapida: 2.2, colaAmp: 0.45, felices: 1, boca: 0.8, alas: 1, cabezaX: -0.15 },
  caricia: { cabezaZ: 0.32, cabezaX: -0.1, felices: 1, colaRapida: 1.6, colaAmp: 0.4, boca: 0.3, orejasAtras: 0.5 },
  // Raras (entrenador, 2026-12-14): juega con su juguete (reverencia de juego y brincos) y corre
  // como loca de un lado a otro de la pantalla.
  juega: { juega: 1, colaRapida: 2.4, colaAmp: 0.5, felices: 0.9, boca: 0.6, orejasAtras: 0.2, mira: 0 },
  corre: { camina: 1, veloz: 1, inclinar: 0.08, orejasAtras: 0.9, boca: 0.7, felices: 0.7, colaRapida: 1.8, colaAmp: 0.4, mira: 0 },
  // Más animaciones (entrenador, 2026-12-14).
  persigue: { camina: 0.7, cabezaY: 0.85, cabezaZ: 0.15, colaRapida: 2.2, colaAmp: 0.5, felices: 0.6, boca: 0.4, mira: 0, bajar: 0.15 },
  rasca: { sienta: 1, rasca: 1, bajar: 0.3, cabezaZ: 0.3, felices: 0.5, orejasAtras: 0.3, mira: 0 },
  estira: { inclinar: 0.38, cabezaX: -0.35, boca: 1, ojos: 0.15, orejasAtras: 0.35, colaRapida: 0.4, colaAmp: 0.3, mira: 0, bajar: 0.1 },
  olfatea: { camina: 0.45, cabezaX: 0.65, mira: 0, colaRapida: 0.8, colaAmp: 0.3 },
  sienta: { sienta: 1, bajar: 0.3, cabezaX: -0.1, mira: 1, colaRapida: 0.3 },
  sacude: { sacude: 1, orejasAtras: 0.4, boca: 0.2, ojos: 0.5, mira: 0 },
  caza: { salta: 0.9, cabezaX: -0.4, colaRapida: 2, colaAmp: 0.5, felices: 0.5, mira: 0, bajar: 0.1 },
  panza: { panza: 1, felices: 1, colaRapida: 0.8, colaAmp: 0.3, boca: 0.3, orejasAtras: 0.2, mira: 0 },
  rueda: { rueda: 1, felices: 1, colaRapida: 2, colaAmp: 0.4, boca: 0.8, mira: 0 },
  grune: { bajar: 0.35, inclinar: 0.18, cabezaX: 0.22, boca: 1, orejasAtras: 1, colaRapida: 0.7, colaAmp: 0.5, mira: 0 },
};

export function nuevoEstado() { return { p: { ...BASE }, meta: { ...BASE, ...POSES.reposo }, t: 0, fase: 0, parpadeo: 2, mirada: { x: 0, y: 0, hasta: 0 }, cabPrev: 0, pose: "reposo", mirarA: 0 }; }
export function ponerPose(e, nombre) { e.meta = { ...BASE, ...(POSES[nombre] ?? {}) }; e.pose = nombre; }

const acercar = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));

/** Avanza la animación `dt` segundos. */
export function animar(rig, e, dt) {
  e.t += dt; const t = e.t, p = e.p, m = e.meta;
  for (const k in p) p[k] = acercar(p[k], m[k], dt, k === "felices" || k === "ojos" ? 10 : 5);
  const amenaza = rig.amenaza;
  e.fase += dt * 9 * p.camina * (1 + p.veloz * 1.1);
  const f = e.fase;
  const ciclo = (t * 1.6) % 1, brinco = Math.max(0, Math.sin(ciclo * Math.PI * 2)) * p.salta;
  const altura = Math.sin(Math.min(1, ciclo * 2) * Math.PI) * 0.32 * p.salta * (ciclo < 0.5 ? 1 : 0);
  const aterriza = ciclo >= 0.5 ? Math.sin((ciclo - 0.5) * 2 * Math.PI) * p.salta : 0;
  const resp = Math.sin(t * (2.2 / p.respira)) * 0.02 * p.respira;
  rig.raiz.position.y = altura + Math.abs(Math.sin(f)) * 0.035 * p.camina * (1 + p.veloz) + Math.max(0, Math.sin(t * 3.2)) * 0.07 * p.juega;
  const estira = 1 + (ciclo < 0.5 ? brinco * 0.08 : -aterriza * 0.12);
  rig.raiz.scale.set(1 / Math.sqrt(estira), estira, 1 / Math.sqrt(estira));
  rig.torso.scale.set(1 + resp * 0.5, 1 + resp, 1 + resp * 0.5);
  // Panza arriba / rodar (cuadrúpedos): gira todo el cuerpo sobre su eje largo y se compensa para que el centro no se mueva.
  if (rig.tipo === "cuadrupedo") {
    const giro = (p.panza * 0.92 + p.rueda * (0.5 - 0.5 * Math.cos(t * 1.6)) * 0.92) * Math.PI;
    const hc = rig.alturaCadera ?? 0.32, psi = rig.raiz.rotation.y;
    rig.raiz.rotation.z = giro + Math.sin(t * 32) * 0.1 * p.sacude;
    const x0 = (rig.raiz.userData.x0 ??= rig.raiz.position.x), z0 = (rig.raiz.userData.z0 ??= rig.raiz.position.z);
    rig.raiz.position.set(x0 + hc * Math.sin(giro) * Math.cos(psi), rig.raiz.position.y + hc * (1 - Math.cos(giro)) * 0.9, z0 - hc * Math.sin(giro) * Math.sin(psi));
  }
  if (rig.tipo === "cuadrupedo") {
    rig.cadera.position.y = (rig.alturaCadera ?? 0.32) - p.bajar * (rig.alturaCadera ?? 0.32) * 0.55;
    rig.cadera.rotation.x = p.inclinar + p.juega * (0.22 + Math.sin(t * 3.2) * 0.1) - p.sienta * 0.5;
    for (const { g, atras } of rig.patas) {
      const lado = g.position.x > 0 ? 1 : 0;
      const ph = f + ((lado + atras) % 2) * Math.PI;
      g.rotation.x = Math.sin(ph) * 0.65 * p.camina + (atras ? -1.35 : 1.35) * p.dobla + (atras ? -1.0 * p.sienta : 0)
        + Math.sin(t * 7 + g.position.x * 9) * 0.45 * Math.min(1, p.panza + p.rueda);
      // Rascarse: la pata de atrás de la derecha sube y se agita.
      if (atras && g.position.x > 0 && p.rasca > 0.01) g.rotation.x = (-1.0 - 0.9 * p.rasca) * p.sienta + Math.sin(t * 20) * 0.35 * p.rasca;
      g.position.y = (g.userData.y0 ?? 0.02) + Math.max(0, -Math.cos(ph)) * 0.04 * p.camina;
    }
  } else {
    rig.cadera.position.y = 0.1 + Math.abs(Math.sin(f * 0.5)) * 0.08 * p.camina - p.bajar * 0.06;
    rig.patas.forEach(({ g }, i) => { g.rotation.x = Math.sin(f * 0.5 + i * Math.PI) * 0.3 * p.camina; g.scale.y = 1 - p.dobla * 0.5; });
    rig.torso.scale.multiplyScalar(1 + p.dobla * 0.07);
    const acomoda = Math.max(0, Math.sin(t * 0.9) - 0.93) * 12;
    for (const { g, s } of rig.alas) g.rotation.z = s * (Math.max(0, Math.sin(t * 22)) * 1.1 * p.alas + acomoda * 0.4 + p.camina * Math.abs(Math.sin(f)) * 0.3);
  }
  if (t > e.mirada.hasta) e.mirada = { x: (Math.random() - 0.5) * 0.5, y: (Math.random() - 0.5) * 0.25, hasta: t + 1.5 + Math.random() * 3 };
  e.mx = acercar(e.mx ?? 0, e.mirada.x * p.mira, dt, 3); e.my = acercar(e.my ?? 0, e.mirada.y * p.mira, dt, 3);
  const cabeceo = Math.sin(f) * 0.05 * p.camina;
  rig.cuello.rotation.set(p.cabezaX + e.my + cabeceo + p.juega * (0.3 + Math.sin(t * 3.2 + 1) * 0.15) + (rig.tipo === "ave" ? Math.sin(t * 1.3) * 0.03 : 0), p.cabezaY + e.mx + (e.mirarA ?? 0), p.cabezaZ - (p.panza + p.rueda * (0.5 - 0.5 * Math.cos(t * 1.6))) * 1.2);
  rig.cabeza.position.x = m.boca === 1 && amenaza ? Math.sin(t * 40) * 0.006 : 0;
  if (rig.tipo === "cuadrupedo") {
    rig.quijada.rotation.x = p.boca * 0.45;
    const b0 = (rig.bocaBase ??= rig.boca.scale.clone()); rig.boca.scale.set(b0.x, b0.y * (1 + p.boca * 1.4), b0.z); rig.boca.visible = rig.lenguaFuera || p.boca > 0.05;
    // `lenguaFuera` (el pug): la punta de la lengua siempre afuera, y sale más al abrir la boca.
    if (rig.lengua) { rig.lengua.visible = rig.lenguaFuera || p.boca > 0.05; rig.lengua.scale.y = (rig.lenguaFuera ? 0.85 : 0.6) + p.boca * 0.8; }
  } else rig.quijada.rotation.x = p.boca * 0.5;
  e.parpadeo -= dt;
  let parp = 1;
  if (e.parpadeo < 0) { parp = Math.min(1, Math.abs(e.parpadeo + 0.08) / 0.08); if (e.parpadeo < -0.16) e.parpadeo = 2 + Math.random() * 3; }
  const abierto = Math.max(0.06, Math.min(p.ojos, 1 - p.felices * 0.8) * parp);
  for (const o of rig.ojos) {
    if (o.actualizar) o.actualizar(Math.max(0, Math.min(p.ojos, 1) * parp), p.felices, 0.28 + p.felices * 0.32 + p.salta * 0.15, e.mx ?? 0, e.my ?? 0, t);
    else { o.alto0 ??= o.abrir.scale.y; o.abrir.scale.y = o.alto0 * abierto; }
  }
  for (const { c, s } of rig.cejas) c.rotation.z = -s * (Math.PI / 2 - 0.62 - p.boca * 0.15);
  const cab = rig.cuello.rotation.x + rig.raiz.position.y * 2;
  const vel = (cab - e.cabPrev) / Math.max(dt, 1e-3); e.cabPrev = cab;
  for (const o of rig.orejas) {
    const meta = -o.s * p.orejasAtras * 0.5 + (o.cresta ? -p.felices * 0.4 : 0);
    o.vel += (-120 * (o.ang - meta) - 9 * o.vel + vel * 6 * (o.s || 1)) * dt;
    o.ang += o.vel * dt;
    const tic = Math.max(0, Math.sin(t * 0.7 + o.s * 0.3) - 0.97) * 30;
    if (o.cresta) o.g.rotation.x = -0.55 + o.ang * 0.5 - tic * 0.1;
    else { o.g.rotation.z = o.base + o.ang + tic * 0.15 * o.s; o.g.rotation.x = (o.baseX ?? 0) - p.orejasAtras * 0.5; }
  }
  if (rig.tipo === "cuadrupedo") {
    const n = rig.cola.length;
    rig.cola.forEach((s, i) => {
      const onda = Math.sin(t * (2 + p.colaRapida * 10) - i * 0.55) * p.colaAmp * (0.5 + i / n);
      const latigo = amenaza ? Math.sin(t * 1.7 - i * 0.4) * 0.15 * (i / n) : 0;
      s.rotation.set(i === 0 ? rig.colaBase + p.colaEnrosca * 0.9 : rig.colaCurva * (1 - p.colaEnrosca) + p.colaEnrosca * 0.1, onda + latigo, i === 0 ? 0 : p.colaEnrosca * 0.38);
    });
  } else {
    rig.cola.forEach((s, i) => { s.rotation.x = Math.sin(t * (1.5 + p.colaRapida * 6) - i) * 0.06 * (1 + p.colaAmp); });
  }
}
