// @ts-nocheck
// Las mascotas de peluche por raza: 3 perros (pug, golden, doberman) y 3 gatos (naranja, siamés,
// negro). Mismo estilo de felpa y ojos de botón; cada raza cambia proporciones, orejas, hocico,
// cola y colores. Los gatos se distinguen sobre todo por el color del pelo (y del botón).
import * as THREE from "three";
import { AJUSTES, bolaPeluda, esfera, bola, doblar, extruir, grupo, lienzo, liso, malla, peluda, pelaje, rayasCabeza, rayasCuerpo, std } from "./animales";

export function kit(e) {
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
      if (e.modo === "pelo") return bolaPeluda(r, o.huecos ? pelaje(mapa, (o.largo ?? 1) * e.largo, e.dens, o.huecos) : pelajeDe(mapa, (o.largo ?? 1) * e.largo), { ...o, largo: (o.largo ?? 1) * e.largo, dens: e.dens });
      return malla(e.modo === "facetas" ? esfBaja : esfera, matPlano(mapa), { ...o, s: (o.s ?? [1, 1, 1]).map((v) => v * r) });
    },
    pieza(geo, mapa, o = {}) {
      if (e.modo === "pelo") return peluda(geo, pelajeDe(mapa, (o.largo ?? 1) * e.largo), { ...o, largo: (o.largo ?? 1) * e.largo, dens: e.dens });
      return malla(geo, matPlano(mapa), o);
    },
    capsula: (r, l) => e.modo === "facetas" ? new THREE.CapsuleGeometry(r, l, 2, 7) : new THREE.CapsuleGeometry(r, l, 8, 24),
  };
}



/**
 * Ojo de botón del peluche: botón de vidrio oscuro con aro, cuatro agujeros cosidos con hilo claro
 * y brillo suave. Para cerrar baja un párpado de fieltro y se ve la rayita bordada (‿ dormido, ∩ contento).
 */
export function ojoBoton(R, sy, sz, x, y, o) {
  const yy = y / sy, z = sz * Math.sqrt(Math.max(0, R * R - x * x - yy * yy));
  const r = o.r, PZ = 0.5;
  const g = grupo([x, y, z + R * 0.1], [0, Math.atan2(x, z) * 0.7, 0]);
  const caja = grupo(); caja.scale.set(1, 1, PZ); g.add(caja);
  // El botón: vidrio casi negro con un tinte cálido, y su aro.
  const vidrio = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0x17110d, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
  caja.add(malla(new THREE.SphereGeometry(r, 40, 24), vidrio));
  const aro = malla(new THREE.TorusGeometry(r * 0.93, r * 0.1, 12, 48), new THREE.MeshPhysicalMaterial({ color: o.aro ?? 0x2a211b, roughness: 0.25, clearcoat: 1 }), { p: [0, 0, r * 0.32] });
  aro.scale.z = 1 / PZ * 0.5; caja.add(aro);
  // Agujeros y el hilo que los cruza en X, sobre la cara del botón.
  // Botón de color (gatos): el centro más oscuro, como una pupila, y ahí van los agujeros.
  const sobre = o.color ? 1.07 : 1;
  if (o.color) caja.add(malla(new THREE.SphereGeometry(r * 0.6, 32, 16), new THREE.MeshPhysicalMaterial({ color: o.centro ?? 0x0c0a08, roughness: 0.15, clearcoat: 1 }), { p: [0, 0, r * 0.42] }));
  const enCara = (px, py, extra = 1) => new THREE.Vector3(px, py, Math.sqrt(Math.max(0, r * r - px * px - py * py)) * extra);
  const hilo = std(0xe9e1cf, { roughness: 0.9 }), hoyo = new THREE.MeshBasicMaterial({ color: 0x050302 });
  const d = r * 0.22;
  for (const [hx, hy] of [[-d, -d], [d, -d], [-d, d], [d, d]]) {
    const h = malla(new THREE.CircleGeometry(r * 0.075, 16), hoyo, { p: enCara(hx, hy, 1.005 * sobre).toArray() });
    h.scale.set(1, 1, 1); caja.add(h);
  }
  for (const [a, b] of [[[-d, -d], [-d, d]], [[d, -d], [d, d]]]) {
    const pa = enCara(...a, 1.04 * sobre), pb = enCara(...b, 1.04 * sobre);
    const medio = enCara((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, sobre).add(new THREE.Vector3(0, 0, r * 0.07));
    caja.add(malla(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pa, medio, pb), 12, r * 0.045, 6), hilo));
  }
  // Brillos fijos: uno grande y suave arriba a la izquierda, uno chico abajo.
  const brillos = [];
  for (const [bx, by, t, sx, op] of [[-0.5, 0.52, 0.2, 1.5, 0.8], [0.52, -0.5, 0.08, 1, 0.5]]) {
    const dir = new THREE.Vector3(bx, by, 0.9).normalize();
    const m = malla(new THREE.CircleGeometry(r * t, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false }), { p: dir.clone().multiplyScalar(r * 1.03).toArray() });
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); m.rotateZ(-0.75); m.scale.set(sx, 0.75, 1);
    caja.add(m); brillos.push(m);
  }
  // Párpado de fieltro (mate, del color de la cara) que baja sobre el botón.
  // Con la misma felpa de la cara, para que al cerrar se funda con ella.
  const parpado = grupo(); caja.add(parpado);
  parpado.add(peluda(new THREE.SphereGeometry(r * 1.1, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), pelaje(liso(o.piel), 0.03, [9, 6]), { largo: 0.03, dens: [9, 6] }));
  // Rayitas bordadas: puntadas cortas sobre el párpado cerrado.
  const bordado = (curva) => {
    const gr = grupo([0, 0, 0]); gr.visible = false; caja.add(gr);
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a0 = -0.75 + (i / n) * 1.5 + 0.05, a1 = -0.75 + ((i + 1) / n) * 1.5 - 0.05;
      const pt = (a) => new THREE.Vector3(Math.sin(a) * r * 0.95, (-0.1 + curva * (1 - Math.cos(a)) * 1.3) * r, 0);
      const pa = pt(a0), pb = pt(a1);
      for (const q of [pa, pb]) q.z = Math.sqrt(Math.max(0, (r * 1.1) ** 2 - q.x * q.x - q.y * q.y)) + 0.03 / 0.5 * 0.9;
      gr.add(malla(new THREE.TubeGeometry(new THREE.LineCurve3(pa, pb), 2, r * 0.075, 6), std(0x2b2320, { roughness: 0.9 })));
    }
    return gr;
  };
  const dormido = bordado(1), contento = bordado(-1);
  contento.position.y = r * 0.1;
  const obj = { g, abrir: grupo() };
  obj.actualizar = (abierto, felices) => {
    const ab = abierto * (1 - THREE.MathUtils.smoothstep(felices, 0.3, 0.8));
    // Abierto: el párpado se esconde atrás, hacia arriba; cerrado: cubre el botón entero.
    parpado.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.5, -1.25, ab);
    parpado.visible = ab < 0.97;
    brillos.forEach((b) => (b.visible = ab > 0.4));
    contento.visible = ab < 0.12 && felices > 0.5;
    dormido.visible = ab < 0.12 && !contento.visible;
  };
  return obj;
}


const anillos = (fondo, raya) => lienzo(64, 256, (x, W, H) => { x.fillStyle = fondo; x.fillRect(0, 0, W, H); x.fillStyle = raya; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64 + 20, W, 18); });
/** La pierna: color de arriba y, en la parte de abajo, el del pie (calcetines, fuego del doberman, puntas del siamés). */
const pierna = (arriba, abajo, desde = 0.55) => lienzo(16, 256, (x, W, H) => {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, arriba); g.addColorStop(Math.max(0, desde - 0.12), arriba); g.addColorStop(desde, abajo); g.addColorStop(1, abajo);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
});
/** Cola que se oscurece hacia la punta (siamés) o se aclara (golden). */
const degradado = (base, punta) => lienzo(16, 256, (x, W, H) => { const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, base); g.addColorStop(1, punta); x.fillStyle = g; x.fillRect(0, 0, W, H); });

const NEGRO_NARIZ = () => new THREE.MeshPhysicalMaterial({ color: 0x1a1210, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
const HILO = () => std(0x2b2320, { roughness: 0.9 });

/** Costura bordada sobre la cabeza: puntadas cortas siguiendo una curva (x, y) sobre su superficie. */
function bordado(R, SY, SZ, afuera, puntos, n, grosor) {
  const g = grupo();
  const sobre = ([x, y]) => new THREE.Vector3(x, y, R * SZ * Math.sqrt(Math.max(0, 1 - (x / (R * 1.05)) ** 2 - (y / (R * SY)) ** 2)) + afuera);
  const curva = new THREE.CatmullRomCurve3(puntos.map(sobre));
  for (let i = 0; i < n; i++) {
    const a = curva.getPoint((i + 0.15) / n), b = curva.getPoint((i + 0.85) / n);
    g.add(malla(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 2, grosor, 6), HILO()));
  }
  return g;
}

/**
 * Una mascota de peluche. `e`:
 *  especie, escala, cuerpo {R, largo, alto, grueso, cuello}, c (colores), pelo (largo de la felpa),
 *  hocico {r, s, y, z, nariz} (perros), oreja {tipo, w, h, pos, rot, ...}, cola {n, largo, grosor, afina, base, curva},
 *  boton (color del ojo), ojoR, ojoX, ojoY, y detalles: arrugas, cejas, mascara, frente, mechonPecho.
 */
export function peluche(e) {
  const perro = e.especie === "perro";
  AJUSTES.capas = AJUSTES.tope ?? 16;
  const K = kit({ modo: "pelo", largo: e.pelo ?? 0.045, dens: [9, 6] });
  const c = e.c;
  const M = {
    cuerpo: c.raya ? rayasCuerpo(c.base, c.raya, 9, 0.26, c.panza ?? c.crema) : rayasCuerpo(c.base, c.base, 0, 0, c.panza ?? c.crema),
    cabeza: c.raya ? rayasCabeza(c.base, c.raya, { frente: "gato", cachetes: false }) : liso(c.base),
    crema: liso(c.crema), pecho: liso(c.pecho ?? c.crema), pie: liso(c.pie ?? c.crema),
    pata: pierna(c.base, c.pie ?? c.base, c.calcetin ?? 0.75),
    cola: c.raya ? anillos(c.base, c.raya) : degradado(c.colaBase ?? c.base, c.colaPunta ?? c.colaBase ?? c.base),
    oreja: liso(c.oreja ?? c.base), hocico: liso(c.hocico ?? c.crema),
  };
  const { R, largo, alto, grueso } = e.cuerpo;
  const raiz = grupo(); raiz.scale.setScalar(e.escala ?? 1);
  const cadera = grupo([0, alto, 0]); raiz.add(cadera);
  const torso = grupo(); cadera.add(torso);
  torso.add(K.bola(grueso, M.cuerpo, { s: [0.92, 0.9, (largo / 2 + grueso) / grueso * 0.92], p: [0, 0.03, 0] }));
  torso.add(K.bola(grueso * 0.85, M.cuerpo, { s: [0.95, 1, 1], p: [0, 0.05, largo * 0.38] }));
  torso.add(K.bola(grueso * 0.85, M.cuerpo, { s: [0.98, 0.95, 1], p: [0, 0.04, -largo * 0.36] }));
  torso.add(K.bola(grueso * 0.72, liso(c.panza ?? c.crema), { s: [0.85, 0.7, 1.4], p: [0, -grueso * 0.35, 0.02] }));
  torso.add(K.bola(grueso * 0.6, M.pecho, { s: [0.9, 1.05, 0.6], p: [0, -0.02, largo * 0.42 + grueso * 0.55], largo: e.mechonPecho ?? 1 }));
  // Patas.
  const patas = [];
  for (const [x, z, atras] of [[-0.55, 0.42, 0], [0.55, 0.42, 0], [-0.6, -0.42, 1], [0.6, -0.42, 1]]) {
    const p = grupo([x * grueso, -grueso * 0.25, z * largo]); p.userData.y0 = -grueso * 0.25; cadera.add(p);
    const rp = grueso * (atras ? 0.3 : 0.27) * (e.pataGruesa ?? 1);
    if (atras) p.add(K.bola(grueso * 0.55, M.cuerpo, { s: [0.7, 1, 1], p: [0, 0.02, 0.01] }));
    p.add(K.pieza(K.capsula(rp, Math.max(0.01, alto - grueso * 0.5 - rp * 2)), M.pata, { p: [0, -(alto - grueso * 0.25) / 2 + 0.02, 0], largo: 0.6 }));
    p.add(K.bola(rp * 1.2, M.pie, { s: [1, 0.65, 1.3], p: [0, -(alto - grueso * 0.25) + rp * 0.75, rp * 0.4], largo: 0.5 }));
    patas.push({ g: p, atras });
  }
  // Cuello y cabeza.
  const cl = e.cuerpo.cuello ?? 0;
  const cuello = grupo([0, grueso * (0.55 + cl * 0.6), largo * 0.42 + grueso * 0.35]); cadera.add(cuello);
  cuello.add(K.bola(grueso * 0.62, M.cuerpo, { s: [0.9, 1 + cl, 0.9], p: [0, 0.04 - cl * grueso * 0.3, 0.02] }));
  if (cl) cuello.add(K.bola(grueso * 0.5, M.pecho, { s: [0.9, 1 + cl, 0.7], p: [0, -cl * grueso * 0.4, grueso * 0.28] }));
  const cabeza = grupo([0, R * 0.95, R * 0.35]); cuello.add(cabeza);
  const SY = 0.88 * (e.cabezaY ?? 1), SZ = 0.9 * (e.cabezaZ ?? 1);
  cabeza.add(K.bola(R, M.cabeza, { s: [1.05, SY, SZ] }));
  const afuera = (e.pelo ?? 0.045) * 0.9;
  let boca, quijada, lengua = null;
  if (perro) {
    const h = e.hocico, k = h.r / 0.4;
    const frente = R * (h.z + h.r * h.s[2]);
    cabeza.add(K.bola(R * h.r, c.hocicoArriba ? liso(c.hocicoArriba) : M.hocico, { s: h.s, p: [0, R * h.y, R * h.z], largo: 0.5 }));
    const mj = h.mejillas ?? 1;
    for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.24 * k * mj, M.hocico, { s: [1, 0.85, 0.9 / mj], p: [s * R * 0.16 * k * h.s[0], R * (h.y - 0.04 * k), frente - R * 0.24 * k], largo: 0.4 }));
    cabeza.add(K.bola(R * 0.2 * k, M.hocico, { s: [1.1, 0.6, 1], p: [0, R * (h.y - 0.26 * k), frente - R * 0.34 * k], largo: 0.4 }));
    const nz = R * 0.13 * (h.nariz ?? 1);
    cabeza.add(bola(nz, e.narizColor ? new THREE.MeshPhysicalMaterial({ color: e.narizColor, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, emissive: e.narizBrillo ?? 0x000000, emissiveIntensity: 0.35 }) : NEGRO_NARIZ(), { s: e.narizColor ? [1.1, 1, 1] : [1.4, 0.95, 0.95], p: [0, R * (h.y + 0.14 * k), frente - nz * 0.2] }));
    for (const s of [-1, 1]) cabeza.add(bola(nz * 0.23, new THREE.MeshBasicMaterial({ color: 0x050302 }), { s: [1.2, 0.8, 0.5], p: [s * nz * 0.46, R * (h.y + 0.14 * k) - nz * 0.3, frente + nz * 0.68] }));
    // Costura del hocico, de la nariz a la boca.
    cabeza.add(malla(new THREE.CylinderGeometry(R * 0.015, R * 0.015, R * 0.18 * k, 5), HILO(), { p: [0, R * (h.y - 0.03 * k), frente + afuera * 0.4], r: [0.3, 0, 0] }));
    quijada = grupo([0, R * (h.y - 0.25 * k), frente - R * 0.3]); cabeza.add(quijada);
    boca = bola(R * 0.13 * k, std(0x5a1e22, { roughness: 0.5 }), { s: [1.2, 0.4, 0.5], p: [0, R * (h.y - 0.18 * k), frente - R * 0.1 * k] }); cabeza.add(boca);
    lengua = grupo([0, R * (h.y - (e.lenguaFuera ? 0.17 : 0.2) * k), frente - R * (e.lenguaFuera ? 0.02 : 0.06) * k]); cabeza.add(lengua);
    // Con `lenguaFuera` (el pug) es más ancha y con su rayita al centro, colgando de la boca.
    const lg = e.lenguaFuera ? 1.3 : 1;
    if (!e.sinLengua) lengua.add(bola(R * 0.11 * k * lg, std(0xef7d8e, { roughness: 0.45 }), { s: [1, 1.3, 0.35], p: [0, -R * 0.11 * k * lg, 0], r: [-0.25, 0, 0] }));
    if (e.lenguaFuera) lengua.add(malla(new THREE.CylinderGeometry(R * 0.008, R * 0.008, R * 0.16 * k, 5), std(0xc9566a, { roughness: 0.6 }), { p: [0, -R * 0.13 * k, R * 0.04 * k], r: [-0.25, 0, 0] }));
  } else {
    for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.42, M.cabeza, { s: [1, 0.85, 0.8], p: [s * R * 0.58, -R * 0.38, R * 0.32], largo: 1.4 }));
    for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.2, M.hocico, { s: [1, 0.85, 0.85], p: [s * R * 0.16, -R * 0.38, R * 0.8], largo: 0.4 }));
    cabeza.add(K.bola(R * 0.16, M.hocico, { s: [1.1, 0.7, 0.9], p: [0, -R * 0.58, R * 0.7], largo: 0.4 }));
    quijada = grupo([0, -R * 0.55, R * 0.6]); cabeza.add(quijada);
    boca = bola(R * 0.12, std(0x5a1e22, { roughness: 0.5 }), { s: [1.1, 0.4, 0.5], p: [0, -R * 0.55, R * 0.82] }); cabeza.add(boca);
    const nariz = new THREE.Shape(); nariz.moveTo(-R * 0.1, 0); nariz.lineTo(R * 0.1, 0); nariz.lineTo(0, -R * 0.11); nariz.lineTo(-R * 0.1, 0);
    cabeza.add(malla(new THREE.ExtrudeGeometry(nariz, { depth: R * 0.05, bevelEnabled: true, bevelThickness: R * 0.03, bevelSize: R * 0.03, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: c.nariz ?? 0xe48a9c, roughness: 0.4, clearcoat: 0.3 }), { p: [0, -R * 0.2, R * 0.86 + afuera * 0.3], r: [-0.3, 0, 0] }));
    cabeza.add(malla(new THREE.CylinderGeometry(R * 0.015, R * 0.015, R * 0.2, 5), HILO(), { p: [0, -R * 0.38, R * 0.93 + afuera * 0.3], r: [0.3, 0, 0] }));
  }
  // Detalles por raza.
  if (e.mascara) {
    // Antifaz del siamés: felpa oscura sobre la cara, que se desvanece hacia la frente.
    const mt = e.mascaraTam ?? 0.72;
    cabeza.add(K.bola(R * mt, liso(e.mascara), { s: [1.15, 0.8, 0.62], p: [0, -R * 0.06, R * (0.94 - mt * 0.6)], largo: 0.8 }));
  }
  if (e.frente) cabeza.add(K.bola(R * 0.22, M.crema, { s: [0.45, 1.1, 0.45], p: [0, R * 0.3, R * 0.76], largo: 0.4 }));
  if (e.cejas) for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.12, liso(e.cejas), { s: [1.3, 0.75, 0.6], p: [s * R * 0.36, R * 0.36, R * 0.78 * (e.cabezaZ ?? 1)], largo: 0.4 }));
  if (e.arrugas) {
    // Arrugas del pug (entrenador, 2026-12-06: "el pug es más feo"): pliegues de felpa de verdad,
    // no costuras. Rollos curvos sobre la frente, con su surco oscuro abajo, y el rollo grueso de
    // piel arriba de la nariz.
    const ar = e.arrugas;
    const enCara = ([x, y], mas) => new THREE.Vector3(x * R, y * R, R * SZ * Math.sqrt(Math.max(0, 1 - (x / 1.05) ** 2 - (y / SY) ** 2)) + mas);
    const rollo = (pts, r, color) => cabeza.add(K.pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => enCara(q, afuera * 0.7))), 24, R * r, 10, false), liso(color), { largo: 0.35 }));
    const surco = (pts) => cabeza.add(malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => enCara(q, afuera * 0.75))), 24, R * 0.013, 6, false), HILO()));
    for (const f of ar.frente) {
      rollo(f.pts, f.r, ar.color);
      surco(f.pts.map(([x, y]) => [x, y - f.r * 1.05]));
    }
    if (perro && ar.nariz) {
      const h = e.hocico, k = h.r / 0.4, frente = R * (h.z + h.r * h.s[2]);
      const n = ar.nariz;
      cabeza.add(K.bola(R * n.r, liso(n.color), { s: n.s, p: [0, R * (h.y + n.y * k), frente - R * n.atras], largo: 0.35 }));
    }
  }
  // Ojos de botón.
  const ojosR = [-1, 1].map((s) => {
    const x = s * R * e.ojoX, y = R * (e.ojoY ?? 0.06);
    return ojoBoton(R, SY, SZ, x, y, { r: e.ojoR, piel: c.parpado ?? c.base, lado: s, color: e.boton, centro: e.botonCentro, aro: e.botonAro });
  });
  ojosR.forEach((o) => cabeza.add(o.g));
  // Orejas.
  const orejas = [];
  const o = e.oreja;
  for (const s of [-1, 1]) {
    let piv;
    if (o.tipo === "caida") {
      const k = R / 0.5 * (o.tam ?? 1);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.bezierCurveTo(0.17, 0.0, 0.2, -0.28, 0.08, -0.44); sh.bezierCurveTo(0.02, -0.5, -0.1, -0.48, -0.13, -0.36); sh.bezierCurveTo(-0.17, -0.2, -0.13, 0.0, 0, 0);
      piv = grupo([s * R * 0.9, R * 0.5, R * 0.12], [0, 0, s * 0.22]);
      piv.add(K.pieza(doblar(extruir(sh, 0.03, 0.02, 24), 0.55, 0.6), M.oreja, { r: [0, s * Math.PI * 0.36, s * 0.2], s: [k * (o.ancho ?? 1), k * (o.largoO ?? 1), k], largo: o.felpa ?? 0.8 }));
    } else {
      // Triángulo: parado (gatos, doberman) o doblado hacia adelante (pug).
      const [px, py, pz] = o.pos ?? [0.55, 0.62, -0.05], [rx, ry, rz] = o.rot ?? [-0.15, -0.25, -0.38];
      piv = grupo([s * R * px, R * py, R * pz], [rx, s * ry, s * rz]);
      const w = R * o.w, hh = R * o.h;
      const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.quadraticCurveTo(-w * 0.45, hh * 0.55, -w * 0.05, hh * 0.98); sh.quadraticCurveTo(0, hh * 1.03, w * 0.08, hh * 0.96); sh.quadraticCurveTo(w * 0.6, hh * 0.5, w, 0); sh.lineTo(-w, 0);
      piv.add(K.pieza(doblar(extruir(sh, R * 0.05, R * 0.035, 24), 0, -1.2 / R), M.oreja, { largo: 0.6 }));
      if (o.interior) {
        const si = new THREE.Shape(); si.moveTo(-w * 0.62, hh * 0.06); si.quadraticCurveTo(-w * 0.25, hh * 0.5, 0, hh * 0.82); si.quadraticCurveTo(w * 0.3, hh * 0.45, w * 0.62, hh * 0.06); si.lineTo(-w * 0.62, hh * 0.06);
        piv.add(malla(doblar(extruir(si, R * 0.01, R * 0.01, 20), 0, -1.2 / R), std(o.interior, { roughness: 0.8 }), { p: [0, 0, R * 0.05] }));
        if (o.mechones) piv.add(peluda(doblar(extruir(si, R * 0.004, R * 0.004), 0, -1.2 / R), pelaje(liso(o.mechones), R * 0.25, [8, 8]), { p: [0, -hh * 0.02, R * 0.07], s: [0.7, 0.6, 1], largo: R * 0.25, dens: [8, 8] }));
      }
    }
    cabeza.add(piv);
    orejas.push({ g: piv, s, base: piv.rotation.z, baseX: piv.rotation.x, ang: 0, vel: 0 });
  }
  // Cuernos de fieltro (reno): una vara curva con ramas, de felpa como el resto.
  if (e.cuernos) {
    const q = e.cuernos, mapaC = liso(q.color), mapaP = liso(q.punta ?? q.color);
    for (const s of [-1, 1]) {
      const base = grupo([s * R * 0.4, R * 0.74, -R * 0.12], [0, 0, 0]); cabeza.add(base);
      const v = (x, y, z) => new THREE.Vector3(s * x * R * q.tam, y * R * q.tam, z * R * q.tam);
      const vara = [v(0, 0, 0), v(0.1, 0.34, -0.06), v(0.24, 0.66, -0.14), v(0.22, 0.98, -0.08), v(0.1, 1.28, 0.04)];
      const tubo = (pts, r, mapa, seg = 14) => base.add(K.pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, R * r * q.tam, 10, false), mapa, { largo: 0.45 }));
      const tapa = (pt, r, mapa) => base.add(K.bola(R * r * q.tam, mapa, { p: pt.toArray(), largo: 0.45 }));
      tubo(vara.slice(0, 3), 0.085, mapaC);
      tubo(vara.slice(2), 0.062, mapaC);
      tapa(vara[0], 0.085, mapaC); tapa(vara[2], 0.075, mapaC); tapa(vara[4], 0.062, mapaP);
      for (const [i, dx, dy, dz, r] of [[1, 0.3, 0.18, 0.1, 0.05], [2, 0.34, 0.26, -0.06, 0.05], [3, 0.26, 0.3, 0.12, 0.045]]) {
        const a = vara[i]!, b = a.clone().add(v(dx, dy, dz)), m = a.clone().lerp(b, 0.5).add(v(0.02, 0.06, 0));
        tubo([a, m, b], r, mapaC, 8); tapa(b, r, mapaP);
      }
    }
  }
  // Bufanda (reno de Navidad): un rollo de fieltro al cuello con su colita.
  if (e.bufanda) {
    const b = e.bufanda;
    cuello.add(K.pieza(new THREE.TorusGeometry(grueso * 0.7, grueso * 0.2, 14, 32), liso(b.color), { p: [0, -grueso * 0.05, grueso * 0.05], r: [Math.PI / 2 - 0.3, 0, 0], largo: 0.6 }));
    cuello.add(K.pieza(new THREE.TorusGeometry(grueso * 0.7, grueso * 0.215, 10, 32, Math.PI * 2), liso(b.raya), { p: [0, -grueso * 0.05 - 0.0, grueso * 0.05], r: [Math.PI / 2 - 0.3, 0, 0], s: [1, 1, 0.45], largo: 0.4 }));
    cuello.add(K.bola(grueso * 0.17, liso(b.color), { s: [1.5, 4.4, 0.55], p: [grueso * 0.42, -grueso * 0.95, grueso * 0.55], largo: 0.6 }));
    cuello.add(K.bola(grueso * 0.172, liso(b.raya), { s: [1.55, 0.5, 0.57], p: [grueso * 0.42, -grueso * 1.55, grueso * 0.555], largo: 0.5 }));
  }
  // Cola.
  const t = e.cola, cola = [];
  let padre = grupo([0, grueso * 0.35, -largo * 0.4 - grueso * 0.8]); cadera.add(padre);
  const segL = t.largo * 0.09;
  for (let i = 0; i < t.n; i++) {
    const seg = grupo(i === 0 ? [0, 0, 0] : [0, segL, 0]);
    const rc = grueso * 0.19 * (1 - i * (t.afina ?? 0.04)) * t.grosor;
    const mapa = t.punta && i >= t.n - 2 ? M.crema : M.cola;
    seg.add(K.bola(rc, mapa, { s: [1, (segL * 0.75) / rc + 0.6, 1], p: [0, segL / 2, 0], largo: t.felpa ?? 1.2 }));
    padre.add(seg); cola.push(seg); padre = seg;
  }
  return { raiz, cadera, torso, cuello, cabeza, quijada, boca, ojos: ojosR, cejas: [], orejas, patas, cola, tipo: "cuadrupedo", colaBase: t.base, colaCurva: t.curva, alturaCadera: alto, lengua, lenguaFuera: !!e.lenguaFuera };
}

// ── Las razas ────────────────────────────────────────────────────────────────
export const RAZAS = {
  reno: {
    nombre: "Reno", especie: "perro",
    nota: "Reno navideño de peluche: cuerpo esbelto de venado con patas y cuello largos, pelo café oscuro, pecho y panza crema, cuernos grandes de fieltro, orejas anchas, nariz roja que brilla y una bufanda roja larga.",
    hacer: () => peluche({
      especie: "perro", escala: 0.97, pelo: 0.045, sinLengua: true,
      cuerpo: { R: 0.29, largo: 0.6, alto: 0.62, grueso: 0.225, cuello: 0.6 }, pataGruesa: 0.95, cabezaZ: 1.1, cabezaY: 0.97,
      c: { base: "#74462a", crema: "#ecd9b8", hocico: "#b58a5e", oreja: "#74462a", pecho: "#ecd9b8", panza: "#d9c19b", pie: "#3d2414", calcetin: 0.62, parpado: "#74462a", colaBase: "#74462a", colaPunta: "#ecd9b8" },
      hocico: { r: 0.3, s: [0.82, 0.72, 1.9], y: -0.27, z: 0.74, nariz: 1.7, mejillas: 0.8 },
      narizColor: 0xc4101c, narizBrillo: 0xc00010,
      oreja: { tipo: "triangulo", w: 0.3, h: 0.62, pos: [0.82, 0.34, -0.05], rot: [0.05, -0.2, -1.25], interior: "#d9a58f" },
      cuernos: { color: "#5a3820", punta: "#43281a", tam: 1.5 },
      bufanda: { color: "#c8283a", raya: "#f7f1e6" },
      mechonPecho: 1.8,
      cola: { n: 3, largo: 0.3, grosor: 1.1, afina: 0.12, base: -0.4, curva: 0.1, felpa: 1.3, punta: true },
      ojoR: 0.062, ojoX: 0.4, ojoY: 0.1,
    }),
  },
  pug: {
    nombre: "Pug", especie: "perro",
    nota: "Chiquito, rechoncho y feíto: cara chata con máscara negra, ojos saltones muy separados, pliegues de piel en la frente y un rollo grueso arriba de la nariz, orejitas negras dobladas hacia adelante, siempre con la lengua de fuera y la cola enroscada sobre la espalda.",
    hacer: () => peluche({
      especie: "perro", escala: 0.85, pelo: 0.035,
      cuerpo: { R: 0.37, largo: 0.34, alto: 0.24, grueso: 0.3 }, pataGruesa: 1.15,
      c: { base: "#d9ad72", crema: "#e8c896", hocico: "#2e2622", oreja: "#241d1a", parpado: "#3a302b", pie: "#d9ad72", calcetin: 0.9 },
      mascara: "#3a302b", mascaraTam: 0.78,
      hocico: { r: 0.36, s: [1.3, 0.82, 0.42], y: -0.3, z: 0.74, nariz: 1.2, mejillas: 1.3 },
      oreja: { tipo: "triangulo", w: 0.3, h: 0.4, pos: [0.6, 0.62, 0.22], rot: [1.75, -0.35, -0.55] },
      cola: { n: 5, largo: 0.75, grosor: 1.25, afina: 0.1, base: -0.15, curva: 0.75 },
      arrugas: {
        color: "#c99c63",
        frente: [
          { pts: [[-0.4, 0.36], [-0.22, 0.48], [-0.06, 0.44], [0, 0.4], [0.06, 0.44], [0.22, 0.48], [0.4, 0.36]], r: 0.062 },
          { pts: [[-0.3, 0.6], [-0.12, 0.68], [0, 0.64], [0.12, 0.68], [0.3, 0.6]], r: 0.052 },
          { pts: [[-0.05, 0.3], [0, 0.22], [0.05, 0.3]], r: 0.04 },
        ],
        nariz: { r: 0.14, s: [2.3, 0.62, 0.95], y: 0.32, atras: 0.0, color: "#3f332d" },
      },
      ojoR: 0.092, ojoX: 0.45, ojoY: 0.04, lenguaFuera: true,
    }),
  },
  golden: {
    nombre: "Golden retriever", especie: "perro",
    nota: "Mediano y dorado, de felpa larga y sedosa: orejas caídas peludas, pecho esponjado y una cola larga de plumero que mueve sin parar.",
    hacer: () => peluche({
      especie: "perro", escala: 1.08, pelo: 0.055,
      cuerpo: { R: 0.3, largo: 0.52, alto: 0.38, grueso: 0.26, cuello: 0.15 },
      c: { base: "#cf8b3a", crema: "#e8b878", hocico: "#dda35c", oreja: "#b06e2a", pecho: "#ecc48c", pie: "#d79a50", parpado: "#c3803a", colaBase: "#cf8b3a", colaPunta: "#e8b878" },
      hocico: { r: 0.4, s: [1, 0.78, 1.1], y: -0.3, z: 0.7 },
      oreja: { tipo: "caida", tam: 1.05, felpa: 1.4 }, mechonPecho: 1.5,
      cola: { n: 9, largo: 0.95, grosor: 1.5, afina: 0.06, base: -1.75, curva: 0.16, felpa: 1.8 },
      ojoR: 0.06, ojoX: 0.36, ojoY: 0.1,
    }),
  },
  doberman: {
    nombre: "Doberman", especie: "perro",
    nota: "Grande y atlético: patas y cuello largos, hocico largo, orejas paradas en punta. Negro con fuego: hocico, cejas, pecho y patas canela. Felpa corta y brillante.",
    hacer: () => peluche({
      especie: "perro", escala: 1.3, pelo: 0.03,
      cuerpo: { R: 0.25, largo: 0.6, alto: 0.6, grueso: 0.23, cuello: 0.5 }, pataGruesa: 0.85, cabezaZ: 1.12, cabezaY: 0.95,
      c: { base: "#2a2524", crema: "#b5652e", hocico: "#b5652e", hocicoArriba: "#2a2524", oreja: "#2a2524", pecho: "#b5652e", panza: "#3a2a22", pie: "#b5652e", calcetin: 0.62, parpado: "#2a2524", colaBase: "#2a2524" },
      hocico: { r: 0.3, s: [0.85, 0.72, 2.5], y: -0.24, z: 0.78, nariz: 0.95, mejillas: 0.75 },
      cejas: "#b5652e",
      oreja: { tipo: "triangulo", w: 0.28, h: 0.95, pos: [0.42, 0.66, -0.05], rot: [-0.1, -0.15, -0.15], interior: "#6e4a3a" },
      cola: { n: 7, largo: 0.8, grosor: 0.75, afina: 0.07, base: -1.75, curva: 0.08 },
      boton: 0x5a3820, botonAro: 0x8a5530, ojoR: 0.05, ojoX: 0.36, ojoY: 0.12,
    }),
  },
  naranja: {
    nombre: "Gato naranja", especie: "gato",
    nota: "El clásico atigrado naranja: rayas canela oscuro, panza y patitas crema, cola con anillos. Ojos de botón verdes.",
    hacer: () => peluche({
      especie: "gato", escala: 0.95,
      cuerpo: { R: 0.34, largo: 0.4, alto: 0.3, grueso: 0.26 },
      c: { base: "#e0893e", raya: "#a9561f", crema: "#f7e8d4", pie: "#f7e8d4", parpado: "#e0893e", nariz: 0xe58a8a },
      oreja: { tipo: "triangulo", w: 0.38, h: 0.62, interior: 0xf0a7b5, mechones: "#ffffff" },
      cola: { n: 11, largo: 0.8, grosor: 1.3, afina: 0.03, base: -1.0, curva: 0.2 },
      boton: 0x4f9a2c, botonAro: 0x2d5a18, ojoR: 0.062, ojoX: 0.38,
    }),
  },
  siames: {
    nombre: "Siamés", especie: "gato",
    nota: "Crema con las puntas oscuras: antifaz en la cara, orejas, patas y cola color chocolate. Ojos de botón azules.",
    hacer: () => peluche({
      especie: "gato", escala: 0.95,
      cuerpo: { R: 0.32, largo: 0.44, alto: 0.32, grueso: 0.25 },
      c: { base: "#e6d2b2", crema: "#f1e4cf", panza: "#f1e4cf", hocico: "#4a3529", oreja: "#4a3529", pie: "#4a3529", calcetin: 0.4, parpado: "#5b4434", colaBase: "#cdb79a", colaPunta: "#3e2c22", nariz: 0x5a4038 },
      mascara: "#5b4434", mascaraTam: 0.8,
      oreja: { tipo: "triangulo", w: 0.4, h: 0.7, interior: 0x8a6a5c },
      cola: { n: 11, largo: 0.85, grosor: 1.1, afina: 0.03, base: -1.0, curva: 0.2 },
      boton: 0x3f86d8, botonAro: 0x1d4a86, ojoR: 0.062, ojoX: 0.38,
    }),
  },
  negro: {
    nombre: "Gato negro", especie: "gato",
    nota: "Todo negro, de felpa brillante. Para que los ojos resalten, los botones son ámbar.",
    hacer: () => peluche({
      especie: "gato", escala: 0.95,
      cuerpo: { R: 0.34, largo: 0.4, alto: 0.3, grueso: 0.26 },
      c: { base: "#2b2a30", crema: "#38363d", parpado: "#2b2a30", nariz: 0x3a3438 },
      oreja: { tipo: "triangulo", w: 0.38, h: 0.62, interior: 0x6a4a52, mechones: "#55525c" },
      cola: { n: 11, largo: 0.85, grosor: 1.3, afina: 0.03, base: -1.0, curva: 0.2 },
      boton: 0xe0a420, botonAro: 0x7a5410, ojoR: 0.062, ojoX: 0.38,
    }),
  },
};
