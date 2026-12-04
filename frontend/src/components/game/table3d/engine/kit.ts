/**
 * Kit da mesa 3D: texturas desenhadas em canvas, materiais reaproveitados e
 * peças de geometria. Cada mundo cria o seu kit e o descarta ao sair.
 */
import * as THREE from 'three';

export const PI = Math.PI;
export type V3 = [number, number, number];

export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
type PhysOpts = THREE.MeshPhysicalMaterialParameters;

export function createKit(isTouch: boolean) {
  const textures: THREE.Texture[] = [];
  const canvasTex = (w: number, h: number, draw: Draw, repeat?: [number, number]) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...repeat);
    }
    textures.push(t);
    return t;
  };

  /* ---------- texturas ---------- */
  const lazy = <T>(f: () => T) => {
    let v: T | undefined;
    return () => (v ??= f());
  };
  const tex = {
    wood: lazy(() =>
      canvasTex(1024, 512, (g, w, h) => {
        const r = seeded(17);
        const grd = g.createRadialGradient(w * 0.35, h * 0.3, 20, w * 0.5, h * 0.5, w * 0.7);
        grd.addColorStop(0, '#9a6443');
        grd.addColorStop(0.5, '#7a4c31');
        grd.addColorStop(1, '#55341f');
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          const y = (i * h) / 90 + (r() - 0.5) * 6, amp = 2 + r() * 9, ph = r() * w, dark = r() > 0.3;
          g.beginPath();
          for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin((x + ph) / 90) * amp + Math.sin((x + ph) / 23) * amp * 0.15);
          g.strokeStyle = dark ? `rgba(42,21,8,${0.08 + r() * 0.16})` : `rgba(211,154,105,${0.05 + r() * 0.07})`;
          g.lineWidth = dark ? 0.6 + r() * 1.2 : 2 + r() * 3;
          g.stroke();
        }
      }),
    ),
    cork: lazy(() =>
      canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = '#9c7048';
        g.fillRect(0, 0, w, h);
        const r = seeded(5);
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = r() > 0.5 ? `rgba(60,34,16,${r() * 0.35})` : `rgba(214,170,120,${r() * 0.3})`;
          g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
        }
      }),
    ),
    note: lazy(() =>
      canvasTex(160, 110, (g) => {
        g.fillStyle = '#eef0f5';
        g.fillRect(0, 0, 160, 110);
        g.strokeStyle = 'rgba(106,88,238,.35)';
        g.lineWidth = 1;
        for (let y = 26; y < 110; y += 14) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(160, y);
          g.stroke();
        }
        g.strokeStyle = 'rgba(194,52,58,.7)';
        g.beginPath();
        g.moveTo(22, 0);
        g.lineTo(22, 110);
        g.stroke();
        g.fillStyle = '#1e2a5c';
        g.font = 'bold 15px sans-serif';
        g.fillText('Quem mentiu?', 30, 22);
        g.font = '13px sans-serif';
        g.fillText('álibi às 22h?', 30, 50);
        g.fillText('ninguém viu', 30, 64);
      }),
    ),
    map: lazy(() =>
      canvasTex(256, 180, (g) => {
        g.fillStyle = '#dfe3ee';
        g.fillRect(0, 0, 256, 180);
        g.strokeStyle = 'rgba(30,42,92,.25)';
        for (let x = 0; x < 256; x += 16) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, 180);
          g.stroke();
        }
        for (let y = 0; y < 180; y += 16) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(256, y);
          g.stroke();
        }
        g.strokeStyle = 'rgba(106,88,238,.6)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(10, 140);
        g.bezierCurveTo(80, 60, 150, 170, 246, 40);
        g.stroke();
        g.strokeStyle = '#c2343a';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(150, 112, 16, 0, 7);
        g.stroke();
      }),
    ),
    folder: lazy(() =>
      canvasTex(256, 192, (g) => {
        g.fillStyle = '#c9a46a';
        g.fillRect(0, 0, 256, 192);
        g.fillStyle = 'rgba(80,50,20,.12)';
        g.fillRect(0, 0, 256, 20);
        g.fillStyle = '#3a2a14';
        g.font = 'bold 26px sans-serif';
        g.fillText('CASO 07', 22, 64);
        g.font = '15px sans-serif';
        g.fillText('Arquivo da sala', 22, 88);
        g.save();
        g.translate(150, 140);
        g.rotate(-0.18);
        g.strokeStyle = 'rgba(194,52,58,.85)';
        g.lineWidth = 4;
        g.strokeRect(-70, -22, 140, 44);
        g.fillStyle = 'rgba(194,52,58,.85)';
        g.font = 'bold 24px sans-serif';
        g.textAlign = 'center';
        g.fillText('SIGILOSO', 0, 9);
        g.restore();
      }),
    ),
    card: lazy(() =>
      canvasTex(128, 180, (g) => {
        g.fillStyle = '#4b3bc0';
        g.fillRect(0, 0, 128, 180);
        g.strokeStyle = '#a396ff';
        g.lineWidth = 4;
        g.strokeRect(8, 8, 112, 164);
        g.fillStyle = '#edf0fb';
        g.font = '800 64px sans-serif';
        g.textAlign = 'center';
        g.fillText('K', 64, 112);
      }),
    ),
    stripes: lazy(() =>
      canvasTex(256, 256, (g) => {
        g.clearRect(0, 0, 256, 256);
        g.filter = 'blur(5px)';
        for (let i = 0; i < 7; i++) {
          g.fillStyle = 'rgba(255,255,255,.9)';
          g.fillRect(20, 18 + i * 33, 216, 16);
        }
      }),
    ),
    noise: lazy(() =>
      canvasTex(
        256,
        256,
        (g, w, h) => {
          const r = seeded(21);
          g.fillStyle = '#808080';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 6000; i++) {
            const v = (90 + r() * 90) | 0;
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
          }
        },
        [3, 3],
      ),
    ),
    knit: lazy(() =>
      canvasTex(
        128,
        128,
        (g) => {
          g.fillStyle = '#808080';
          g.fillRect(0, 0, 128, 128);
          for (let y = 0; y < 128; y += 8)
            for (let x = 0; x < 128; x += 8) {
              g.fillStyle = (x + y) % 16 ? '#9a9a9a' : '#6a6a6a';
              g.fillRect(x, y, 8, 4);
            }
        },
        [8, 8],
      ),
    ),
    robe: lazy(() =>
      canvasTex(
        512,
        512,
        (g, w, h) => {
          g.fillStyle = '#3B4BB5';
          g.fillRect(0, 0, w, h);
          const r = seeded(4);
          const star = (x: number, y: number, s: number) => {
            g.beginPath();
            for (let i = 0; i < 10; i++) {
              const a = -PI / 2 + (i * PI) / 5, rr = i % 2 ? s * 0.45 : s;
              g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
            }
            g.fill();
          };
          g.fillStyle = '#E8B85A';
          for (let i = 0; i < 26; i++) star(r() * w, r() * h, 6 + r() * 9);
          g.fillStyle = '#d7dcff';
          for (let i = 0; i < 9; i++) {
            const x = r() * w, y = r() * h;
            g.beginPath();
            g.arc(x, y, 11, 0, 7);
            g.fill();
            g.fillStyle = '#3B4BB5';
            g.beginPath();
            g.arc(x + 5, y - 3, 10, 0, 7);
            g.fill();
            g.fillStyle = '#d7dcff';
          }
        },
        [2, 1],
      ),
    ),
    dot: lazy(() =>
      canvasTex(32, 32, (g) => {
        const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        q.addColorStop(0, 'rgba(255,255,255,1)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 32, 32);
      }),
    ),
  };
  const photoTex = (seed: number, hue: number) =>
    canvasTex(128, 152, (g) => {
      const r = seeded(seed);
      g.fillStyle = '#f1ece2';
      g.fillRect(0, 0, 128, 152);
      g.fillStyle = `hsl(${hue} 30% 22%)`;
      g.fillRect(9, 9, 110, 104);
      g.fillStyle = `hsl(${hue} 25% 48%)`;
      g.beginPath();
      g.arc(64, 52 + r() * 6, 20, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(64, 116, 40, 34, 0, PI, 0);
      g.fill();
      g.strokeStyle = 'rgba(30,30,60,.55)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(18, 132);
      for (let x = 18; x < 104; x += 6) g.lineTo(x, 132 + (r() - 0.5) * 5);
      g.stroke();
    });

  /* ---------- materiais (reaproveitados entre bonecos) ---------- */
  const cache = new Map<string, THREE.Material>();
  const memo = <T extends THREE.Material>(k: string, f: () => T): T => {
    let m = cache.get(k) as T | undefined;
    if (!m) {
      m = f();
      cache.set(k, m);
    }
    return m;
  };
  const key = (o: object) => JSON.stringify(o, (k, v) => (v instanceof THREE.Color ? v.getHexString() : v instanceof THREE.Texture ? v.uuid : v));
  const M = {
    skin: (c: string) => memo('s' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.58, sheen: 0.7, sheenColor: new THREE.Color('#ffb8a8'), sheenRoughness: 0.55 })),
    cloth: (c: string, o: PhysOpts = {}) =>
      memo('c' + c + key(o), () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 0.9, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.5), sheenRoughness: 0.45, bumpMap: tex.knit(), bumpScale: 0.5, ...o })),
    fur: (c: string) =>
      memo('f' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff2dc'), 0.6), sheenRoughness: 0.35, bumpMap: tex.noise(), bumpScale: 1.2 })),
    snow: () => memo('snow', () => new THREE.MeshPhysicalMaterial({ color: '#f4f7fc', roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#d6e4ff'), bumpMap: tex.noise(), bumpScale: 1.8 })),
    plastic: (c: string, o: PhysOpts = {}) => memo('p' + c + key(o), () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.25, ...o })),
    gloss: (c: string) => memo('g' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 })),
    metal: (c: string, r = 0.28) => memo('m' + c + r, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.95, roughness: r })),
    paint: (c: string) => memo('pt' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 })),
    glow: (c: string, i = 1.6) => memo('e' + c + i, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i })),
    matte: (c: string) => memo('t' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })),
    blush: () => memo('blush', () => new THREE.MeshStandardMaterial({ color: '#ff8fa8', roughness: 0.8, transparent: true, opacity: 0.4, depthWrite: false })),
  };
  const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });

  /* ---------- geometria ---------- */
  const SEG = isTouch ? 22 : 30;
  const sph = (r: number, ws = SEG, hs = Math.round(SEG * 0.7)) => new THREE.SphereGeometry(r, ws, hs);
  const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 5, 14);
  const cyl = (a: number, b: number, h: number, n = SEG, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
  const cone = (r: number, h: number, n = SEG) => new THREE.ConeGeometry(r, h, n);
  const tor = (r: number, t: number, arc = PI * 2, rs = 10, ts = 40) => new THREE.TorusGeometry(r, t, rs, ts, arc);
  const lathe = (pts: [number, number][], n = Math.round(SEG * 1.4)) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const tube = (pts: V3[], r: number, seg = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10, false);
  const rrect = (w: number, h: number, r: number) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const rbox = (w: number, h: number, d: number, r = 0.03) => {
    const iw = w - 2 * r, ih = h - 2 * r, bt = Math.min(r, d * 0.45);
    const g = new THREE.ExtrudeGeometry(rrect(iw, ih, Math.min(r, iw / 2.01, ih / 2.01)), { depth: Math.max(0.001, d - 2 * bt), bevelEnabled: true, bevelThickness: bt, bevelSize: r, bevelSegments: 3, curveSegments: 5 });
    g.center();
    return g;
  };
  const starGeo = (r: number, d: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = PI / 2 + (i * PI) / 5, rr = i % 2 ? r * 0.45 : r;
      if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: d * 0.4, bevelSize: d * 0.4, bevelSegments: 2 });
    g.center();
    return g;
  };
  const shaped = <G extends THREE.BufferGeometry>(geo: G, fn: (v: THREE.Vector3) => void): G => {
    const p = geo.getAttribute('position'), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      fn(v);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p: V3 = [0, 0, 0], s?: number | V3 | null, r?: V3 | null, keep?: boolean) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p);
    if (s) {
      if (typeof s === 'number') o.scale.setScalar(s);
      else o.scale.set(...s);
    }
    if (r) o.rotation.set(...r);
    o.castShadow = true;
    o.receiveShadow = true;
    if (keep) o.userData.keep = true;
    parent.add(o);
    return o;
  };
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, s?: number | V3 | null, keep?: boolean) => {
    const o = new THREE.Mesh(geo, m);
    if (s) {
      if (typeof s === 'number') o.scale.setScalar(s);
      else o.scale.set(...s);
    }
    o.castShadow = o.receiveShadow = true;
    if (keep) o.userData.keep = true;
    return o;
  };

  /* ---------- junta peças paradas com o mesmo material (menos desenhos por quadro) ---------- */
  const mergeGeos = (geos: THREE.BufferGeometry[]) => {
    const names = ['position', 'normal', 'uv'];
    if (!geos.every((g) => names.every((n) => g.attributes[n]))) return null;
    const out = new THREE.BufferGeometry();
    for (const n of names) {
      const size = geos[0]!.getAttribute(n).itemSize;
      const arr = new Float32Array(geos.reduce((a, g) => a + g.getAttribute(n).count * size, 0));
      let off = 0;
      for (const g of geos) {
        const src = g.getAttribute(n).array as Float32Array;
        arr.set(src, off);
        off += src.length;
      }
      out.setAttribute(n, new THREE.BufferAttribute(arr, size));
    }
    return out;
  };
  const bake = (obj: THREE.Object3D) => {
    const groups = new Map<THREE.Material, THREE.Mesh[]>();
    for (const c of [...obj.children]) {
      if (c instanceof THREE.Mesh && !Array.isArray(c.material) && !c.userData.keep && !c.material.transparent) {
        const list = groups.get(c.material) ?? [];
        list.push(c);
        groups.set(c.material, list);
      } else if (!(c instanceof THREE.Mesh)) bake(c);
    }
    for (const [m, list] of groups) {
      if (list.length < 2) continue;
      const geos = list.map((c) => {
        c.updateMatrix();
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        g.applyMatrix4(c.matrix);
        return g;
      });
      const merged = mergeGeos(geos);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      list.forEach((c) => {
        obj.remove(c);
        c.geometry.dispose();
      });
      const mm = new THREE.Mesh(merged, m);
      mm.castShadow = mm.receiveShadow = true;
      obj.add(mm);
    }
  };

  const onHead = (R: number, yaw: number, pitch: number, out = 0) =>
    new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch) * (R + out), Math.sin(pitch) * (R + out), Math.cos(yaw) * Math.cos(pitch) * (R + out));
  /** Coloca uma peça na superfície da cabeça, virada para fora. */
  const stick = <O extends THREE.Object3D>(parent: THREE.Object3D, R: number, yaw: number, pitch: number, out: number, obj: O, rz = 0): O => {
    const pos = onHead(R, yaw, pitch, out);
    obj.position.copy(pos);
    parent.add(obj);
    parent.updateWorldMatrix(true, false);
    obj.lookAt(parent.localToWorld(pos.clone().multiplyScalar(2)));
    if (rz) obj.rotateZ(rz);
    return obj;
  };

  /** O material vem do cache compartilhado? (não pode ser descartado junto com um boneco) */
  const shared = (m: THREE.Material) => {
    for (const v of cache.values()) if (v === m) return true;
    return false;
  };

  /** Libera tudo que o kit criou (texturas e materiais em cache). */
  const dispose = () => {
    textures.forEach((t) => t.dispose());
    cache.forEach((m) => m.dispose());
    cache.clear();
  };

  return { shared, tex, photoTex, canvasTex, M, mat, glow: M.glow, SEG, sph, cap, cyl, cone, tor, lathe, tube, rbox, starGeo, shaped, add, mesh, bake, onHead, stick, dispose };
}

export type Kit = ReturnType<typeof createKit>;
