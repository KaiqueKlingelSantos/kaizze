/**
 * Os bonecos da mesa 3D: esqueleto (pernas que sentam, braços articulados
 * para os gestos, rosto que pisca e fala) e os corpos desenhados.
 */
import * as THREE from 'three';
import type { BodyKind } from '../avatars3d';
import { createMoreBodies } from './bodies';
import { PI, seeded, type Kit, type V3 } from './kit';

export interface Arm {
  sh: THREE.Group;
  el: THREE.Group;
  wr: THREE.Group;
  idx: THREE.Group;
  mid: THREE.Group;
  th: THREE.Group;
  h: THREE.Group;
  /** -1 esquerdo, 1 direito. */
  s: number;
  hs: number;
}

export interface Rig {
  root: THREE.Group;
  legs: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  lids: THREE.Mesh[];
  blink: THREE.Mesh[];
  mouth: THREE.Mesh[];
  brows: THREE.Mesh[];
  extras: ((t: number) => void)[];
  arm: Record<'L' | 'R', Arm>;
  hips: THREE.Group[];
  knees: THREE.Group[];
  hasLegs: boolean;
  screen?: (closed: boolean, talk: boolean, t: number) => void;
}

/** Altura do quadril até a sola: o boneco em pé fica com o quadril nessa altura. */
export const LEG = 0.4625;

export interface ArmOpts { y?: number; x?: number; cuff?: THREE.Material; bell?: string; r?: number; up?: number; fore?: number; joint?: THREE.Material; hs?: number }
export interface EyeOpts { yaw?: number; pitch?: number; r?: number; iris?: string; lid?: THREE.Material; sink?: number; tilt?: number }
export interface BrowOpts { yaw?: number; pitch?: number; w?: number; t?: number; tilt?: number }
export interface SmileOpts { pitch?: number; w?: number; depth?: number; color?: string; r?: number; open?: boolean; skew?: number }

/** Peças comuns que os corpos usam para montar esqueleto, rosto e roupa. */
export interface Parts {
  rig(headY?: number): Rig;
  legs(p: Rig, pants: THREE.Material, shoe: THREE.Material, sole?: string, knee?: THREE.Material): void;
  arms(p: Rig, sleeve: THREE.Material, hand: THREE.Material, o?: ArmOpts): void;
  eyes(p: Rig, R: number, o?: EyeOpts): void;
  brows(p: Rig, R: number, color: string, o?: BrowOpts): void;
  smile(p: Rig, R: number, o?: SmileOpts): void;
  mouthAt(p: Rig, R: number, yaw: number, pitch: number, out: number, size: number, color: string, sy: number): void;
  blush(p: Rig, R: number, yaw?: number, pitch?: number): void;
  finish(p: Rig): Rig;
}

export function createBuilder(k: Kit) {
  const { M, glow, add, mesh, stick, onHead, sph, cap, cyl, cone, tor, lathe, tube, rbox, starGeo, shaped, SEG, bake, tex } = k;

  function rig(headY = 1.0): Rig {
    const root = new THREE.Group();
    const legs = new THREE.Group();
    const torso = new THREE.Group();
    const head = new THREE.Group();
    root.add(legs, torso);
    head.position.y = headY;
    torso.add(head);
    return { root, legs, torso, head, lids: [], blink: [], mouth: [], brows: [], extras: [], arm: {} as Record<'L' | 'R', Arm>, hips: [], knees: [], hasLegs: false };
  }

  function legs(p: Rig, pants: THREE.Material, shoe: THREE.Material, sole = '#120e18', knee?: THREE.Material) {
    p.hasLegs = true;
    for (const s of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.x = 0.12 * s;
      p.legs.add(hip);
      p.hips.push(hip);
      add(hip, cap(0.1, 0.1), pants, [0, -0.1, 0]);
      const kn = new THREE.Group();
      kn.position.y = -0.2;
      hip.add(kn);
      p.knees.push(kn);
      add(kn, sph(0.096), knee || pants);
      add(kn, cap(0.09, 0.06), pants, [0, -0.07, 0]);
      add(kn, rbox(0.19, 0.12, 0.29, 0.05), shoe, [0, -0.19, 0.05]);
      add(kn, rbox(0.2, 0.035, 0.3, 0.014), M.matte(sole), [0, -0.245, 0.05]);
    }
  }

  function finger(parent: THREE.Object3D, x: number, len: number, m: THREE.Material, r = 0.021) {
    const g = new THREE.Group();
    g.position.set(x, -0.085, 0);
    parent.add(g);
    add(g, cap(r, len), m, [0, -len / 2 - 0.012, 0], null, null, true);
    return g;
  }

  /** Braço articulado: ombro, cotovelo, pulso e mão com indicador, médio e polegar. */
  function arms(p: Rig, sleeve: THREE.Material, hand: THREE.Material, o: ArmOpts = {}) {
    const { y = 0.52, x = 0.3, cuff, bell, r = 0.07, up = 0.19, fore = 0.17, joint, hs = 1 } = o;
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(x * s, y, 0);
      sh.rotation.order = 'YXZ';
      sh.rotation.z = 0.14 * s;
      p.torso.add(sh);
      add(sh, sph(r * 1.12), joint || sleeve);
      add(sh, cyl(r, r * 0.92, up, 16), sleeve, [0, -up / 2, 0]);
      const el = new THREE.Group();
      el.position.y = -up;
      el.rotation.x = -0.3;
      sh.add(el);
      add(el, sph(r * 0.95), joint || sleeve);
      if (bell) add(el, cyl(r * 0.9, r * 2.2, fore + 0.05, SEG, true), M.cloth(bell, { side: THREE.DoubleSide }), [0, -fore / 2 - 0.01, 0]);
      else add(el, cyl(r * 0.92, r * 0.82, fore, 16), sleeve, [0, -fore / 2, 0]);
      if (cuff) add(el, tor(r * 0.88, 0.02), cuff, [0, -fore + 0.015, 0], null, [PI / 2, 0, 0]);
      const wr = new THREE.Group();
      wr.position.y = -fore - 0.015;
      el.add(wr);
      const h = new THREE.Group();
      h.scale.setScalar(hs);
      wr.add(h);
      add(h, sph(0.066), hand, [0, -0.048, 0], [1, 1.05, 0.82]);
      add(h, sph(0.05), hand, [0.008 * s, -0.1, -0.014], [1.05, 0.7, 0.8]);
      const idx = finger(h, -0.026 * s, 0.068, hand), mid = finger(h, 0.014 * s, 0.072, hand);
      const th = new THREE.Group();
      th.position.set(-0.048 * s, -0.04, 0.018);
      h.add(th);
      add(th, cap(0.022, 0.048), hand, [0, 0, 0.042], null, [PI / 2, 0, 0], true);
      p.arm[s < 0 ? 'L' : 'R'] = { sh, el, wr, idx, mid, th, s, h, hs };
    }
  }

  function eyes(p: Rig, R: number, o: EyeOpts = {}) {
    const { yaw = 0.33, pitch = 0.06, r = 0.09, iris = '#3b2a1a', lid, sink = 0.4, tilt = 0 } = o;
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      stick(p.head, R, yaw * s, pitch, -r * sink, g, tilt * s);
      add(g, sph(r), M.gloss('#fbfbff'), [0, 0, 0], [1, 1.1, 0.8]);
      add(g, sph(r * 0.62, 20, 14), M.gloss(iris), [0, -r * 0.04, r * 0.57], [1, 1.1, 0.45]);
      add(g, sph(r * 0.32, 16, 12), M.gloss('#05060c'), [0, -r * 0.04, r * 0.75], [1, 1.1, 0.4]);
      add(g, sph(r * 0.14, 10, 8), glow('#ffffff', 2.2), [-r * 0.24, r * 0.3, r * 0.84]);
      if (lid) {
        const l = add(g, new THREE.SphereGeometry(r * 1.08, 24, 12, 0, PI * 2, 0, PI / 2), lid, [0, 0, 0], [1, 1.1, 0.86], null, true);
        l.userData.open = -0.85;
        l.rotation.x = -0.85;
        p.lids.push(l);
      }
    }
  }

  function brows(p: Rig, R: number, color: string, o: BrowOpts = {}) {
    const { yaw = 0.33, pitch = 0.3, w = 0.11, t = 0.022, tilt = 0.15 } = o;
    for (const s of [-1, 1]) {
      const b = stick(p.head, R, yaw * s, pitch, 0.005, mesh(cap(t, w), M.matte(color), null, true), PI / 2 - tilt * s);
      b.userData.y = b.position.y;
      p.brows.push(b);
    }
  }

  function smile(p: Rig, R: number, o: SmileOpts = {}) {
    const { pitch = -0.32, w = 0.2, depth = 0.07, color = '#5a2430', r = 0.013, open = true, skew = 0 } = o;
    const pts = [-1, -0.5, 0, 0.5, 1].map((t): V3 => {
      const v = onHead(R, t * w + skew, pitch - (1 - t * t) * depth, 0.002);
      return [v.x, v.y, v.z];
    });
    add(p.head, tube(pts, r, 16), M.matte(color));
    if (open) mouthAt(p, R, skew, pitch - depth * 0.7, -0.02, 0.07, '#3a1220', 0.55);
  }

  function mouthAt(p: Rig, R: number, yaw: number, pitch: number, out: number, size: number, color: string, sy: number) {
    const m = stick(p.head, R, yaw, pitch, out, mesh(sph(size), M.matte(color), [1, 0.0001, 0.5], true));
    m.userData.sy = sy;
    p.mouth.push(m);
  }

  function blush(p: Rig, R: number, yaw = 0.55, pitch = -0.16) {
    for (const s of [-1, 1]) stick(p.head, R, yaw * s, pitch, -0.004, mesh(sph(0.07, 16, 10), M.blush(), [1, 0.62, 0.12], true));
  }

  function finish(p: Rig): Rig {
    p.blink.forEach((e) => (e.userData.keep = true));
    bake(p.root);
    p.blink.forEach((e) => (e.userData.sy = e.scale.y));
    return p;
  }

  /* ================= os corpos ================= */
  function agente(coatColor = '#4a3bc4'): Rig {
    const p = rig(1.0);
    const coat = M.cloth(coatColor);
    const shade = new THREE.Color(coatColor).multiplyScalar(0.78).getStyle();
    const coatD = M.cloth(shade);
    const lapel = M.cloth(new THREE.Color(coatColor).lerp(new THREE.Color('#ffffff'), 0.18).getStyle());
    const glove = M.plastic('#1b2252', { roughness: 0.5 });
    const skin = M.skin('#f0c3a0');
    const T = p.torso, H = p.head;
    legs(p, M.cloth('#1b2252'), M.plastic('#15193a', { roughness: 0.25, clearcoat: 1 }));
    add(T, lathe([[0, -0.3], [0.39, -0.3], [0.37, -0.05], [0.31, 0.24], [0.33, 0.44], [0.3, 0.58], [0.2, 0.66], [0, 0.68]]), coat);
    add(T, cyl(0.322, 0.322, 0.065), coatD, [0, 0.24, 0]);
    add(T, rbox(0.11, 0.085, 0.03, 0.012), M.metal('#e0c77e', 0.3), [0, 0.24, 0.325]);
    add(T, rbox(0.065, 0.04, 0.036, 0.008), coatD, [0, 0.24, 0.33]);
    for (const s of [-1, 1]) {
      add(T, rbox(0.12, 0.27, 0.02, 0.008), lapel, [0.095 * s, 0.47, 0.3], null, [-0.28, 0.12 * s, 0.42 * s]);
      for (const y of [0.36, 0.12]) add(T, sph(0.024), M.plastic('#a396ff'), [0.1 * s, y, y > 0.2 ? 0.318 : 0.33]);
      add(T, rbox(0.14, 0.035, 0.022, 0.01), coatD, [0.18 * s, 0.05, 0.315], null, [0, 0.45 * s, 0]);
      add(T, rbox(0.03, 0.09, 0.02, 0.008), coatD, [0.26 * s, 0.24, 0.22], null, [0, 0.9 * s, 0]);
    }
    add(T, lathe([[0.17, 0], [0.21, 0.08], [0.27, 0.17], [0.25, 0.18], [0.19, 0.09], [0.15, 0]]), M.cloth(lapel.color.getStyle(), { side: THREE.DoubleSide }), [0, 0.6, 0]);
    arms(p, coat, glove, { cuff: coatD });
    const R = 0.36;
    add(H, sph(R), skin);
    add(H, sph(R * 0.99), M.cloth('#2a1a14', { bumpMap: tex.noise() }), [0, 0.03, -0.05], [1, 0.95, 0.95]);
    for (const s of [-1, 1]) add(H, sph(0.07), skin, [0.35 * s, -0.03, 0], [0.45, 1, 0.8]);
    stick(H, R, 0, -0.08, -0.015, mesh(sph(0.055), skin, [1, 0.9, 1]));
    smile(p, R, { w: 0.13, depth: 0.03, pitch: -0.36, skew: 0.05 });
    brows(p, R, '#2a1a14', { pitch: 0.3, yaw: 0.3, tilt: -0.2 });
    const lens = M.gloss('#0b0f26');
    for (const s of [-1, 1]) stick(H, R, 0.3 * s, 0.06, 0.01, mesh(rbox(0.15, 0.095, 0.035, 0.03), lens));
    stick(H, R, 0, 0.08, 0.025, mesh(cyl(0.008, 0.008, 0.07, 8), M.metal('#c9c9d6'), null), PI / 2);
    for (const s of [-1, 1]) add(H, tube([[0.37 * s, 0.07, 0.12], [0.38 * s, 0.07, -0.02], [0.35 * s, 0.03, -0.1]], 0.007, 8), M.metal('#c9c9d6'));
    const hat = new THREE.Group();
    hat.position.y = 0.26;
    hat.rotation.set(0.1, 0, -0.08);
    H.add(hat);
    const felt = M.cloth('#1b2252', { bumpScale: 0.2 });
    add(hat, lathe([[0.27, 0], [0.48, -0.012], [0.53, 0.015], [0.545, 0.04], [0.51, 0.025], [0.27, 0.02]], 48), M.cloth('#1b2252', { side: THREE.DoubleSide, bumpScale: 0.2 }));
    add(hat, lathe([[0.275, 0], [0.295, 0.13], [0.275, 0.25], [0.2, 0.3], [0.08, 0.27], [0, 0.275]], 40), felt);
    add(hat, cyl(0.288, 0.296, 0.06, 40), M.cloth('#f38ad9', { bumpScale: 0.2 }), [0, 0.035, 0]);
    add(hat, sph(0.05), M.cloth('#ffb3ea'), [0.27, 0.07, 0.1], [0.35, 1.6, 0.5], [0, 0, -0.5]);
    return finish(p);
  }

  function zorg(): Rig {
    const p = rig(1.02), green = M.plastic('#6FB57D', { roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#e2ffd8') }), suit = M.cloth('#2a3870'), T = p.torso, H = p.head;
    legs(p, suit, M.plastic('#a396ff'));
    add(T, lathe([[0, -0.05], [0.3, -0.05], [0.33, 0.15], [0.31, 0.42], [0.26, 0.58], [0.15, 0.65], [0, 0.66]]), suit);
    add(T, tor(0.17, 0.03), M.metal('#c9d2ea', 0.25), [0, 0.63, 0], null, [PI / 2, 0, 0]);
    add(T, cyl(0.06, 0.06, 0.02, 24), glow('#4cc38a', 1.8), [0, 0.4, 0.3], null, [PI / 2, 0, 0]);
    add(T, tor(0.07, 0.012), M.metal('#c9d2ea', 0.25), [0, 0.4, 0.3]);
    add(T, cyl(0.335, 0.335, 0.06), M.cloth('#1b2252'), [0, 0.08, 0]);
    for (const x of [-0.18, 0.18]) add(T, rbox(0.09, 0.08, 0.05, 0.015), M.plastic('#a396ff'), [x, 0.08, 0.3], null, [0, x * 2, 0]);
    arms(p, suit, green, { cuff: M.plastic('#a396ff') });
    const R = 0.44;
    add(H, shaped(sph(R), (v) => { if (v.y < 0) { const kk = 1 + v.y * 1.05; v.x *= kk; v.z *= kk; } v.y *= 1.06; v.x *= 1.06; }), green);
    for (const s of [-1, 1]) {
      const e = stick(H, R, 0.42 * s, 0.03, -0.05, mesh(sph(0.13), M.gloss('#0d1414'), [1.3, 0.78, 0.55]), 0.5 * s);
      p.blink.push(e);
      for (const [dx, dy, rr] of ([[-0.07, 0.05, 0.026], [0.04, -0.03, 0.013]] as const)) p.blink.push(stick(H, R, 0.42 * s + dx, 0.02 + dy, 0.03, mesh(sph(rr, 10, 8), glow('#ffffff', 2.2), null, true)));
    }
    for (const [y, pi, rr] of ([[0.5, 0.55, 0.03], [-0.3, 0.7, 0.022], [0.2, 0.85, 0.026], [-0.6, 0.6, 0.018]] as const)) stick(H, R, y, pi, -0.006, mesh(sph(rr, 12, 8), M.plastic('#4f9a5f'), [1, 1, 0.3]));
    for (const s of [-1, 1]) stick(H, R * 0.86, 0.05 * s, -0.2, 0, mesh(sph(0.012, 8, 6), M.matte('#2F6B3A')));
    smile(p, R * 0.8, { pitch: -0.42, w: 0.16, depth: 0.05, color: '#2F6B3A' });
    blush(p, R * 0.9, 0.55, -0.25);
    return finish(p);
  }

  function floco(): Rig {
    const p = rig(1.0), snow = M.snow(), coal = M.gloss('#1c1c26'), red = M.cloth('#C2343A'), T = p.torso, H = p.head;
    add(T, sph(0.44), snow, [0, -0.02, 0]);
    add(T, sph(0.31), snow, [0, 0.46, 0]);
    for (const [y, z] of ([[0.56, 0.28], [0.42, 0.305], [0.12, 0.42]] as const)) add(T, sph(0.032), coal, [0, y, z]);
    add(T, tor(0.25, 0.07, PI * 2, 12, 40), red, [0, 0.7, 0], null, [PI / 2, 0, 0]);
    add(T, rbox(0.12, 0.32, 0.045, 0.02), red, [0.13, 0.52, 0.25], null, [-0.2, 0, 0.18]);
    for (let i = 0; i < 4; i++) add(T, cyl(0.008, 0.008, 0.05, 6), red, [0.09 + i * 0.028, 0.34, 0.29], null, [-0.2, 0, 0.18]);
    add(T, tor(0.255, 0.015, PI * 2, 8, 40), M.cloth('#f4f7fc'), [0, 0.73, 0], null, [PI / 2, 0, 0]);
    arms(p, M.matte('#6b4a2e'), M.cloth('#C2343A'), { r: 0.022, x: 0.27, y: 0.5, joint: M.matte('#6b4a2e') });
    const R = 0.34;
    add(H, sph(R), snow);
    for (const s of [-1, 1]) {
      p.blink.push(stick(H, R, 0.3 * s, 0.08, -0.01, mesh(sph(0.048), coal)));
      p.blink.push(stick(H, R, 0.3 * s - 0.03, 0.12, 0.03, mesh(sph(0.012, 8, 6), glow('#ffffff', 2), null, true)));
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4 - 0.5;
      stick(H, R, t * 0.4, -0.3 - (1 - (2 * t) ** 2) * 0.06, -0.005, mesh(sph(0.022, 10, 8), coal));
    }
    const carrot = stick(H, R, 0, -0.06, -0.02, new THREE.Group());
    add(carrot, lathe([[0, 0], [0.055, 0.01], [0.052, 0.1], [0.036, 0.2], [0.012, 0.3], [0, 0.32]], 20), M.plastic('#E8873A', { roughness: 0.55 }), [0, 0, 0], null, [PI / 2, 0, 0]);
    for (const z of [0.09, 0.17]) add(carrot, tor(0.048 - z * 0.1, 0.005, PI * 2, 6, 20), M.matte('#c96a24'), [0, 0, z]);
    blush(p, R, 0.55, -0.14);
    mouthAt(p, R, 0, -0.36, -0.02, 0.06, '#2a2a35', 0.5);
    const hat = new THREE.Group();
    hat.position.y = 0.27;
    hat.rotation.z = 0.1;
    H.add(hat);
    const satin = M.plastic('#22232F', { roughness: 0.3, sheen: 0.6, sheenColor: new THREE.Color('#6a6a90') });
    add(hat, lathe([[0.24, 0], [0.4, -0.01], [0.43, 0.02], [0.4, 0.025], [0.24, 0.02]], 44), M.plastic('#22232F', { roughness: 0.3, side: THREE.DoubleSide }));
    add(hat, cyl(0.24, 0.26, 0.4, 40), satin, [0, 0.21, 0]);
    add(hat, cyl(0.262, 0.265, 0.085, 40), red, [0, 0.06, 0]);
    for (const [x, z, ry] of ([[0.18, 0.17, 0.6], [0.22, 0.1, 0.9]] as const)) add(hat, sph(0.05), M.plastic('#2f8f4e'), [x, 0.08, z], [1, 0.35, 0.5], [0, ry, 0.4]);
    for (const [x, y, z] of [[0.2, 0.1, 0.17], [0.215, 0.11, 0.14], [0.19, 0.12, 0.15]] as V3[]) add(hat, sph(0.018, 10, 8), M.gloss('#d61f3a'), [x, y, z]);
    return finish(p);
  }

  function cavaleira(): Rig {
    const p = rig(1.0), steel = M.metal('#d4dbea', 0.34), dark = M.metal('#9aa4ba', 0.42), gold = M.metal('#e3c06a', 0.25), T = p.torso, H = p.head;
    legs(p, M.metal('#7d879e', 0.5), steel);
    add(T, lathe([[0, -0.05], [0.3, -0.05], [0.33, 0.14], [0.33, 0.38], [0.29, 0.55], [0.17, 0.64], [0, 0.66]]), steel);
    for (const y of [0, -0.1]) add(T, lathe([[0.31, 0.02], [0.37, -0.1], [0.35, -0.11], [0.29, 0.01]]), dark, [0, y, 0]);
    add(T, cyl(0.34, 0.34, 0.06), M.cloth('#5a3420'), [0, 0.1, 0]);
    add(T, rbox(0.08, 0.07, 0.03, 0.01), gold, [0, 0.1, 0.34]);
    add(T, rbox(0.24, 0.4, 0.02, 0.008), M.cloth('#C2343A'), [0, -0.1, 0.345], null, [-0.12, 0, 0]);
    add(T, rbox(0.09, 0.09, 0.03, 0.012), gold, [0, 0.38, 0.335], null, [0, 0, PI / 4]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) add(T, new THREE.SphereGeometry(0.17 - i * 0.02, 24, 10, 0, PI * 2, 0, PI / 2.1), i % 2 ? dark : steel, [0.29 * s, 0.58 - i * 0.06, 0], [1, 0.7, 1], [0, 0, -0.45 * s]);
      for (let i = 0; i < 4; i++) add(T, sph(0.015, 8, 6), gold, [0.3 * s + Math.cos(i) * 0.06 * s, 0.64, Math.sin(i * 1.4) * 0.1]);
    }
    arms(p, M.metal('#7d879e', 0.55), steel, { cuff: dark });
    const R = 0.4;
    add(H, shaped(sph(R), (v) => { v.y *= 1.1; if (v.y < -0.1) { v.x *= 1.02; v.z *= 1.02; } }), M.metal('#d8dfee', 0.3));
    add(H, rbox(0.46, 0.06, 0.07, 0.02), M.matte('#0a0d16'), [0, 0.04, 0.37]);
    for (const s of [-1, 1]) p.blink.push(add(H, sph(0.022, 10, 8), glow('#ffd59a', 2.2), [0.1 * s, 0.04, 0.4]));
    add(H, rbox(0.035, 0.44, 0.06, 0.015), dark, [0, -0.05, 0.4]);
    add(H, tor(0.445, 0.03, PI, 10, 40), dark, [0, 0.03, 0], null, [0, PI / 2, 0]);
    for (let i = 0; i < 6; i++) add(H, cyl(0.011, 0.011, 0.03, 8), M.matte('#0a0d16'), [0.09 + (i % 3) * 0.05, -0.17 - Math.floor(i / 3) * 0.05, 0.37], null, [PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const a = -PI / 2 + (i * PI) / 6;
      add(H, sph(0.018, 8, 6), gold, [Math.cos(a) * 0.405, -0.24, Math.sin(a) * 0.405]);
    }
    const plume = new THREE.Group();
    plume.position.set(0, 0.42, 0);
    H.add(plume);
    for (let i = 0; i < 8; i++) {
      const t = i / 7, a = -0.2 - t * 2.2;
      add(plume, sph(0.11), M.cloth(i % 2 ? '#e04a52' : '#b8303a', { bumpScale: 0.3 }), [0, Math.cos(-a) * 0.22 * t + 0.04, -Math.sin(-a) * 0.3 * t - 0.02], [0.32 - t * 0.1, 1, 0.55], [a, 0, 0]);
    }
    return finish(p);
  }

  function arcano(): Rig {
    const p = rig(1.0), robe = M.cloth('#ffffff', { map: tex.robe(), bumpScale: 0.3 }), gold = M.metal('#e3c06a', 0.25), skin = M.skin('#f5cda8'), beard = M.fur('#eef0f5'), T = p.torso, H = p.head;
    add(T, lathe([[0, -0.45], [0.43, -0.45], [0.4, -0.2], [0.31, 0.2], [0.22, 0.5], [0.16, 0.62], [0, 0.64]]), robe);
    add(T, tor(0.425, 0.02, PI * 2, 8, 48), gold, [0, -0.43, 0], null, [PI / 2, 0, 0]);
    // Faixa dourada deitada no manto (que afina para cima): inclina para trás, não para a frente.
    add(T, rbox(0.05, 1.0, 0.02, 0.008), gold, [0, 0.04, 0.325], null, [-0.25, 0, 0]);
    add(T, cyl(0.31, 0.31, 0.05), M.cloth('#7a5bd6'), [0, 0.2, 0]);
    add(T, starGeo(0.045, 0.01), gold, [0, 0.2, 0.315]);
    arms(p, M.cloth('#3B4BB5'), skin, { bell: '#3B4BB5' });
    const staff = new THREE.Group();
    staff.position.set(0, -0.06, 0.02);
    // O antebraço fica quase na horizontal no repouso (REST): o cajado compensa e fica em pé.
    staff.rotation.x = 1.4;
    p.arm.L.wr.add(staff);
    add(staff, cyl(0.02, 0.024, 1.25, 12), M.matte('#5a3a22'), [0, 0.2, 0]);
    add(staff, tor(0.035, 0.012), gold, [0, 0.78, 0], null, [PI / 2, 0, 0]);
    const gem = add(staff, new THREE.OctahedronGeometry(0.07), glow('#a396ff', 2.4), [0, 0.9, 0], [1, 1.5, 1], null, true);
    p.extras.push((t) => {
      gem.rotation.y = t * 1.5;
      gem.position.y = 0.9 + Math.sin(t * 2) * 0.02;
    });
    const R = 0.34;
    add(H, sph(R), skin);
    for (const s of [-1, 1]) add(H, sph(0.065), skin, [0.33 * s, -0.02, 0], [0.45, 1, 0.8]);
    eyes(p, R, { r: 0.07, iris: '#3a6bd8', lid: skin, pitch: 0.06, yaw: 0.3 });
    for (const s of [-1, 1]) stick(H, R, 0.3 * s, 0.06, 0.035, mesh(tor(0.07, 0.008, PI * 2, 6, 28), gold));
    stick(H, R, 0, 0.09, 0.05, mesh(cyl(0.006, 0.006, 0.07, 6), gold), PI / 2);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const b = stick(H, R, (0.22 + i * 0.07) * s, 0.26 + i * 0.02, 0.01, mesh(sph(0.035, 12, 8), beard, null, true));
        b.userData.y = b.position.y;
        p.brows.push(b);
      }
    stick(H, R, 0, -0.05, -0.02, mesh(sph(0.075), skin, [1, 0.9, 1.05]));
    const r = seeded(77);
    for (let i = 0; i < 34; i++) {
      const t = r(), a = (r() - 0.5) * 2.4, rad = 0.24 * (1 - t * 0.75);
      add(H, sph(0.065 + (1 - t) * 0.045, 14, 10), beard, [Math.sin(a) * rad, -0.17 - t * 0.5, Math.cos(a) * rad * 0.7 + 0.17 - t * 0.04]);
    }
    for (const s of [-1, 1]) add(H, tube([[0, -0.16, 0.33], [0.08 * s, -0.18, 0.33], [0.16 * s, -0.14, 0.28], [0.19 * s, -0.07, 0.25]], 0.028, 12), beard);
    mouthAt(p, R, 0, -0.34, 0, 0.05, '#3a1220', 0.6);
    const hat = new THREE.Group();
    hat.position.y = 0.24;
    hat.rotation.z = 0.05;
    H.add(hat);
    add(hat, lathe([[0.3, 0], [0.55, -0.025], [0.57, 0], [0.54, 0.015], [0.3, 0.025]], 48), M.cloth('#2E3C9E', { side: THREE.DoubleSide }));
    add(hat, shaped(cone(0.34, 0.85, 36), (v) => { const t = (v.y + 0.425) / 0.85; v.x -= t * t * 0.28; v.z -= t * t * 0.06; v.y -= t * t * 0.04; }), M.cloth('#ffffff', { map: tex.robe(), bumpScale: 0.3 }), [0, 0.42, 0]);
    add(hat, cyl(0.315, 0.335, 0.06, 40), gold, [0, 0.04, 0]);
    add(hat, starGeo(0.06, 0.015), glow('#E8B85A', 0.9), [0, 0.06, 0.34]);
    add(hat, sph(0.04), glow('#E8B85A', 1.2), [-0.27, 0.8, -0.06]);
    return finish(p);
  }

  function kitsune(): Rig {
    const p = rig(1.0), fur = M.fur('#d8783a'), cream = M.fur('#f0e2c8'), gi = M.cloth('#2E474D'), T = p.torso, H = p.head;
    legs(p, gi, M.plastic('#1a2326'));
    add(T, lathe([[0, -0.05], [0.3, -0.05], [0.33, 0.14], [0.31, 0.42], [0.25, 0.58], [0.14, 0.65], [0, 0.66]]), gi);
    for (const s of [-1, 1]) add(T, rbox(0.07, 0.34, 0.02, 0.008), M.cloth('#f0e2c8'), [0.06 * s, 0.48, 0.29], null, [-0.3, 0, 0.5 * s]);
    add(T, cyl(0.335, 0.335, 0.08), M.cloth('#C2343A'), [0, 0.14, 0]);
    add(T, sph(0.05), M.cloth('#C2343A'), [0.14, 0.14, 0.3]);
    for (const s of [-1, 1]) add(T, rbox(0.06, 0.18, 0.02, 0.008), M.cloth('#C2343A'), [0.14 + 0.04 * s, 0.03, 0.32], null, [-0.1, 0, 0.25 * s]);
    arms(p, gi, cream, { cuff: M.cloth('#f0e2c8') });
    const tail = new THREE.Group();
    tail.position.set(0, 0.05, -0.28);
    p.root.add(tail);
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      add(tail, sph(0.1 + Math.sin(t * PI) * 0.1, 20, 14), t > 0.78 ? cream : fur, [Math.sin(t * 1.8) * 0.22, t * 0.58, -Math.sin(t * PI * 0.8) * 0.3]);
    }
    p.extras.push((t) => {
      tail.rotation.z = Math.sin(t * 1.6) * 0.18;
      tail.rotation.y = Math.sin(t * 0.8) * 0.1;
    });
    const R = 0.4;
    add(H, shaped(sph(R), (v) => { v.x *= 1.06; v.y *= 0.95; if (v.y < 0) v.x *= 1 - v.y * 0.25; }), fur);
    stick(H, R, 0, -0.2, -0.1, mesh(sph(0.21), cream, [1.05, 0.78, 1.3]));
    stick(H, R, 0, -0.12, 0.1, mesh(sph(0.05), M.gloss('#141016'), [1.2, 0.85, 1]));
    for (const s of [-1, 1]) add(H, tube([[0, -0.2, 0.45], [0.04 * s, -0.24, 0.44], [0.08 * s, -0.21, 0.42]], 0.01, 8), M.matte('#3a2820'));
    mouthAt(p, R, 0, -0.38, 0.02, 0.05, '#5a1828', 0.55);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(H, tube([[0.12 * s, -0.15 - i * 0.025, 0.36], [0.3 * s, -0.13 - i * 0.05, 0.33]], 0.004, 6), M.matte('#4a3020'));
    eyes(p, R, { r: 0.08, iris: '#d9a23a', lid: fur, yaw: 0.34, pitch: 0.04, tilt: -0.2 });
    brows(p, R, '#7a3a18', { pitch: 0.28, yaw: 0.32, w: 0.07, t: 0.018, tilt: -0.3 });
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(0.23 * s, 0.3, -0.02);
      ear.rotation.set(-0.1, 0, -0.38 * s);
      ear.scale.setScalar(0.8);
      H.add(ear);
      add(ear, cone(0.15, 0.34, 24), fur, [0, 0.12, 0], [1, 1, 0.55]);
      add(ear, cone(0.09, 0.22, 20), M.fur('#3a2820'), [0, 0.1, 0.045], [1, 1, 0.35]);
      add(ear, cone(0.06, 0.16, 16), cream, [0, 0.06, 0.06], [1, 1, 0.4]);
      for (let i = 0; i < 2; i++) add(H, cone(0.07, 0.22, 16), cream, [0.36 * s, -0.12 - i * 0.07, 0.08], null, [0, 0, (1.9 + i * 0.3) * s]);
    }
    for (let i = -1; i <= 1; i++) add(H, cone(0.05, 0.16, 12), fur, [i * 0.07, 0.38, 0.12], null, [0.5, 0, -i * 0.3]);
    return finish(p);
  }

  function k7(): Rig {
    const p = rig(1.06), paint = M.paint('#8d9bb6'), darkM = M.metal('#3e4a60', 0.4), T = p.torso, H = p.head;
    legs(p, darkM, paint, '#1b2030', paint);
    add(T, rbox(0.6, 0.58, 0.44, 0.1), paint, [0, 0.3, 0]);
    add(T, rbox(0.36, 0.22, 0.03, 0.03), M.gloss('#0b1226'), [0, 0.35, 0.215]);
    const stripMat = M.glow('#7ef0ff', 1.6).clone();
    add(T, rbox(0.26, 0.03, 0.01, 0.008), stripMat, [0, 0.42, 0.233], null, null, true);
    p.extras.push((t) => (stripMat.emissiveIntensity = 1 + Math.sin(t * 3) * 0.7));
    ['#ff7a7d', '#ffb547', '#4cc38a'].forEach((c, i) => add(T, cyl(0.025, 0.025, 0.02, 16), glow(c, 1.4), [-0.08 + i * 0.08, 0.3, 0.232], null, [PI / 2, 0, 0]));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(T, rbox(0.02, 0.2, 0.05, 0.008), M.matte('#2a3348'), [0.305 * s, 0.3, -0.08 + i * 0.08]);
    for (const [x, y] of ([[-0.24, 0.55], [0.24, 0.55], [-0.24, 0.06], [0.24, 0.06]] as const)) add(T, sph(0.018, 8, 6), M.metal('#d8deea', 0.2), [x, y, 0.215]);
    add(T, cyl(0.12, 0.14, 0.14, 20), darkM, [0, 0.65, 0]);
    arms(p, paint, darkM, { x: 0.36, y: 0.5, r: 0.058, joint: darkM });
    add(H, rbox(0.74, 0.58, 0.56, 0.12), paint);
    add(H, rbox(0.62, 0.38, 0.04, 0.07), M.gloss('#0b1226'), [0, -0.01, 0.275]);
    let g: CanvasRenderingContext2D | null = null;
    const screenTex = k.canvasTex(128, 64, (ctx) => (g = ctx));
    const screen = add(H, new THREE.PlaneGeometry(0.54, 0.3), new THREE.MeshStandardMaterial({ map: screenTex, emissiveMap: screenTex, emissive: '#ffffff', emissiveIntensity: 1.3, roughness: 0.2 }), [0, -0.01, 0.297], null, null, true);
    screen.castShadow = false;
    let last = '';
    p.screen = (closed, talk, t) => {
      const kk = `${closed}${talk ? Math.floor(t * 9) % 3 : 'x'}`;
      if (kk === last || !g) return;
      last = kk;
      g.fillStyle = '#050a18';
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#7ef0ff';
      g.shadowColor = '#7ef0ff';
      g.shadowBlur = 10;
      for (const x of [40, 88]) {
        if (closed) g.fillRect(x - 12, 26, 24, 5);
        else {
          g.beginPath();
          g.roundRect(x - 10, 12, 20, 28, 8);
          g.fill();
        }
      }
      if (talk) {
        const n = Math.floor(t * 9) % 3;
        for (let i = 0; i < 5; i++) {
          const hgt = 3 + ((i + n) % 3) * 3;
          g.fillRect(48 + i * 7, 52 - hgt / 2, 4, hgt);
        }
      } else g.fillRect(52, 50, 24, 3);
      screenTex.needsUpdate = true;
    };
    p.screen(false, false, 0);
    for (const s of [-1, 1]) {
      add(H, cyl(0.12, 0.12, 0.07, 24), darkM, [0.39 * s, 0, 0], null, [0, 0, PI / 2]);
      add(H, tor(0.1, 0.015, PI * 2, 8, 28), paint, [0.43 * s, 0, 0], null, [0, PI / 2, 0]);
      add(H, sph(0.022, 10, 8), glow(s < 0 ? '#ff7a7d' : '#4cc38a', 1.6), [0.43 * s, 0.08, 0.06]);
    }
    for (let i = -1; i <= 1; i++) add(H, rbox(0.42, 0.025, 0.05, 0.01), M.matte('#2a3348'), [0, 0.29, i * 0.1]);
    for (const [x, y] of ([[-0.31, 0.23], [0.31, 0.23], [-0.31, -0.23], [0.31, -0.23]] as const)) add(H, sph(0.018, 8, 6), M.metal('#d8deea', 0.2), [x, y, 0.275]);
    add(H, cyl(0.014, 0.014, 0.26, 8), darkM, [0, 0.42, 0]);
    const bulbMat = M.glow('#D0566E', 1.5).clone();
    add(H, sph(0.05), bulbMat, [0, 0.57, 0], null, null, true);
    p.extras.push((t) => (bulbMat.emissiveIntensity = Math.sin(t * 4) > 0.2 ? 2.4 : 0.4));
    return finish(p);
  }

  const more = createMoreBodies(k, { rig, legs, arms, eyes, brows, smile, mouthAt, blush, finish });

  /** Monta o boneco de um corpo. */
  function build(body: BodyKind): Rig {
    switch (body) {
      case 'agente': return agente();
      case 'zorg': return zorg();
      case 'floco': return floco();
      case 'cavaleira': return cavaleira();
      case 'arcano': return arcano();
      case 'kitsune': return kitsune();
      case 'k7': return k7();
      default: return more[body]();
    }
  }

  return { build };
}

/* ---------- poses dos braços e gestos ---------- */
type HandName = 'relax' | 'fist' | 'point' | 'thumb' | 'down' | 'open' | 'vee';
const HANDS: Record<HandName, { i: number; m: number; t: number }> = {
  relax: { i: 0.8, m: 0.9, t: 1.1 },
  fist: { i: 2.1, m: 2.1, t: 1.4 },
  point: { i: 0, m: 2.1, t: 1.4 },
  thumb: { i: 2.1, m: 2.1, t: 0 },
  down: { i: 2.1, m: 2.1, t: PI },
  open: { i: 0, m: 0, t: 0.1 },
  vee: { i: 0, m: 0, t: 1.4 },
};
export interface Pose { sh: [number, number | 'T', number]; el: number; h: HandName; big?: number; tw?: number }
export const REST: Pose = { sh: [-0.6, 0, 0.08], el: -0.8, h: 'relax' };
const POINT: Pose = { sh: [-1.45, 'T', 0], el: -0.05, h: 'point' };

export type GestureName = 'apontar' | 'joinha' | 'negativo' | 'acenar' | 'shh' | 'olho';
interface GestureDef { short: string; dur: number; bob?: boolean; wave?: boolean; keys: [number, Pose][] }
export const GESTURES: Record<GestureName, GestureDef> = {
  apontar: { short: 'aponta', dur: 1.9, keys: [[0, POINT]] },
  joinha: { short: 'joinha', dur: 1.7, bob: true, keys: [[0, { sh: [-0.95, 0.25, 0.1], el: -1.05, h: 'thumb' }]] },
  negativo: { short: 'negativo', dur: 1.7, bob: true, keys: [[0, { sh: [-1.4, 0.25, 0.1], el: -0.45, h: 'down' }]] },
  acenar: { short: 'acena', dur: 1.9, wave: true, keys: [[0, { sh: [-0.25, 0, 2.45], el: -0.55, h: 'open' }]] },
  shh: { short: 'shh!', dur: 2.0, keys: [[0, { sh: [-1.95, -0.35, 0], el: -1.0, h: 'point' }]] },
  olho: { short: 'de olho', dur: 2.6, keys: [[0, { sh: [-2.35, -0.4, 0.12], el: -0.55, h: 'vee' }], [1.1, POINT]] },
};

const BIG_HANDS: ReadonlySet<HandName> = new Set(['point', 'thumb', 'down', 'open', 'vee']);
export function setArm(a: Arm, pose: Pose, k: number, yawT = 0) {
  const sy = pose.sh[1] === 'T' ? yawT : pose.sh[1] * a.s;
  a.sh.rotation.x += (pose.sh[0] - a.sh.rotation.x) * k;
  a.sh.rotation.y += (sy - a.sh.rotation.y) * k;
  a.sh.rotation.z += (pose.sh[2] * a.s - a.sh.rotation.z) * k;
  a.el.rotation.x += (pose.el - a.el.rotation.x) * k;
  a.wr.rotation.y += ((pose.tw ?? 0) - a.wr.rotation.y) * k;
  const h = HANDS[pose.h];
  const big = (pose.big ?? (BIG_HANDS.has(pose.h) ? 1.6 : 1)) * a.hs;
  a.h.scale.setScalar(a.h.scale.x + (big - a.h.scale.x) * k);
  a.idx.rotation.x += (h.i - a.idx.rotation.x) * k;
  a.mid.rotation.x += (h.m - a.mid.rotation.x) * k;
  a.th.rotation.x += (h.t - a.th.rotation.x) * k;
}

export function gesturePose(name: GestureName, t: number): Pose {
  const def = GESTURES[name];
  let pose = def.keys[0]![1];
  for (const [kt, kp] of def.keys) if (t >= kt) pose = kp;
  const out: Pose = { ...pose, sh: [...pose.sh] };
  if (def.wave && typeof out.sh[2] === 'number') out.sh[2] += Math.sin(t * 13) * 0.3;
  if (def.bob) out.el += Math.sin(t * 9) * 0.12;
  return out;
}
