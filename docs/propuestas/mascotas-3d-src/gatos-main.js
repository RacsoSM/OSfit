import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { animar, nuevoEstado, ponerPose } from "./animales.js";
import { ESTILOS, PERRO } from "./gatos.js";
const TABLAS = { gato: ESTILOS, perro: PERRO };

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
const control = new OrbitControls(camara, visor); control.enableDamping = true; control.enablePan = false; control.minDistance = 1.6; control.maxDistance = 7;
let gato = null, estado = null, estilo = "animacion", cerca = false, animal = "gato";
function elegir(k) {
  cerca = false; document.getElementById("cerca").classList.remove("activo");
  if (gato) escena.remove(gato.raiz);
  const T = TABLAS[animal]; if (!T[k]) k = "animacion";
  document.querySelectorAll("[data-estilo]").forEach((b) => (b.hidden = !T[b.dataset.estilo]));
  document.querySelectorAll("[data-animal]").forEach((b) => b.classList.toggle("activo", b.dataset.animal === animal));
  estilo = k; gato = T[k].hacer(); estado = nuevoEstado(); escena.add(gato.raiz);
  const d = T[k].camara; camara.position.set(2.3 * d, 1.5 * d, 3.6 * d); control.target.set(0, 0.55, 0); control.update();
  document.querySelectorAll("[data-estilo]").forEach((b) => b.classList.toggle("activo", b.dataset.estilo === k));
  document.getElementById("nota").textContent = T[k].nota;
  pose(estado.pose ?? "reposo");
}
function pose(p) { ponerPose(estado, p); document.querySelectorAll("[data-pose]").forEach((b) => b.classList.toggle("activo", b.dataset.pose === p)); }
document.querySelectorAll("[data-estilo]").forEach((b) => (b.onclick = () => elegir(b.dataset.estilo)));
document.querySelectorAll("[data-pose]").forEach((b) => (b.onclick = () => pose(b.dataset.pose)));
document.querySelectorAll("[data-animal]").forEach((b) => (b.onclick = () => { animal = b.dataset.animal; elegir(estilo); }));
document.getElementById("girar").onchange = (ev) => { control.autoRotate = ev.target.checked; };
function tamano() { const w = visor.clientWidth, h = visor.clientHeight; ren.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); }
addEventListener("resize", tamano); tamano();
let antes = performance.now();
function ciclo(t) { const dt = Math.min(0.05, (t - antes) / 1000); antes = t; animar(gato, estado, dt); control.update(); ren.render(escena, camara); requestAnimationFrame(ciclo); }
elegir("animacion"); requestAnimationFrame(ciclo);
window.__poner = (k, p, a) => { if (a) animal = a; elegir(k); pose(p); };
window.__girar = (a) => { gato.raiz.rotation.y = a; };
document.getElementById("cerca").onclick = () => {
  cerca = !cerca;
  const c = new THREE.Vector3(); gato.cabeza.getWorldPosition(c);
  if (cerca) { control.target.copy(c); camara.position.set(c.x + 0.35, c.y + 0.12, c.z + 1.05); }
  else elegir(estilo);
  document.getElementById("cerca").classList.toggle("activo", cerca);
};
window.__cerca = () => document.getElementById("cerca").onclick();
