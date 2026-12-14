import * as THREE from "three";
import { clipDe, type Clip } from "./gatoClips";

/**
 * El gato modelado en Blender, con su esqueleto y sus animaciones. El archivo va comprimido con
 * gzip y se descarga solo para quien lo usa.
 */
const ARCHIVO = "/mascotas/gato-chibi-v1.glb.gz";
/** El modelo mide ~2.3 de alto; las mascotas de la app, ~1. */
const ESCALA = 0.55;

export interface GatoGlb {
  raiz: THREE.Group;
  /** De donde salen los corazones y las zetas. */
  cabeza: THREE.Object3D;
  avanzar: (pose: string, dt: number) => void;
}

async function descargar(): Promise<ArrayBuffer> {
  const r = await fetch(ARCHIVO);
  if (!r.ok) throw new Error(`${ARCHIVO}: ${r.status}`);
  const bytes = await r.arrayBuffer();
  const [a, b] = new Uint8Array(bytes, 0, 2);
  // Algunos servidores ya lo entregan descomprimido.
  if (a !== 0x1f || b !== 0x8b) return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

export async function crearGatoGlb(): Promise<GatoGlb> {
  const [{ GLTFLoader }, datos] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), descargar()]);
  const gltf = await new GLTFLoader().parseAsync(datos, "");
  const modelo = gltf.scene;
  modelo.scale.setScalar(ESCALA);
  // La cola sale hacia un lado: se recorre un poco para que no la corte la orilla de la pantalla.
  modelo.position.x = -0.1;
  // Con esqueleto, la caja de recorte se queda en la pose inicial y al saltar desaparecería.
  modelo.traverse((o) => { o.frustumCulled = false; });
  const raiz = new THREE.Group();
  raiz.add(modelo);
  const mezclador = new THREE.AnimationMixer(modelo);
  const acciones = new Map(gltf.animations.map((c) => [c.name as Clip, mezclador.clipAction(c)]));
  let actual: THREE.AnimationAction | null = null;
  return {
    raiz,
    cabeza: modelo.getObjectByName("cabeza") ?? raiz,
    avanzar(pose: string, dt: number): void {
      const [clip, velocidad] = clipDe(pose);
      const nueva = acciones.get(clip);
      if (nueva) {
        nueva.timeScale = velocidad;
        if (nueva !== actual) {
          nueva.reset().play();
          if (actual) actual.crossFadeTo(nueva, 0.3, false);
          actual = nueva;
        }
      }
      mezclador.update(dt);
    },
  };
}
