/**
 * Os corpos 3D do resto do elenco, no mesmo traço do protótipo aprovado.
 * Cada um segue as cores e os traços do retrato 2D do avatar
 * (`components/brand/characters.tsx`).
 */
import * as THREE from 'three';
import type { ExtraBody } from '../avatars3d';
import type { Parts, Rig } from './characters';
import { PI, seeded, type Kit, type V3 } from './kit';

export function createMoreBodies(k: Kit, P: Parts): Record<ExtraBody, () => Rig> {
  const { M, glow, add, mesh, stick, onHead, sph, cap, cyl, cone, tor, lathe, tube, rbox, starGeo, shaped, SEG } = k;
  const { rig, legs, arms, eyes, brows, smile, mouthAt, blush, finish } = P;

  /* ---------- peças repetidas ---------- */
  /** Macacão de quem tem pernas: do quadril ao pescoço. */
  function suit(p: Rig, m: THREE.Material) {
    add(p.torso, lathe([[0, -0.05], [0.3, -0.05], [0.33, 0.15], [0.31, 0.42], [0.26, 0.58], [0.15, 0.65], [0, 0.66]]), m);
  }

  function belt(p: Rig, m: THREE.Material, y = 0.1, r = 0.335) {
    add(p.torso, cyl(r, r, 0.065), m, [0, y, 0]);
  }

  /** Um olho num ponto da cabeça, com pálpebra que pisca. */
  function eyeOn(p: Rig, R: number, yaw: number, pitch: number, r: number, iris: string, lid: THREE.Material, sclera = '#fbfbff') {
    const g = new THREE.Group();
    stick(p.head, R, yaw, pitch, -r * 0.4, g);
    add(g, sph(r), M.gloss(sclera), [0, 0, 0], [1, 1.1, 0.8]);
    add(g, sph(r * 0.62, 20, 14), M.gloss(iris), [0, -r * 0.04, r * 0.57], [1, 1.1, 0.45]);
    add(g, sph(r * 0.32, 16, 12), M.gloss('#05060c'), [0, -r * 0.04, r * 0.75], [1, 1.1, 0.4]);
    add(g, sph(r * 0.14, 10, 8), glow('#ffffff', 2.2), [-r * 0.24, r * 0.3, r * 0.84]);
    const l = add(g, new THREE.SphereGeometry(r * 1.08, 24, 12, 0, PI * 2, 0, PI / 2), lid, [0, 0, 0], [1, 1.1, 0.86], null, true);
    l.userData.open = -0.85;
    l.rotation.x = -0.85;
    p.lids.push(l);
    return g;
  }

  /** Uma curva que acompanha a superfície da cabeça (alças, faixas). */
  function onHeadPath(R: number, pts: [number, number][], out = 0.004): V3[] {
    return pts.map(([yaw, pitch]) => {
      const v = onHead(R, yaw, pitch, out);
      return [v.x, v.y, v.z];
    });
  }

  /** Corpo de boneco de neve: duas bolas, botões de carvão e braços de graveto. */
  function snowBody(p: Rig, mitten: string, buttons = 3) {
    const snow = M.snow(), coal = M.gloss('#1c1c26'), T = p.torso;
    add(T, sph(0.44), snow, [0, -0.02, 0]);
    add(T, sph(0.31), snow, [0, 0.46, 0]);
    const ys: [number, number][] = [[0.56, 0.28], [0.42, 0.305], [0.12, 0.42]];
    for (const [y, z] of ys.slice(0, buttons)) add(T, sph(0.032), coal, [0, y, z]);
    arms(p, M.matte('#6b4a2e'), M.cloth(mitten), { r: 0.022, x: 0.27, y: 0.5, joint: M.matte('#6b4a2e') });
    return { snow, coal };
  }

  function carrot(p: Rig, R: number, len = 0.32) {
    const c = stick(p.head, R, 0, -0.06, -0.02, new THREE.Group());
    add(c, lathe([[0, 0], [0.055, 0.01], [0.052, len * 0.31], [0.036, len * 0.62], [0.012, len * 0.94], [0, len]], 20), M.plastic('#E8873A', { roughness: 0.55 }), [0, 0, 0], null, [PI / 2, 0, 0]);
    for (const z of [0.09, 0.17]) add(c, tor(0.048 - z * 0.1, 0.005, PI * 2, 6, 20), M.matte('#c96a24'), [0, 0, z]);
  }

  /* ================= ETs ================= */
  function olhudo(): Rig {
    const p = rig(1.02), T = p.torso, H = p.head;
    const skin = M.plastic('#8C78E0', { roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#ece4ff') });
    const suitM = M.cloth('#6A53C4'), gold = M.metal('#E8B85A', 0.25);
    legs(p, M.cloth('#4e3c9e'), M.plastic('#E8B85A'));
    suit(p, suitM);
    belt(p, M.cloth('#3A2A70'));
    add(T, cyl(0.07, 0.07, 0.02, 24), gold, [0, 0.4, 0.3], null, [PI / 2, 0, 0]);
    add(T, sph(0.03), M.gloss('#2A1B4A'), [0, 0.4, 0.315], [1, 1, 0.4]);
    add(T, tor(0.16, 0.028), M.cloth('#3A2A70'), [0, 0.63, 0], null, [PI / 2, 0, 0]);
    arms(p, suitM, skin, { cuff: gold });
    const R = 0.42;
    add(H, shaped(sph(R), (v) => { v.y *= 1.04; if (v.y < 0) { v.x *= 1 + v.y * 0.25; v.z *= 1 + v.y * 0.25; } }), skin);
    // O olho único, grande, no meio do rosto.
    eyeOn(p, R, 0, 0.1, 0.19, '#2A1B4A', skin, '#EEE6D4');
    // Antenas com bolinhas douradas que balançam.
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.position.set(0.15 * s, 0.34, 0);
      a.rotation.z = -0.5 * s;
      H.add(a);
      add(a, cyl(0.016, 0.02, 0.32, 10), M.plastic('#8C78E0'), [0, 0.16, 0]);
      add(a, sph(0.06), glow('#E8B85A', 0.6), [0, 0.34, 0]);
      p.extras.push((t) => (a.rotation.z = -0.5 * s + Math.sin(t * 2.4 + s) * 0.08));
    }
    smile(p, R, { pitch: -0.4, w: 0.2, depth: 0.06, color: '#3A2A70' });
    add(H, rbox(0.05, 0.045, 0.02, 0.008), M.gloss('#EEE6D4'), [0, -0.205, 0.37], null, [0.25, 0, 0]);
    blush(p, R, 0.6, -0.22);
    return finish(p);
  }

  function tentaculo(): Rig {
    const p = rig(0.84), T = p.torso, H = p.head;
    const coral = M.plastic('#D97A5E', { roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color('#ffd9c8') });
    const deep = M.plastic('#C9603F', { roughness: 0.5 });
    // Tronco curto que some embaixo da cabeça e os oito tentáculos até o chão.
    add(T, lathe([[0, -0.32], [0.3, -0.32], [0.33, 0.05], [0.33, 0.4], [0.28, 0.58], [0, 0.64]]), coral);
    const skirt = new THREE.Group();
    T.add(skirt);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8, tent = new THREE.Group();
      tent.rotation.y = a;
      skirt.add(tent);
      const arm = shaped(new THREE.CylinderGeometry(0.11, 0.035, 0.72, 16, 14), (v) => {
        const t = (0.36 - v.y) / 0.72;
        v.z += t * t * 0.28 + Math.sin(t * PI) * 0.05;
      });
      add(tent, arm, coral, [0, -0.06, 0.24]);
      add(tent, sph(0.04, 12, 8), coral, [0, -0.42, 0.57]);
      for (const t of [0.35, 0.6, 0.82]) add(tent, sph(0.024, 10, 8), M.plastic('#f0b8a0'), [0, 0.3 - t * 0.72, 0.24 + t * t * 0.28 + Math.sin(t * PI) * 0.05 + 0.115 - t * 0.075], [1, 1, 0.45]);
    }
    p.extras.push((t) => (skirt.rotation.y = Math.sin(t * 0.9) * 0.08));
    arms(p, coral, coral, { y: 0.34, x: 0.36, r: 0.065, cuff: deep });
    const R = 0.44;
    add(H, shaped(sph(R), (v) => { v.y *= v.y > 0 ? 1.16 : 0.8; }), coral);
    const spots: [number, number, number][] = [[-0.55, 0.55, 0.05], [0.45, 0.75, 0.035], [0.9, 0.35, 0.045], [-1.1, 0.2, 0.04], [2.6, 0.5, 0.05], [0.1, 1.0, 0.04]];
    for (const [y, pi, r] of spots) stick(H, R * (pi > 0.3 ? 1.08 : 1), y, pi, -0.006, mesh(sph(r, 12, 8), deep, [1, 1, 0.3]));
    eyes(p, R, { r: 0.1, iris: '#162225', lid: coral, yaw: 0.3, pitch: 0.02 });
    smile(p, R * 0.8, { pitch: -0.4, w: 0.12, depth: 0.04, color: '#8A2E1E' });
    blush(p, R * 0.95, 0.6, -0.2);
    return finish(p);
  }

  function cosmonauta(): Rig {
    const p = rig(1.04), T = p.torso, H = p.head;
    const white = M.cloth('#E7EBF3'), grey = M.plastic('#A5AEC2'), red = M.plastic('#C2343A');
    const skin = M.plastic('#BCC5D4', { roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#eef2ff') });
    legs(p, white, grey);
    suit(p, white);
    belt(p, grey);
    add(T, rbox(0.24, 0.13, 0.04, 0.02), red, [0, 0.4, 0.3], null, [-0.1, 0, 0]);
    for (const x of [-0.06, 0, 0.06]) add(T, sph(0.016, 10, 8), glow(x ? '#EEE6D4' : '#4cc38a', 1.2), [x, 0.4, 0.325]);
    add(T, rbox(0.4, 0.42, 0.18, 0.06), grey, [0, 0.35, -0.3]);
    add(T, tor(0.24, 0.045), M.metal('#c9d2ea', 0.25), [0, 0.64, 0], null, [PI / 2, 0, 0]);
    arms(p, white, grey, { cuff: red });
    const R = 0.34;
    add(H, shaped(sph(R), (v) => { if (v.y < 0) { const kk = 1 + v.y * 1.1; v.x *= kk; v.z *= kk; } v.y *= 1.08; }), skin);
    for (const s of [-1, 1]) {
      const e = stick(H, R, 0.38 * s, 0.03, -0.04, mesh(sph(0.11), M.gloss('#0d1018'), [1.3, 0.72, 0.55]), 0.5 * s);
      p.blink.push(e);
      p.blink.push(stick(H, R, 0.38 * s - 0.06, 0.08, 0.03, mesh(sph(0.02, 10, 8), glow('#ffffff', 2.2), null, true)));
    }
    add(H, tube(onHeadPath(R, [[-0.06, -0.42], [0, -0.43], [0.06, -0.42]]), 0.008, 8), M.matte('#6E7890'));
    mouthAt(p, R * 0.95, 0, -0.42, -0.01, 0.04, '#3a3f52', 0.6);
    // Capacete de vidro, preso à cabeça.
    const glass = new THREE.MeshPhysicalMaterial({ color: '#d8e6ff', transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1, depthWrite: false });
    const helmet = add(H, sph(0.52, SEG + 8, SEG), glass, [0, 0.02, 0], null, null, true);
    helmet.castShadow = false;
    add(H, tube([[-0.22, 0.32, 0.36], [-0.32, 0.18, 0.38], [-0.38, 0.0, 0.32]], 0.012, 12), glow('#ffffff', 0.9));
    add(H, tor(0.3, 0.035), M.metal('#c9d2ea', 0.25), [0, -0.4, 0], null, [PI / 2, 0, 0]);
    return finish(p);
  }

  function trino(): Rig {
    const p = rig(1.02), T = p.torso, H = p.head;
    const skin = M.plastic('#45B5AA', { roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color('#dcfff8') });
    const suitM = M.cloth('#2E9E93'), gold = M.plastic('#E8B85A', { roughness: 0.3 });
    legs(p, M.cloth('#237F76'), gold);
    suit(p, suitM);
    belt(p, M.cloth('#1d6a62'));
    add(T, tor(0.16, 0.03), M.cloth('#1d6a62'), [0, 0.63, 0], null, [PI / 2, 0, 0]);
    for (const x of [-0.18, 0.18]) add(T, rbox(0.09, 0.08, 0.05, 0.015), gold, [x, 0.1, 0.3], null, [0, x * 2, 0]);
    arms(p, suitM, skin, { cuff: gold });
    // Cabeça "quadrada arredondada" do retrato.
    const W = 0.4;
    const sq = (c: number) => Math.sign(c) * Math.abs(c / W) ** 0.55 * W;
    add(H, shaped(sph(W, SEG + 10, SEG), (v) => { v.set(sq(v.x), sq(v.y) * 1.02, sq(v.z) * 0.9); }), skin);
    const fz = W * 0.9;
    const eyeAt = (x: number, y: number, r: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, fz - r * 0.3);
      H.add(g);
      add(g, sph(r), M.gloss('#EEE6D4'), [0, 0, 0], [1, 1.05, 0.7]);
      add(g, sph(r * 0.55, 18, 12), M.gloss('#13202A'), [0, -r * 0.05, r * 0.5], [1, 1.1, 0.45]);
      add(g, sph(r * 0.15, 10, 8), glow('#ffffff', 2.2), [-r * 0.22, r * 0.25, r * 0.74]);
      const l = add(g, new THREE.SphereGeometry(r * 1.08, 24, 12, 0, PI * 2, 0, PI / 2), skin, [0, 0, 0], [1, 1.05, 0.76], null, true);
      l.userData.open = -0.85;
      l.rotation.x = -0.85;
      p.lids.push(l);
    };
    eyeAt(-0.2, 0.06, 0.085);
    eyeAt(0.2, 0.06, 0.085);
    eyeAt(0, 0.2, 0.095);
    // Boca aberta com língua e dois dentes.
    add(H, sph(0.15, 24, 12), M.matte('#13202A'), [0, -0.17, fz - 0.02], [1, 0.5, 0.25]);
    add(H, sph(0.07, 16, 10), M.matte('#D45E78'), [0, -0.21, fz + 0.005], [1, 0.45, 0.3]);
    for (const x of [-0.065, 0.065]) add(H, rbox(0.04, 0.035, 0.02, 0.006), M.gloss('#EEE6D4'), [x, -0.12, fz + 0.012]);
    const talk = add(H, sph(0.1, 16, 10), M.matte('#0a1218'), [0, -0.17, fz + 0.02], [1, 0.0001, 0.2], null, true);
    talk.userData.sy = 0.5;
    p.mouth.push(talk);
    for (const s of [-1, 1]) {
      const brow = add(H, cap(0.016, 0.08), M.matte('#1d6a62'), [0.2 * s, 0.17, fz + 0.01], null, [0, 0, PI / 2 + 0.2 * s], true);
      brow.userData.y = brow.position.y;
      p.brows.push(brow);
      add(H, cone(0.07, 0.3, 20), gold, [0.27 * s, W * 1.05, -0.05], null, [0, 0, -0.5 * s]);
    }
    return finish(p);
  }

  /* ================= bonecos de neve ================= */
  function nevasca(): Rig {
    const p = rig(1.0), T = p.torso, H = p.head;
    const { snow, coal } = snowBody(p, '#2E9E93', 2);
    const red = M.cloth('#C2343A'), teal = M.cloth('#2E9E93'), tealD = M.cloth('#237F76');
    add(T, tor(0.25, 0.075, PI * 2, 12, 40), red, [0, 0.7, 0], null, [PI / 2, 0, 0]);
    for (const a of [-0.9, -0.3, 0.3, 0.9, 1.5, 2.1, 2.7, -1.5, -2.1, -2.7]) add(T, tor(0.07, 0.008, PI * 2, 6, 16), M.cloth('#EEE6D4'), [Math.sin(a) * 0.255, 0.7, Math.cos(a) * 0.255], null, [0, a, 0]);
    add(T, rbox(0.13, 0.36, 0.05, 0.02), red, [-0.12, 0.5, 0.26], null, [-0.2, 0, -0.2]);
    for (const y of [0.42, 0.56]) add(T, rbox(0.135, 0.02, 0.055, 0.006), M.cloth('#EEE6D4'), [-0.12 + (0.7 - y) * 0.07, y, 0.27], null, [-0.2, 0, -0.2]);
    const R = 0.34;
    add(H, sph(R), snow);
    // Olhos fechados de quem está sorrindo.
    for (const s of [-1, 1]) add(H, tube(onHeadPath(R, [[0.38 * s - 0.08, 0.05], [0.38 * s - 0.04, 0.1], [0.38 * s, 0.11], [0.38 * s + 0.04, 0.1], [0.38 * s + 0.08, 0.05]]), 0.014, 12), coal);
    carrot(p, R, 0.26);
    add(H, tube(onHeadPath(R, [[-0.2, -0.32], [-0.1, -0.38], [0, -0.4], [0.1, -0.38], [0.2, -0.32]]), 0.014, 14), coal);
    mouthAt(p, R, 0, -0.38, -0.02, 0.05, '#2a2a35', 0.5);
    blush(p, R, 0.55, -0.14);
    // Gorro de lã com barra e pompom.
    const hat = new THREE.Group();
    hat.position.y = 0.06;
    hat.rotation.z = -0.08;
    H.add(hat);
    add(hat, new THREE.SphereGeometry(R * 1.06, SEG + 6, 16, 0, PI * 2, 0, PI / 2), teal, [0, 0.02, 0], [1, 1.12, 1]);
    add(hat, tor(R * 1.05, 0.055, PI * 2, 10, 44), tealD, [0, 0.03, 0], null, [PI / 2, 0, 0]);
    add(hat, sph(0.1), M.snow(), [0, R * 1.2, 0]);
    return finish(p);
  }

  function gravetinho(): Rig {
    const p = rig(1.0), H = p.head;
    const { snow, coal } = snowBody(p, '#5C93D6', 3);
    const R = 0.34;
    add(H, sph(R), snow);
    for (const s of [-1, 1]) {
      p.blink.push(stick(H, R, 0.3 * s, 0.1, -0.01, mesh(sph(0.045), coal, [0.85, 1.15, 1])));
      p.blink.push(stick(H, R, 0.3 * s - 0.03, 0.15, 0.03, mesh(sph(0.012, 8, 6), glow('#ffffff', 2), null, true)));
    }
    carrot(p, R, 0.28);
    stick(H, R, 0, -0.34, -0.012, mesh(sph(0.04, 14, 10), coal, [1, 1, 0.4]));
    mouthAt(p, R, 0, -0.34, -0.01, 0.04, '#2a2a35', 0.6);
    blush(p, R, 0.55, -0.14);
    // Gravetos espetados no alto da cabeça.
    const wood = M.matte('#7A4E2D');
    const twig = (base: V3, tip: V3, side?: V3) => {
      add(H, tube([base, [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 0.02, (base[2] + tip[2]) / 2], tip], 0.016, 10), wood);
      if (side) {
        const mid: V3 = [base[0] + (tip[0] - base[0]) * 0.55, base[1] + (tip[1] - base[1]) * 0.55, base[2] + (tip[2] - base[2]) * 0.55];
        add(H, tube([mid, side], 0.011, 6), wood);
      }
    };
    twig([-0.1, 0.3, 0.02], [-0.24, 0.62, 0.04], [-0.36, 0.56, 0.04]);
    twig([0.1, 0.3, 0.02], [0.26, 0.64, 0.02], [0.38, 0.6, 0.02]);
    twig([0, 0.33, 0.0], [0.02, 0.6, -0.02]);
    return finish(p);
  }

  /* ================= campeões ================= */
  function sombra(): Rig {
    const p = rig(1.0), T = p.torso, H = p.head;
    const dark = M.cloth('#2B3044'), darker = M.cloth('#232737'), red = M.cloth('#C2343A');
    const skin = M.skin('#E9B48A');
    legs(p, darker, M.plastic('#1a1d2a'));
    suit(p, darker);
    add(T, cyl(0.335, 0.335, 0.09), red, [0, 0.12, 0]);
    add(T, sph(0.05), red, [-0.16, 0.12, 0.3]);
    for (const s of [-1, 1]) add(T, rbox(0.07, 0.62, 0.02, 0.008), dark, [0.02 * s, 0.38, 0.29], null, [-0.25, 0, 0.62 * s]);
    arms(p, darker, dark, { cuff: red });
    const R = 0.4;
    add(H, sph(R), dark);
    // Faixa de pele dos olhos e os olhos apertados.
    add(H, new THREE.SphereGeometry(R * 1.006, 36, 10, PI / 2 - 0.95, 1.9, PI / 2 - 0.2, 0.36), skin);
    eyes(p, R * 1.01, { r: 0.065, iris: '#162225', lid: skin, yaw: 0.3, pitch: 0.0 });
    brows(p, R * 1.01, '#162225', { yaw: 0.3, pitch: 0.17, w: 0.08, t: 0.016, tilt: -0.35 });
    // Bandana vermelha com as pontas balançando atrás.
    add(H, tor(R * 0.955, 0.035, PI * 2, 8, 44), red, [0, R * 0.32, 0], [1, 1, 0.75], [PI / 2, 0, 0]);
    const knot = new THREE.Group();
    knot.position.set(0, R * 0.32, -R * 0.95);
    H.add(knot);
    add(knot, sph(0.045), red);
    for (const s of [-1, 1]) {
      const tail = new THREE.Group();
      tail.rotation.set(0.3, 0.6 * s, 0);
      knot.add(tail);
      add(tail, rbox(0.06, 0.24, 0.012, 0.005), red, [0, -0.12, -0.02]);
      p.extras.push((t) => (tail.rotation.x = 0.3 + Math.sin(t * 3 + s) * 0.15));
    }
    return finish(p);
  }

  function grom(): Rig {
    const p = rig(1.02), T = p.torso, H = p.head;
    const green = M.skin('#5E9444'), greenD = M.plastic('#4C8233', { roughness: 0.6 });
    const leather = M.cloth('#6B4A2F', { bumpScale: 0.3 }), gold = M.metal('#D4AA3A', 0.3);
    legs(p, M.cloth('#4a3424'), M.plastic('#2b1d14'));
    add(T, lathe([[0, -0.05], [0.32, -0.05], [0.35, 0.15], [0.34, 0.42], [0.29, 0.58], [0.16, 0.66], [0, 0.67]]), leather);
    belt(p, M.cloth('#3a2618'), 0.1, 0.355);
    add(T, rbox(0.1, 0.08, 0.03, 0.01), gold, [0, 0.1, 0.355]);
    add(T, rbox(0.06, 0.78, 0.02, 0.008), M.cloth('#3a2618'), [0, 0.36, 0.31], null, [-0.15, 0, 0.62]);
    add(T, tor(0.27, 0.1, PI * 2, 12, 36), M.fur('#9C8B78'), [0, 0.63, 0], [1, 1, 0.8], [PI / 2, 0, 0]);
    arms(p, green, green, { r: 0.085, x: 0.33, cuff: leather });
    const R = 0.42;
    add(H, shaped(sph(R), (v) => { if (v.y < 0) v.x *= 1 - v.y * 0.35; v.y *= 0.98; }), green);
    for (const s of [-1, 1]) add(H, cone(0.08, 0.26, 16), green, [0.44 * s, 0.02, -0.02], [1, 1, 0.45], [0, 0, -1.25 * s]);
    add(H, rbox(0.56, 0.07, 0.1, 0.03), greenD, [0, 0.12, 0.36], null, [-0.25, 0, 0]);
    eyes(p, R, { r: 0.055, iris: '#E8B85A', lid: green, yaw: 0.28, pitch: 0.02 });
    brows(p, R, '#2E4A20', { yaw: 0.28, pitch: 0.22, w: 0.1, t: 0.024, tilt: -0.25 });
    stick(H, R, 0, -0.1, -0.03, mesh(sph(0.08), greenD, [1.25, 0.8, 0.9]));
    smile(p, R, { pitch: -0.4, w: 0.22, depth: 0.03, color: '#2E4A20', r: 0.016 });
    for (const s of [-1, 1]) stick(H, R, 0.17 * s, -0.42, 0.02, mesh(cone(0.032, 0.13, 12), M.gloss('#F5F0E1')), PI);
    add(H, tube(onHeadPath(R, [[0.38, 0.32], [0.42, 0.18], [0.45, 0.02]]), 0.008, 8), M.matte('#93B57B'));
    // Coque no alto da cabeça.
    add(H, sph(0.11), M.cloth('#1E1A1A', { bumpScale: 0.8 }), [0, R * 1.02, -0.04], [1, 1.25, 1]);
    add(H, cyl(0.07, 0.07, 0.05, 20), gold, [0, R * 0.95, -0.04]);
    return finish(p);
  }

  function lyra(): Rig {
    const p = rig(1.0), T = p.torso, H = p.head;
    const skin = M.skin('#F5CDA8'), hood = M.cloth('#2F7A55'), hair = M.fur('#EDE0B0');
    legs(p, M.cloth('#2a5e44'), M.plastic('#5a3a22'));
    suit(p, hood);
    belt(p, M.cloth('#5a3a22'));
    add(T, rbox(0.07, 0.06, 0.03, 0.01), M.metal('#e3c06a', 0.3), [0, 0.1, 0.34]);
    // Folha presa no peito.
    add(T, sph(0.06, 16, 10), M.plastic('#86B65C'), [0.12, 0.5, 0.27], [0.6, 1.1, 0.25], [0, 0, -0.6]);
    add(T, lathe([[0.2, 0], [0.33, -0.1], [0.36, -0.14], [0.3, -0.13], [0.16, -0.02]]), M.cloth('#2F7A55', { side: THREE.DoubleSide }), [0, 0.7, 0]);
    arms(p, hood, skin, { cuff: M.cloth('#86B65C') });
    const R = 0.34;
    add(H, sph(R), skin);
    // Cabelo: volume de trás, franja e mechas até os ombros.
    add(H, sph(R * 1.02), hair, [0, 0.04, -0.06], [1, 1, 0.95]);
    add(H, new THREE.SphereGeometry(R * 1.04, 32, 10, PI / 2 - 1.2, 2.4, 0.2, 0.75), hair, [0, 0.01, 0]);
    for (const s of [-1, 1]) add(H, cap(0.07, 0.3), hair, [0.26 * s, -0.28, -0.1], null, [0.15, 0, -0.12 * s]);
    // Atrás, o capuz desce pelas costas como uma capa curta (o cabelo só aparece nas mechas).
    add(H, rbox(0.5, 0.5, 0.12, 0.06), hood, [0, -0.3, -0.24], null, [0.2, 0, 0]);
    // Capuz aberto na frente.
    add(H, new THREE.SphereGeometry(R * 1.22, 36, 16, PI / 2 + 0.95, PI * 2 - 1.9, 0, PI * 0.62), M.cloth('#2F7A55', { side: THREE.DoubleSide }), [0, 0.02, -0.03]);
    // Orelhas longas e pontudas, saindo do capuz.
    for (const s of [-1, 1]) {
      add(H, cone(0.07, 0.36, 16), skin, [0.42 * s, 0.06, -0.02], [1, 1, 0.4], [0, 0, -1.05 * s]);
      add(H, cone(0.04, 0.24, 12), M.skin('#E8B590'), [0.43 * s, 0.06, 0.0], [1, 1, 0.2], [0, 0, -1.05 * s]);
    }
    eyes(p, R, { r: 0.07, iris: '#2F7A55', lid: skin, yaw: 0.3, pitch: 0.04 });
    brows(p, R, '#9E8A50', { yaw: 0.3, pitch: 0.26, w: 0.08, t: 0.014, tilt: 0.1 });
    stick(H, R, 0, -0.08, -0.015, mesh(sph(0.04), skin, [1, 0.9, 1]));
    smile(p, R, { pitch: -0.34, w: 0.1, depth: 0.03, color: '#C7735E' });
    blush(p, R);
    return finish(p);
  }

  function vela(): Rig {
    const p = rig(1.0), T = p.torso, H = p.head;
    const skin = M.skin('#E2A97E'), coat = M.cloth('#6B2B33'), gold = M.metal('#C99A3A', 0.3), black = M.cloth('#24202A');
    legs(p, M.cloth('#2a2030'), M.plastic('#1a1418', { roughness: 0.3, clearcoat: 1 }));
    add(T, lathe([[0, -0.3], [0.38, -0.3], [0.36, -0.05], [0.31, 0.24], [0.33, 0.44], [0.3, 0.58], [0.2, 0.66], [0, 0.68]]), coat);
    add(T, rbox(0.16, 0.3, 0.02, 0.01), M.cloth('#F4F1E8'), [0, 0.47, 0.29], null, [-0.25, 0, 0]);
    belt(p, black, 0.22, 0.325);
    add(T, rbox(0.1, 0.08, 0.03, 0.01), gold, [0, 0.22, 0.33]);
    for (const s of [-1, 1]) for (const y of [0.36, 0.06]) add(T, sph(0.024), gold, [0.13 * s, y, y > 0.2 ? 0.31 : 0.345]);
    arms(p, coat, skin, { cuff: gold });
    const R = 0.35;
    add(H, sph(R), skin);
    for (const s of [-1, 1]) add(H, sph(0.065), skin, [0.34 * s, -0.03, 0], [0.45, 1, 0.8]);
    // Um olho à mostra e o tapa-olho com a tira.
    eyeOn(p, R, -0.3, 0.06, 0.065, '#3b2a1a', skin);
    stick(H, R, 0.3, 0.06, 0.004, mesh(sph(0.085, 20, 12), M.gloss('#16171F'), [1, 0.92, 0.25]));
    add(H, tube(onHeadPath(R, [[-0.9, 0.62], [-0.3, 0.42], [0.3, 0.06], [0.8, -0.12], [1.4, -0.16]]), 0.01, 20), M.matte('#16171F'));
    brows(p, R, '#4A2F22', { yaw: 0.3, pitch: 0.24, w: 0.08, t: 0.018, tilt: -0.1 });
    stick(H, R, 0, -0.06, -0.015, mesh(sph(0.05), skin, [1, 0.9, 1]));
    // Barba e bigode.
    const beard = M.fur('#4A2F22'), r = seeded(31);
    for (let i = 0; i < 20; i++) {
      const a = (r() - 0.5) * 2.4, y = -0.18 - r() * 0.18;
      const rad = Math.sqrt(Math.max(0, R * R - y * y)) * 0.98;
      add(H, sph(0.06 + r() * 0.03, 14, 10), beard, [Math.sin(a) * rad, y, Math.cos(a) * rad * 0.95]);
    }
    for (const s of [-1, 1]) add(H, tube(onHeadPath(R, [[0.02 * s, -0.24], [0.12 * s, -0.25], [0.22 * s, -0.3]], 0.018), 0.022, 10), M.fur('#3A241A'));
    mouthAt(p, R, 0, -0.36, 0.03, 0.05, '#2A1A12', 0.6);
    add(H, tor(0.03, 0.008, PI * 2, 6, 16), gold, [-0.36, -0.12, 0.02], null, [0, PI / 2, 0]);
    // Chapéu de três pontas com borda dourada e caveira.
    const hat = new THREE.Group();
    hat.position.y = 0.22;
    hat.rotation.x = -0.06;
    hat.scale.setScalar(0.86);
    H.add(hat);
    const corner = (v: THREE.Vector3) => 1 + 0.2 * Math.cos(3 * (Math.atan2(v.x, v.z)));
    add(hat, shaped(lathe([[0.26, 0], [0.5, 0.01], [0.56, 0.08], [0.55, 0.16]], 48), (v) => { const c = corner(v); v.x *= c; v.z *= c; v.y += (c - 1) * 0.5; }), M.cloth('#24202A', { side: THREE.DoubleSide }));
    const rim: V3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * PI * 2, v = new THREE.Vector3(Math.sin(a) * 0.55, 0.16, Math.cos(a) * 0.55), c = corner(v);
      rim.push([v.x * c, 0.16 + (c - 1) * 0.5, v.z * c]);
    }
    add(hat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim.map((q) => new THREE.Vector3(...q)), true), 96, 0.014, 6, true), gold);
    add(hat, sph(0.29, SEG, 14), black, [0, 0.04, 0], [1, 0.75, 1]);
    add(hat, sph(0.055, 16, 10), M.gloss('#F4F1E8'), [0, 0.12, 0.27], [1, 1, 0.5]);
    for (const s of [-1, 1]) add(hat, sph(0.012, 8, 6), M.matte('#24202A'), [0.02 * s, 0.13, 0.297]);
    return finish(p);
  }

  function morgana(): Rig {
    const p = rig(1.0), T = p.torso, H = p.head;
    const robe = M.cloth('#4B2E73'), skin = M.skin('#F5CDA8'), hair = M.fur('#7A48B4'), gold = M.metal('#C99A3A', 0.3), hatM = M.cloth('#2A1F3D');
    add(T, lathe([[0, -0.45], [0.42, -0.45], [0.39, -0.2], [0.3, 0.2], [0.24, 0.5], [0.16, 0.62], [0, 0.64]]), robe);
    add(T, tor(0.415, 0.02, PI * 2, 8, 48), gold, [0, -0.43, 0], null, [PI / 2, 0, 0]);
    add(T, cyl(0.305, 0.305, 0.05), M.cloth('#2A1F3D'), [0, 0.2, 0]);
    add(T, rbox(0.07, 0.07, 0.02, 0.01), gold, [0, 0.2, 0.31]);
    arms(p, robe, skin, { bell: '#4B2E73' });
    const R = 0.33;
    add(H, sph(R), skin);
    // Cabelo roxo: volume, mechas longas e franja recortada.
    add(H, sph(R * 1.05), hair, [0, 0.0, -0.07]);
    for (const s of [-1, 1]) add(H, cap(0.09, 0.42), hair, [0.27 * s, -0.3, -0.06], null, [0.1, 0, -0.08 * s]);
    add(H, rbox(0.52, 0.6, 0.14, 0.07), hair, [0, -0.32, -0.22], null, [0.15, 0, 0]);
    for (const [y, pi, sz] of [[-0.32, 0.38, 0.09], [0, 0.42, 0.085], [0.32, 0.38, 0.09]] as const) stick(H, R, y, pi, -0.03, mesh(sph(sz, 16, 10), hair, [1.1, 0.75, 0.6]));
    eyes(p, R, { r: 0.065, iris: '#2a1a3a', lid: skin, yaw: 0.3, pitch: 0.02 });
    brows(p, R, '#162225', { yaw: 0.3, pitch: 0.2, w: 0.08, t: 0.014, tilt: 0.3 });
    stick(H, R, 0, -0.1, -0.015, mesh(sph(0.04), skin, [1, 0.9, 1]));
    smile(p, R, { pitch: -0.34, w: 0.12, depth: 0.03, color: '#A5455A', skew: 0.06 });
    stick(H, R, 0.28, -0.4, -0.004, mesh(sph(0.012, 8, 6), M.matte('#5A3A3A')));
    // Chapéu pontudo e torto, com fivela dourada.
    const hat = new THREE.Group();
    hat.position.y = 0.2;
    hat.rotation.z = -0.06;
    H.add(hat);
    add(hat, lathe([[0.3, 0], [0.6, -0.02], [0.63, 0.01], [0.6, 0.02], [0.3, 0.03]], 48), M.cloth('#2A1F3D', { side: THREE.DoubleSide }));
    add(hat, shaped(cone(0.33, 0.95, 36), (v) => { const t = (v.y + 0.475) / 0.95; v.x += t * t * 0.32; v.z -= t * t * 0.1; v.y -= t * t * t * 0.12; }), hatM, [0, 0.47, 0]);
    add(hat, cyl(0.31, 0.33, 0.07, 40), gold, [0, 0.05, 0]);
    add(hat, rbox(0.1, 0.09, 0.03, 0.012), hatM, [0, 0.05, 0.33]);
    add(hat, tor(0.034, 0.01, PI * 2, 6, 4), gold, [0, 0.05, 0.345], null, [0, 0, PI / 4]);
    // Estrela presa na ponta torta do chapéu (a ponta fica em ~[0.32, 0.83, -0.1]).
    const star = add(hat, starGeo(0.05, 0.012), glow('#AE97E6', 1.4), [0.33, 0.87, -0.1], null, null, true);
    p.extras.push((t) => {
      star.rotation.y = t * 1.2;
      star.position.y = 0.87 + Math.sin(t * 2) * 0.012;
    });
    return finish(p);
  }

  function kenji(): Rig {
    const p = rig(1.0), T = p.torso, H = p.head;
    const armor = M.plastic('#B33A3A', { roughness: 0.32, clearcoat: 0.8 }), lace = M.cloth('#8C2B2B');
    const lacq = M.plastic('#2A2D3A', { roughness: 0.3, clearcoat: 1 }), flap = M.plastic('#3A3E50', { roughness: 0.35, clearcoat: 0.6 });
    const gold = M.metal('#C99A3A', 0.25), skin = M.skin('#E8B38A');
    legs(p, M.cloth('#2A2D3A'), M.plastic('#1E1A1A'));
    add(T, lathe([[0, -0.05], [0.31, -0.05], [0.34, 0.15], [0.33, 0.42], [0.28, 0.58], [0.16, 0.65], [0, 0.66]]), armor);
    for (const y of [0.02, 0.2, 0.3, 0.4, 0.5]) add(T, tor(y > 0.45 ? 0.31 : 0.338, 0.01, PI * 2, 6, 40), lace, [0, y, 0], null, [PI / 2, 0, 0]);
    add(T, cyl(0.345, 0.345, 0.07), M.cloth('#2A2D3A'), [0, 0.11, 0]);
    for (const s of [-1, 1]) {
      const sode = new THREE.Group();
      sode.position.set(0.33 * s, 0.56, 0);
      sode.rotation.z = -0.5 * s;
      T.add(sode);
      for (let i = 0; i < 3; i++) add(sode, rbox(0.2, 0.07, 0.26, 0.02), i % 2 ? lace : armor, [0.04 * s, -i * 0.065, 0]);
    }
    arms(p, M.cloth('#2A2D3A'), skin, { cuff: armor });
    const R = 0.35;
    add(H, sph(R), skin);
    for (const s of [-1, 1]) add(H, sph(0.065), skin, [0.34 * s, -0.04, 0], [0.45, 1, 0.8]);
    eyes(p, R, { r: 0.06, iris: '#162225', lid: skin, yaw: 0.29, pitch: 0.02 });
    brows(p, R, '#162225', { yaw: 0.29, pitch: 0.18, w: 0.1, t: 0.022, tilt: -0.35 });
    stick(H, R, 0, -0.08, -0.015, mesh(sph(0.05), skin, [1, 0.9, 1]));
    for (const s of [-1, 1]) add(H, tube(onHeadPath(R, [[0.02 * s, -0.23], [0.13 * s, -0.25], [0.2 * s, -0.33]], 0.012), 0.015, 10), M.matte('#1E1A1A'));
    smile(p, R, { pitch: -0.4, w: 0.07, depth: 0.0, color: '#8A4F3A', open: false });
    mouthAt(p, R, 0, -0.4, -0.02, 0.05, '#3a1220', 0.5);
    // Kabuto: cúpula, abas laterais, aba da nuca e o crescente dourado.
    add(H, new THREE.SphereGeometry(R * 1.12, SEG + 6, 14, 0, PI * 2, 0, PI / 2), lacq, [0, 0.08, -0.01]);
    add(H, rbox(0.62, 0.05, 0.2, 0.02), lacq, [0, 0.1, 0.3], null, [0.25, 0, 0]);
    for (let i = 0; i < 2; i++) add(H, new THREE.LatheGeometry([new THREE.Vector2(R * 1.1 + i * 0.05, 0), new THREE.Vector2(R * 1.32 + i * 0.07, -0.13)], 40, 1.0, PI * 2 - 2.0), i ? flap : lacq, [0, 0.07 - i * 0.1, -0.01]);
    add(H, sph(0.045, 16, 10), gold, [0, 0.22, R * 1.06], [1, 1, 0.4]);
    for (const s of [-1, 1]) add(H, tube([[0.02 * s, 0.22, R * 1.08], [0.14 * s, 0.34, R * 1.02], [0.26 * s, 0.54, R * 0.8], [0.3 * s, 0.66, R * 0.62]], 0.02, 16), gold);
    return finish(p);
  }

  return { olhudo, tentaculo, cosmonauta, trino, nevasca, gravetinho, sombra, grom, lyra, vela, morgana, kenji };
}
