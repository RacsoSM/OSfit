import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AJUSTES, animar, nuevoEstado, ponerPose } from "./animales";
import { crearGatoGlb, type GatoGlb } from "./gatoGlb";
import { MODELOS } from "./gatoModelos";
import { juguetesDe, spriteDe, type TipoObjetivo } from "./juguetes";
import { RAZAS } from "./razas";
import { ORILLA, camino, longitudRuta, puntoEnRuta, rutaDePersecucion, esquinaLibre, esquinaCercana, esquinas, puntosDeCarrera, type Especie, rutinaAlDespertar, rutinaAlFestejar, rutinaAlTocar, zonas, type Paso, type Punto } from "./recorrido";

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
  // La zona de agarre (entrenador, 2026-12-15): un cuadro grande y transparente sobre ella, que sí
  // recibe el toque y no deja que el teléfono desplace la pantalla ni abra su menú de pulsación larga.
  const agarre = document.createElement("div");
  agarre.className = "acompanante-agarre";
  caja.append(letrero, lienzo, agarre);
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

  let rig: Rig | GatoGlb | null = null;
  const luces = { tono: ren.toneMapping, entorno: 0.55, sol: 2.4, rim: 1.4 };
  /**
   * Una persecución por la pantalla (entrenador, 2026-12-14): el juguete, el ratón o la mariposa recorren
   * las orillas de la pantalla y la mascota los persigue (`vuela`: solo cruza volando mientras ella los mira).
   */
  interface Persecucion {
    el: HTMLImageElement; kind: TipoObjetivo; inicio: Punto; ruta: Punto[]; largo: number; vt: number;
    /** Lo recorrido por el objetivo y por la mascota, en px a lo largo de la ruta. */
    s: number; sp: number; gap0: number; gapFin: number; atrapable: boolean; fase: "persigue" | "atrapa"; tFase: number;
    vuela: boolean; t0: number; dur: number; x0: number; x1: number; ultimoRumbo: number; dirX: number;
  }
  let per: Persecucion | null = null;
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

  const VELOCIDAD_OBJETIVO: Record<TipoObjetivo, number> = { pelota: 78, navidad: 78, ovillo: 70, hueso: 62, raton: 95, mariposa: 62 };

  function crearObjetivo(kind: TipoObjetivo): HTMLImageElement {
    const el = document.createElement("img");
    el.className = "acompanante-objetivo"; el.alt = ""; el.src = spriteDe(kind);
    el.setAttribute("aria-hidden", "true");
    document.body.append(el);
    return el;
  }

  function quitarObjetivo(): void { if (per) { per.el.remove(); per = null; } }

  /** Juega con un juguete o ratón, o caza una mariposa: el objetivo sale corriendo por las orillas y ella lo persigue. */
  function iniciarPersecucion(tipo: "juega" | "caza", dur: number): void {
    const kind: TipoObjetivo = tipo === "caza" ? "mariposa" : (() => { const t = juguetesDe(razaActual, especie); return t[Math.floor(Math.random() * t.length)]!; })();
    const { w, h, abajo } = pantalla();
    const vt = VELOCIDAD_OBJETIVO[kind], gap0 = 80, atrapable = kind === "mariposa" || kind === "raton";
    const inicio = { ...pos };
    const ruta = rutaDePersecucion(inicio, w, h, abajo, vt * dur * 0.9 + gap0);
    per = { el: crearObjetivo(kind), kind, inicio, ruta, largo: longitudRuta(inicio, ruta), vt, s: gap0, sp: 0, gap0, gapFin: atrapable ? 8 : 34, atrapable, fase: "persigue", tFase: 0, vuela: false, t0: reloj, dur, x0: 0, x1: 0, ultimoRumbo: 0, dirX: 1 };
    apartadas.delete(yo);
    modo = "persecucion"; ponerPose(estado, "corre");
    colocarObjetivo(per);
  }

  /** Sentada mirando: una mariposa cruza volando por la pantalla y ella la sigue con la mirada. */
  function iniciarObserva(dur: number): void {
    const { w } = pantalla();
    const ida = Math.random() < 0.5;
    per = { el: crearObjetivo("mariposa"), kind: "mariposa", inicio: { ...pos }, ruta: [], largo: 0, vt: 0, s: 0, sp: 0, gap0: 0, gapFin: 0, atrapable: false, fase: "persigue", tFase: 0, vuela: true, t0: reloj, dur, x0: ida ? -30 : w + 30, x1: ida ? w + 30 : -30, ultimoRumbo: 0, dirX: ida ? 1 : -1 };
    colocarObjetivo(per);
  }

  /** Pone la imagen del objetivo donde le toca (y con su movimiento propio: botar, rodar, aletear). */
  function colocarObjetivo(o: Persecucion): void {
    let x: number, y: number, rumbo = o.ultimoRumbo;
    if (o.vuela) {
      const u = Math.max(0, Math.min(1, (reloj - o.t0) / o.dur));
      x = o.x0 + (o.x1 - o.x0) * u; y = pos.y;
    } else {
      const t = puntoEnRuta(o.inicio, o.ruta, o.s);
      x = t.p.x; y = t.p.y; rumbo = t.rumbo;
      if (Math.abs(Math.sin(rumbo)) > 0.3) o.dirX = Math.sin(rumbo) < 0 ? -1 : 1;
    }
    o.ultimoRumbo = rumbo;
    let lift = 0, rot = 0, sx = 1;
    switch (o.kind) {
      case "pelota": case "navidad": lift = Math.abs(Math.sin(o.s * 0.09)) * 16; rot = o.s * 0.9; break;
      case "ovillo": lift = Math.abs(Math.sin(o.s * 0.12)) * 6; rot = o.s * 0.9; break;
      case "hueso": lift = Math.abs(Math.sin(o.s * 0.1)) * 8; rot = Math.sin(o.s * 0.08) * 15; sx = o.dirX; break;
      case "raton": lift = Math.abs(Math.sin(reloj * 14)) * 3; sx = o.dirX; break;
      case "mariposa": lift = 52 + 22 * Math.sin(reloj * 2.3); x += 16 * Math.sin(reloj * 3.1); sx = 0.35 + 0.65 * Math.abs(Math.sin(reloj * 18)); break;
    }
    o.el.style.transform = `translate3d(${(x - 22).toFixed(1)}px, ${(y - 44 - lift).toFixed(1)}px, 0) rotate(${rot.toFixed(0)}deg) scale(${sx.toFixed(2)}, 1)`;
  }

  /** Pasa al siguiente paso de la rutina. */
  function decidir(): void {
    quitarObjetivo();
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
    } else if (p.pose === "juega" || p.pose === "caza") {
      ruta = [];
      iniciarPersecucion(p.pose, p.dur);
      return;
    } else {
      ruta = [];
      modo = p.pose; hasta = reloj + p.dur;
      if (p.pose === "sienta") iniciarObserva(p.dur);
    }
    ponerPose(estado, modo);
  }

  function empezar(nuevos: Paso[]): void { pasos = nuevos; decidir(); }

  /** A dónde van (o dónde están) las demás. */
  function otras(): Punto[] { return [...apartadas].filter(([k]) => k !== yo).map(([, v]) => v); }

  /** El modelo de Blender trae el color pintado: con las luces del peluche se ve deslavado. */
  function iluminar(modelo: boolean): void {
    ren.toneMapping = modelo ? THREE.NoToneMapping : luces.tono;
    escena.environmentIntensity = modelo ? 0.42 : luces.entorno;
    sol.intensity = modelo ? 1.0 : luces.sol;
    rim.intensity = modelo ? 0.7 : luces.rim;
  }

  /** Pone el modelo de Blender de su raza; mientras baja (o si falla) se ve el peluche. */
  function ponerModelo(): void {
    const raza = razaActual, archivos = MODELOS[raza];
    if (!archivos) return;
    crearGatoGlb(archivos).then((gato) => {
      // Mientras bajaba pudieron quitarla o cambiarla.
      if (raza !== razaActual || !caja.isConnected) { liberar(gato.raiz); return; }
      if (rig) { escena.remove(rig.raiz); liberar(rig.raiz); }
      rig = gato;
      escena.add(rig.raiz);
      iluminar(true);
    }, (e) => console.warn("No se pudo cargar el gato nuevo", e));
  }

  function poner(r: string, n?: string): void {
    if (n !== undefined) nombre = n;
    const def = RAZAS[r as keyof typeof RAZAS];
    if (!def) return;
    // Ya está puesta: no se vuelve a armar (solo cambia el nombre).
    if (rig && r === razaActual) return;
    iluminar(false);
    if (rig) { escena.remove(rig.raiz); liberar(rig.raiz); }
    // Un poco menos de capas de pelo que en la vista grande: a este tamaño se ve igual.
    AJUSTES.tope = 12;
    rig = def.hacer();
    AJUSTES.tope = undefined;
    escena.add(rig.raiz);
    especie = def.especie === "gato" ? "gato" : "perro"; razaActual = r;
    estado = nuevoEstado();
    ponerModelo();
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
    if (!agarrada) {
      pos.x = Math.max(ORILLA, Math.min(w - ORILLA, pos.x));
      pos.y = Math.min(abajo, pos.y);
    }
    ruta = ruta.map((p) => ({ x: Math.max(ORILLA, Math.min(w - ORILLA, p.x)), y: Math.min(abajo, p.y) }));
  }
  addEventListener("resize", acomodar);

  // El toque y la carga. Un toque corto la despierta (se decide al soltar); si se deja presionado
  // sobre ella (entrenador, 2026-12-15) la agarra: se mueve con el dedo a cualquier punto de la
  // pantalla y al soltarla corre a una esquina a seguir con sus animaciones. Los toques siguen de
  // largo a la app mientras no la agarre.
  const PRESION_MS = 450, PRESION_MOVIENDO_MS = 220, HOLGURA = 24;
  let toque: { id: number; x: number; y: number; t: number; limite: number } | null = null;
  let agarrada: { id: number; dx: number; dy: number } | null = null;
  let relojPresion = 0, ultimoAgarre = 0;

  /**
   * Dónde se la agarra (entrenador, 2026-12-15: "si la atrapó a media animación no lo detecta"): casi
   * todo su recuadro, no solo el cuerpo quieto, porque saltando, rodando o corriendo se sale de ahí.
   */
  const encima = (ev: PointerEvent): boolean => {
    return !!rig && ev.target === agarre;
  };

  function agarrar(): void {
    if (!toque || !rig || !visible) return;
    const { id, x, y } = toque;
    quitarObjetivo();
    apartadas.delete(yo);
    ruta = []; pasos = [];
    // Se pega al dedo (con las patas un poco abajo) aunque ya se haya alejado corriendo.
    agarrada = { id, dx: 0, dy: 28 };
    const { w, h } = pantalla();
    pos.x = Math.max(20, Math.min(w - 20, x)); pos.y = Math.max(40, Math.min(h, y + 28));
    modo = "carga"; hasta = Infinity; ponerPose(estado, "festeja");
    ultimoAgarre = performance.now();
    navigator.vibrate?.(25);
    const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c);
    soltar("corazon", c.add(new THREE.Vector3(0, 0.3, 0)), 2);
  }

  /** La suelta: corre a la esquina libre más cercana y sigue con su rutina de siempre. */
  function soltarCarga(): void {
    agarrada = null; toque = null;
    const { w, h, abajo } = pantalla();
    const destino = esquinaCercana(pos, esquinas(w, h, abajo), otras());
    apartadas.set(yo, destino);
    ruta = [destino];
    pasos = [{ pose: "reposo", dur: 1.5 }, ...rutinaAlDespertar(Math.random, especie)];
    modo = "corre"; ponerPose(estado, "corre");
  }

  const alApuntar = (ev: PointerEvent): void => {
    if (!rig || !visible) return;
    if (ev.target === agarre) { try { agarre.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
    // Si se perdió el aviso de soltar (el teléfono a veces no lo manda), un toque nuevo la suelta.
    if (agarrada) soltarCarga();
    clearTimeout(relojPresion); toque = null;
    if (!encima(ev)) return;
    // Si va caminando o corriendo se agarra más pronto: se aleja del dedo mientras se espera.
    const limite = modo === "camina" || modo === "corre" || modo === "olfatea" || modo === "persecucion" ? PRESION_MOVIENDO_MS : PRESION_MS;
    toque = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), limite };
    clearTimeout(relojPresion);
    relojPresion = window.setTimeout(agarrar, limite);
  };
  const alMover = (ev: PointerEvent): void => {
    if (agarrada && ev.pointerId === agarrada.id) {
      const { w, h } = pantalla();
      pos.x = Math.max(20, Math.min(w - 20, ev.clientX + agarrada.dx));
      pos.y = Math.max(40, Math.min(h, ev.clientY + agarrada.dy));
      return;
    }
    // Si el dedo se mueve antes de tiempo es que va a desplazar la pantalla, no a agarrarla.
    // Con ella corriendo, seguirla con el dedo no cuenta como desplazar.
    if (toque && ev.pointerId === toque.id && Math.hypot(ev.clientX - toque.x, ev.clientY - toque.y) > HOLGURA && ev.target !== agarre && !agarre.hasPointerCapture(ev.pointerId)) {
      clearTimeout(relojPresion); toque = null;
    } else if (toque && ev.pointerId === toque.id) { toque.x = ev.clientX; toque.y = ev.clientY; }
  };
  const alSoltar = (ev: PointerEvent): void => {
    if (agarrada && ev.pointerId === agarrada.id) { soltarCarga(); return; }
    if (!toque || ev.pointerId !== toque.id) return;
    clearTimeout(relojPresion);
    const corto = ev.type === "pointerup" && performance.now() - toque.t < toque.limite;
    toque = null;
    if (!corto || !rig) return;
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
  // Agarrada, el dedo no debe desplazar la pantalla ni abrir el menú de pulsación larga.
  const noDesplazar = (ev: TouchEvent): void => { if (agarrada && ev.cancelable) ev.preventDefault(); };
  const noMenu = (ev: Event): void => { if (agarrada || toque) ev.preventDefault(); };
  // Al soltar tras agarrarla, el "clic" no debe llegar a lo que haya debajo.
  const noClic = (ev: Event): void => { if (agarrada || performance.now() - ultimoAgarre < 400) { ev.stopPropagation(); ev.preventDefault(); } };
  document.addEventListener("pointerdown", alApuntar, { capture: true, passive: true });
  document.addEventListener("pointermove", alMover, { capture: true, passive: true });
  document.addEventListener("pointerup", alSoltar, { capture: true, passive: true });
  document.addEventListener("pointercancel", alSoltar, { capture: true, passive: true });
  document.addEventListener("touchmove", noDesplazar, { capture: true, passive: false });
  document.addEventListener("contextmenu", noMenu, { capture: true });
  document.addEventListener("click", noClic, { capture: true });
  const alPerderFoco = (): void => { if (agarrada) soltarCarga(); clearTimeout(relojPresion); toque = null; };
  document.addEventListener("visibilitychange", alPerderFoco);
  addEventListener("blur", alPerderFoco);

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
    } else if (modo === "persecucion" && per) {
      const o = per;
      if (o.fase === "persigue") {
        // El ratón sale a tirones; lo demás, a paso parejo. Ella lo sigue con un poco de retraso que se va cerrando.
        o.s += o.vt * (o.kind === "raton" ? 0.5 + 0.9 * Math.abs(Math.sin(reloj * 1.7)) : 1) * dt;
        const gap = o.gap0 + (o.gapFin - o.gap0) * Math.min(1, o.s / o.largo);
        o.sp += (o.s - gap - o.sp) * (1 - Math.exp(-dt * 2.5));
        if (o.s >= o.largo) {
          o.fase = "atrapa"; o.tFase = reloj;
          ponerPose(estado, o.atrapable ? "caza" : "juega");
          if (o.atrapable && rig) { const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c); soltar("corazon", c.add(new THREE.Vector3(0, 0.3, 0)), 3); }
        }
      } else {
        // El modelo de Blender se queda un paso atrás de su juguete, para darle manotazos.
        const atras = "avanzar" in rig && !o.atrapable ? 34 : 4;
        o.sp += (o.s - atras - o.sp) * (1 - Math.exp(-dt * 5));
        // Lo atrapado se desvanece; el juguete se queda ahí un momento con ella.
        if (o.atrapable) o.el.style.opacity = String(Math.max(0, 1 - (reloj - o.tFase - 0.6) / 0.6));
        if (reloj - o.tFase > 2.6) decidir();
      }
      if (per === o) {
        const t = puntoEnRuta(o.inicio, o.ruta, o.sp);
        pos.x = t.p.x; pos.y = t.p.y;
        if (o.fase === "persigue" || reloj - o.tFase < 0.5) rumbo = t.rumbo;
        // Y voltea a ver su juguete, un poco de frente.
        if (o.fase === "atrapa" && !o.atrapable && "avanzar" in rig) rumbo = Math.atan2(puntoEnRuta(o.inicio, o.ruta, o.s).p.x - pos.x, 14);
        colocarObjetivo(o);
      }
    } else {
      if (modo === "sienta" && per?.vuela) {
        colocarObjetivo(per);
        const u = (reloj - per.t0) / per.dur, x = per.x0 + (per.x1 - per.x0) * Math.max(0, Math.min(1, u));
        rumbo = Math.atan2(x - pos.x, 90);
      }
      if (reloj > hasta) decidir();
    }
    // Quieta, mira un poco hacia el centro de la pantalla (hacia quien la ve).
    const { w } = pantalla();
    // Persiguiéndose la cola da vueltas sobre sí misma.
    // El modelo de Blender da sus propias vueltas.
    if (modo === "persigue" && !("avanzar" in rig)) raiz.rotation.y += dt * 5.2;
    else raiz.rotation.y = girar(raiz.rotation.y, rumbo ?? (pos.x < w / 2 ? 0.35 : -0.35) * (modo === "duerme" ? 1.4 : 1), dt);
    if ("avanzar" in rig) rig.avanzar(estado.pose ?? "reposo", dt);
    else animar(rig, estado, dt);
    caja.style.transform = `translate3d(${(pos.x - ANCHO / 2).toFixed(1)}px, ${(pos.y - ALTO + PIE).toFixed(1)}px, 0)`;

    zz -= dt;
    if (zz < 0) {
      zz = 1.1;
      const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c);
      if (estado.pose === "duerme") soltar("z", c.add(new THREE.Vector3(0.15, 0.28, 0)));
      if (estado.pose === "festeja") soltar("chispa", c.add(new THREE.Vector3(0, 0.35, 0)), 2);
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
      if (!si && agarrada) soltarCarga();
      if (per) per.el.hidden = !si;
      if (si) {
        antes = performance.now(); acomodar();
        if (!pedido) pedido = requestAnimationFrame(ciclo);
      }
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      quitarObjetivo();
      clearTimeout(quitarLetrero);
      apartadas.delete(yo);
      removeEventListener("resize", acomodar);
      clearTimeout(relojPresion);
      document.removeEventListener("visibilitychange", alPerderFoco);
      removeEventListener("blur", alPerderFoco);
      for (const [t, f] of [["pointerdown", alApuntar], ["pointermove", alMover], ["pointerup", alSoltar], ["pointercancel", alSoltar], ["touchmove", noDesplazar], ["contextmenu", noMenu], ["click", noClic]] as const) {
        document.removeEventListener(t, f as EventListener, { capture: true });
      }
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
