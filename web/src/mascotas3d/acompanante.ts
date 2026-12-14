import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AJUSTES, animar, lienzo, nuevoEstado, ponerPose } from "./animales";
import { RAZAS } from "./razas";
import { ORILLA, camino, esquinaLibre, esquinas, puntosDeCarrera, type Especie, rutinaAlDespertar, rutinaAlFestejar, rutinaAlTocar, zonas, type Paso, type Punto } from "./recorrido";

/**
 * La mascota que acompaña mientras se usa la app (entrenador, 2026-12-06).
 *
 * Anda por toda la pantalla pero por las orillas (entrenador: "que puedan estar por toda la app
 * [...] que no estén en el centro para no estorbar"): pasea por la franja de la izquierda, la de
 * la derecha y la de abajo (encima de la barra). Para pasar de un lado al otro baja y cruza por
 * abajo, nunca por en medio. La pantalla se toma como un piso visto desde arriba: hacia arriba es
 * "hacia el fondo" (se le ve la espalda) y hacia abajo viene de frente.
 *
 * Para que se vea fluida: el lienzo de three.js es un recuadro chico que solo dibuja a la mascota
 * (a los cuadros por segundo de la pantalla), y lo que lo mueve por la pantalla es un `transform`
 * de CSS, que el navegador anima sin costo. No recibe toques: el toque se detecta escuchando la
 * pantalla, y sigue de largo a lo que haya debajo.
 *
 * Aquí está todo lo de three.js; se carga aparte (solo quien tiene mascota lo descarga).
 */

/** Píxeles por unidad del mundo (la mascota mide ~1 unidad) y el tamaño del recuadro. */
const PX = 74;
const ANCHO = 156;
const ALTO = 176;
/** Desde el fondo del recuadro hasta las patas. */
const PIE = 12;
/** Velocidad al caminar, en px por segundo (hacia arriba o abajo, un poco menos: es "fondo"). */
const PASO = 40;

type Rig = ReturnType<(typeof RAZAS)[keyof typeof RAZAS]["hacer"]>;

export interface Acompanante {
  /** Cambia de raza (o la misma, si se vuelve a poner) y de nombre. */
  poner: (raza: string, nombre?: string) => void;
  /** Gris y cabizbaja (poder apagado). */
  triste: (si: boolean) => void;
  /** Se pone a festejar un momento (por ejemplo al terminar una serie). */
  festejar: () => void;
  /** Muestra u oculta la mascota (en los juegos va oculta). */
  mostrar: (si: boolean) => void;
  destruir: () => void;
}

function texturaTexto(txt: string, color: string): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d")!;
  x.font = "900 48px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.lineWidth = 6; x.strokeStyle = "rgba(30,30,60,.6)"; x.strokeText(txt, 32, 34); x.fillStyle = color; x.fillText(txt, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function sombra(): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,.4)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; return m;
}

/** Ángulo `a` acercándose a `b` por el lado corto. */
function girar(a: number, b: number, dt: number, k = 7): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-dt * k));
}

/**
 * Los juguetes (entrenador, 2026-12-14): los perros juegan con una pelota o un hueso, los gatos con un
 * ovillo de estambre o un ratoncito, y el reno con una bola de Navidad o la pelota. Aparece delante de
 * ella mientras juega y rueda y rebota por ahí; también la mariposa que cazan los gatos.
 */
export type TipoJuguete = "pelota" | "hueso" | "ovillo" | "raton" | "navidad";
export const juguetesDe = (raza: string, especie: string): TipoJuguete[] =>
  raza === "reno" ? ["navidad", "pelota"] : especie === "gato" ? ["ovillo", "raton"] : ["pelota", "hueso"];

export function crearJuguete(raza: string, especie: string): { g: THREE.Group; mariposa: THREE.Group; elegir: (t: TipoJuguete) => void; actualizar: (t: number, modo: "juega" | "caza" | null, dt: number) => number } {
  const std = (color: number, rough = 0.6) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const R = 0.11;
  const g = new THREE.Group(); g.visible = false; g.scale.setScalar(0.001);
  const piezas = {} as Record<TipoJuguete, THREE.Object3D>;
  // Pelota: roja con franja amarilla.
  const texP = lienzo(128, 64, (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = "#e23b3b"; x.fillRect(0, 0, W, H); x.fillStyle = "#ffd84a"; x.fillRect(0, H * 0.38, W, H * 0.24);
    x.fillStyle = "#ffffff"; x.fillRect(0, H * 0.3, W, 4); x.fillRect(0, H * 0.66, W, 4);
  });
  piezas.pelota = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ map: texP, roughness: 0.45 }));
  // Ovillo: rosa con hebras cruzadas.
  const texO = lienzo(128, 64, (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = "#e86a8c"; x.fillRect(0, 0, W, H); x.strokeStyle = "#f6a3b9"; x.lineWidth = 5;
    for (let i = -H; i < W + H; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); }
  });
  piezas.ovillo = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ map: texO, roughness: 0.95 }));
  // Bola de Navidad: roja con tapita dorada y cenefa blanca.
  const bola = new THREE.Group();
  const texN = lienzo(128, 64, (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = "#c8283a"; x.fillRect(0, 0, W, H); x.fillStyle = "#f7f1e6";
    for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, H * 0.5); x.lineTo(i * 16 + 8, H * 0.3); x.lineTo(i * 16 + 16, H * 0.5); x.lineTo(i * 16 + 8, H * 0.7); x.fill(); }
  });
  bola.add(new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ map: texN, roughness: 0.25, metalness: 0.2 })));
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.28, R * 0.28, R * 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xffd45c, metalness: 0.8, roughness: 0.3 }));
  tapa.position.y = R * 1.05; bola.add(tapa);
  piezas.navidad = bola;
  // Hueso: un cilindro con una bolita doble en cada punta.
  const hueso = new THREE.Group(), mh = std(0xf4ead2, 0.7);
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), mh); barra.rotation.z = Math.PI / 2; hueso.add(barra);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mh); b.position.set(sx * 0.105, 0, sz * 0.032); hueso.add(b); }
  piezas.hueso = hueso;
  // Ratoncito de peluche: gris, con orejas rosas, nariz y cola.
  const raton = new THREE.Group(), mg = std(0x9aa0ad, 0.9);
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), mg); cuerpo.scale.set(1, 0.8, 1.5); raton.add(cuerpo);
  for (const sx of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0xf0a7b5, 0.8)); o.position.set(sx * 0.045, 0.05, 0.07); o.scale.set(1, 1, 0.4); raton.add(o); }
  const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), std(0xe86a8c)); nariz.position.set(0, 0.0, 0.118); raton.add(nariz);
  const cola = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, -0.1), new THREE.Vector3(0.05, 0.03, -0.17), new THREE.Vector3(0, 0.02, -0.25)), 8, 0.008, 6), std(0xe86a8c)); raton.add(cola);
  piezas.raton = raton;
  for (const k of Object.keys(piezas) as TipoJuguete[]) { piezas[k].visible = false; g.add(piezas[k]); }
  let actual: TipoJuguete = juguetesDe(raza, especie)[0]!;
  piezas[actual].visible = true;
  // La mariposa de los gatos.
  const mariposa = new THREE.Group(); mariposa.visible = false;
  const alas: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(s * 0.14, 0.12, s * 0.2, 0.02); f.quadraticCurveTo(s * 0.12, -0.1, 0, 0);
    const ala = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: 0xffa94d, side: THREE.DoubleSide }));
    mariposa.add(ala); alas.push(ala);
  }
  mariposa.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 3, 6), std(0x4a2f1e)));
  let tam = 0, tamM = 0;
  return {
    g, mariposa,
    elegir(t) { piezas[actual].visible = false; actual = t; piezas[t].visible = true; },
    /** Devuelve a qué lado (ángulo en la cabeza) queda lo que mira, para que voltee hacia allá. */
    actualizar(t, modo, dt) {
      tam += ((modo === "juega" ? 1 : 0) - tam) * (1 - Math.exp(-dt * 8));
      tamM += ((modo === "caza" ? 1 : 0) - tamM) * (1 - Math.exp(-dt * 6));
      g.visible = tam > 0.02; g.scale.setScalar(Math.max(0.001, tam));
      mariposa.visible = tamM > 0.02; mariposa.scale.setScalar(Math.max(0.001, tamM));
      // El juguete rueda y rebota por delante de ella, yendo de un lado al otro.
      const x = Math.sin(t * 0.9) * 0.3, z = 0.85 + Math.cos(t * 0.6) * 0.14;
      const bota = actual === "pelota" || actual === "navidad" ? 0.2 : actual === "ovillo" ? 0.08 : 0.04;
      g.position.set(x, (actual === "hueso" || actual === "raton" ? 0.05 : R) + Math.abs(Math.sin(t * 3.2)) * bota, z);
      g.rotation.set(actual === "pelota" || actual === "ovillo" || actual === "navidad" ? t * 4 : 0, actual === "raton" || actual === "hueso" ? Math.sin(t * 0.9) * 1.2 : 0, actual === "pelota" || actual === "ovillo" ? t * 2.5 : 0);
      // La mariposa da vueltas por encima de ella; el gato brinca para atraparla.
      const mx = Math.sin(t * 1.3) * 0.45, mz = 0.35 + Math.cos(t * 1.3) * 0.3;
      mariposa.position.set(mx, 0.85 + Math.sin(t * 2.1) * 0.25, mz);
      mariposa.rotation.y = Math.cos(t * 1.3) * 0.8;
      alas.forEach((a, i) => { a.rotation.y = (i ? -1 : 1) * (0.2 + Math.abs(Math.sin(t * 16)) * 1.1); });
      return modo === "juega" ? Math.max(-0.9, Math.min(0.9, Math.atan2(x, z))) * tam : modo === "caza" ? Math.max(-0.9, Math.min(0.9, Math.atan2(mx, mz))) * tamM : 0;
    },
  };
}

/**
 * Con varias a la vez (la manada): a dónde va o dónde duerme cada una, para que no se amontonen en
 * la misma esquina.
 */
const apartadas = new Map<number, Punto>();
let siguienteId = 0;

export function crearAcompanante(raza: string, alTocar: () => void = () => {}, nombreInicial = ""): Acompanante {
  const yo = siguienteId++;
  const caja = document.createElement("div");
  caja.className = "acompanante";
  caja.setAttribute("aria-hidden", "true");
  const lienzo = document.createElement("canvas");
  // Su nombre, un momento al tocarla.
  const letrero = document.createElement("span");
  letrero.className = "acompanante-nombre";
  let nombre = nombreInicial, quitarLetrero = 0;
  caja.append(letrero, lienzo);
  document.body.append(caja);

  const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
  ren.setPixelRatio(Math.min(2.5, devicePixelRatio));
  ren.setSize(ANCHO, ALTO, false);
  lienzo.style.width = `${ANCHO}px`; lienzo.style.height = `${ALTO}px`;
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  const escena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(ren);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  escena.environmentIntensity = 0.55;
  escena.add(new THREE.HemisphereLight(0xfff4e8, 0x40404c, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4); sol.position.set(2.5, 4, 3); escena.add(sol);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 1.4); rim.position.set(-3, 2.5, -3); escena.add(rim);
  // Cámara fija sobre la mascota, que se queda en el origen: lo que camina es el recuadro.
  const camara = new THREE.OrthographicCamera(-ANCHO / 2 / PX, ANCHO / 2 / PX, (ALTO - PIE) / PX, -PIE / PX, 0.1, 50);
  camara.position.set(0, 1.4, 6); camara.lookAt(0, 0.55, 0);
  // La cámara ve un poco desde arriba: el piso (el origen) no queda en el centro de su vista. Se
  // acomoda el encuadre para que las patas queden a `PIE` px del fondo del recuadro.
  camara.updateMatrixWorld();
  const piso = new THREE.Vector3().applyMatrix4(camara.matrixWorldInverse).y;
  camara.top = piso + (ALTO - PIE) / PX; camara.bottom = piso - PIE / PX; camara.updateProjectionMatrix();
  escena.add(sombra());

  // Corazones, chispas y zetas.
  const TEX = { z: texturaTexto("z", "#ffffff"), corazon: texturaTexto("♥", "#ff4d7d"), chispa: texturaTexto("✦", "#ffd84a") };
  const particulas: { s: THREE.Sprite; vida: number; dur: number; tipo: keyof typeof TEX; vx: number }[] = [];
  const soltar = (tipo: keyof typeof TEX, pos: THREE.Vector3, n = 1): void => {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX[tipo], transparent: true, depthWrite: false }));
      s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, 0));
      escena.add(s); particulas.push({ s, vida: 0, dur: tipo === "z" ? 2.2 : 1.3, tipo, vx: (Math.random() - 0.5) * 0.25 });
    }
  };

  let rig: Rig | null = null;
  let juguete: ReturnType<typeof crearJuguete> | null = null;
  let especie: Especie = "perro";
  let razaActual = raza;
  let estado = nuevoEstado();
  let reloj = 0;
  /** Dónde están sus patas, en px de la pantalla. */
  const pos: Punto = { x: 60, y: 0 };
  let ruta: Punto[] = [];
  let modo = "duerme", hasta = 0;
  /** Lo que sigue (ver `Paso`); cuando se acaba, despierta sola y arma otra rutina. */
  let pasos: Paso[] = [];
  let visible = true;

  const pantalla = (): { w: number; h: number; abajo: number } => {
    const barra = document.querySelector<HTMLElement>(".barra");
    const h = window.innerHeight;
    // La barra es `position: fixed`: no tiene offsetParent, así que se mide su caja.
    const caja = barra?.getBoundingClientRect();
    const tope = caja && caja.height > 0 ? caja.top : h;
    return { w: window.innerWidth, h, abajo: Math.max(120, tope - 4) };
  };

  /** Algún punto de la orilla de un lado, para dar una vuelta. */
  function puntoDeOrilla(): Punto {
    const { w, h, abajo } = pantalla();
    const z = zonas(w, h, abajo);
    return { x: Math.random() < 0.5 ? z.izq : z.der, y: z.arriba + Math.random() * Math.max(0, abajo - z.arriba) };
  }

  /** Pasa al siguiente paso de la rutina. */
  function decidir(): void {
    if (!pasos.length) pasos = rutinaAlDespertar(Math.random, especie);
    const p = pasos.shift()!;
    if ("ir" in p && p.ir === "corre") {
      // Sale corriendo por las orillas, pasando por tres esquinas.
      const { w, h, abajo } = pantalla();
      let desde: Punto = { ...pos };
      ruta = [];
      for (const q of puntosDeCarrera(w, h, abajo)) { ruta.push(...camino(desde, q, w, abajo)); desde = q; }
      apartadas.delete(yo);
      modo = "corre";
    } else if ("ir" in p && p.ir === "olfatea") {
      // Camina despacio con la nariz al piso por un tramito de su orilla, hacia arriba o hacia abajo.
      const { w, h, abajo } = pantalla();
      const z = zonas(w, h, abajo);
      const dy = (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 90);
      const y = Math.max(z.arriba, Math.min(abajo, pos.y + dy));
      ruta = [{ x: pos.x, y: Math.abs(y - pos.y) < 30 ? Math.max(z.arriba, Math.min(abajo, pos.y - dy)) : y }];
      apartadas.delete(yo);
      modo = "olfatea";
    } else if ("ir" in p) {
      const { w, h, abajo } = pantalla();
      const destino = p.ir === "otraEsquina" ? esquinaLibre(pos, esquinas(w, h, abajo), otras()) : puntoDeOrilla();
      apartadas.set(yo, destino);
      ruta = camino(pos, destino, w, abajo);
      modo = "camina";
    } else {
      ruta = [];
      modo = p.pose; hasta = reloj + p.dur;
      if (p.pose === "juega" && juguete) { const t = juguetesDe(razaActual, especie); juguete.elegir(t[Math.floor(Math.random() * t.length)]!); }
    }
    ponerPose(estado, modo);
  }

  function empezar(nuevos: Paso[]): void { pasos = nuevos; decidir(); }

  /** A dónde van (o dónde están) las demás. */
  function otras(): Punto[] { return [...apartadas].filter(([k]) => k !== yo).map(([, v]) => v); }

  function poner(r: string, n?: string): void {
    if (n !== undefined) nombre = n;
    const def = RAZAS[r as keyof typeof RAZAS];
    if (!def) return;
    if (rig) { escena.remove(rig.raiz); liberar(rig.raiz); }
    juguete = null;
    // Un poco menos de capas de pelo que en la vista grande: a este tamaño se ve igual.
    AJUSTES.tope = 12;
    rig = def.hacer();
    AJUSTES.tope = undefined;
    escena.add(rig.raiz);
    juguete = crearJuguete(r, def.especie);
    especie = def.especie === "gato" ? "gato" : "perro"; razaActual = r;
    rig.raiz.add(juguete.g, juguete.mariposa);
    estado = nuevoEstado();
    if (pos.y === 0) {
      // Empieza dormida en una esquina; la primera siesta es más corta para que se le vea despertar.
      const { w, h, abajo } = pantalla();
      const todas = esquinas(w, h, abajo), ocupadas = otras();
      const libres = todas.filter((e) => !ocupadas.some((o) => Math.hypot(o.x - e.x, o.y - e.y) < 12));
      const lista = libres.length ? libres : todas;
      const e = lista[Math.floor(Math.random() * lista.length)]!;
      pos.x = e.x; pos.y = e.y; apartadas.set(yo, { ...e });
      empezar([{ pose: "duerme", dur: 25 + Math.random() * 30 }]);
    } else empezar([{ pose: "reposo", dur: 1.5 }, { pose: "duerme", dur: 60 }]);
  }

  /** Ajusta la posición si cambió la pantalla (girar el teléfono, la barra que se oculta). */
  function acomodar(): void {
    const { w, abajo } = pantalla();
    pos.x = Math.max(ORILLA, Math.min(w - ORILLA, pos.x));
    pos.y = Math.min(abajo, pos.y);
    ruta = ruta.map((p) => ({ x: Math.max(ORILLA, Math.min(w - ORILLA, p.x)), y: Math.min(abajo, p.y) }));
  }
  addEventListener("resize", acomodar);

  // El toque: se mira dónde fue, sin taparle nada a la app (el toque sigue de largo).
  const alApuntar = (ev: PointerEvent): void => {
    if (!rig || !visible) return;
    const alto = 1.0 * rig.raiz.scale.x * PX, anchoM = 0.8 * rig.raiz.scale.x * PX;
    if (Math.abs(ev.clientX - pos.x) > anchoM / 2 || ev.clientY > pos.y + 4 || ev.clientY < pos.y - alto) return;
    empezar(rutinaAlTocar(Math.random, especie));
    const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c);
    soltar("corazon", c.add(new THREE.Vector3(0, 0.3, 0)), 3);
    if (nombre) {
      letrero.textContent = nombre; letrero.classList.add("ver");
      clearTimeout(quitarLetrero);
      quitarLetrero = window.setTimeout(() => letrero.classList.remove("ver"), 5000);
    }
    alTocar();
  };
  document.addEventListener("pointerdown", alApuntar, { capture: true, passive: true });

  let antes = performance.now(), zz = 0, cuadro = 0, pedido = 0;
  function ciclo(ahora: number): void {
    // Escondida (en los juegos y los videos) no pide más cuadros: así no le quita fluidez al juego.
    if (!visible) { pedido = 0; return; }
    pedido = requestAnimationFrame(ciclo);
    const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
    if (document.hidden || !rig) return;
    reloj += dt;
    if (++cuadro % 30 === 0) acomodar();
    const raiz = rig.raiz;
    // Caminar: el recuadro avanza hacia el siguiente punto y la mascota voltea hacia allá.
    let rumbo: number | null = null;
    if (modo === "camina" || modo === "corre" || modo === "olfatea") {
      const meta = ruta[0];
      if (!meta) decidir();
      else {
        const dx = meta.x - pos.x, dy = meta.y - pos.y, d = Math.hypot(dx, dy);
        const v = PASO * (modo === "corre" ? 3.2 : modo === "olfatea" ? 0.45 : 1) * (0.75 + 0.25 * Math.abs(dx) / Math.max(d, 1e-6)) * dt;
        if (d <= v) { pos.x = meta.x; pos.y = meta.y; ruta.shift(); if (!ruta.length) decidir(); }
        else { pos.x += (dx / d) * v; pos.y += (dy / d) * v; }
        // Hacia abajo de la pantalla viene de frente (+z); hacia arriba se va de espaldas.
        if (d > 0.5) rumbo = Math.atan2(dx, dy);
      }
    } else if (reloj > hasta) decidir();
    // Quieta, mira un poco hacia el centro de la pantalla (hacia quien la ve).
    const { w } = pantalla();
    // Persiguiéndose la cola da vueltas sobre sí misma.
    if (modo === "persigue") raiz.rotation.y += dt * 5.2;
    else raiz.rotation.y = girar(raiz.rotation.y, rumbo ?? (pos.x < w / 2 ? 0.35 : -0.35) * (modo === "duerme" ? 1.4 : 1), dt);
    animar(rig, estado, dt);
    estado.mirarA = juguete?.actualizar(reloj, estado.pose === "juega" ? "juega" : estado.pose === "caza" ? "caza" : null, dt) ?? 0;
    caja.style.transform = `translate3d(${(pos.x - ANCHO / 2).toFixed(1)}px, ${(pos.y - ALTO + PIE).toFixed(1)}px, 0)`;

    zz -= dt;
    if (zz < 0) {
      zz = 1.1;
      const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c);
      if (estado.pose === "duerme") soltar("z", c.add(new THREE.Vector3(0.15, 0.28, 0)));
      if (estado.pose === "festeja") soltar("chispa", c.add(new THREE.Vector3(0, 0.35, 0)), 2);
      if (estado.pose === "juega") soltar("chispa", c.add(new THREE.Vector3(0, 0.35, 0)), 1);
    }
    for (let i = particulas.length - 1; i >= 0; i--) {
      const q = particulas[i]!; q.vida += dt; const f = q.vida / q.dur;
      if (f >= 1) { escena.remove(q.s); q.s.material.dispose(); particulas.splice(i, 1); continue; }
      q.s.position.y += dt * (q.tipo === "z" ? 0.2 : 0.45);
      q.s.position.x += dt * (q.tipo === "z" ? 0.1 : q.vx);
      q.s.scale.setScalar(q.tipo === "z" ? 0.12 + f * 0.08 : 0.15);
      q.s.material.opacity = Math.sin(f * Math.PI);
    }
    ren.render(escena, camara);
  }
  poner(raza);
  pedido = requestAnimationFrame(ciclo);

  return {
    poner,
    triste(si: boolean): void { caja.classList.toggle("triste", si); },
    festejar(): void {
      if (!rig) return;
      empezar(rutinaAlFestejar());
    },
    mostrar(si: boolean): void {
      if (si === visible) return;
      visible = si; caja.hidden = !si;
      if (si) {
        antes = performance.now(); acomodar();
        if (!pedido) pedido = requestAnimationFrame(ciclo);
      }
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      clearTimeout(quitarLetrero);
      apartadas.delete(yo);
      removeEventListener("resize", acomodar);
      document.removeEventListener("pointerdown", alApuntar, { capture: true });
      if (rig) liberar(rig.raiz);
      ren.dispose();
      caja.remove();
    },
  };
}

/** Suelta de la memoria de la tarjeta de video lo que ya no se usa. */
function liberar(o: THREE.Object3D): void {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) mat.dispose();
  });
}
