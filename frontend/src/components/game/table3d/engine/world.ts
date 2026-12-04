/**
 * O mundo da mesa 3D: cena, lugares, câmeras e o laço de desenho.
 * Não conhece React nem a partida: recebe só o que pode ser público
 * (quem está em cada lugar, quem pergunta, quem responde).
 */
import * as THREE from 'three';
import type { BodyKind } from '../avatars3d';
import { seatPositions } from '../layout';
import { createKit, PI, type Kit } from './kit';
import { createBuilder, GESTURES, gesturePose, LEG, REST, setArm, type GestureName, type Pose, type Rig } from './characters';
import { buildChair, buildRoom, TABLE_Y } from './room';

export interface SeatInput {
  id: string;
  body: BodyKind;
  color: string;
  connected: boolean;
}
export type CameraMode = 'top' | 'pov';
export type Quality = 'alta' | 'leve';
export interface TagPos {
  x: number;
  y: number;
  visible: boolean;
}

export interface TableWorld {
  setSeats(seats: SeatInput[]): void;
  setTurn(askerId: string | null, targetId: string | null): void;
  setChoosable(ids: ReadonlySet<string>): void;
  setCamera(mode: CameraMode): void;
  setQuality(q: Quality): void;
  /** Para de desenhar quando a mesa sai da tela ou a aba fica escondida. */
  setActive(on: boolean): void;
  /** Id do boneco sob o ponteiro (coordenadas da janela). */
  pick(clientX: number, clientY: number): string | null;
  /** Meu boneco olha para onde o ponteiro está. */
  aim(clientX: number, clientY: number): void;
  /** Arrastar: gira a câmera um pouco (ou olha em volta na cadeira). */
  drag(dx: number, dy: number): void;
  gesture(id: string, name: GestureName, targetId: string): void;
  onFrame(cb: (tags: Record<string, TagPos>) => void): void;
  onContextLost(cb: () => void): void;
  resize(): void;
  dispose(): void;
}

interface Seat {
  input: SeatInput;
  rig: Rig;
  chair: THREE.Group | null;
  card: THREE.Mesh;
  sel: THREE.Mesh;
  x: number;
  z: number;
  face: number;
  yaw: number;
  lean: number;
  phase: number;
  blinkAt: number;
  g: { name: GestureName; t: number; target: string } | null;
}

export function createTableWorld(canvas: HTMLCanvasElement): TableWorld {
  const isTouch = matchMedia('(pointer:coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k: Kit = createKit(isTouch);
  const builder = createBuilder(k);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /** Reflexos: uma sala pequena com painéis de luz vira o mapa de ambiente. */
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
  const envTex = pm.fromScene(envScene, 0.04).texture;
  pm.dispose();
  disposeTree(envScene, null);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1230');
  scene.fog = new THREE.Fog('#0b1230', 10, 24);
  scene.environment = envTex;
  scene.environmentIntensity = 0.8;
  const cam = new THREE.PerspectiveCamera(42, 1, 0.05, 60);

  scene.add(new THREE.HemisphereLight('#8f86ff', '#0a0f2a', 0.55));
  const rim = new THREE.DirectionalLight('#f38ad9', 1.1);
  rim.position.set(3, 3, -5);
  const rim2 = new THREE.DirectionalLight('#7f8cff', 0.7);
  rim2.position.set(-4, 2, -3);
  const front = new THREE.DirectionalLight('#dfe2ff', 0.9);
  front.position.set(0, 1.6, 5);
  const lamp = new THREE.SpotLight('#ffd59a', 48, 12, 0.78, 0.6, 2);
  lamp.position.set(0, 2.62, 0);
  lamp.target.position.set(0, 0, 0);
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.02;
  scene.add(rim, rim2, front, lamp, lamp.target);

  const room = buildRoom(k, scene);
  const seatGroup = new THREE.Group();
  scene.add(seatGroup);
  const ring = (color: string) => {
    const m = new THREE.Mesh(k.tor(0.16, 0.012), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 }));
    m.rotation.x = PI / 2;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const askRing = ring('#a396ff');
  const ansRing = ring('#f38ad9');
  const selMat = new THREE.MeshStandardMaterial({ color: '#a396ff', emissive: '#a396ff', emissiveIntensity: 1.6, transparent: true, opacity: 0.85 });

  /* ---------- estado ---------- */
  let seats: Seat[] = [];
  let lastInput: SeatInput[] = [];
  let portrait = false;
  let camMode: CameraMode = 'top';
  let quality: Quality = isTouch ? 'leve' : 'alta';
  let active = true;
  let raf = 0;
  let frameCb: ((tags: Record<string, TagPos>) => void) | null = null;
  let lostCb: (() => void) | null = null;
  const turn = { asker: null as string | null, target: null as string | null, at: 0 };
  let choosable: ReadonlySet<string> = new Set();
  const look = { yaw: 0, pitch: 0 };
  const gaze = { p: new THREE.Vector3(0, TABLE_Y, 0), at: -99, w: 0, yaw: 0, pitch: 0 };
  const gazePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TABLE_Y + 0.1));
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function orient() {
    for (const [m, f] of room.stretch) m.scale.set(portrait ? 1 : f, 1, portrait ? f : 1);
    room.rug.rotation.z = portrait ? PI / 2 : 0;
  }

  function disposeSeat(s: Seat) {
    seatGroup.remove(s.rig.root, s.card, s.sel);
    if (s.chair) seatGroup.remove(s.chair);
    for (const o of [s.rig.root, s.card, s.chair]) if (o) disposeTree(o, k);
    s.sel.geometry.dispose();
  }

  function sit(s: Seat) {
    const c = s.rig;
    c.root.rotation.y = s.face;
    if (!c.hasLegs) {
      c.root.position.set(s.x * 1.04, LEG, s.z * 1.04);
      return;
    }
    c.hips.forEach((h) => (h.rotation.x = -PI / 2 + 0.04));
    c.knees.forEach((kn) => (kn.rotation.x = PI / 2 - 0.04));
    c.root.position.set(s.x, 0.27, s.z);
    const chair = buildChair(k);
    chair.position.set(s.x, 0, s.z);
    chair.rotation.y = s.face;
    seatGroup.add(chair);
    s.chair = chair;
  }

  function buildSeats(input: SeatInput[]) {
    seats.forEach(disposeSeat);
    seats = [];
    const pos = seatPositions(input.length, portrait);
    input.forEach((inp, i) => {
      const { x, z, face } = pos[i]!;
      const rig = builder.build(inp.body, inp.color);
      seatGroup.add(rig.root);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.225), k.mat('#ffffff', { map: k.tex.card(), roughness: 0.5 }));
      card.position.set(x * 0.62, TABLE_Y + 0.038, z * 0.6);
      card.rotation.set(-PI / 2, 0, face + (i % 2 ? 0.12 : -0.1));
      card.receiveShadow = true;
      seatGroup.add(card);
      const sel = new THREE.Mesh(k.tor(0.2, 0.014), selMat);
      sel.rotation.x = PI / 2;
      sel.position.set(x * 0.7, TABLE_Y + 0.045, z * 0.7);
      sel.visible = false;
      seatGroup.add(sel);
      const s: Seat = { input: inp, rig, chair: null, card, sel, x, z, face, yaw: 0, lean: 0, phase: i * 1.7, blinkAt: 1 + Math.random() * 4, g: null };
      sit(s);
      seats.push(s);
    });
    applyQuality();
  }

  const sameLayout = (a: SeatInput[], b: SeatInput[]) => a.length === b.length && a.every((s, i) => s.id === b[i]?.id && s.body === b[i]?.body && s.color === b[i]?.color);
  const seatOf = (id: string | null) => (id ? seats.find((s) => s.input.id === id) : undefined);

  function applyQuality() {
    const on = quality === 'alta';
    renderer.shadowMap.enabled = on;
    lamp.castShadow = on;
    room.dust.forEach((d) => (d.visible = on && !reduced));
    renderer.setPixelRatio(on ? Math.min(devicePixelRatio, 2) : 1);
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) [].concat(o.material).forEach((m: THREE.Material) => (m.needsUpdate = true));
    });
    resize();
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    cam.aspect = aspect;
    cam.fov = camMode === 'pov' ? (aspect < 1 ? 72 : 56) : aspect < 1 ? 52 : 40;
    cam.updateProjectionMatrix();
    const p = aspect < 1;
    if (p !== portrait) {
      portrait = p;
      orient();
      if (lastInput.length) buildSeats(lastInput);
    }
  }

  function placeCamera(t: number) {
    const aspect = cam.aspect;
    const me = seats[0];
    if (camMode === 'pov' && me) {
      room.lampParts.forEach((m) => (m.visible = true));
      cam.position.set(me.x * 1.25, 1.36 + Math.sin(t * 0.9) * 0.006, me.z * 1.25);
      const yaw = Math.atan2(-me.x, -me.z) + look.yaw, pitch = -0.3 + look.pitch;
      cam.lookAt(cam.position.x + Math.sin(yaw) * Math.cos(pitch), cam.position.y + Math.sin(pitch), cam.position.z + Math.cos(yaw) * Math.cos(pitch));
      return;
    }
    // Câmera parada (só gira quando o jogador arrasta): as etiquetas ficam firmes para tocar.
    const a = look.yaw * 0.6;
    if (portrait) {
      const kk = Math.max(1, 0.62 / aspect);
      cam.position.set(Math.sin(a) * 4.2 * kk, 6.1 * kk, Math.cos(a) * 4.2 * kk);
      cam.lookAt(0, 0.1, -0.15);
      room.lampParts.forEach((m) => (m.visible = false));
      return;
    }
    room.lampParts.forEach((m) => (m.visible = true));
    const kk = Math.max(1, 1.15 / aspect) ** 0.8;
    cam.position.set(Math.sin(a) * 5.2 * kk, 4.3 * kk ** 0.9, Math.cos(a) * 5.2 * kk);
    cam.lookAt(0, 0.35 - (kk - 1) * 0.35, -0.1);
  }

  function breathe(c: Rig, t: number, ph: number) {
    c.head.userData.y ??= c.head.position.y;
    c.torso.scale.set(1, 1 + Math.sin(t * 2.1 + ph) * 0.014, 1);
    c.head.position.y = c.head.userData.y + Math.sin(t * 2.1 + ph + 0.6) * 0.008;
  }

  function face(s: Seat, t: number, dt: number, talk: boolean, brow: boolean, asleep: boolean) {
    const c = s.rig;
    const closed = asleep || (t > s.blinkAt && t < s.blinkAt + 0.14);
    if (t > s.blinkAt + 0.14) s.blinkAt = t + 2 + Math.random() * 4;
    c.lids.forEach((l) => (l.rotation.x = closed ? 1.5 : l.userData.open));
    c.blink.forEach((e) => (e.scale.y = e.userData.sy * (closed ? 0.12 : 1)));
    c.mouth.forEach((m) => (m.scale.y = talk ? m.userData.sy * (0.2 + Math.abs(Math.sin(t * 12 + Math.sin(t * 5))) * 0.8) : 0.0001));
    c.brows.forEach((b) => (b.position.y += (b.userData.y + (brow ? 0.035 : 0) - b.position.y) * Math.min(1, dt * 8)));
    c.screen?.(closed, talk, t);
    c.extras.forEach((f) => f(t));
  }

  const headAngles = (c: Rig, x: number, y: number, z: number) => {
    c.root.updateMatrixWorld();
    tmp.set(x, y, z);
    c.root.worldToLocal(tmp);
    return { yaw: Math.atan2(tmp.x, tmp.z), pitch: Math.atan2(1.05 - tmp.y, Math.hypot(tmp.x, tmp.z)) };
  };

  function frame() {
    raf = 0;
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const A = seatOf(turn.asker), B = seatOf(turn.target);
    const since = t - turn.at;
    const now = performance.now() / 1000;
    seats.forEach((s, i) => {
      const c = s.rig;
      const away = !s.input.connected;
      if (!reduced) breathe(c, t, s.phase);
      const isA = s === A, isB = s === B;
      const talk = !reduced && !!B && ((isA && since < 1.7) || (isB && since > 1.9 && since < 3.6));
      face(s, t, dt, talk, isA || isB, away);
      // Para onde a cabeça vira: quem pergunta olha quem responde; os outros olham quem pergunta.
      let fx = 0, fz = 0, scan = 0;
      const focus = s.g ? seatOf(s.g.target) : isA ? B : A && !isA ? A : undefined;
      if (focus) { fx = focus.x; fz = focus.z; }
      else if (isA) scan = Math.sin(t * 0.8) * 0.9;
      let want = scan;
      if (focus) want = THREE.MathUtils.clamp(headAngles(c, fx, 1.4, fz).yaw, -1.2, 1.2);
      s.yaw += (want - s.yaw) * Math.min(1, dt * 5);
      c.head.rotation.y = s.yaw;
      c.head.rotation.x += ((away ? 0.35 : 0) - c.head.rotation.x) * Math.min(1, dt * 4);
      s.lean += ((isA ? 0.2 : s.g ? 0.1 : 0) - s.lean) * Math.min(1, dt * 4);
      c.torso.rotation.x = s.lean;
      if (i === 0) {
        const live = now - gaze.at < 3 && !s.g && !away;
        gaze.w += ((live ? 1 : 0) - gaze.w) * Math.min(1, dt * 3);
        const g = headAngles(c, gaze.p.x, gaze.p.y, gaze.p.z);
        gaze.yaw += (THREE.MathUtils.clamp(g.yaw, -1.9, 1.9) - gaze.yaw) * Math.min(1, dt * 8);
        gaze.pitch += (THREE.MathUtils.clamp(g.pitch, -0.45, 0.5) - gaze.pitch) * Math.min(1, dt * 8);
        const twist = Math.sign(gaze.yaw) * Math.max(0, Math.abs(gaze.yaw) - 1.1) * gaze.w;
        c.torso.rotation.y = twist;
        c.head.rotation.y = THREE.MathUtils.lerp(s.yaw, gaze.yaw - twist, gaze.w);
        if (gaze.w > 0.01) c.head.rotation.x = gaze.pitch * 0.8 * gaze.w;
      }
      let pose: Pose = REST, yawT = 0;
      if (s.g) {
        s.g.t += dt;
        const tg = seatOf(s.g.target);
        if (s.g.t > GESTURES[s.g.name].dur || !tg) s.g = null;
        else {
          yawT = THREE.MathUtils.clamp(headAngles(c, tg.x, 1.1 + 0.05, tg.z).yaw, -1.3, 1.3);
          pose = gesturePose(s.g.name, s.g.t);
        }
      }
      const kk = Math.min(1, dt * 9);
      setArm(c.arm.R, pose, kk, yawT);
      setArm(c.arm.L, REST, kk);
      c.root.visible = !(camMode === 'pov' && i === 0);
      s.sel.visible = choosable.has(s.input.id);
      if (s.sel.visible) s.sel.scale.setScalar(1 + (reduced ? 0 : Math.sin(t * 4 + i) * 0.1));
    });
    const place = (r: THREE.Mesh, s: Seat | undefined) => {
      r.visible = !!s;
      if (s) r.position.set(s.x * 0.55, TABLE_Y + 0.04, s.z * 0.55);
    };
    place(askRing, A);
    place(ansRing, B);
    if (!reduced) askRing.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
    room.dust.forEach((d) => {
      d.rotation.y = t * 0.03;
      d.position.y = Math.sin(t * 0.4) * 0.05;
    });
    room.tick.forEach((f) => f(t));
    placeCamera(t);
    renderer.render(scene, cam);
    if (frameCb) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const tags: Record<string, TagPos> = {};
      seats.forEach((s, i) => {
        s.rig.head.getWorldPosition(tmp);
        tmp.y += 0.62;
        tmp.project(cam);
        tags[s.input.id] = { x: ((tmp.x + 1) / 2) * w, y: ((1 - tmp.y) / 2) * h, visible: tmp.z < 1 && !(camMode === 'pov' && i === 0) };
      });
      frameCb(tags);
    }
  }

  const toNdc = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
  };

  const onLost = (e: Event) => {
    e.preventDefault();
    lostCb?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  const start = () => {
    if (!raf && active) {
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    }
  };

  orient();
  applyQuality();
  start();

  return {
    setSeats(input) {
      const old = lastInput;
      lastInput = input;
      if (sameLayout(old, input) && seats.length === input.length) {
        seats.forEach((s, i) => (s.input = input[i]!));
        return;
      }
      buildSeats(input);
    },
    setTurn(askerId, targetId) {
      if (askerId !== turn.asker || targetId !== turn.target) turn.at = clock.elapsedTime;
      turn.asker = askerId;
      turn.target = targetId;
      const s = seatOf(askerId);
      const color = s?.input.color ?? '#a396ff';
      (askRing.material as THREE.MeshStandardMaterial).color.set(color);
      (askRing.material as THREE.MeshStandardMaterial).emissive.set(color);
      const b = seatOf(targetId);
      const bc = b?.input.color ?? '#f38ad9';
      (ansRing.material as THREE.MeshStandardMaterial).color.set(bc);
      (ansRing.material as THREE.MeshStandardMaterial).emissive.set(bc);
    },
    setChoosable(ids) {
      choosable = ids;
    },
    setCamera(mode) {
      camMode = mode;
      look.yaw = look.pitch = 0;
      resize();
    },
    setQuality(q) {
      quality = q;
      applyQuality();
    },
    setActive(on) {
      active = on;
      if (on) start();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    pick(cx, cy) {
      toNdc(cx, cy);
      const hit = ray.intersectObjects(seats.map((s) => s.rig.root), true)[0];
      if (!hit) return null;
      for (const s of seats) {
        let o: THREE.Object3D | null = hit.object;
        while (o) {
          if (o === s.rig.root) return s.input.id;
          o = o.parent;
        }
      }
      return null;
    },
    aim(cx, cy) {
      toNdc(cx, cy);
      gaze.at = performance.now() / 1000;
      if (!ray.ray.intersectPlane(gazePlane, gaze.p) || gaze.p.distanceTo(cam.position) > 9) ray.ray.at(7, gaze.p);
    },
    drag(dx, dy) {
      if (camMode === 'pov') {
        look.yaw = THREE.MathUtils.clamp(look.yaw - dx * 0.004, -1, 1);
        look.pitch = THREE.MathUtils.clamp(look.pitch - dy * 0.003, -0.35, 0.3);
      } else look.yaw = THREE.MathUtils.clamp(look.yaw - dx * 0.004, -0.8, 0.8);
    },
    gesture(id, name, targetId) {
      const s = seatOf(id);
      if (s && seatOf(targetId)) s.g = { name, t: 0, target: targetId };
    },
    onFrame(cb) {
      frameCb = cb;
    },
    onContextLost(cb) {
      lostCb = cb;
    },
    resize,
    dispose() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      canvas.removeEventListener('webglcontextlost', onLost);
      seats.forEach(disposeSeat);
      seats = [];
      disposeTree(scene, k);
      selMat.dispose();
      envTex.dispose();
      k.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** Descarta geometrias e materiais próprios (os do cache do kit ficam para o kit). */
function disposeTree(root: THREE.Object3D, k: Kit | null) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      o.geometry.dispose();
      for (const m of ([] as THREE.Material[]).concat(o.material)) if (!k || !k.shared(m)) m.dispose();
    }
  });
}
