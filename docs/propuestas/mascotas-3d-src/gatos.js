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
 * Ojo expresivo (estilo B): globo con el iris pintado en el shader (para que la pupila se
 * dilate), córnea brillante, dos destellos fijos y párpados de arriba y abajo con delineado.
 * El globo gira dentro de la cuenca para mirar; los párpados parpadean y se "achinan".
 */
function matIris(o) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 });
  const u = { uFuera: { value: new THREE.Color(o.fuera) }, uDentro: { value: new THREE.Color(o.dentro) }, uOro: { value: new THREE.Color(o.oro) }, uEsclera: { value: new THREE.Color(o.esclera) }, uTam: { value: o.tam }, uPupila: { value: 0.3 }, uRedonda: { value: o.redonda ?? 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 vOjoP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vOjoP = normalize(position);");
    sh.fragmentShader = "uniform vec3 uFuera, uDentro, uOro, uEsclera; uniform float uTam, uPupila, uRedonda; varying vec3 vOjoP;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      vec3 d = normalize(vOjoP);
      float th = acos(clamp(d.z, -1.0, 1.0));
      float r = th / uTam;
      float ph = atan(d.y, d.x);
      vec3 col = uEsclera;
      if (r < 1.06) {
        float fib = sin(ph * 41.0 + r * 7.0) * 0.5 + sin(ph * 17.0 - r * 4.0) * 0.35 + sin(ph * 83.0) * 0.15;
        col = mix(uDentro, uFuera, smoothstep(0.35, 0.95, r));
        col *= 0.86 + 0.22 * fib;
        col = mix(col, uOro, smoothstep(0.55, 0.3, r) * 0.75);
        col = mix(col, vec3(0.02), smoothstep(0.84, 1.0, r));
        vec2 q = d.xy / sin(uTam);
        float pup = length(vec2(q.x / mix(0.1 + 0.58 * uPupila, 0.34 + 0.22 * uPupila, uRedonda), q.y / mix(0.78 + 0.1 * uPupila, 0.34 + 0.22 * uPupila, uRedonda)));
        col = mix(vec3(0.008), col, smoothstep(0.93, 1.04, pup));
        col = mix(col, uEsclera, smoothstep(1.0, 1.06, r));
      }
      diffuseColor.rgb = col;`);
  };
  m.customProgramCacheKey = () => "iris-gato";
  return m;
}
function ojoExpresivo(R, sy, sz, x, y, o) {
  const yy = y / sy, z = sz * Math.sqrt(Math.max(0, R * R - x * x - yy * yy));
  const n = new THREE.Vector3(x / (R * R), y / (sy * sy * R * R), z / (sz * sz * R * R)).normalize().lerp(new THREE.Vector3(0, 0, 1), 0.3).normalize();
  const r = o.r;
  const g = grupo([x - n.x * r * 0.74, y - n.y * r * 0.74, z - n.z * r * 0.74]);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  // Ligera inclinación de almendra: la esquina de afuera más arriba.
  const caja = grupo([0, 0, 0], [0, 0, o.lado * 0.18]); g.add(caja);
  const globo = grupo(); caja.add(globo);
  const mat = matIris(o);
  globo.add(malla(new THREE.SphereGeometry(r, 48, 32), mat));
  globo.add(malla(new THREE.SphereGeometry(r * 1.025, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.5 }), { s: [1, 1, 1.05] }));
  // Destellos fijos (no giran con el globo).
  const destellos = [];
  for (const [dx, dy, t, op] of [[0.36, 0.38, 0.2, 0.95], [-0.28, -0.3, 0.09, 0.7]]) {
    const dir = new THREE.Vector3(dx, dy, 1).normalize();
    const d = malla(new THREE.CircleGeometry(r * t, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op }), { p: dir.clone().multiplyScalar(r * 1.06).toArray() });
    d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); d.scale.set(1.2, 0.9, 1);
    caja.add(d); destellos.push(d);
  }
  // Párpados: casquetes de esfera del color de la cara, con el delineado oscuro en la orilla.
  const piel = pelaje(liso(o.piel), 0.012, [14, 6]), linea = std(0x1c1c22, { roughness: 0.6 });
  const arriba = grupo(), abajo = grupo(); caja.add(arriba, abajo);
  arriba.add(peluda(new THREE.SphereGeometry(r * 1.05, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), piel, { largo: 0.012, dens: [14, 6] }));
  arriba.add(malla(new THREE.SphereGeometry(r * 1.035, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5 + 0.13), linea));
  abajo.add(peluda(new THREE.SphereGeometry(r * 1.045, 48, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), piel, { largo: 0.012, dens: [14, 6] }));
  abajo.add(malla(new THREE.SphereGeometry(r * 1.03, 48, 16, 0, Math.PI * 2, Math.PI * 0.5 - 0.09, Math.PI * 0.5 + 0.09), linea));
  // Ojo cerrado: rayita curva pegada encima del pelo de los párpados. Dormido ‿, contento ∩ (^^).
  const rayita = (curva) => {
    const puntos = [];
    for (let i = 0; i <= 24; i++) {
      const a = -0.62 + (i / 24) * 1.24;
      puntos.push(new THREE.Vector3(Math.sin(a) * 0.66, -0.1 + curva * (1 - Math.cos(a)) * 0.6, 1).normalize().multiplyScalar(r * 1.2));
    }
    const m = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 32, r * 0.04, 8), linea);
    m.visible = false; caja.add(m); return m;
  };
  const dormido = rayita(1), contento = rayita(-1);
  contento.position.y = r * 0.08;
  const ojoObj = { g, abrir: grupo(), sac: { x: 0, y: 0, t: 0 } };
  ojoObj.actualizar = (abierto, felices, pupila, mx, my, t) => {
    // Párpados: abierto → el de arriba se va atrás; feliz → el de abajo sube (ojos achinados).
    // Contento: cierra los ojos y se ven como ^^.
    const ab = abierto * (1 - THREE.MathUtils.smoothstep(felices, 0.3, 0.8));
    arriba.rotation.x = THREE.MathUtils.lerp(0.28, -0.95, ab);
    abajo.rotation.x = THREE.MathUtils.lerp(-0.16, 0.9, ab);
    // Movimientos rápidos de los ojos (sacadas) además de la mirada.
    if (t > ojoObj.sac.t) ojoObj.sac = { x: (Math.random() - 0.5) * 0.12, y: (Math.random() - 0.5) * 0.08, t: t + 0.5 + Math.random() * 1.2 };
    globo.rotation.y = THREE.MathUtils.clamp(mx * 1.4 + ojoObj.sac.x, -0.5, 0.5);
    globo.rotation.x = THREE.MathUtils.clamp(-my * 1.3 + ojoObj.sac.y, -0.35, 0.35);
    mat.userData.u.uPupila.value = pupila;
    destellos.forEach((d) => (d.visible = ab > 0.35));
    contento.visible = ab < 0.15 && felices > 0.5;
    dormido.visible = ab < 0.15 && !contento.visible;
  };
  return ojoObj;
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

/** Ojos según el estilo. */
function ojos(e, R, sy, sz, x, y, lado) {
  if (e.ojos === "expresivo") return ojoExpresivo(R, sy, sz, x, y, { ...e.ojo, lado });
  if (e.ojos === "boton") return ojoBoton(R, sy, sz, x, y, { r: e.ojoR, piel: e.piel ?? "#8f97a5", lado, color: e.boton, centro: e.botonCentro, aro: e.botonAro });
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
  const SY = 0.88, SZ = 0.9, perro = e.especie === "perro";
  // Huecos en el pelo donde van los ojos expresivos (en las coordenadas de la esfera de la cabeza).
  const huecos = e.ojos === "expresivo" ? [-1, 1].map((s) => {
    const x = s * R * e.ojoX, y = R * (e.ojoY ?? 0.06), z = SZ * Math.sqrt(Math.max(0, R * R - x * x - (y / SY) ** 2));
    return new THREE.Vector4(x / (R * 1.05), y / (R * SY), z / (R * SZ), (e.ojo.r * 1.2) / R);
  }) : undefined;
  cabeza.add(K.bola(R, pCabeza, { s: [1.05, SY, SZ], huecos }));
  let lengua = null, boca, quijada;
  if (perro) {
    // Hocico redondo color crema, barbilla, nariz negra brillante y la lengua para jadear contento.
    cabeza.add(K.bola(R * 0.4, pCrema, { s: [1.08, 0.78, 1], p: [0, -R * 0.3, R * 0.7], largo: 0.5 }));
    for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.24, pCrema, { s: [1, 0.85, 0.9], p: [s * R * 0.16, -R * 0.34, R * 0.88], largo: 0.4 }));
    cabeza.add(K.bola(R * 0.2, pCrema, { s: [1.1, 0.6, 1], p: [0, -R * 0.56, R * 0.74], largo: 0.4 }));
    if (e.frente) cabeza.add(K.bola(R * 0.22, pCrema, { s: [0.45, 1.1, 0.45], p: [0, R * 0.3, R * 0.76], largo: 0.4 }));
    cabeza.add(bola(R * 0.13, new THREE.MeshPhysicalMaterial({ color: 0x1a1210, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }), { s: [1.4, 0.95, 0.95], p: [0, -R * 0.16, R * 1.1] }));
    for (const s of [-1, 1]) cabeza.add(bola(R * 0.03, new THREE.MeshBasicMaterial({ color: 0x050302 }), { s: [1.2, 0.8, 0.5], p: [s * R * 0.06, -R * 0.2, R * 1.22] }));
    quijada = grupo([0, -R * 0.55, R * 0.7]); cabeza.add(quijada);
    boca = bola(R * 0.13, std(0x5a1e22, { roughness: 0.5 }), { s: [1.2, 0.4, 0.5], p: [0, -R * 0.5, R * 0.98] }); cabeza.add(boca);
    lengua = grupo([0, -R * 0.52, R * 1.02]); cabeza.add(lengua);
    lengua.add(bola(R * 0.11, std(0xef7d8e, { roughness: 0.45 }), { s: [0.9, 1.3, 0.35], p: [0, -R * 0.11, 0], r: [-0.25, 0, 0] }));
    if (e.costuras) cabeza.add(malla(new THREE.CylinderGeometry(R * 0.015, R * 0.015, R * 0.22, 5), std(0x333333), { p: [0, -R * 0.33, R * 1.12], r: [0.3, 0, 0] }));
  } else {
    // Cachetes esponjados, cojinetes de los bigotes, barbilla, nariz.
    for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.42, pCabeza, { s: [1, 0.85, 0.8], p: [s * R * 0.58, -R * 0.38, R * 0.32], largo: 1.4 }));
    for (const s of [-1, 1]) cabeza.add(K.bola(R * 0.2, pCrema, { s: [1, 0.85, 0.85], p: [s * R * 0.16, -R * 0.38, R * 0.8], largo: 0.4 }));
    cabeza.add(K.bola(R * 0.16, pCrema, { s: [1.1, 0.7, 0.9], p: [0, -R * 0.58, R * 0.7], largo: 0.4 }));
    quijada = grupo([0, -R * 0.55, R * 0.6]); cabeza.add(quijada);
    boca = bola(R * 0.12, std(0x5a1e22, { roughness: 0.5 }), { s: [1.1, 0.4, 0.5], p: [0, -R * 0.55, R * 0.82] }); cabeza.add(boca);
    const nariz = new THREE.Shape(); nariz.moveTo(-R * 0.1, 0); nariz.lineTo(R * 0.1, 0); nariz.lineTo(0, -R * 0.11); nariz.lineTo(-R * 0.1, 0);
    cabeza.add(malla(new THREE.ExtrudeGeometry(nariz, { depth: R * 0.05, bevelEnabled: true, bevelThickness: R * 0.03, bevelSize: R * 0.03, bevelSegments: 3 }), e.modo === "facetas" ? new THREE.MeshStandardMaterial({ color: ROSA, flatShading: true }) : new THREE.MeshPhysicalMaterial({ color: e.nariz ?? ROSA, roughness: 0.4, clearcoat: 0.3 }), { p: [0, -R * 0.2, R * 0.86], r: [-0.3, 0, 0] }));
    if (e.costuras) cabeza.add(malla(new THREE.CylinderGeometry(R * 0.015, R * 0.015, R * 0.2, 5), std(0x333333), { p: [0, -R * 0.38, R * 0.93], r: [0.3, 0, 0] }));
    if (e.bigotes) for (const s of [-1, 1]) for (const dy of [-0.03, 0, 0.03]) cabeza.add(malla(new THREE.CylinderGeometry(R * 0.008, R * 0.004, R * 1.4, 4), std(0xf6f2ea, { roughness: 0.4 }), { p: [s * R * 0.62, -R * 0.36 + dy * R * 2, R * 0.82], r: [0, -s * 0.3, Math.PI / 2 + s * dy * 5] }));
  }
  // Ojos.
  const ojosR = [-1, 1].map((s) => ojos(e, R, SY, SZ, s * R * e.ojoX, R * (e.ojoY ?? 0.06), s));
  ojosR.forEach((o) => cabeza.add(o.g));
  // Orejas: triángulo curvo con su interior rosa y mechones.
  const orejas = [];
  if (perro) for (const s of [-1, 1]) {
    // Oreja caída: hoja larga y suave, más oscura, que cuelga a los lados y rebota.
    const k = R / 0.5 * (e.orejaTam ?? 1);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.bezierCurveTo(0.17, 0.0, 0.2, -0.28, 0.08, -0.44); sh.bezierCurveTo(0.02, -0.5, -0.1, -0.48, -0.13, -0.36); sh.bezierCurveTo(-0.17, -0.2, -0.13, 0.0, 0, 0);
    const piv = grupo([s * R * 0.9, R * 0.5, R * 0.12], [0, 0, s * 0.22]);
    piv.add(K.pieza(doblar(extruir(sh, 0.03, 0.02, 24), 0.55, 0.6), e.mapas.oreja, { r: [0, s * Math.PI * 0.36, s * 0.2], s: [k, k, k], largo: 0.8 }));
    cabeza.add(piv);
    orejas.push({ g: piv, s, base: piv.rotation.z, baseX: piv.rotation.x, ang: 0, vel: 0 });
  }
  else for (const s of [-1, 1]) {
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
  const nSeg = perro ? 7 : 11, segL = e.cola * 0.09;
  for (let i = 0; i < nSeg; i++) {
    const seg = grupo(i === 0 ? [0, 0, 0] : [0, segL, 0]);
    const rc = grueso * 0.19 * (1 - i * (perro ? 0.08 : 0.03)) * (e.colaGruesa ?? 1);
    seg.add(K.bola(rc, perro && i >= nSeg - 2 ? pCrema : pCola, { s: [1, (segL * 0.75) / rc + 0.6, 1], p: [0, segL / 2, 0], largo: 1.2 }));
    padre.add(seg); cola.push(seg); padre = seg;
  }
  return { raiz, cadera, torso, cuello, cabeza, quijada, boca, ojos: ojosR, cejas: [], orejas, patas, cola, tipo: "cuadrupedo", colaBase: perro ? -0.55 : -1.0, colaCurva: perro ? 0.16 : 0.2, alturaCadera: alto, lengua };
}

// ── Los cinco estilos ────────────────────────────────────────────────────────
const mapas = (fondo = GRIS, raya = RAYA, crema = CREMA) => ({
  cuerpo: rayasCuerpo(fondo, raya, 9, 0.26, crema), cabeza: rayasCabeza(fondo, raya, { frente: "gato", cachetes: false }),
  cola: rayasAnillos(fondo, raya), crema: liso(crema), pata: liso(fondo),
});
const iris = () => texturaIris({ fuera: "#4f8f25", dentro: "#d8c64a", pupila: "rendija", tam: 0.45 });

// ── El perro en los estilos B y C ───────────────────────────────────────────
const CANELA = "#c98d4e", OSCURO = "#8a5528", CREMA_P = "#f6ecdc";
const mapasPerro = (fondo = CANELA, oscuro = OSCURO, crema = CREMA_P) => ({
  cuerpo: rayasCuerpo(fondo, fondo, 0, 0, crema), cabeza: liso(fondo), cola: liso(fondo), crema: liso(crema), pata: liso(fondo), oreja: liso(oscuro),
});
export const PERRO = {
  animacion: {
    nombre: "Película animada", nota: "El perro de película: cabeza grande, hocico redondo, orejas caídas que rebotan, ojos cafés grandes con pupila redonda. Saca la lengua cuando está contento.",
    hacer: () => gato({ especie: "perro", modo: "pelo", largo: 0.025, dens: [6, 4], capas: 12, mapas: mapasPerro(), cuerpo: { R: 0.32, largo: 0.5, alto: 0.36, grueso: 0.25 }, ojos: "expresivo", ojo: { r: 0.1, fuera: "#4a2810", dentro: "#9a6230", oro: "#d9a24a", esclera: "#f1e8d8", tam: 1.05, redonda: 1, piel: "#b17a40" }, ojoR: 0.1, ojoX: 0.38, ojoY: 0.1, frente: true, cola: 0.9, colaGruesa: 1.2 }),
    camara: 1,
  },
  peluche: {
    nombre: "Peluche", nota: "El perrito de peluche: felpa larga, orejas de tela que cuelgan, ojos de botón cosidos y costura en el hocico.",
    hacer: () => gato({ especie: "perro", modo: "pelo", largo: 0.045, dens: [9, 6], capas: 18, mapas: mapasPerro("#cf9a60", "#94603a", "#f7efe2"), cuerpo: { R: 0.34, largo: 0.42, alto: 0.3, grueso: 0.27 }, ojos: "boton", piel: "#cf9a60", ojoR: 0.06, ojoX: 0.36, ojoY: 0.1, frente: true, orejaTam: 1.05, cola: 0.8, colaGruesa: 1.4, costuras: true }),
    camara: 1,
  },
};

export const ESTILOS = {
  realista: {
    nombre: "Semi-realista", nota: "Proporciones de gato de verdad: cabeza chica, cuerpo largo, patas largas, cachetes esponjados. Pelo corto en capas y ojos con iris y córnea.",
    hacer: () => gato({ modo: "pelo", largo: 0.03, dens: [7, 4], capas: 16, mapas: mapas(), cuerpo: { R: 0.22, largo: 0.62, alto: 0.5, grueso: 0.22 }, ojos: "real", iris: iris(), ojoR: 0.075, ojoX: 0.42, oreja: [0.42, 0.75], cola: 1.1, bigotes: true, nariz: 0xd08090 }),
    camara: 1.15,
  },
  animacion: {
    nombre: "Película animada", nota: "Como de película de animación: cabeza grande y redonda, ojos grandes y expresivos, cuerpo regordete. Pelo suave y corto.",
    hacer: () => gato({ modo: "pelo", largo: 0.025, dens: [6, 4], capas: 12, mapas: mapas("#848c9b", "#4f5765"), cuerpo: { R: 0.32, largo: 0.48, alto: 0.36, grueso: 0.24 }, ojos: "expresivo", ojo: { r: 0.105, fuera: "#3f7f1e", dentro: "#9cc93a", oro: "#e8b632", esclera: "#e9e4cf", tam: 0.95, piel: "#79818f" }, ojoR: 0.1, ojoX: 0.4, oreja: [0.4, 0.72], cola: 0.95, bigotes: true }),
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
