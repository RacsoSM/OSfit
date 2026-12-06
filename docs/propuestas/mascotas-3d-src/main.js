import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AJUSTES, ANIMALES, animar, nuevoEstado, ponerPose } from "./animales.js";

// ── Partículas: zetas (dormir) y corazones (caricia, festejo) ───────────────
function texturaTexto(txt, color) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"); x.font = "900 96px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.lineWidth = 10; x.strokeStyle = "rgba(30,30,60,.7)"; x.strokeText(txt, 64, 68); x.fillStyle = color; x.fillText(txt, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = { z: texturaTexto("z", "#ffffff"), corazon: texturaTexto("♥", "#ff4d7d"), chispa: texturaTexto("✦", "#ffd84a") };
function particulas(escena) {
  const lista = [];
  return {
    soltar(tipo, pos, n = 1) {
      for (let i = 0; i < n; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX[tipo], transparent: true, depthWrite: false }));
        s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.2));
        escena.add(s); lista.push({ s, vida: 0, dur: tipo === "z" ? 2.4 : 1.4, tipo, vx: (Math.random() - 0.5) * 0.3 });
      }
    },
    avanzar(dt) {
      for (let i = lista.length - 1; i >= 0; i--) {
        const q = lista[i]; q.vida += dt; const f = q.vida / q.dur;
        if (f >= 1) { escena.remove(q.s); lista.splice(i, 1); continue; }
        q.s.position.y += dt * (q.tipo === "z" ? 0.25 : 0.6);
        q.s.position.x += dt * (q.tipo === "z" ? 0.15 : q.vx);
        const tam = (q.tipo === "z" ? 0.12 + f * 0.12 : 0.16) ;
        q.s.scale.setScalar(tam); q.s.material.opacity = Math.sin(f * Math.PI);
      }
    },
  };
}

function luces(escena, ren) {
  const pm = new THREE.PMREMGenerator(ren);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.55;
  escena.add(new THREE.HemisphereLight(0xfff4e8, 0x40404c, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4); sol.position.set(2.5, 4, 3); escena.add(sol);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 1.6); rim.position.set(-3, 2.5, -3); escena.add(rim);
}
function tono(ren) { ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.1; }
function sombra() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; return m;
}

// ── Visor grande ─────────────────────────────────────────────────────────────
const visor = document.getElementById("visor");
const ren = new THREE.WebGLRenderer({ canvas: visor, antialias: true, alpha: true });
ren.setPixelRatio(Math.min(2, devicePixelRatio));
tono(ren); const escena = new THREE.Scene(); luces(escena, ren);
const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camara.position.set(2.1, 1.7, 4.1);
const control = new OrbitControls(camara, visor); control.target.set(0, 0.72, 0); control.enableDamping = true; control.enablePan = false; control.minDistance = 2.2; control.maxDistance = 6; control.update();
const piso = sombra(); escena.add(piso);
const fx = particulas(escena);
let actual = null, estado = null, nombre = "perro";
function elegir(n) {
  if (actual) escena.remove(actual.raiz);
  nombre = n; AJUSTES.capas = 16; actual = ANIMALES[n](); estado = nuevoEstado(); escena.add(actual.raiz);
  document.querySelectorAll("[data-animal]").forEach((b) => b.classList.toggle("activo", b.dataset.animal === n));
  document.querySelector('[data-pose="grune"]').hidden = n !== "tigre";
  pose(n === "tigre" ? "reposo" : "reposo");
}
function pose(p) {
  ponerPose(estado, p);
  document.querySelectorAll("[data-pose]").forEach((b) => b.classList.toggle("activo", b.dataset.pose === p));
}
document.querySelectorAll("[data-animal]").forEach((b) => (b.onclick = () => elegir(b.dataset.animal)));
document.querySelectorAll("[data-pose]").forEach((b) => (b.onclick = () => pose(b.dataset.pose)));
document.getElementById("girar").onchange = (ev) => { control.autoRotate = ev.target.checked; };
control.autoRotateSpeed = 1.2;

function tamano() {
  const w = visor.clientWidth, h = visor.clientHeight;
  ren.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
}
addEventListener("resize", tamano); tamano();

// ── El acompañante: camina por la orilla de abajo del teléfono ──────────────
const tira = document.getElementById("tira");
const ren2 = new THREE.WebGLRenderer({ canvas: tira, antialias: true, alpha: true });
ren2.setPixelRatio(Math.min(2, devicePixelRatio));
tono(ren2); const esc2 = new THREE.Scene(); luces(esc2, ren2);
// Cámara ortográfica de 3/4: la tira mide 6 de ancho.
const cam2 = new THREE.OrthographicCamera(-3, 3, 1.5, -0.2, 0.1, 50);
cam2.position.set(0, 1.5, 6); cam2.lookAt(0, 0.72, 0);
const fx2 = particulas(esc2);
let comp = null, est2 = null, sombra2 = sombra(); esc2.add(sombra2);
const plan = { modo: "reposo", hasta: 0, x: 2.2, destino: 2.2 };
function compa(n) {
  if (comp) esc2.remove(comp.raiz);
  AJUSTES.capas = 8; comp = ANIMALES[n](); comp.raiz.scale.setScalar(1); est2 = nuevoEstado(); esc2.add(comp.raiz);
  comp.raiz.position.x = plan.x;
}
function tamano2() { const w = tira.clientWidth, h = tira.clientHeight; ren2.setSize(w, h, false); const a = w / h; cam2.left = -1.66 * a / 2; cam2.right = -cam2.left; cam2.top = 0.86; cam2.bottom = -0.8; cam2.updateProjectionMatrix(); }
addEventListener("resize", tamano2); tamano2();
document.getElementById("anotar").onclick = () => {
  const sig = document.querySelector(".tel .serie:not(.ok)");
  if (sig) { sig.classList.add("ok"); sig.textContent = "12"; }
  plan.modo = "festeja"; plan.hasta = reloj + 2.2; ponerPose(est2, "festeja");
  fx2.soltar("chispa", comp.raiz.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 4);
};
tira.onclick = () => { plan.modo = "caricia"; plan.hasta = reloj + 2.5; ponerPose(est2, "caricia"); fx2.soltar("corazon", comp.raiz.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 3); };
document.querySelectorAll("[data-compa]").forEach((b) => (b.onclick = () => { compa(b.dataset.compa); document.querySelectorAll("[data-compa]").forEach((x) => x.classList.toggle("activo", x === b)); }));
function decidir() {
  const lim = cam2.right - 0.6;
  const r = Math.random();
  if (r < 0.45) { plan.modo = "camina"; plan.destino = (Math.random() * 2 - 1) * lim; }
  else if (r < 0.7) { plan.modo = "reposo"; plan.hasta = reloj + 3 + Math.random() * 3; }
  else { plan.modo = "duerme"; plan.hasta = reloj + 7 + Math.random() * 5; }
  ponerPose(est2, plan.modo);
}

// ── Ciclo ────────────────────────────────────────────────────────────────────
let antes = performance.now(), reloj = 0, zz = 0, cz = 0;
function ciclo(ahora) {
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; reloj += dt;
  animar(actual, estado, dt); control.update(); fx.avanzar(dt);
  piso.scale.setScalar(1 - actual.raiz.position.y * 0.8);
  zz -= dt;
  if (zz < 0) {
    zz = 0.9;
    const cab = new THREE.Vector3(); actual.cabeza.getWorldPosition(cab);
    if (estado.pose === "duerme") fx.soltar("z", cab.clone().add(new THREE.Vector3(0.25, 0.35, 0)));
    if (estado.pose === "caricia") fx.soltar("corazon", cab.clone().add(new THREE.Vector3(0, 0.5, 0)), 1);
    if (estado.pose === "festeja") fx.soltar("chispa", cab.clone().add(new THREE.Vector3(0, 0.5, 0)), 2);
  }
  ren.render(escena, camara);

  // Acompañante.
  if (comp) {
    if (plan.modo === "camina") {
      const d = plan.destino - comp.raiz.position.x;
      const v = 0.6 * dt;
      comp.raiz.rotation.y = acercarAng(comp.raiz.rotation.y, Math.sign(d) * Math.PI / 2 * 0.75, dt);
      if (Math.abs(d) < v) { comp.raiz.position.x = plan.destino; decidir(); }
      else comp.raiz.position.x += Math.sign(d) * v;
    } else {
      comp.raiz.rotation.y = acercarAng(comp.raiz.rotation.y, plan.modo === "duerme" ? 0.3 : 0, dt);
      if (reloj > plan.hasta) decidir();
    }
    animar(comp, est2, dt); fx2.avanzar(dt);
    sombra2.position.x = comp.raiz.position.x; sombra2.scale.setScalar(1 - comp.raiz.position.y * 0.8);
    cz -= dt;
    if (cz < 0) { cz = 1.0; if (est2.pose === "duerme") { const c = new THREE.Vector3(); comp.cabeza.getWorldPosition(c); fx2.soltar("z", c.add(new THREE.Vector3(0.2, 0.35, 0))); } }
    ren2.render(esc2, cam2);
  }
  requestAnimationFrame(ciclo);
}
function acercarAng(a, b, dt) { return a + (b - a) * (1 - Math.exp(-dt * 6)); }
elegir("perro"); compa("perro"); decidir();
requestAnimationFrame(ciclo);
window.__listo = true;
window.__poner = (n, p) => { elegir(n); pose(p); };
window.__girar = (a) => { actual.raiz.rotation.y = a; };
