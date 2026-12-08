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
import { breathe, face } from './anim';
import { addLights, createRenderer, disposeTree, makeEnvironment } from './look';
import { beamReveal, frameDue, perfStart, perfStep, pointWeight, type Perf } from '../askBeat';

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
  /** Distância da cadeira até a câmera: ordena quem está na frente sem tremer com a respiração. */
  depth: number;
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
  /** Giro do tronco (quem pergunta vira para quem responde, e vice-versa). */
  tw: number;
  lean: number;
  /** Altura do boneco sentado, para o pulinho de quem foi chamado. */
  baseY: number;
  phase: number;
  blinkAt: number;
  g: { name: GestureName; t: number; target: string } | null;
}

export function createTableWorld(canvas: HTMLCanvasElement): TableWorld {
  const isTouch = matchMedia('(pointer:coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k: Kit = createKit(isTouch);
  const builder = createBuilder(k);

  const renderer = createRenderer(canvas, { alpha: false });
  const envTex = makeEnvironment(renderer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1230');
  scene.fog = new THREE.Fog('#0b1230', 10, 24);
  scene.environment = envTex;
  scene.environmentIntensity = 0.8;
  const cam = new THREE.PerspectiveCamera(42, 1, 0.05, 60);

  addLights(scene);
  const lamp = new THREE.SpotLight('#ffd59a', 48, 12, 0.78, 0.6, 2);
  lamp.position.set(0, 2.62, 0);
  lamp.target.position.set(0, 0, 0);
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.02;
  scene.add(lamp, lamp.target);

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

  // Arco luminoso por cima da mesa: de quem pergunta até quem responde, com ponta de seta e uma faísca correndo.
  const BEAM_SEG = 48, BEAM_RAD = 6;
  // Desenhado por cima de tudo: nenhum boneco na frente esconde quem pergunta para quem.
  const beamMat = new THREE.MeshBasicMaterial({ color: '#a396ff', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.BufferGeometry(), beamMat);
  const beamTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 16), beamMat);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, toneMapped: false }));
  for (const m of [beam, beamTip, spark]) {
    m.visible = false;
    m.renderOrder = 10;
    scene.add(m);
  }
  let beamCurve: THREE.QuadraticBezierCurve3 | null = null;
  let beamKey = '';
  const POINT_POSE = gesturePose('apontar', 0);

  /* ---------- estado ---------- */
  let seats: Seat[] = [];
  let seatsVer = 0;
  let lastInput: SeatInput[] = [];
  let portrait = false;
  let camMode: CameraMode = 'top';
  let quality: Quality = isTouch ? 'leve' : 'alta';
  /** Resolução e sombra de agora: começam pela qualidade escolhida e baixam sozinhas se o aparelho sofrer. */
  let perf: Perf = perfStart(1, false);
  let shadowTick = 0;
  let lastDraw = 0;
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
      s.baseY = LEG;
      return;
    }
    c.hips.forEach((h) => (h.rotation.x = -PI / 2 + 0.04));
    c.knees.forEach((kn) => (kn.rotation.x = PI / 2 - 0.04));
    c.root.position.set(s.x, 0.27, s.z);
    s.baseY = 0.27;
    const chair = buildChair(k);
    chair.position.set(s.x, 0, s.z);
    chair.rotation.y = s.face;
    seatGroup.add(chair);
    s.chair = chair;
  }

  function buildSeats(input: SeatInput[]) {
    seats.forEach(disposeSeat);
    seats = [];
    seatsVer++;
    const pos = seatPositions(input.length, portrait);
    input.forEach((inp, i) => {
      const { x, z, face } = pos[i]!;
      const rig = builder.build(inp.body);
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
      const s: Seat = { input: inp, rig, chair: null, card, sel, x, z, face, yaw: 0, tw: 0, lean: 0, baseY: 0, phase: i * 1.7, blinkAt: 1 + Math.random() * 4, g: null };
      sit(s);
      seats.push(s);
    });
    applyQuality();
  }

  const sameLayout = (a: SeatInput[], b: SeatInput[]) => a.length === b.length && a.every((s, i) => s.id === b[i]?.id && s.body === b[i]?.body && s.color === b[i]?.color);
  const seatOf = (id: string | null) => (id ? seats.find((s) => s.input.id === id) : undefined);

  function applyQuality() {
    const on = quality === 'alta';
    room.dust.forEach((d) => (d.visible = on && !reduced));
    perf = perfStart(on ? Math.min(devicePixelRatio, 2) : 1, on);
    applyPerf(true);
  }

  /** Aplica resolução e sombra. Ligar/desligar a sombra recompila os materiais (só quando muda). */
  function applyPerf(force = false) {
    if (force || renderer.shadowMap.enabled !== perf.shadows) {
      renderer.shadowMap.enabled = perf.shadows;
      // A lâmpada não se mexe: a sombra é refeita a cada poucos quadros, não em todos.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      lamp.castShadow = perf.shadows;
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) [].concat(o.material).forEach((m: THREE.Material) => (m.needsUpdate = true));
      });
    }
    renderer.setPixelRatio(perf.ratio);
    resize();
  }

  function buildBeam(A: Seat, B: Seat) {
    const from = new THREE.Vector3(A.x * 0.82, TABLE_Y + 0.6, A.z * 0.82);
    const to = new THREE.Vector3(B.x * 0.82, TABLE_Y + 0.6, B.z * 0.82);
    const mid = from.clone().lerp(to, 0.5);
    mid.y += 0.7 + from.distanceTo(to) * 0.2;
    // Para antes de chegar: a ponta da seta fica na frente de quem responde, sem entrar no boneco.
    beamCurve = new THREE.QuadraticBezierCurve3(from, mid, to);
    beam.geometry.dispose();
    const pts = beamCurve.getPoints(BEAM_SEG).slice(0, Math.round(BEAM_SEG * 0.93));
    beam.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), BEAM_SEG, 0.03, BEAM_RAD, false);
    const end = pts[pts.length - 1]!, dir = beamCurve.getTangent(0.93);
    beamTip.position.copy(end);
    beamTip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }

  function updateBeam(A: Seat | undefined, B: Seat | undefined, since: number) {
    if (!A || !B) {
      beam.visible = beamTip.visible = spark.visible = false;
      beamKey = '';
      return;
    }
    const key = `${A.input.id}>${B.input.id}#${seatsVer}`;
    if (key !== beamKey) {
      beamKey = key;
      buildBeam(A, B);
    }
    const rev = reduced ? 1 : beamReveal(since);
    beam.visible = rev > 0;
    beam.geometry.setDrawRange(0, Math.floor(rev * BEAM_SEG) * BEAM_RAD * 6);
    beamTip.visible = rev >= 1;
    // Forte na hora da pergunta; depois fica de leve, só lembrando quem pergunta para quem.
    beamMat.opacity = since < 3 ? 0.95 : 0.7;
    spark.visible = rev >= 1 && !reduced && !!beamCurve;
    if (spark.visible && beamCurve) beamCurve.getPoint((((since - 0.6) * 0.7) % 1) * 0.93, spark.position);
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

  const headAngles = (c: Rig, x: number, y: number, z: number) => {
    c.root.updateMatrixWorld();
    tmp.set(x, y, z);
    c.root.worldToLocal(tmp);
    return { yaw: Math.atan2(tmp.x, tmp.z), pitch: Math.atan2(1.05 - tmp.y, Math.hypot(tmp.x, tmp.z)) };
  };

  function frame(nowMs: number) {
    raf = 0;
    if (!active) return;
    raf = requestAnimationFrame(frame);
    // Até 60 quadros por segundo: em telas de 120 Hz isso corta o trabalho pela metade.
    if (!frameDue(nowMs - lastDraw, 60)) return;
    lastDraw = nowMs;
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05), t = clock.elapsedTime;
    const next = perfStep(perf, rawDt);
    const changed = next.ratio !== perf.ratio || next.shadows !== perf.shadows;
    perf = next;
    if (changed) applyPerf();
    const A = seatOf(turn.asker), B = seatOf(turn.target);
    const since = t - turn.at;
    const now = performance.now() / 1000;
    seats.forEach((s, i) => {
      const c = s.rig;
      const away = !s.input.connected;
      if (!reduced) breathe(c, t, s.phase);
      const isA = s === A, isB = s === B;
      const talk = !reduced && !!B && ((isA && since < 1.7) || (isB && since > 1.9 && since < 3.6));
      face(c, s, t, dt, talk, isA || isB, away);
      // Para onde a cabeça vira: quem pergunta olha quem responde; os outros olham quem pergunta.
      let fx = 0, fz = 0, scan = 0;
      const focus = s.g ? seatOf(s.g.target) : isA ? B : A && !isA ? A : undefined;
      if (focus) { fx = focus.x; fz = focus.z; }
      else if (isA) scan = Math.sin(t * 0.8) * 0.9;
      let want = scan;
      if (focus) want = THREE.MathUtils.clamp(headAngles(c, fx, 1.4, fz).yaw, -1.2, 1.2);
      s.yaw += (want - s.yaw) * Math.min(1, dt * 5);
      // Na pergunta, o tronco vira junto: quem pergunta aponta o corpo para quem responde, e quem responde se vira de volta.
      const pw = isA && B && !s.g ? pointWeight(since) : 0;
      let twWant = 0;
      if (isA && B) twWant = THREE.MathUtils.clamp(headAngles(c, B.x, 1.1, B.z).yaw * 0.45, -0.6, 0.6) * pw;
      else if (isB && A) twWant = THREE.MathUtils.clamp(headAngles(c, A.x, 1.1, A.z).yaw * 0.35, -0.5, 0.5) * THREE.MathUtils.clamp((since - 0.15) / 0.3, 0, 1);
      s.tw += (twWant - s.tw) * Math.min(1, dt * 6);
      c.torso.rotation.y = s.tw;
      // A cabeça é filha do tronco: desconta o giro dele para continuar olhando o alvo.
      c.head.rotation.y = s.yaw - s.tw;
      // Quem foi chamado dá um pulinho de susto.
      const hop = isB && !reduced && since > 0.15 && since < 0.5 ? Math.sin(((since - 0.15) / 0.35) * PI) * 0.06 : 0;
      c.root.position.y = s.baseY + hop;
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
        c.torso.rotation.y = s.tw + twist;
        c.head.rotation.y = THREE.MathUtils.lerp(s.yaw - s.tw, gaze.yaw - twist - s.tw, gaze.w);
        if (gaze.w > 0.01) c.head.rotation.x = gaze.pitch * 0.8 * gaze.w;
      }
      let pose: Pose = REST, yawT = 0, poseL: Pose = REST, yawL = 0;
      if (pw > 0.5 && B) {
        // Aponta com o braço do lado de quem responde (o ombro gira no tronco, que já virou).
        const y = THREE.MathUtils.clamp(headAngles(c, B.x, 1.15, B.z).yaw - s.tw, -1.3, 1.3);
        if (y >= 0) [pose, yawT] = [POINT_POSE, y];
        else [poseL, yawL] = [POINT_POSE, y];
      }
      if (s.g) {
        s.g.t += dt;
        const tg = seatOf(s.g.target);
        if (s.g.t > GESTURES[s.g.name].dur || !tg) s.g = null;
        else {
          yawT = THREE.MathUtils.clamp(headAngles(c, tg.x, 1.1 + 0.05, tg.z).yaw - s.tw, -1.3, 1.3);
          pose = gesturePose(s.g.name, s.g.t);
        }
      }
      const kk = Math.min(1, dt * 9);
      setArm(c.arm.R, pose, kk, yawT);
      setArm(c.arm.L, poseL, kk, yawL);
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
    updateBeam(A, B, since);
    if (!reduced) askRing.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
    room.dust.forEach((d) => {
      d.rotation.y = t * 0.03;
      d.position.y = Math.sin(t * 0.4) * 0.05;
    });
    room.tick.forEach((f) => f(t));
    placeCamera(t);
    if (perf.shadows && shadowTick++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, cam);
    if (frameCb) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const tags: Record<string, TagPos> = {};
      seats.forEach((s, i) => {
        s.rig.head.getWorldPosition(tmp);
        tmp.y += 0.62;
        tmp.project(cam);
        const depth = Math.hypot(cam.position.x - s.x, cam.position.z - s.z);
        tags[s.input.id] = { x: ((tmp.x + 1) / 2) * w, y: ((1 - tmp.y) / 2) * h, visible: tmp.z < 1 && !(camMode === 'pov' && i === 0), depth };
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
      lastDraw = 0;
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
      beamMat.color.set(color);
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
      beam.geometry.dispose();
      beamMat.dispose();
      envTex.dispose();
      k.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
