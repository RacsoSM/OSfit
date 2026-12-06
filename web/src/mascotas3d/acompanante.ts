import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AJUSTES, animar, nuevoEstado, ponerPose } from "./animales";
import { RAZAS } from "./razas";

/**
 * La mascota que acompaña mientras se usa la app (entrenador, 2026-12-06): una tira transparente
 * encima de la barra de abajo donde la mascota de peluche camina de un lado a otro, se sienta, se
 * echa a dormir y, si se le toca, se pone contenta (corazones). No estorba: la tira no recibe
 * toques, solo el cuadrito invisible que va sobre la mascota.
 *
 * Aquí está todo lo de three.js; se carga aparte (solo quien tiene mascota lo descarga).
 */

/** Alto de la tira en px y lo que mide en unidades del mundo (la mascota mide ~1). */
const ALTO_PX = 118;
const ALTO_MUNDO = 1.6;
const PISO_MUNDO = -0.18;
/** Cuadros por segundo: con 30 se ve fluido y gasta la mitad de batería. */
const CUADRO = 1 / 30;

type Rig = ReturnType<(typeof RAZAS)[keyof typeof RAZAS]["hacer"]>;

export interface Acompanante {
  /** Cambia de raza (o la misma, si se vuelve a poner). */
  poner: (raza: string) => void;
  /** Se pone a festejar un momento (por ejemplo al terminar una serie). */
  festejar: () => void;
  /** Muestra u oculta la tira (en los juegos va oculta). */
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
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; return m;
}

export function crearAcompanante(raza: string, alTocar: () => void = () => {}): Acompanante {
  const tira = document.createElement("div");
  tira.className = "acompanante";
  tira.setAttribute("aria-hidden", "true");
  const lienzo = document.createElement("canvas");
  const toque = document.createElement("button");
  toque.type = "button"; toque.className = "acompanante-toque"; toque.tabIndex = -1;
  tira.append(lienzo, toque);
  document.body.append(tira);

  const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
  ren.setPixelRatio(Math.min(1.75, devicePixelRatio));
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  const escena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(ren);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  escena.environmentIntensity = 0.55;
  escena.add(new THREE.HemisphereLight(0xfff4e8, 0x40404c, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4); sol.position.set(2.5, 4, 3); escena.add(sol);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 1.4); rim.position.set(-3, 2.5, -3); escena.add(rim);
  const camara = new THREE.OrthographicCamera(-1, 1, ALTO_MUNDO + PISO_MUNDO, PISO_MUNDO, 0.1, 50);
  camara.position.set(0, 1.1, 6); camara.lookAt(0, 0.5, 0);
  const piso = sombra(); escena.add(piso);

  // Corazones y zetas.
  const TEX = { z: texturaTexto("z", "#ffffff"), corazon: texturaTexto("♥", "#ff4d7d"), chispa: texturaTexto("✦", "#ffd84a") };
  const particulas: { s: THREE.Sprite; vida: number; dur: number; tipo: keyof typeof TEX; vx: number }[] = [];
  const soltar = (tipo: keyof typeof TEX, pos: THREE.Vector3, n = 1): void => {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX[tipo], transparent: true, depthWrite: false }));
      s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, 0));
      escena.add(s); particulas.push({ s, vida: 0, dur: tipo === "z" ? 2.4 : 1.4, tipo, vx: (Math.random() - 0.5) * 0.3 });
    }
  };

  let rig: Rig | null = null;
  let estado = nuevoEstado();
  let ancho = 1;
  const plan = { modo: "reposo", hasta: 0, destino: 0 };
  let reloj = 0;

  function poner(r: string): void {
    const def = RAZAS[r as keyof typeof RAZAS];
    if (!def) return;
    if (rig) { escena.remove(rig.raiz); liberar(rig.raiz); }
    // Menos capas de pelo que en la vista grande: se ve igual de chiquito y cuesta la mitad.
    AJUSTES.tope = 9;
    rig = def.hacer();
    AJUSTES.tope = undefined;
    const x = (Math.random() * 2 - 1) * (ancho - 0.6);
    rig.raiz.position.x = x;
    escena.add(rig.raiz);
    estado = nuevoEstado();
    decidir();
  }

  function decidir(): void {
    const lim = Math.max(0.2, ancho - 0.6), r = Math.random();
    if (r < 0.45) { plan.modo = "camina"; plan.destino = (Math.random() * 2 - 1) * lim; }
    else if (r < 0.72) { plan.modo = "reposo"; plan.hasta = reloj + 3 + Math.random() * 4; }
    else { plan.modo = "duerme"; plan.hasta = reloj + 8 + Math.random() * 8; }
    ponerPose(estado, plan.modo);
  }

  function tamano(): void {
    const w = window.innerWidth;
    ren.setSize(w, ALTO_PX, false);
    lienzo.style.width = `${w}px`; lienzo.style.height = `${ALTO_PX}px`;
    ancho = (w / ALTO_PX) * ALTO_MUNDO / 2;
    camara.left = -ancho; camara.right = ancho; camara.updateProjectionMatrix();
  }
  /** La tira va justo encima de la barra de abajo (o del fondo, si no hay barra). */
  function acomodar(): void {
    const barra = document.querySelector<HTMLElement>(".barra");
    const arriba = barra ? barra.getBoundingClientRect().top : window.innerHeight;
    tira.style.bottom = `${Math.max(0, window.innerHeight - arriba - 6)}px`;
  }
  addEventListener("resize", tamano); tamano(); acomodar();

  toque.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (!rig) return;
    plan.modo = "caricia"; plan.hasta = reloj + 2.6; ponerPose(estado, "caricia");
    const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c);
    soltar("corazon", c.add(new THREE.Vector3(0, 0.35, 0)), 3);
    alTocar();
  });

  const acercarAng = (a: number, b: number, dt: number): number => a + (b - a) * (1 - Math.exp(-dt * 6));
  let antes = performance.now(), acumulado = 0, zz = 0, visible = true, cuadro = 0;
  let pedido = 0;
  function ciclo(ahora: number): void {
    pedido = requestAnimationFrame(ciclo);
    acumulado += Math.min(0.1, (ahora - antes) / 1000); antes = ahora;
    if (acumulado < CUADRO || !visible || document.hidden || !rig) return;
    const dt = Math.min(0.05, acumulado); acumulado = 0; reloj += dt;
    if (++cuadro % 15 === 0) acomodar();
    const raiz = rig.raiz;
    if (plan.modo === "camina") {
      const d = plan.destino - raiz.position.x, v = 0.45 * dt;
      raiz.rotation.y = acercarAng(raiz.rotation.y, Math.sign(d) * Math.PI / 2 * 0.78, dt);
      if (Math.abs(d) < v) { raiz.position.x = plan.destino; decidir(); }
      else raiz.position.x += Math.sign(d) * v;
    } else {
      raiz.rotation.y = acercarAng(raiz.rotation.y, plan.modo === "duerme" ? 0.35 : 0.15, dt);
      if (reloj > plan.hasta) decidir();
    }
    animar(rig, estado, dt);
    piso.position.x = raiz.position.x; piso.scale.setScalar((rig.raiz.scale.x) * (1 - raiz.position.y * 0.8));
    zz -= dt;
    if (zz < 0) {
      zz = 1.1;
      const c = new THREE.Vector3(); rig.cabeza.getWorldPosition(c);
      if (estado.pose === "duerme") soltar("z", c.add(new THREE.Vector3(0.18, 0.3, 0)));
      if (estado.pose === "festeja") soltar("chispa", c.add(new THREE.Vector3(0, 0.4, 0)), 2);
    }
    for (let i = particulas.length - 1; i >= 0; i--) {
      const q = particulas[i]!; q.vida += dt; const f = q.vida / q.dur;
      if (f >= 1) { escena.remove(q.s); q.s.material.dispose(); particulas.splice(i, 1); continue; }
      q.s.position.y += dt * (q.tipo === "z" ? 0.22 : 0.5);
      q.s.position.x += dt * (q.tipo === "z" ? 0.12 : q.vx);
      q.s.scale.setScalar(q.tipo === "z" ? 0.12 + f * 0.1 : 0.15);
      q.s.material.opacity = Math.sin(f * Math.PI);
    }
    // El cuadrito que recibe el toque sigue a la mascota.
    const px = ((raiz.position.x + ancho) / (2 * ancho)) * window.innerWidth;
    const alto = 0.95 * raiz.scale.x * (ALTO_PX / ALTO_MUNDO);
    toque.style.transform = `translate(${px - alto * 0.45}px, ${ALTO_PX - alto - (-PISO_MUNDO) * (ALTO_PX / ALTO_MUNDO)}px)`;
    toque.style.width = toque.style.height = `${alto * 0.9}px`;
    ren.render(escena, camara);
  }
  pedido = requestAnimationFrame(ciclo);
  poner(raza);

  return {
    poner,
    festejar(): void {
      if (!rig) return;
      plan.modo = "festeja"; plan.hasta = reloj + 2.2; ponerPose(estado, "festeja");
    },
    mostrar(si: boolean): void { visible = si; tira.hidden = !si; if (si) acomodar(); },
    destruir(): void {
      cancelAnimationFrame(pedido);
      removeEventListener("resize", tamano);
      if (rig) liberar(rig.raiz);
      ren.dispose();
      tira.remove();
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
