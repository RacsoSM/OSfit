import * as THREE from "three";
import { mezclar, posar, quieta, ORDEN_CUELLO, PATAS, type Postura } from "./gatoAnim";
import { clipSentado, type Clip } from "./gatoClips";
import type { Modelo } from "./gatoModelos";

/**
 * El gato modelado en Blender. Los archivos van comprimidos con gzip y se descargan solo para
 * quien lo usa.
 */
/** El modelo mide ~2.3 de alto; las mascotas de la app, ~1. */
const ESCALA = 0.55;
/** El centro del lomo (en el modelo): por ahí rueda, y ahí queda al estar echado. */
const CENTRO = 0.68, ECHADO = 0.42; // las del gato; otra raza puede traer las suyas
/** Cuánto tarda en pasar de una actividad de pie a otra. */
const MEZCLA = 0.25;
/** Cuánto tarda en sentarse o pararse (un aplastón que disimula el cambio de cuerpo). */
const CAMBIO = 0.22;

export interface GatoGlb {
  raiz: THREE.Group;
  /** De donde salen los corazones y las zetas. */
  readonly cabeza: THREE.Object3D;
  avanzar: (pose: string, dt: number) => void;
}

async function descargar(archivo: string): Promise<ArrayBuffer> {
  const r = await fetch(archivo);
  if (!r.ok) throw new Error(`${archivo}: ${r.status}`);
  const bytes = await r.arrayBuffer();
  const [a, b] = new Uint8Array(bytes, 0, 2);
  // Algunos servidores ya lo entregan descomprimido.
  if (a !== 0x1f || b !== 0x8b) return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

function hueso(de: THREE.Object3D, nombre: string): THREE.Object3D {
  const h = de.getObjectByName(nombre);
  if (!h) throw new Error(`Al modelo le falta el hueso ${nombre}`);
  return h;
}

/** Los huesos del gato de pie; `poner` les da la postura. */
function huesosDePie(modelo: THREE.Object3D) {
  const reposo = new Map<THREE.Object3D, THREE.Vector3>();
  const h = (nombre: string): THREE.Object3D => {
    const x = hueso(modelo, nombre);
    reposo.set(x, x.position.clone());
    return x;
  };
  const mover = (x: THREE.Object3D, px: number, py: number, pz: number): void => {
    const r = reposo.get(x)!;
    x.position.set(r.x + px, r.y + py, r.z + pz);
  };
  const cadera = h("cadera"), torso = h("torso"), cuello = h("cuello"), cabeza = h("cabeza");
  const abiertos = h("ojos_abiertos"), feliz = h("ojos_feliz"), dormido = h("ojos_dormido"), boca = h("boca_abierta");
  const patas = PATAS.map((l) => [l, h(`pata_${l}`)] as const);
  const orejas = [[-1, h("oreja_i")], [1, h("oreja_d")]] as const;
  const cola = [1, 2, 3, 4].map((i) => h(`cola${i}`));
  const ver = (x: THREE.Object3D, si: boolean, alto = 1): void => { if (si) x.scale.set(1, alto, 1); else x.scale.setScalar(0.001); };
  const poner = (p: Postura, parpadeo: number): void => {
    mover(cadera, 0, p.cadY, 0);
    cadera.rotation.set(p.cadX, p.cadMeneo, 0);
    torso.scale.set(1 - p.lomo * 0.3, 1 + p.lomo, 1 - p.lomo * 0.4);
    mover(cuello, p.cuePx, p.cuePy + p.lomo * 0.2, p.cuePz);
    cuello.rotation.set(p.cueX, p.cueY, p.cueZ, ORDEN_CUELLO);
    for (const [l, x] of patas) {
      x.rotation.set(p[`${l}_x`], 0, p[`${l}_z`]);
      mover(x, p[`${l}_px`], p[`${l}_py`], p[`${l}_pz`]);
    }
    for (const [s, x] of orejas) x.rotation.set(-0.55 * p.orejas, 0, -s * 0.35 * p.orejas);
    // La cola ya viene curvada: aquí solo va lo que cambia.
    cola.forEach((x, i) => x.rotation.set(i ? p.colaCurva : p.colaX, p.colaY * (0.5 + i * 0.25) + p.colaLado, 0));
    const contento = p.felices > 0.5, cerrado = !contento && p.cerrados > 0.5;
    ver(feliz, contento);
    ver(dormido, cerrado);
    ver(abiertos, !contento && !cerrado, Math.max(0.08, p.abre * parpadeo));
    ver(boca, p.boca > 0.5);
  };
  return { poner, cabeza };
}

export async function crearGatoGlb(archivos: Modelo): Promise<GatoGlb> {
  const [{ GLTFLoader }, datosSentado, datosPie] = await Promise.all([
    import("three/examples/jsm/loaders/GLTFLoader.js"), descargar(archivos.sentado), descargar(archivos.pie),
  ]);
  const cargador = new GLTFLoader();
  const [sentado, pie] = await Promise.all([cargador.parseAsync(datosSentado, ""), cargador.parseAsync(datosPie, "")]);
  const raiz = new THREE.Group();
  /** El aplastón del cambio va aparte para no pelearse con lo demás. */
  const fuelle = new THREE.Group();
  raiz.add(fuelle);
  // El gato de pie va dentro de dos grupos: uno da vueltas y brinca, y otro rueda sobre el lomo.
  const vuelta = new THREE.Group(), rodar = new THREE.Group();
  vuelta.add(rodar); rodar.add(pie.scene); fuelle.add(sentado.scene, vuelta);
  for (const m of [sentado.scene, pie.scene]) {
    m.scale.setScalar(ESCALA);
    // Con esqueleto, la caja de recorte se queda en la pose inicial y al saltar desaparecería.
    m.traverse((o) => { o.frustumCulled = false; });
  }
  // La cola del sentado sale hacia un lado: se recorre para que no la corte la orilla de la pantalla.
  sentado.scene.position.x = -0.1;
  vuelta.visible = false;
  const dePie = huesosDePie(pie.scene);
  const moverse = archivos.posar ?? posar;
  const centro = archivos.centro ?? CENTRO, echadoEn = archivos.echado ?? ECHADO;
  pie.scene.position.y = -centro * ESCALA;
  const cabezaSentado = hueso(sentado.scene, "cabeza");
  const mezclador = new THREE.AnimationMixer(sentado.scene);
  const acciones = new Map(sentado.animations.map((c) => [c.name as Clip, mezclador.clipAction(c)]));
  let actual: THREE.AnimationAction | null = null;
  let parado = false, cambio = 0;
  let gesto = "camina", t = 0, desde = quieta(), mezcla = MEZCLA, postura = quieta(), reloj = 0;
  return {
    raiz,
    get cabeza() { return parado ? dePie.cabeza : cabezaSentado; },
    avanzar(pose: string, dt: number): void {
      const clip = clipSentado(pose);
      const quiereDePie = clip === null;
      reloj += dt;
      if (quiereDePie && pose !== gesto) { gesto = pose; t = 0; desde = postura; mezcla = parado ? 0 : MEZCLA; }
      if (quiereDePie !== parado && cambio === 0) cambio = CAMBIO;
      if (cambio > 0) {
        cambio = Math.max(0, cambio - dt);
        if (cambio <= CAMBIO / 2 && parado !== quiereDePie) {
          parado = quiereDePie;
          sentado.scene.visible = !parado;
          vuelta.visible = parado;
        }
      }
      const aplasta = Math.sin(Math.PI * (cambio / CAMBIO)) * 0.18;
      fuelle.scale.set(1 + aplasta / 2, 1 - aplasta, 1 + aplasta / 2);
      if (parado) {
        t += dt; mezcla = Math.min(MEZCLA, mezcla + dt);
        postura = mezclar(desde, moverse(gesto, t), mezcla / MEZCLA);
        const echado = (1 - Math.cos(postura.rodar)) / 2;
        vuelta.rotation.y = postura.giroY;
        rodar.position.y = (centro + postura.alto - (centro - echadoEn) * echado) * ESCALA;
        rodar.rotation.z = postura.rodar;
        // Parpadea cada pocos segundos.
        const u = reloj % 3.7;
        dePie.poner(postura, u < 0.16 ? Math.abs(u - 0.08) / 0.08 : 1);
        return;
      }
      const nueva = clip && acciones.get(clip);
      if (nueva && nueva !== actual) {
        nueva.reset().play();
        if (actual) actual.crossFadeTo(nueva, 0.3, false);
        actual = nueva;
      }
      mezclador.update(dt);
    },
  };
}
