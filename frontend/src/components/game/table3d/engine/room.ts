/**
 * Escritório de detetive em volta da mesa: paredes com lambri, porta de vidro
 * jateado, quadro do caso, estante, arquivos, janela com a cidade, mesa oval.
 */
import * as THREE from 'three';
import { PI, seeded, type Kit, type V3 } from './kit';

export const TABLE_Y = 0.6;

export interface Room {
  /** Peças que esticam no eixo comprido da mesa: [malha, fator]. */
  stretch: [THREE.Object3D, number][];
  /** Luminária pendente (some na vista de cima em retrato, para não tampar a mesa). */
  lampParts: THREE.Object3D[];
  dust: THREE.Points[];
  rug: THREE.Mesh;
  tick: ((t: number) => void)[];
}

export function buildRoom(k: Kit, S: THREE.Scene): Room {
  const { add, mat, glow, M, rbox, cyl, sph, cone, tor, tube, lathe, canvasTex, tex, photoTex, bake } = k;
  const tick: ((t: number) => void)[] = [];
  const lampParts: THREE.Object3D[] = [];
  const dust: THREE.Points[] = [];
  const stretch: [THREE.Object3D, number][] = [];
  const room = new THREE.Group();
  S.add(room);

  /* texturas da sala */
  const plankTex = canvasTex(1024, 1024, (g, w, h) => {
    const r = seeded(31), rowH = 64;
    for (let y = 0; y < h; y += rowH) {
      let x = -r() * 200;
      while (x < w) {
        const L = 180 + r() * 320, v = r();
        g.fillStyle = `hsl(${20 + v * 8} ${36 + v * 12}% ${17 + v * 9}%)`;
        g.fillRect(x, y, L, rowH);
        for (let i = 0; i < 6; i++) {
          const yy = y + 6 + r() * (rowH - 12);
          g.strokeStyle = `rgba(20,10,4,${0.15 + r() * 0.2})`;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, yy);
          g.bezierCurveTo(x + L * 0.3, yy + (r() - 0.5) * 8, x + L * 0.6, yy + (r() - 0.5) * 8, x + L, yy + (r() - 0.5) * 6);
          g.stroke();
        }
        g.fillStyle = 'rgba(10,5,2,.7)';
        g.fillRect(x, y, 2, rowH);
        x += L;
      }
      g.fillStyle = 'rgba(10,5,2,.75)';
      g.fillRect(0, y, w, 2);
    }
  }, [2.5, 2]);
  const rugTex = canvasTex(512, 360, (g, w, h) => {
    const r = seeded(8);
    g.fillStyle = '#3a1f4f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9a54a';
    g.lineWidth = 10;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeStyle = '#8e2a77';
    g.lineWidth = 16;
    g.strokeRect(36, 36, w - 72, h - 72);
    g.strokeStyle = '#d9a54a';
    g.lineWidth = 3;
    g.strokeRect(52, 52, w - 104, h - 104);
    g.fillStyle = 'rgba(217,165,74,.35)';
    for (let y = 70; y < h - 60; y += 24)
      for (let x = 70; x < w - 60; x += 24) {
        if (Math.hypot(x - w / 2, (y - h / 2) * 1.4) < 120) continue;
        g.save();
        g.translate(x, y);
        g.rotate(PI / 4);
        g.fillRect(-3, -3, 6, 6);
        g.restore();
      }
    g.save();
    g.translate(w / 2, h / 2);
    for (let i = 0; i < 16; i++) {
      g.rotate(PI / 8);
      g.fillStyle = i % 2 ? '#8e2a77' : '#5a2f7a';
      g.beginPath();
      g.ellipse(50, 0, 46, 14, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = '#d9a54a';
    g.beginPath();
    g.arc(0, 0, 22, 0, 7);
    g.fill();
    g.restore();
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.12})`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  const paperTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1f2758';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#262f68';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h);
    g.fillStyle = 'rgba(163,150,255,.2)';
    for (let y = 16; y < h; y += 64)
      for (let x = 23; x < w; x += 32) {
        g.save();
        g.translate(x, y + (((x / 32) | 0) % 2) * 32);
        g.rotate(PI / 4);
        g.fillRect(-4, -4, 8, 8);
        g.restore();
      }
  }, [9, 3]);
  const skyTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1d2a6e');
    gr.addColorStop(1, '#5a4bd0');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#eef0ff';
    g.beginPath();
    g.arc(186, 58, 20, 0, 7);
    g.fill();
    const r = seeded(3);
    let x = 0;
    while (x < w) {
      const bw = 20 + r() * 40, bh = 60 + r() * 130;
      g.fillStyle = '#0b1030';
      g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = 'rgba(255,213,154,.85)';
      for (let yy = h - bh + 8; yy < h - 6; yy += 12) for (let xx = x + 4; xx < x + bw - 6; xx += 9) if (r() > 0.62) g.fillRect(xx, yy, 4, 6);
      x += bw + 2;
    }
  });
  const doorTex = canvasTex(256, 280, (g, w, h) => {
    const r = seeded(12);
    g.fillStyle = '#cdd1ea';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.35})`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    g.fillStyle = 'rgba(18,22,58,.88)';
    g.textAlign = 'center';
    g.font = '800 46px sans-serif';
    g.fillText('KAIZZE', w / 2, 128);
    g.font = '700 19px sans-serif';
    g.fillText('INVESTIGAÇÕES', w / 2, 160);
    g.fillRect(w / 2 - 60, 178, 120, 2);
  });
  const clockTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#efe9dc';
    g.beginPath();
    g.arc(128, 128, 126, 0, 7);
    g.fill();
    g.fillStyle = '#1e2a5c';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 26px sans-serif';
    for (let i = 1; i <= 12; i++) {
      const a = (i * PI) / 6 - PI / 2;
      g.fillText(String(i), 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i * PI) / 30;
      g.fillRect(128 + Math.cos(a) * 116 - 1, 128 + Math.sin(a) * 116 - 1, 2, 2);
    }
  });
  const noShadow = (m: THREE.Mesh) => {
    m.castShadow = false;
    return m;
  };

  /* materiais da sala */
  const paperM = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9 });
  const panelM = new THREE.MeshPhysicalMaterial({ map: tex.wood(), color: '#6e4c3a', roughness: 0.5, clearcoat: 0.35 });
  const panel2 = new THREE.MeshPhysicalMaterial({ map: tex.wood(), color: '#7d5844', roughness: 0.45, clearcoat: 0.45 });
  const trim = M.plastic('#2e1a10', { roughness: 0.45 });
  const gold = M.metal('#d6b267', 0.3);
  noShadow(add(S, new THREE.PlaneGeometry(8.8, 7.4), new THREE.MeshPhysicalMaterial({ map: plankTex, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3 }), [0, 0, 0.3], null, [-PI / 2, 0, 0]));
  noShadow(add(S, new THREE.PlaneGeometry(40, 40), mat('#070b1f', { roughness: 1 }), [0, -0.02, 0], null, [-PI / 2, 0, 0]));
  const rug = noShadow(add(S, new THREE.PlaneGeometry(5, 3.5), mat('#ffffff', { map: rugTex, roughness: 0.95 }), [0, 0.006, 0], null, [-PI / 2, 0, 0]));

  /* paredes: lambri embaixo, papel de parede em cima, rodameio, rodapé e moldura */
  function wall(len: number, place: (g: THREE.Group) => void) {
    const g = new THREE.Group();
    place(g);
    room.add(g);
    noShadow(add(g, new THREE.PlaneGeometry(len, 2.2), paperM, [0, 2.1, 0]));
    noShadow(add(g, new THREE.PlaneGeometry(len, 1.0), panelM, [0, 0.5, 0]));
    add(g, rbox(len, 0.07, 0.07, 0.02), trim, [0, 1.02, 0.035]);
    add(g, rbox(len, 0.15, 0.05, 0.015), trim, [0, 0.075, 0.025]);
    add(g, rbox(len, 0.14, 0.12, 0.03), trim, [0, 3.13, 0.06]);
    const n = Math.round(len / 0.95);
    for (let i = 0; i < n; i++) add(g, rbox(0.74, 0.64, 0.035, 0.02), panel2, [-len / 2 + ((i + 0.5) * len) / n, 0.53, 0.018]);
    add(g, new THREE.BoxGeometry(len + 0.3, 0.07, 0.3), M.matte('#0a0e22'), [0, 3.24, -0.1]);
    add(g, new THREE.BoxGeometry(len + 0.3, 3.2, 0.1), M.matte('#0a0e22'), [0, 1.6, -0.2]);
    return g;
  }
  const back = wall(8.8, (g) => g.position.set(0, 0, -3.4));
  const left = wall(7.4, (g) => { g.position.set(-4.4, 0, 0.3); g.rotation.y = PI / 2; });
  const right = wall(7.4, (g) => { g.position.set(4.4, 0, 0.3); g.rotation.y = -PI / 2; });

  /* porta de vidro jateado do escritório */
  const door = new THREE.Group();
  door.position.set(-3.05, 0, 0);
  back.add(door);
  add(door, rbox(1.18, 2.24, 0.08, 0.02), trim, [0, 1.12, 0.04]);
  add(door, rbox(1.0, 2.12, 0.06, 0.015), M.plastic('#4a2d1c', { roughness: 0.45, clearcoat: 0.5 }), [0, 1.07, 0.08]);
  noShadow(add(door, new THREE.PlaneGeometry(0.76, 0.84), new THREE.MeshStandardMaterial({ map: doorTex, emissiveMap: doorTex, emissive: '#ffe6c4', emissiveIntensity: 0.5, roughness: 0.2 }), [0, 1.58, 0.112]));
  for (const [x, y, w, h] of ([[0, 2.02, 0.84, 0.05], [0, 1.14, 0.84, 0.05], [-0.4, 1.58, 0.05, 0.9], [0.4, 1.58, 0.05, 0.9]] as const)) add(door, rbox(w, h, 0.03, 0.01), trim, [x, y, 0.115]);
  for (const x of [-0.22, 0.22]) add(door, rbox(0.34, 0.62, 0.025, 0.012), M.plastic('#5a3824', { roughness: 0.45, clearcoat: 0.5 }), [x, 0.52, 0.112]);
  add(door, rbox(0.06, 0.2, 0.02, 0.008), gold, [0.4, 1.0, 0.118]);
  add(door, sph(0.04), gold, [0.4, 1.0, 0.15]);
  noShadow(add(door, new THREE.PlaneGeometry(0.92, 0.015), glow('#ffd59a', 2), [0, 0.008, 0.12]));
  const spillTex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 0, 0, 32, 0, 60);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ map: spillTex, color: '#ffcf94', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.rotation.x = -PI / 2;
  spill.position.set(-3.05, 0.009, -2.95);
  S.add(spill);

  /* quadro de cortiça do caso */
  const board = new THREE.Group();
  board.position.set(-0.45, 1.95, 0.04);
  board.scale.setScalar(0.72);
  back.add(board);
  add(board, rbox(3.6, 2.0, 0.08, 0.03), M.plastic('#4a2d1a', { roughness: 0.55 }));
  noShadow(add(board, new THREE.PlaneGeometry(3.4, 1.8), mat('#ffffff', { map: tex.cork(), roughness: 1 }), [0, 0, 0.045]));
  const pins: THREE.Vector3[] = [];
  const items: [number, number, number, 'p' | 'n' | 'm', number][] = [[-1.3, 0.45, 0.1, 'p', 210], [-0.55, 0.55, -0.06, 'p', 320], [0.35, 0.5, 0.08, 'p', 260], [1.2, 0.4, -0.1, 'p', 20], [-1.05, -0.4, -0.05, 'n', 0], [0, -0.3, 0.05, 'm', 0], [1.1, -0.45, 0.12, 'p', 150]];
  items.forEach(([x, y, rz, kind, hue], i) => {
    const t = kind === 'p' ? photoTex(i * 13 + 3, hue) : kind === 'n' ? tex.note() : tex.map();
    const [w, h] = kind === 'p' ? [0.42, 0.5] : kind === 'n' ? [0.62, 0.43] : [0.78, 0.55];
    noShadow(add(board, new THREE.PlaneGeometry(w, h), mat('#ffffff', { map: t, roughness: 0.8 }), [x, y, 0.05 + i * 0.001], null, [0, 0, rz]));
    const pin = add(board, sph(0.035), M.plastic(i % 2 ? '#C2343A' : '#f38ad9'), [x, y + h / 2 - 0.06, 0.08]);
    pins.push(pin.position.clone());
  });
  const red = M.matte('#d43a42');
  for (const [a, b] of ([[0, 1], [1, 2], [2, 3], [1, 5], [5, 6], [4, 5], [2, 6]] as const)) {
    const pa = pins[a]!, pb = pins[b]!, len = pa.distanceTo(pb);
    const s = noShadow(add(board, cyl(0.008, 0.008, len, 6), red, [(pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 0.085]));
    s.rotation.z = Math.atan2(pb.y - pa.y, pb.x - pa.x) - PI / 2;
  }

  /* relógio de parede */
  const clock = new THREE.Group();
  clock.position.set(1.25, 2.62, 0.05);
  back.add(clock);
  add(clock, cyl(0.25, 0.25, 0.07, 40), trim, [0, 0, 0], null, [PI / 2, 0, 0]);
  noShadow(add(clock, new THREE.CircleGeometry(0.22, 40), mat('#ffffff', { map: clockTex, roughness: 0.5 }), [0, 0, 0.037]));
  const hourH = add(clock, rbox(0.022, 0.12, 0.01, 0.004), M.matte('#1e2a5c'), [0, 0, 0.045], null, null, true);
  hourH.geometry.translate(0, 0.05, 0);
  const minH = add(clock, rbox(0.014, 0.17, 0.01, 0.004), M.matte('#1e2a5c'), [0, 0, 0.05], null, null, true);
  minH.geometry.translate(0, 0.075, 0);
  hourH.rotation.z = -2.2;
  tick.push((t) => (minH.rotation.z = -t * 0.05));

  /* janela com a cidade à noite, persiana e aquecedor */
  const win = new THREE.Group();
  win.position.set(2.75, 1.95, 0.03);
  back.add(win);
  add(win, rbox(1.66, 1.56, 0.1, 0.02), trim);
  noShadow(add(win, new THREE.PlaneGeometry(1.46, 1.36), new THREE.MeshStandardMaterial({ map: skyTex, emissiveMap: skyTex, emissive: '#ffffff', emissiveIntensity: 0.9 }), [0, 0, 0.051]));
  add(win, rbox(0.04, 1.36, 0.04, 0.01), trim, [0, 0, 0.07]);
  for (let i = 0; i < 9; i++) add(win, rbox(1.46, 0.07, 0.02, 0.006), M.plastic('#c9cde0', { roughness: 0.5 }), [0, 0.6 - i * 0.15, 0.1], null, [0.9, 0, 0]);
  add(win, rbox(1.8, 0.06, 0.2, 0.015), trim, [0, -0.81, 0.08]);
  const rad = new THREE.Group();
  rad.position.set(2.75, 0.5, 0.1);
  back.add(rad);
  for (let i = 0; i < 14; i++) add(rad, rbox(0.07, 0.56, 0.1, 0.03), M.paint('#aab2cc'), [-0.52 + i * 0.08, 0, 0]);
  add(rad, cyl(0.02, 0.02, 1.16, 12), M.paint('#aab2cc'), [0, -0.22, 0], null, [0, 0, PI / 2]);
  const stripes = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4), new THREE.MeshBasicMaterial({ map: tex.stripes(), color: '#8f9cff', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  stripes.rotation.set(-PI / 2, 0, -0.5);
  stripes.position.set(2.4, 0.012, -2.1);
  S.add(stripes);

  /* estante de livros (parede esquerda) */
  const shelf = new THREE.Group();
  shelf.position.set(1.7, 0, 0.23);
  left.add(shelf);
  const wood = M.plastic('#3d2516', { roughness: 0.55 });
  add(shelf, rbox(1.5, 2.3, 0.04, 0.01), M.matte('#1a0f08'), [0, 1.15, -0.2]);
  for (const sx of [-1, 1]) add(shelf, rbox(0.06, 2.3, 0.44, 0.015), wood, [0.72 * sx, 1.15, 0]);
  for (let i = 0; i < 6; i++) add(shelf, rbox(1.5, 0.05, 0.44, 0.015), wood, [0, 0.05 + i * 0.45, 0]);
  add(shelf, rbox(1.62, 0.1, 0.5, 0.02), wood, [0, 2.33, 0]);
  const rb = seeded(51), cols = ['#7a2b34', '#2e4a6b', '#3d5a3a', '#8a6a2e', '#4b3bc0', '#6b4a3a', '#8e2a77'];
  for (let row = 0; row < 5; row++) {
    let bx = -0.66;
    while (bx < 0.6) {
      const bw = 0.04 + rb() * 0.05, bh = 0.26 + rb() * 0.12;
      if (rb() < 0.07) { bx += 0.09; continue; }
      const lean = rb() < 0.05 ? 0.22 : 0;
      add(shelf, rbox(bw, bh, 0.28, 0.006), M.plastic(cols[Math.floor(rb() * cols.length)]!, { roughness: 0.6 }), [bx + bw / 2, 0.075 + row * 0.45 + bh / 2, 0.02], null, [0, 0, lean]);
      if (rb() < 0.5) add(shelf, rbox(bw * 1.04, 0.016, 0.284, 0.003), gold, [bx + bw / 2, 0.075 + row * 0.45 + bh * 0.82, 0.02]);
      bx += bw + 0.004;
    }
  }

  /* arquivos de aço */
  for (const [x, hh] of ([[-1.1, 1.3], [-1.75, 1.0]] as const)) {
    const cab = new THREE.Group();
    cab.position.set(x, 0, 0.32);
    left.add(cab);
    add(cab, rbox(0.6, hh, 0.6, 0.03), M.paint('#3a4466'), [0, hh / 2, 0]);
    const n = Math.round(hh / 0.32);
    for (let i = 0; i < n; i++) {
      const y = 0.18 + (i * (hh - 0.1)) / n;
      add(cab, rbox(0.54, (hh - 0.14) / n - 0.03, 0.02, 0.01), M.paint('#46517a'), [0, y + 0.08, 0.3]);
      add(cab, rbox(0.16, 0.03, 0.03, 0.01), M.metal('#d8deea', 0.25), [0, y + 0.12, 0.32]);
      noShadow(add(cab, new THREE.PlaneGeometry(0.1, 0.05), M.matte('#efe9dc'), [0, y + 0.17, 0.312]));
    }
  }
  add(left, rbox(0.42, 0.06, 0.3, 0.01), M.matte('#c9a46a'), [-1.1, 1.33, 0.3], null, [0, 0.3, 0]);

  /* cabideiro com sobretudo e chapéu (parede direita) */
  const rack = new THREE.Group();
  rack.position.set(-1.8, 0, 0.45);
  right.add(rack);
  add(rack, cyl(0.025, 0.03, 1.85, 12), trim, [0, 0.93, 0]);
  for (let i = 0; i < 3; i++) add(rack, cyl(0.015, 0.018, 0.45, 8), trim, [Math.cos(i * 2.1) * 0.14, 0.08, Math.sin(i * 2.1) * 0.14], null, [Math.sin(i * 2.1) * 0.9, 0, -Math.cos(i * 2.1) * 0.9]);
  add(rack, sph(0.045), gold, [0, 1.87, 0]);
  for (let i = 0; i < 4; i++) add(rack, tube([[0, 1.72, 0], [Math.cos(i * 1.57) * 0.12, 1.76, Math.sin(i * 1.57) * 0.12], [Math.cos(i * 1.57) * 0.15, 1.82, Math.sin(i * 1.57) * 0.15]], 0.01, 8), gold);
  add(rack, lathe([[0.08, 1.68], [0.2, 1.6], [0.22, 1.4], [0.25, 1.0], [0.28, 0.62], [0.24, 0.6]]), M.cloth('#6a58ee', { side: THREE.DoubleSide }), [0, 0, 0.06]);
  add(rack, rbox(0.08, 0.26, 0.02, 0.008), M.cloth('#4b3bc0'), [0.07, 1.42, 0.29], null, [-0.2, 0, 0.35]);
  const hat = new THREE.Group();
  hat.position.set(0.02, 1.9, 0);
  hat.rotation.set(0.15, 0, 0.2);
  rack.add(hat);
  add(hat, lathe([[0.2, 0], [0.36, -0.01], [0.4, 0.02], [0.37, 0.02], [0.2, 0.015]], 36), M.cloth('#1b2252', { side: THREE.DoubleSide, bumpScale: 0.2 }));
  add(hat, lathe([[0.2, 0], [0.22, 0.1], [0.2, 0.19], [0.1, 0.22], [0, 0.21]], 32), M.cloth('#1b2252', { bumpScale: 0.2 }));
  add(hat, cyl(0.213, 0.22, 0.045, 32), M.cloth('#f38ad9', { bumpScale: 0.2 }), [0, 0.03, 0]);

  /* escrivaninha com luminária de banqueiro e máquina de escrever */
  const desk = new THREE.Group();
  desk.position.set(1.0, 0, 0.45);
  right.add(desk);
  add(desk, rbox(1.4, 0.07, 0.66, 0.02), M.plastic('#4a2d1c', { roughness: 0.4, clearcoat: 0.6 }), [0, 0.78, 0]);
  for (const [x, z] of ([[-0.64, -0.27], [0.64, -0.27], [-0.64, 0.27], [0.64, 0.27]] as const)) add(desk, rbox(0.06, 0.76, 0.06, 0.015), trim, [x, 0.38, z]);
  add(desk, rbox(1.3, 0.18, 0.04, 0.01), trim, [0, 0.66, 0.3]);
  add(desk, cyl(0.08, 0.09, 0.03, 24), gold, [-0.45, 0.83, -0.12]);
  add(desk, cyl(0.012, 0.012, 0.32, 8), gold, [-0.45, 0.98, -0.12]);
  add(desk, new THREE.CylinderGeometry(0.13, 0.13, 0.34, 24, 1, true, 0, PI), new THREE.MeshPhysicalMaterial({ color: '#2f8f5e', emissive: '#2f8f5e', emissiveIntensity: 0.5, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }), [-0.45, 1.13, -0.06], null, [0, PI / 2, PI / 2]);
  const tw = new THREE.Group();
  tw.position.set(0.15, 0.815, 0.02);
  tw.rotation.y = -0.3;
  desk.add(tw);
  add(tw, rbox(0.42, 0.12, 0.3, 0.04), M.plastic('#1e2230', { roughness: 0.3, clearcoat: 1 }), [0, 0.06, 0]);
  add(tw, cyl(0.035, 0.035, 0.46, 16), M.matte('#111111'), [0, 0.14, -0.09], null, [0, 0, PI / 2]);
  for (let rr = 0; rr < 3; rr++) for (let i = 0; i < 8; i++) add(tw, cyl(0.013, 0.013, 0.02, 10), M.metal('#d8deea', 0.3), [-0.15 + i * 0.043 + rr * 0.01, 0.13 + rr * 0.012, 0.06 + rr * 0.04]);
  noShadow(add(tw, new THREE.PlaneGeometry(0.22, 0.26), M.matte('#f4f1ea'), [0, 0.27, -0.1], null, [-0.25, 0, 0]));
  for (let i = 0; i < 4; i++) add(desk, rbox(0.3, 0.01, 0.4, 0.003), M.matte(i % 2 ? '#efe9dc' : '#e2dccd'), [0.5, 0.82 + i * 0.011, 0.05], null, [0, i * 0.08, 0]);
  const mapF = new THREE.Group();
  mapF.position.set(1.0, 1.85, 0.03);
  right.add(mapF);
  add(mapF, rbox(1.0, 0.72, 0.05, 0.015), gold);
  noShadow(add(mapF, new THREE.PlaneGeometry(0.9, 0.62), mat('#ffffff', { map: tex.map(), roughness: 0.7 }), [0, 0, 0.028]));

  /* arandelas de luz quente */
  for (const [w, x] of [[left, 0.4], [right, -0.4]] as [THREE.Group, number][]) {
    const sc = new THREE.Group();
    sc.position.set(x, 2.05, 0.04);
    w.add(sc);
    add(sc, rbox(0.12, 0.2, 0.03, 0.01), gold);
    add(sc, cyl(0.012, 0.012, 0.14, 8), gold, [0, 0.02, 0.08], null, [PI / 2, 0, 0]);
    add(sc, new THREE.SphereGeometry(0.1, 20, 12, 0, PI * 2, 0, PI / 1.7), glow('#ffd59a', 1.4), [0, 0.07, 0.16], null, [PI, 0, 0], true);
  }
  for (const [x, z] of ([[-4.0, -0.1], [4.0, -0.1]] as const)) {
    const pl = new THREE.PointLight('#ffc98a', 3.2, 6, 2);
    pl.position.set(x, 2.05, z);
    S.add(pl);
  }
  const dl = new THREE.PointLight('#ffe6a8', 1.6, 3, 2);
  dl.position.set(3.7, 1.05, 0.7);
  S.add(dl);

  /* planta no canto */
  const plant = new THREE.Group();
  plant.position.set(-3.85, 0, -2.85);
  room.add(plant);
  add(plant, lathe([[0, 0], [0.2, 0], [0.25, 0.42], [0.27, 0.44], [0, 0.44]], 28), M.plastic('#8e2a77', { roughness: 0.4 }));
  add(plant, cyl(0.24, 0.24, 0.02, 24), M.matte('#2a1a10'), [0, 0.43, 0]);
  const rp = seeded(61);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    add(plant, cone(0.06, 0.9 + rp() * 0.5, 6), M.plastic(i % 2 ? '#3f7f4d' : '#4f9a5f', { roughness: 0.5 }), [Math.cos(a) * 0.08, 0.85 + rp() * 0.2, Math.sin(a) * 0.08], [1, 1, 0.25], [Math.sin(a) * 0.25, a, Math.cos(a) * 0.25]);
  }

  /* mesa oval de nogueira (na escala dos bonecos) */
  const top = add(S, cyl(1, 1, 0.07, 72), [mat('#5a3822', { roughness: 0.45 }), new THREE.MeshPhysicalMaterial({ map: tex.wood(), roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.18 }), mat('#2a180c')], [0, TABLE_Y, 0], [1.5, 1, 1]);
  const edge = add(S, cyl(1.015, 0.99, 0.05, 72), mat('#3a2415', { roughness: 0.5 }), [0, TABLE_Y - 0.055, 0], [1.5, 1, 1]);
  add(S, cyl(0.14, 0.2, TABLE_Y - 0.08, 24), mat('#2e1c10'), [0, (TABLE_Y - 0.08) / 2, 0]);
  const foot = add(S, cyl(0.55, 0.6, 0.05, 32), mat('#2e1c10'), [0, 0.025, 0], [1.3, 1, 1]);
  stretch.push([top, 1.5], [edge, 1.5], [foot, 1.3]);

  /* objetos do caso */
  const Y = TABLE_Y + 0.036;
  const folderMats = [mat('#b8925a'), mat('#b8925a'), mat('#ffffff', { map: tex.folder(), roughness: 0.8 }), mat('#a8834d'), mat('#b8925a'), mat('#b8925a')];
  const folder = (x: number, z: number, ry: number, dy = 0) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.37), folderMats);
    f.position.set(x, Y + 0.01 + dy, z);
    f.rotation.y = ry;
    f.castShadow = f.receiveShadow = true;
    S.add(f);
  };
  folder(-0.12, 0.02, 0.2);
  folder(0.02, -0.06, -0.15, 0.021);
  for (const [x, z, ry, i] of ([[0.55, 0.12, 0.5, 1], [0.7, -0.18, -0.3, 2], [-0.6, -0.2, 0.9, 3]] as const)) noShadow(add(S, new THREE.PlaneGeometry(0.17, 0.2), mat('#ffffff', { map: photoTex(i * 31, 200 + i * 40), roughness: 0.7 }), [x, Y + 0.002, z], null, [-PI / 2, 0, ry]));
  const brass = M.metal('#c9a14a', 0.25);
  const lens = new THREE.Group();
  lens.position.set(-0.55, Y + 0.02, 0.22);
  lens.rotation.y = -0.6;
  S.add(lens);
  add(lens, tor(0.1, 0.016), brass, [0, 0, 0], null, [PI / 2, 0, 0]);
  add(lens, cyl(0.095, 0.095, 0.006, 28), new THREE.MeshStandardMaterial({ color: '#cfe0ff', roughness: 0.05, transparent: true, opacity: 0.3 }));
  add(lens, cyl(0.018, 0.022, 0.2, 12), mat('#2a1a10'), [0.2, 0, 0], null, [0, 0, PI / 2]);
  const mug = new THREE.Group();
  mug.position.set(0.85, Y + 0.06, 0.32);
  S.add(mug);
  add(mug, cyl(0.06, 0.055, 0.12, 24), M.plastic('#edf0fb'));
  add(mug, cyl(0.052, 0.052, 0.005, 24), M.gloss('#3a1f10'), [0, 0.055, 0]);
  add(mug, tor(0.035, 0.01), M.plastic('#edf0fb'), [0.07, 0, 0]);

  /* luminária pendente com feixe e poeira */
  lampParts.push(add(S, cyl(0.008, 0.008, 2.4, 6), mat('#0a0f22'), [0, 3.9, 0]));
  lampParts.push(add(S, cyl(0.08, 0.42, 0.32, 36, true), M.paint('#2a3150'), [0, 2.75, 0]));
  lampParts.push(add(S, sph(0.07), glow('#ffe2a8', 3), [0, 2.66, 0]));
  const beam = new THREE.Mesh(cone(1.6, 2.05, 48), new THREE.MeshBasicMaterial({ color: '#ffd59a', transparent: true, opacity: 0.022, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 2.62 - 2.05 / 2;
  S.add(beam);
  const r = seeded(9), N = 140, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = r() * PI * 2, rr = Math.sqrt(r()) * 1.1;
    pos[i * 3] = Math.cos(a) * rr;
    pos[i * 3 + 1] = 0.7 + r() * 1.8;
    pos[i * 3 + 2] = Math.sin(a) * rr;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(dg, new THREE.PointsMaterial({ map: tex.dot(), color: '#ffe7c2', size: 0.03, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  S.add(motes);
  dust.push(motes);
  bake(room);
  return { stretch, lampParts, dust, rug, tick };
}

/** Poltrona de couro baixa (o boneco sentado fica com os pés no chão). */
export function buildChair(k: Kit): THREE.Group {
  const { add, M, rbox, sph, cyl } = k;
  const leather = M.plastic('#3a2216', { roughness: 0.5, clearcoat: 0.2, sheen: 0.4, sheenColor: new THREE.Color('#8a5a40') });
  const brass = M.metal('#c9a14a', 0.3);
  const wood = M.plastic('#2a1a10', { roughness: 0.45, clearcoat: 0.5 });
  const chair = new THREE.Group();
  add(chair, rbox(0.8, 0.08, 0.5, 0.035), leather, [0, 0.14, -0.02]);
  add(chair, rbox(0.84, 0.04, 0.54, 0.015), wood, [0, 0.09, -0.02]);
  add(chair, rbox(0.72, 0.62, 0.09, 0.045), leather, [0, 0.48, -0.36], null, [-0.1, 0, 0]);
  add(chair, rbox(0.78, 0.07, 0.12, 0.03), wood, [0, 0.8, -0.39], null, [-0.1, 0, 0]);
  for (const bx of [-0.15, 0, 0.15]) for (const by of [0.4, 0.58]) add(chair, sph(0.014, 8, 6), brass, [bx, by, -0.31 - (by - 0.4) * 0.1]);
  for (const sx of [-1, 1]) {
    add(chair, rbox(0.06, 0.05, 0.46, 0.02), wood, [0.43 * sx, 0.34, -0.08]);
    add(chair, cyl(0.018, 0.018, 0.22, 8), wood, [0.43 * sx, 0.22, 0.1]);
  }
  for (const [lx, lz] of [[-0.36, -0.25], [0.36, -0.25], [-0.36, 0.2], [0.36, 0.2]] as [number, number][]) add(chair, cyl(0.024, 0.018, 0.09, 10), wood, [lx, 0.045, lz] as V3);
  k.bake(chair);
  return chair;
}
