/**
 * O palco 3D da escolha de personagem ("bust": um boneco, do peito para cima)
 * e da sala de espera ("lineup": a fila de suspeitos). Fundo transparente:
 * a régua de altura e o fundo da página continuam atrás do canvas.
 * Não conhece React nem a sala: recebe só quem está em cena.
 */
import * as THREE from 'three';
import { diffFigures, lineupPositions, type Figure } from '../stage3d';
import { createKit, PI, type Kit } from './kit';
import { createBuilder, LEG, REST, setArm, type Rig } from './characters';
import { breathe, face } from './anim';
import { addLights, createRenderer, disposeTree, makeEnvironment } from './look';

export type StageMode = 'bust' | 'lineup';
/** Posição na tela (px dentro do canvas): `y` é o alto da cabeça e `footY` o chão sob o boneco. */
export interface StageTag {
  x: number;
  y: number;
  footY: number;
  visible: boolean;
}

export interface Stage {
  /** Quem está em cena; `cols` bonecos na fileira da frente; `open` vagas marcadas no chão depois deles. */
  setFigures(f: Figure[], cols: number, open?: number): void;
  onFrame(cb: (tags: Record<string, StageTag>) => void): void;
  onContextLost(cb: () => void): void;
  setActive(on: boolean): void;
  resize(): void;
  dispose(): void;
}

interface Actor {
  fig: Figure;
  rig: Rig;
  shadow: THREE.Mesh | null;
  /** Posição na fila antes de espalhar (ver `spread`). */
  bx: number;
  x: number;
  y: number;
  z: number;
  phase: number;
  blinkAt: number;
  /** Segundos desde que entrou em cena (pulinho). */
  born: number;
  yaw: number;
}

const FPS = 30;
const POP = 0.45;
/** Altura de um boneco com chapéu. */
const FIG_TOP = LEG + 1.9;
/**
 * Fileira de trás num degrau: os pés ficam acima da cabeça (e da coroa) de quem
 * está na frente, com espaço para o nome embaixo dos pés. Assim ninguém tampa ninguém.
 */
const BACK_RISE = FIG_TOP + 0.75;
/** Espaço sob os pés para o nome e o título. */
const BELOW = 0.8;
/** Quanto a fila pode se espalhar para os lados quando sobra largura. */
const MAX_SPREAD = 1.5;
const NEWCOMER_LOOK = 1.5;

export function createStage(canvas: HTMLCanvasElement, mode: StageMode): Stage {
  const isTouch = matchMedia('(pointer:coarse)').matches;
  const k: Kit = createKit(isTouch);
  const builder = createBuilder(k);
  const renderer = createRenderer(canvas, { alpha: true });
  renderer.shadowMap.enabled = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
  const envTex = makeEnvironment(renderer);

  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 0.8;
  addLights(scene);
  // Luz quente do alto à esquerda, a mesma do retrato 2D.
  const key = new THREE.DirectionalLight('#ffd59a', 1.4);
  key.position.set(-2, 4, 3);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);

  const shadowGeo = new THREE.CircleGeometry(0.42, 32);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#05060f', transparent: true, opacity: 0.35, depthWrite: false });
  const slotGeo = new THREE.RingGeometry(0.3, 0.335, 40);
  const slotMat = new THREE.MeshBasicMaterial({ color: '#edf0fb', transparent: true, opacity: 0.22, depthWrite: false });

  let actors: Actor[] = [];
  let figures: Figure[] = [];
  let slots: THREE.Mesh[] = [];
  let slotPos: { bx: number; x: number; y: number; z: number }[] = [];
  let cols = 1;
  let open = 0;
  let newcomer: { id: string; at: number } | null = null;
  let active = true;
  let raf = 0;
  let last = -1;
  let frameCb: ((tags: Record<string, StageTag>) => void) | null = null;
  let lostCb: (() => void) | null = null;
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();

  function makeActor(fig: Figure, i: number): Actor {
    const rig = builder.build(fig.body);
    scene.add(rig.root);
    let shadow: THREE.Mesh | null = null;
    if (mode === 'lineup') {
      shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -PI / 2;
      scene.add(shadow);
    }
    for (const a of Object.values(rig.arm)) setArm(a, REST, 1);
    return { fig, rig, shadow, bx: 0, x: 0, y: 0, z: 0, phase: i * 1.7, blinkAt: 1 + Math.random() * 3, born: 0, yaw: 0 };
  }

  function dropActor(a: Actor) {
    scene.remove(a.rig.root);
    disposeTree(a.rig.root, k);
    if (a.shadow) scene.remove(a.shadow);
  }

  function layout() {
    const shown = mode === 'bust' ? actors.slice(0, 1) : actors;
    const total = mode === 'bust' ? shown.length : shown.length + open;
    const pos = lineupPositions(Math.max(1, total), cols);
    shown.forEach((a, i) => {
      const p = pos[i] ?? { x: 0, z: 0, row: 0 };
      a.bx = a.x = p.x;
      a.z = p.z;
      a.y = p.row ? BACK_RISE : 0;
    });
    slots.forEach((m) => scene.remove(m));
    slots = [];
    slotPos = [];
    if (mode === 'lineup') {
      for (let i = shown.length; i < total; i++) {
        const p = pos[i]!;
        const m = new THREE.Mesh(slotGeo, slotMat);
        m.rotation.x = -PI / 2;
        const y = p.row ? BACK_RISE : 0;
        m.position.set(p.x, y + 0.006, p.z);
        scene.add(m);
        slots.push(m);
        slotPos.push({ bx: p.x, x: p.x, y, z: p.z });
      }
    }
    frame3d();
  }

  function applySpread(f: number) {
    for (const a of actors) {
      a.x = a.bx * f;
      if (a.shadow) a.shadow.position.set(a.x, a.y + 0.005, a.z);
    }
    slotPos.forEach((p, i) => {
      p.x = p.bx * f;
      slots[i]?.position.set(p.x, p.y + 0.006, p.z);
    });
  }

  /** Enquadra a cena inteira de frente, com folga para chapéus e etiquetas. */
  function frame3d() {
    const aspect = cam.aspect;
    if (mode === 'bust') {
      cam.fov = 26;
      cam.position.set(0, LEG + 1.25, 3.6);
      cam.lookAt(0, LEG + 1.16, 0);
      cam.updateProjectionMatrix();
      return;
    }
    const total = actors.length + open;
    const front = Math.max(1, Math.min(cols, total));
    const back = total > front;
    const top = FIG_TOP + (back ? BACK_RISE : 0);
    const height = top + 0.15 + BELOW;
    cam.fov = 30;
    const vf = (cam.fov * PI) / 360;
    const hf = Math.atan(Math.tan(vf) * aspect);
    // Quando a altura é que limita o quadro, sobra largura: a fila se espalha
    // (até MAX_SPREAD) para os nomes caberem embaixo de cada boneco.
    const room = 2 * (height / 2 / Math.tan(vf)) * Math.tan(hf);
    const spread = front > 1 ? THREE.MathUtils.clamp((room - 1.25) / (front - 1), 1, MAX_SPREAD) : 1;
    applySpread(spread);
    const width = (front - 1) * spread + 1.25;
    const dist = Math.max(width / 2 / Math.tan(hf), height / 2 / Math.tan(vf)) + 0.9;
    const cy = height / 2 - BELOW;
    cam.position.set(0, cy + 0.3, dist);
    cam.lookAt(0, cy, 0);
    cam.updateProjectionMatrix();
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    frame3d();
  }

  function frame() {
    raf = 0;
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    if (last >= 0 && t - last < 1 / FPS - 0.002) return;
    const dt = last < 0 ? 0 : Math.min(t - last, 0.1);
    last = t;
    const shown = mode === 'bust' ? actors.slice(0, 1) : actors;
    const guest = newcomer && t - newcomer.at < NEWCOMER_LOOK ? actors.find((a) => a.fig.id === newcomer!.id) : undefined;
    for (const a of shown) {
      const c = a.rig;
      a.born += dt;
      const p = Math.min(1, a.born / POP);
      const s = p >= 1 ? 1 : 1 - 0.4 * Math.exp(-7 * p) * Math.cos(p * 9);
      const hop = a.born < POP ? Math.sin((a.born / POP) * PI) * 0.18 : 0;
      c.root.scale.setScalar(s);
      c.root.position.set(a.x, LEG + a.y + hop, a.z);
      breathe(c, t, a.phase);
      face(c, a, t, dt, false, a === guest, a.fig.away);
      if (mode === 'bust') c.root.rotation.y = Math.sin(t * 0.5) * 0.44;
      let want = 0;
      if (guest && guest !== a) want = THREE.MathUtils.clamp(Math.atan2(guest.x - a.x, 2.2), -0.9, 0.9);
      a.yaw += (want - a.yaw) * Math.min(1, dt * 5);
      c.head.rotation.y = a.yaw;
      c.head.rotation.x += ((a.fig.away ? 0.35 : 0) - c.head.rotation.x) * Math.min(1, dt * 4);
      const kk = Math.min(1, dt * 9);
      setArm(c.arm.R, REST, kk);
      setArm(c.arm.L, REST, kk);
    }
    renderer.render(scene, cam);
    if (frameCb) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const tags: Record<string, StageTag> = {};
      const toScreen = (v: THREE.Vector3) => {
        v.project(cam);
        return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, ok: v.z < 1 };
      };
      for (const a of shown) {
        a.rig.head.getWorldPosition(tmp);
        tmp.y += 0.5;
        const head = toScreen(tmp);
        const foot = toScreen(tmp.set(a.x, a.y, a.z));
        tags[a.fig.id] = { x: head.x, y: head.y, footY: foot.y, visible: head.ok };
      }
      slotPos.forEach((p, i) => {
        const foot = toScreen(tmp.set(p.x, p.y, p.z));
        tags[`vaga-${i}`] = { x: foot.x, y: foot.y, footY: foot.y, visible: foot.ok };
      });
      frameCb(tags);
    }
  }

  const start = () => {
    if (!raf && active) raf = requestAnimationFrame(frame);
  };

  const onLost = (e: Event) => {
    e.preventDefault();
    lostCb?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  resize();
  start();

  return {
    setFigures(next, c, o = 0) {
      const list = mode === 'bust' ? next.slice(0, 1) : next;
      const d = diffFigures(figures, list);
      const first = figures.length === 0;
      for (const id of d.remove) {
        const a = actors.find((x) => x.fig.id === id);
        if (a) dropActor(a);
      }
      const rebuild = new Set(d.rebuild.map((f) => f.id));
      actors = list.map((f, i) => {
        const old = actors.find((x) => x.fig.id === f.id);
        if (old && !rebuild.has(f.id)) {
          old.fig = f;
          return old;
        }
        if (old) dropActor(old);
        const a = makeActor(f, i);
        // Quem já estava na sala quando a tela abriu não pula; quem chega depois, sim.
        if (first) a.born = POP;
        if (!old && !first && mode === 'lineup') newcomer = { id: f.id, at: clock.getElapsedTime() };
        return a;
      });
      figures = list;
      cols = c;
      open = mode === 'lineup' ? o : 0;
      layout();
    },
    onFrame(cb) {
      frameCb = cb;
    },
    onContextLost(cb) {
      lostCb = cb;
    },
    setActive(on) {
      active = on;
      if (on) start();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    resize,
    dispose() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      canvas.removeEventListener('webglcontextlost', onLost);
      actors.forEach(dropActor);
      actors = [];
      slots.forEach((m) => scene.remove(m));
      [shadowGeo, slotGeo].forEach((g) => g.dispose());
      [shadowMat, slotMat].forEach((m) => m.dispose());
      envTex.dispose();
      k.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
