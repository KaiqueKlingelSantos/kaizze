/**
 * A "cara" comum da mesa e do palco 3D: renderizador, reflexos e luzes
 * de recorte, para os bonecos parecerem os mesmos nas duas telas.
 */
import * as THREE from 'three';
import type { Kit } from './kit';

export function createRenderer(canvas: HTMLCanvasElement, o: { alpha: boolean }): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: o.alpha, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (o.alpha) renderer.setClearColor(0x000000, 0);
  return renderer;
}

/** Reflexos: uma sala pequena com painéis de luz vira o mapa de ambiente. */
export function makeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: '#141c42', side: THREE.BackSide })));
  const panel = (c: string, kk: number, w: number, h: number, p: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(kk), side: THREE.DoubleSide }));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  panel('#ffd9a8', 5, 3, 3, [0, 4.8, 0]);
  panel('#f38ad9', 2.6, 2, 4, [4.8, 1, -2]);
  panel('#8f9cff', 2.2, 2, 4, [-4.8, 1, 1]);
  panel('#ffffff', 1.4, 4, 2, [0, 1, 4.8]);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(envScene, 0.04).texture;
  pm.dispose();
  disposeTree(envScene, null);
  return tex;
}

/** Céu violeta, recortes rosa e azul e uma luz de frente. */
export function addLights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight('#8f86ff', '#0a0f2a', 0.55));
  const rim = new THREE.DirectionalLight('#f38ad9', 1.1);
  rim.position.set(3, 3, -5);
  const rim2 = new THREE.DirectionalLight('#7f8cff', 0.7);
  rim2.position.set(-4, 2, -3);
  const front = new THREE.DirectionalLight('#dfe2ff', 0.9);
  front.position.set(0, 1.6, 5);
  scene.add(rim, rim2, front);
}

/** Descarta geometrias e materiais próprios (os do cache do kit ficam para o kit). */
export function disposeTree(root: THREE.Object3D, k: Kit | null) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      o.geometry.dispose();
      for (const m of ([] as THREE.Material[]).concat(o.material)) if (!k || !k.shared(m)) m.dispose();
    }
  });
}
