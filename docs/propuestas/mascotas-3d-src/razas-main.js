import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { animar, nuevoEstado, ponerPose } from "./animales.js";
import { RAZAS } from "./razas.js";

const visor = document.getElementById("visor");
const ren = new THREE.WebGLRenderer({ canvas: visor, antialias: true, alpha: true });
ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 0.95;
const escena = new THREE.Scene();
escena.environment = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), 0.04).texture; escena.environmentIntensity = 0.55;
escena.add(new THREE.HemisphereLight(0xfff4e8, 0x40404c, 0.9));
const sol = new THREE.DirectionalLight(0xfff1dc, 2.4); sol.position.set(2.5, 4, 3); escena.add(sol);
const rim = new THREE.DirectionalLight(0xbfd4ff, 1.6); rim.position.set(-3, 2.5, -3); escena.add(rim);
const c = document.createElement("canvas"); c.width = c.height = 128;
{ const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
const piso = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
piso.rotation.x = -Math.PI / 2; piso.position.y = 0.002; escena.add(piso);
const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
const control = new OrbitControls(camara, visor); control.enableDamping = true; control.enablePan = false; control.minDistance = 1.4; control.maxDistance = 12;
// Lo que está en escena: una raza sola o todas en fila.
let figuras = [], raza = "pug", cerca = false, poseActual = "reposo";
const ORDEN = ["pug", "golden", "doberman", "naranja", "siames", "negro"];
function limpiar() { figuras.forEach((f) => escena.remove(f.rig.raiz)); figuras = []; }
function elegir(k) {
  cerca = false; document.getElementById("cerca").classList.remove("activo");
  limpiar(); raza = k;
  if (k === "todos") {
    let x = 0;
    const lista = ORDEN.map((n) => ({ rig: RAZAS[n].hacer(), est: nuevoEstado() }));
    const anchos = [0.9, 1.0, 1.15, 0.85, 0.85, 0.85];
    const total = anchos.reduce((a, b) => a + b, 0);
    x = -total / 2;
    lista.forEach((f, i) => { x += anchos[i] / 2; f.rig.raiz.position.x = x; f.rig.raiz.rotation.y = 0.5; x += anchos[i] / 2; escena.add(f.rig.raiz); });
    figuras = lista;
    camara.position.set(0.6, 1.6, 6.4); control.target.set(0, 0.5, 0);
    piso.scale.set(4, 1, 1);
    document.getElementById("nota").textContent = "Las seis juntas, para comparar tamaños: el doberman alto y largo, el pug chiquito; los gatos se distinguen por el color.";
  } else {
    const f = { rig: RAZAS[k].hacer(), est: nuevoEstado() }; escena.add(f.rig.raiz); figuras = [f];
    const d = (f.rig.raiz.scale.x) * 1.0; camara.position.set(2.3 * d, 1.5 * d, 3.6 * d); control.target.set(0, 0.55 * d, 0);
    piso.scale.set(1, 1, 1);
    document.getElementById("nota").textContent = RAZAS[k].nota;
  }
  control.update();
  document.querySelectorAll("[data-raza]").forEach((b) => b.classList.toggle("activo", b.dataset.raza === k));
  pose(poseActual);
}
function pose(p) { poseActual = p; figuras.forEach((f) => ponerPose(f.est, p)); document.querySelectorAll("[data-pose]").forEach((b) => b.classList.toggle("activo", b.dataset.pose === p)); }
document.querySelectorAll("[data-raza]").forEach((b) => (b.onclick = () => elegir(b.dataset.raza)));
document.querySelectorAll("[data-pose]").forEach((b) => (b.onclick = () => pose(b.dataset.pose)));
document.getElementById("girar").onchange = (ev) => { control.autoRotate = ev.target.checked; };
function tamano() { const w = visor.clientWidth, h = visor.clientHeight; ren.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); }
addEventListener("resize", tamano); tamano();
let antes = performance.now();
function ciclo(t) { const dt = Math.min(0.05, (t - antes) / 1000); antes = t; figuras.forEach((f) => animar(f.rig, f.est, dt)); control.update(); ren.render(escena, camara); requestAnimationFrame(ciclo); }
elegir("todos"); requestAnimationFrame(ciclo);
window.__poner = (k, p) => { elegir(k); pose(p); };
document.getElementById("cerca").onclick = () => {
  if (raza === "todos") return;
  cerca = !cerca;
  const c = new THREE.Vector3(); figuras[0].rig.cabeza.getWorldPosition(c);
  if (cerca) { control.target.copy(c); camara.position.set(c.x + 0.35, c.y + 0.12, c.z + 1.05); }
  else elegir(raza);
  document.getElementById("cerca").classList.toggle("activo", cerca);
};
window.__cerca = () => document.getElementById("cerca").onclick();
