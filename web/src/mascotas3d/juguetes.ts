import * as THREE from "three";
import { lienzo } from "./animales";

/**
 * Lo que persiguen las mascotas por la pantalla (entrenador, 2026-12-14): los perros una pelota o un
 * hueso, los gatos un ovillo o un ratoncito, el reno una bola de Navidad o la pelota, y todos una
 * mariposa. Se dibujan una sola vez con three.js en una imagen chica y después se mueven por la
 * pantalla como imágenes normales (sin costo de 3D por cuadro).
 */
export type TipoJuguete = "pelota" | "hueso" | "ovillo" | "raton" | "navidad";
export type TipoObjetivo = TipoJuguete | "mariposa";

export const juguetesDe = (raza: string, especie: string): TipoJuguete[] =>
  raza === "reno" ? ["navidad", "pelota"] : especie === "gato" ? ["ovillo", "raton"] : ["pelota", "hueso"];

const std = (color: number, rough = 0.6) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const R = 0.11;

/** Las piezas 3D de cada juguete, todas mirando hacia +x (para que la imagen se pueda voltear). */
function construir(): Record<TipoObjetivo, THREE.Object3D> {
  const piezas = {} as Record<TipoObjetivo, THREE.Object3D>;
  const texP = lienzo(128, 64, (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = "#e23b3b"; x.fillRect(0, 0, W, H); x.fillStyle = "#ffd84a"; x.fillRect(0, H * 0.38, W, H * 0.24);
    x.fillStyle = "#ffffff"; x.fillRect(0, H * 0.3, W, 4); x.fillRect(0, H * 0.66, W, 4);
  });
  piezas.pelota = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ map: texP, roughness: 0.45 }));
  const texO = lienzo(128, 64, (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = "#e86a8c"; x.fillRect(0, 0, W, H); x.strokeStyle = "#f6a3b9"; x.lineWidth = 5;
    for (let i = -H; i < W + H; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); }
  });
  const ovillo = new THREE.Group();
  ovillo.add(new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ map: texO, roughness: 0.95 })));
  // La hebra suelta que arrastra.
  ovillo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-R * 0.9, -R * 0.4, 0), new THREE.Vector3(-R * 1.8, -R * 0.9, R * 0.5), new THREE.Vector3(-R * 2.6, -R * 0.95, 0)), 10, 0.01, 6), std(0xe86a8c, 0.9)));
  piezas.ovillo = ovillo;
  const bola = new THREE.Group();
  const texN = lienzo(128, 64, (x: CanvasRenderingContext2D, W: number, H: number) => {
    x.fillStyle = "#c8283a"; x.fillRect(0, 0, W, H); x.fillStyle = "#f7f1e6";
    for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, H * 0.5); x.lineTo(i * 16 + 8, H * 0.3); x.lineTo(i * 16 + 16, H * 0.5); x.lineTo(i * 16 + 8, H * 0.7); x.fill(); }
  });
  bola.add(new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ map: texN, roughness: 0.25, metalness: 0.2 })));
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.28, R * 0.28, R * 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xffd45c, metalness: 0.8, roughness: 0.3 }));
  tapa.position.y = R * 1.05; bola.add(tapa);
  piezas.navidad = bola;
  const hueso = new THREE.Group(), mh = std(0xf4ead2, 0.7);
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), mh); barra.rotation.z = Math.PI / 2; hueso.add(barra);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mh); b.position.set(sx * 0.105, 0, sz * 0.032); hueso.add(b); }
  piezas.hueso = hueso;
  // El ratoncito, de perfil: la cabeza hacia +x.
  const raton = new THREE.Group(), mg = std(0x9aa0ad, 0.9);
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), mg); cuerpo.scale.set(1.5, 0.95, 1); raton.add(cuerpo);
  for (const sz of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), std(0xf0a7b5, 0.8)); o.position.set(0.07, 0.07, sz * 0.05); o.scale.set(0.4, 1, 1); raton.add(o); }
  const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), std(0xe86a8c)); nariz.position.set(0.135, 0.0, 0); raton.add(nariz);
  const cola = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.12, 0, 0), new THREE.Vector3(-0.2, 0.06, 0.03), new THREE.Vector3(-0.3, 0.02, 0)), 8, 0.01, 6), std(0xe86a8c)); raton.add(cola);
  piezas.raton = raton;
  // La mariposa vista de frente, con las alas abiertas.
  const mariposa = new THREE.Group();
  for (const s of [-1, 1]) {
    const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(s * 0.16, 0.16, s * 0.24, 0.02); f.quadraticCurveTo(s * 0.14, -0.12, 0, 0);
    mariposa.add(new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: s > 0 ? 0xffa94d : 0xff8a3d, side: THREE.DoubleSide })));
    const f2 = new THREE.Shape(); f2.moveTo(0, 0); f2.quadraticCurveTo(s * 0.1, -0.08, s * 0.14, -0.12); f2.quadraticCurveTo(s * 0.06, -0.18, 0, 0);
    mariposa.add(new THREE.Mesh(new THREE.ShapeGeometry(f2), new THREE.MeshBasicMaterial({ color: 0xffd45c, side: THREE.DoubleSide })));
  }
  const cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.1, 3, 6), std(0x4a2f1e)); cu.position.y = -0.02; mariposa.add(cu);
  piezas.mariposa = mariposa;
  return piezas;
}

const PX = 112;
const sprites = new Map<TipoObjetivo, string>();

/** La imagen (data URL) de un juguete; todas se dibujan juntas la primera vez que se pide una. */
export function spriteDe(tipo: TipoObjetivo): string {
  if (!sprites.size) {
    const lienzoS = document.createElement("canvas"); lienzoS.width = lienzoS.height = PX;
    const ren = new THREE.WebGLRenderer({ canvas: lienzoS, antialias: true, alpha: true, preserveDrawingBuffer: true });
    ren.setSize(PX, PX, false); ren.setClearColor(0x000000, 0);
    const escena = new THREE.Scene();
    escena.add(new THREE.HemisphereLight(0xfff4e8, 0x80808c, 1.6));
    const sol = new THREE.DirectionalLight(0xfff1dc, 2.2); sol.position.set(1.5, 3, 3); escena.add(sol);
    const camara = new THREE.OrthographicCamera(-0.3, 0.3, 0.3, -0.3, 0.1, 10);
    const piezas = construir();
    for (const [k, obj] of Object.entries(piezas) as [TipoObjetivo, THREE.Object3D][]) {
      // De frente y un poco desde arriba, con el centro de la pieza al centro de la imagen.
      const caja = new THREE.Box3().setFromObject(obj), c = caja.getCenter(new THREE.Vector3());
      obj.position.sub(c);
      const g = new THREE.Group(); g.add(obj); escena.add(g);
      camara.position.set(0, k === "mariposa" ? 0 : 0.5, 2); camara.lookAt(0, 0, 0);
      const ancho = Math.max(caja.max.x - caja.min.x, caja.max.y - caja.min.y) / 2 + 0.02;
      camara.left = -ancho; camara.right = ancho; camara.top = ancho; camara.bottom = -ancho; camara.updateProjectionMatrix();
      ren.render(escena, camara);
      sprites.set(k, lienzoS.toDataURL("image/png"));
      escena.remove(g);
    }
    ren.dispose(); ren.forceContextLoss();
  }
  return sprites.get(tipo) ?? "";
}
