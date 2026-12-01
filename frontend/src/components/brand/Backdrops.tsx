import { memo, useMemo, type ReactNode } from 'react';
import type { AvatarId } from '@kaizze/shared';
import { CHARACTERS } from './characters';
import { cn } from '@/lib/cn';

/**
 * Cenários de fundo ilustrados (SVG original, 1600×900).
 * Ficam atrás do conteúdo, com véu escuro para manter a leitura.
 * Animações usam apenas transform/opacity e respeitam prefers-reduced-motion.
 */

export type Scene = 'city' | 'city-dawn' | 'city-violet' | 'office' | 'interrogation' | 'stage';

const W = 1600;
const H = 900;

/** PRNG determinístico: o cenário é sempre igual entre renderizações. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────────────────────── Cidade ───────────────────────── */

interface Building {
  x: number;
  w: number;
  h: number;
  windows: { x: number; y: number; blink: boolean; delay: number; warm: boolean }[];
  roof: 'flat' | 'antenna' | 'tank' | 'step';
}

function makeSkyline(seed: number, opts: { minW: number; maxW: number; minH: number; maxH: number; lit: number }) {
  const r = rng(seed);
  const out: Building[] = [];
  let x = -20;
  while (x < W + 20) {
    const w = Math.round(opts.minW + r() * (opts.maxW - opts.minW));
    const h = Math.round(opts.minH + r() * (opts.maxH - opts.minH));
    const windows: Building['windows'] = [];
    for (let wy = 16; wy < h - 14; wy += 20) {
      for (let wx = 10; wx < w - 12; wx += 15) {
        if (r() < opts.lit) windows.push({ x: wx, y: wy, blink: r() < 0.06, delay: r() * 8, warm: r() < 0.82 });
      }
    }
    const roofs: Building['roof'][] = ['flat', 'flat', 'antenna', 'tank', 'step'];
    out.push({ x, w, h, windows, roof: roofs[Math.floor(r() * roofs.length)]! });
    x += w + Math.round(r() * 8);
  }
  return out;
}

function SkylineLayer({ buildings, color, windowOpacity }: { buildings: Building[]; color: string; windowOpacity: number }) {
  return (
    <g>
      {buildings.map((b, i) => {
        const top = H - b.h;
        return (
          <g key={i}>
            <rect x={b.x} y={top} width={b.w} height={b.h} fill={color} />
            {b.roof === 'antenna' && (
              <>
                <rect x={b.x + b.w / 2 - 1} y={top - 34} width="2" height="34" fill={color} />
                <circle cx={b.x + b.w / 2} cy={top - 36} r="2.4" fill="#ff5e6c" className="kz-blink" style={{ animationDelay: `${i % 5}s` }} />
              </>
            )}
            {b.roof === 'tank' && (
              <>
                <rect x={b.x + 10} y={top - 22} width="22" height="16" rx="3" fill={color} />
                <rect x={b.x + 12} y={top - 6} width="2" height="6" fill={color} />
                <rect x={b.x + 28} y={top - 6} width="2" height="6" fill={color} />
              </>
            )}
            {b.roof === 'step' && <rect x={b.x + b.w * 0.2} y={top - 18} width={b.w * 0.6} height="18" fill={color} />}
            {b.windows.map((wdw, j) => (
              <rect
                key={j}
                x={b.x + wdw.x}
                y={top + wdw.y}
                width="6"
                height="9"
                rx="1"
                fill={wdw.warm ? '#FFD98A' : '#9FC3FF'}
                opacity={windowOpacity}
                className={wdw.blink ? 'kz-window' : undefined}
                style={wdw.blink ? { animationDelay: `${wdw.delay}s` } : undefined}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}

const SKY = {
  city: { stops: ['#050916', '#0D1636', '#211F57'], haze: '#5B3FB0', moon: true, lit: 1 },
  'city-dawn': { stops: ['#0A1130', '#3B2C6E', '#E27A5B'], haze: '#FFB36B', moon: false, lit: 0.55 },
  'city-violet': { stops: ['#08051A', '#22104A', '#5E2A8E'], haze: '#9B7BFF', moon: true, lit: 0.8 },
} as const;

const CityScene = memo(function CityScene({ variant }: { variant: 'city' | 'city-dawn' | 'city-violet' }) {
  const sky = SKY[variant];
  const layers = useMemo(
    () => ({
      far: makeSkyline(11, { minW: 50, maxW: 110, minH: 200, maxH: 380, lit: 0.1 * sky.lit }),
      mid: makeSkyline(23, { minW: 60, maxW: 130, minH: 150, maxH: 330, lit: 0.22 * sky.lit }),
      near: makeSkyline(37, { minW: 80, maxW: 170, minH: 70, maxH: 200, lit: 0.12 * sky.lit }),
    }),
    [sky.lit],
  );
  const stars = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * 430, s: 0.6 + r() * 1.4, d: r() * 6, tw: r() < 0.35 }));
  }, []);

  return (
    <>
      <defs>
        <linearGradient id={`sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.stops[0]} />
          <stop offset=".62" stopColor={sky.stops[1]} />
          <stop offset="1" stopColor={sky.stops[2]} />
        </linearGradient>
        <radialGradient id={`haze-${variant}`} cx=".5" cy="1" r=".7">
          <stop offset="0" stopColor={sky.haze} stopOpacity=".45" />
          <stop offset="1" stopColor={sky.haze} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moon-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFF6DA" stopOpacity=".5" />
          <stop offset="1" stopColor="#FFF6DA" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#CFE0FF" stopOpacity=".32" />
          <stop offset="1" stopColor="#CFE0FF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ufo-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7FF0C8" stopOpacity=".45" />
          <stop offset="1" stopColor="#7FF0C8" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width={W} height={H} fill={`url(#sky-${variant})`} />
      <rect y={H * 0.35} width={W} height={H * 0.65} fill={`url(#haze-${variant})`} />

      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.s}
          fill="#fff"
          opacity={variant === 'city-dawn' ? 0.25 : 0.7}
          className={s.tw ? 'kz-twinkle' : undefined}
          style={s.tw ? { animationDelay: `${s.d}s` } : undefined}
        />
      ))}

      {sky.moon ? (
        <g>
          <circle cx="1270" cy="170" r="150" fill="url(#moon-glow)" />
          <circle cx="1270" cy="170" r="58" fill="#F4EFDC" />
          <circle cx="1252" cy="152" r="10" fill="#E2DCC4" />
          <circle cx="1290" cy="188" r="14" fill="#E2DCC4" />
          <circle cx="1282" cy="146" r="6" fill="#E2DCC4" />
        </g>
      ) : (
        <circle cx="800" cy={H - 40} r="260" fill="#FFC27A" opacity=".22" />
      )}

      {/* Holofotes */}
      <g className="kz-beam" style={{ transformOrigin: `330px ${H}px` }}>
        <path d={`M318 ${H}H342L470 0H190Z`} fill="url(#beam)" />
      </g>
      <g className="kz-beam kz-beam-rev" style={{ transformOrigin: `1180px ${H}px` }}>
        <path d={`M1168 ${H}H1192L1320 0H1040Z`} fill="url(#beam)" />
      </g>

      {/* Disco voador cruzando o céu */}
      <g className="kz-ufo">
        <g className="kz-bob">
          <path d="M-22 26L-46 120H46L22 26Z" fill="url(#ufo-ray)" className="kz-ray" />
          <ellipse cx="0" cy="12" rx="16" ry="12" fill="#7FD6FF" opacity=".75" />
          <ellipse cx="0" cy="22" rx="40" ry="10" fill="#A9B4CC" />
          <ellipse cx="0" cy="20" rx="40" ry="5" fill="#C9D2E4" />
          <circle cx="-24" cy="23" r="2.4" fill="#FFD166" />
          <circle cx="0" cy="26" r="2.4" fill="#FF5E7E" />
          <circle cx="24" cy="23" r="2.4" fill="#7FF0C8" />
        </g>
      </g>

      <SkylineLayer buildings={layers.far} color={variant === 'city-dawn' ? '#2A2350' : '#121A3C'} windowOpacity={0.35} />
      <SkylineLayer buildings={layers.mid} color={variant === 'city-dawn' ? '#1C1838' : '#0D1330'} windowOpacity={0.75} />
      <SkylineLayer buildings={layers.near} color={variant === 'city-dawn' ? '#100E22' : '#080C20'} windowOpacity={0.9} />
      <rect y={H - 60} width={W} height="60" fill="#05070F" opacity=".6" />
    </>
  );
});

/* ───────────────────────── Lâmpada pendente ───────────────────────── */

function HangingLamp({ x, cone = 0.14, floorY = H }: { x: number; cone?: number; floorY?: number }) {
  return (
    <g>
      <defs>
        <linearGradient id={`cone-${x}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity={cone * 2} />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`pool-${x}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity={cone * 1.6} />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={`M${x - 48} 118L${x + 48} 118L${x + 330} ${floorY}L${x - 330} ${floorY}Z`} fill={`url(#cone-${x})`} className="kz-flicker" />
      <ellipse cx={x} cy={floorY - 30} rx="360" ry="60" fill={`url(#pool-${x})`} />
      <rect x={x - 1.5} y="0" width="3" height="78" fill="#2A3459" />
      <path d={`M${x - 52} 120L${x - 22} 78H${x + 22}L${x + 52} 120Z`} fill="#1D2645" />
      <path d={`M${x - 52} 120H${x + 52}`} stroke="#3A4777" strokeWidth="3" />
      <ellipse cx={x} cy="122" rx="20" ry="7" fill="#FFF3C8" />
    </g>
  );
}

function Dust({ x, spread = 280, count = 26, seed = 3 }: { x: number; spread?: number; count?: number; seed?: number }) {
  const motes = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({
      x: x - spread / 2 + r() * spread,
      y: 200 + r() * 600,
      s: 0.8 + r() * 1.8,
      d: r() * 10,
      dur: 9 + r() * 10,
    }));
  }, [x, spread, count, seed]);
  return (
    <g fill="#FFF1C2">
      {motes.map((m, i) => (
        <circle
          key={i}
          cx={m.x}
          cy={m.y}
          r={m.s}
          opacity=".5"
          className="kz-dust"
          style={{ animationDelay: `-${m.d}s`, animationDuration: `${m.dur}s` }}
        />
      ))}
    </g>
  );
}

/** Foto de suspeito presa no quadro (usa os personagens do jogo). */
function Polaroid({ id, x, y, rot }: { id: AvatarId; x: number; y: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x="-4" y="-4" width="96" height="112" fill="#000" opacity=".25" />
      <rect width="88" height="104" fill="#E9E5DA" />
      <rect x="7" y="7" width="74" height="72" fill={CHARACTERS[id].bg} />
      <svg x="7" y="7" width="74" height="72" viewBox="0 0 64 64" preserveAspectRatio="xMidYMax slice">
        {CHARACTERS[id].art}
      </svg>
      <rect x="18" y="86" width="52" height="5" rx="2.5" fill="#B9B3A3" />
    </g>
  );
}

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y + 2} r="6" fill="#000" opacity=".3" />
      <circle cx={x} cy={y} r="6" fill="#E2475B" />
      <circle cx={x - 2} cy={y - 2} r="2" fill="#fff" opacity=".6" />
    </g>
  );
}

/* ───────────────────────── Escritório do detetive ───────────────────────── */

const OfficeScene = memo(function OfficeScene() {
  const rain = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: 34 }, () => ({ x: 1150 + r() * 340, d: r() * 1.2, len: 14 + r() * 14 }));
  }, []);
  const cork = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: 220 }, () => ({ x: 104 + r() * 412, y: 164 + r() * 322, o: 0.08 + r() * 0.12 }));
  }, []);
  return (
    <>
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#121B36" />
          <stop offset="1" stopColor="#0A1023" />
        </linearGradient>
        <pattern id="wallpaper" width="44" height="44" patternUnits="userSpaceOnUse">
          <rect width="44" height="44" fill="none" />
          <path d="M22 6L26 22L22 38L18 22Z" fill="#fff" opacity=".018" />
        </pattern>
        <linearGradient id="win-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B1430" />
          <stop offset="1" stopColor="#2A2466" />
        </linearGradient>
        <clipPath id="win-clip">
          <rect x="1150" y="130" width="340" height="420" />
        </clipPath>
      </defs>

      <rect width={W} height={H} fill="url(#wall)" />
      <rect width={W} height={H} fill="url(#wallpaper)" />

      {/* Janela com persianas e chuva */}
      <rect x="1134" y="114" width="372" height="452" rx="6" fill="#1A2342" />
      <g clipPath="url(#win-clip)">
        <rect x="1150" y="130" width="340" height="420" fill="url(#win-sky)" />
        <circle cx="1420" cy="200" r="26" fill="#F4EFDC" opacity=".9" />
        {[
          [1150, 380, 60],
          [1214, 300, 70],
          [1290, 420, 50],
          [1344, 340, 64],
          [1414, 400, 76],
        ].map(([x, y, w], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={550 - y!} fill="#0A0F26" />
            {Array.from({ length: 6 }).map((_, j) => (
              <rect key={j} x={x! + 10 + (j % 3) * 16} y={y! + 16 + Math.floor(j / 3) * 26} width="6" height="9" fill="#FFD98A" opacity={(i + j) % 3 ? 0.15 : 0.7} />
            ))}
          </g>
        ))}
        {rain.map((d, i) => (
          <line key={i} x1={d.x} x2={d.x - 4} y1="120" y2={120 + d.len} stroke="#9DB7FF" strokeOpacity=".35" strokeWidth="1.2" className="kz-rain" style={{ animationDelay: `-${d.d}s` }} />
        ))}
        {Array.from({ length: 15 }).map((_, i) => (
          <rect key={i} x="1150" y={130 + i * 28} width="340" height="15" fill="#26305A" opacity=".85" />
        ))}
      </g>
      <rect x="1134" y="558" width="372" height="14" rx="3" fill="#232D52" />

      {/* Faixas de luz da persiana na parede */}
      <g opacity=".045" fill="#CFE0FF">
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M1140 ${150 + i * 46}L1150 ${164 + i * 46}L700 ${600 + i * 46}L690 ${586 + i * 46}Z`} />
        ))}
      </g>

      {/* Quadro de pistas */}
      <rect x="88" y="148" width="444" height="354" rx="10" fill="#2E2016" />
      <rect x="104" y="164" width="412" height="322" rx="4" fill="#5B4130" />
      {cork.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r="1.4" fill="#000" opacity={c.o} />
      ))}
      <rect x="292" y="196" width="120" height="84" fill="#D9D2BF" transform="rotate(3 352 238)" />
      <path d="M304 214H398M304 230H380M304 246H392M304 262H360" stroke="#8A8270" strokeWidth="3" transform="rotate(3 352 238)" />
      <rect x="420" y="352" width="70" height="70" fill="#FFC547" transform="rotate(-6 455 387)" />
      <text x="455" y="402" textAnchor="middle" fontSize="40" fontWeight="800" fontFamily="var(--font-display)" fill="#1A1B2E" transform="rotate(-6 455 387)">
        ?
      </text>
      <Polaroid id="et-verde" x={128} y={186} rot={-6} />
      <Polaroid id="bruxa" x={176} y={340} rot={5} />
      <Polaroid id="orc" x={318} y={318} rot={-3} />
      <path d="M172 190L352 202L362 322L222 344M352 202L452 356" stroke="#E2475B" strokeWidth="2.4" fill="none" />
      <Pin x={172} y={190} />
      <Pin x={352} y={202} />
      <Pin x={362} y={322} />
      <Pin x={222} y={344} />
      <Pin x={452} y={356} />

      {/* Rodapé de madeira e mesa */}
      <rect y="690" width={W} height="210" fill="#0A0F21" />
      <rect y="690" width={W} height="4" fill="#1A2342" />
      <rect x="0" y="790" width={W} height="110" fill="#1A120E" />
      <rect x="0" y="790" width={W} height="6" fill="#3A2618" />
      {/* Objetos na mesa */}
      <g transform="translate(1180 690)">
        <MagnifierSvg />
      </g>
      <g transform="translate(250 740)">
        <rect x="0" y="12" width="40" height="40" rx="6" fill="#E9E5DA" />
        <path d="M40 22C54 22 54 42 40 42" stroke="#E9E5DA" strokeWidth="5" fill="none" />
        <ellipse cx="20" cy="14" rx="18" ry="4" fill="#4A2F22" />
        <path d="M12 4C10 -4 16 -6 14 -14M24 4C22 -4 28 -6 26 -14" stroke="#fff" strokeOpacity=".25" strokeWidth="2" fill="none" className="kz-steam" />
      </g>
      <g transform="translate(560 760) rotate(-4)">
        <rect width="150" height="28" fill="#D9D2BF" />
        <rect x="8" y="-6" width="150" height="28" fill="#E9E5DA" />
      </g>

      <HangingLamp x={800} cone={0.12} />
      <Dust x={800} seed={21} />
    </>
  );
});

function MagnifierSvg() {
  return (
    <svg width="110" height="110" viewBox="0 0 96 96" overflow="visible">
      <g transform="rotate(20 48 48)">
        <MagnifierArtInline />
      </g>
    </svg>
  );
}

/** Mesma lupa do cartão de investigador, embutida em cena. */
function MagnifierArtInline() {
  return (
    <>
      <rect x="58" y="60" width="14" height="34" rx="7" transform="rotate(-45 65 77)" fill="#8B5A3C" />
      <circle cx="40" cy="40" r="28" fill="#D7E4FF" fillOpacity=".12" stroke="#BCC5D7" strokeWidth="8" />
    </>
  );
}

/* ───────────────────────── Sala de interrogatório ───────────────────────── */

const InterrogationScene = memo(function InterrogationScene() {
  return (
    <>
      <defs>
        <pattern id="bricks" width="120" height="56" patternUnits="userSpaceOnUse">
          <rect width="120" height="56" fill="#0B1022" />
          <rect x="2" y="2" width="56" height="24" rx="2" fill="#141B33" />
          <rect x="62" y="2" width="56" height="24" rx="2" fill="#121931" />
          <rect x="-28" y="30" width="56" height="24" rx="2" fill="#121931" />
          <rect x="32" y="30" width="56" height="24" rx="2" fill="#151C35" />
          <rect x="92" y="30" width="56" height="24" rx="2" fill="#131A32" />
        </pattern>
        <linearGradient id="mirror" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1B2547" />
          <stop offset="1" stopColor="#0B1128" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#bricks)" />

      {/* Espelho falso */}
      <rect x="1110" y="190" width="400" height="300" rx="6" fill="#1E2747" />
      <rect x="1124" y="204" width="372" height="272" fill="url(#mirror)" />
      <path d="M1170 204L1250 204L1150 476L1124 476L1124 330Z" fill="#fff" opacity=".04" />
      <path d="M1290 204L1320 204L1220 476L1190 476Z" fill="#fff" opacity=".03" />
      <circle cx="1470" cy="230" r="5" fill="#FF5E6C" className="kz-blink" />

      {/* Régua de altura */}
      <g opacity=".5">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x="120" y={230 + i * 70} width="200" height="3" fill="#fff" opacity=".08" />
            <text x="120" y={222 + i * 70} fill="#6C7699" fontSize="16" fontFamily="var(--font-display)" fontWeight="700">
              {(2 - i * 0.2).toFixed(1).replace('.', ',')}
            </text>
          </g>
        ))}
      </g>

      {/* Chão, mesa e cadeiras */}
      <rect y="720" width={W} height="180" fill="#070B18" />
      <rect y="720" width={W} height="3" fill="#1A2342" />
      <g fill="#0F1530">
        <rect x="560" y="690" width="40" height="120" rx="6" />
        <rect x="548" y="600" width="64" height="100" rx="10" />
        <rect x="1000" y="690" width="40" height="120" rx="6" />
        <rect x="988" y="600" width="64" height="100" rx="10" />
      </g>
      <rect x="600" y="720" width="400" height="22" rx="4" fill="#1D2645" />
      <rect x="620" y="742" width="14" height="110" fill="#141B36" />
      <rect x="966" y="742" width="14" height="110" fill="#141B36" />
      <rect x="760" y="704" width="58" height="16" rx="3" fill="#E9E5DA" opacity=".85" transform="rotate(-6 789 712)" />

      <HangingLamp x={800} cone={0.18} floorY={H} />
      <Dust x={800} seed={7} count={32} />
    </>
  );
});

/* ───────────────────────── Palco da revelação ───────────────────────── */

function Curtain({ side }: { side: 'left' | 'right' }) {
  const folds = 7;
  const width = 330;
  const x0 = side === 'left' ? 0 : W - width;
  return (
    <g className={side === 'left' ? 'kz-curtain-l' : 'kz-curtain-r'}>
      {Array.from({ length: folds }).map((_, i) => {
        const fw = width / folds;
        const x = x0 + i * fw;
        const sway = side === 'left' ? i * 6 : (folds - i) * 6;
        return (
          <path
            key={i}
            d={`M${x} 0H${x + fw}V${H - 40 + (i % 2) * 18}Q${x + fw / 2 + (side === 'left' ? sway : -sway)} ${H + 10} ${x} ${H - 30}Z`}
            fill={i % 2 ? '#4A2075' : '#5C2A8E'}
          />
        );
      })}
      <rect x={x0} y="0" width={width} height={H} fill={`url(#curtain-shade-${side})`} />
    </g>
  );
}

const StageScene = memo(function StageScene() {
  return (
    <>
      <defs>
        <radialGradient id="stage-bg" cx=".5" cy=".55" r=".7">
          <stop offset="0" stopColor="#24184A" />
          <stop offset="1" stopColor="#090616" />
        </radialGradient>
        <linearGradient id="curtain-shade-left" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="curtain-shade-right" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="spot-floor" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity=".28" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="spot-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity=".2" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#stage-bg)" />
      <path d={`M740 0H860L1120 ${H}H480Z`} fill="url(#spot-cone)" className="kz-flicker" />
      <rect y="700" width={W} height="200" fill="#120B24" />
      <path d={`M0 700H${W}`} stroke="#3A2466" strokeWidth="4" />
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d={`M${i * 140} 704L${i * 140 - 60} ${H}`} stroke="#fff" strokeOpacity=".03" strokeWidth="2" />
      ))}
      <ellipse cx="800" cy="790" rx="420" ry="70" fill="url(#spot-floor)" />
      <Curtain side="left" />
      <Curtain side="right" />
      <path d={`M0 0H${W}V70Q${W * 0.75} 120 ${W / 2} 80Q${W * 0.25} 120 0 70Z`} fill="#5C2A8E" />
      <path d={`M0 70Q${W * 0.25} 120 ${W / 2} 80Q${W * 0.75} 120 ${W} 70`} stroke="#E2B13C" strokeWidth="4" fill="none" />
      <Dust x={800} spread={420} seed={13} count={30} />
    </>
  );
});

/* ───────────────────────── Componente público ───────────────────────── */

const SCENES: Record<Scene, () => ReactNode> = {
  city: () => <CityScene variant="city" />,
  'city-dawn': () => <CityScene variant="city-dawn" />,
  'city-violet': () => <CityScene variant="city-violet" />,
  office: () => <OfficeScene />,
  interrogation: () => <InterrogationScene />,
  stage: () => <StageScene />,
};

interface BackdropProps {
  scene: Scene;
  /** fixed = cobre a janela inteira; absolute = cobre só o contêiner pai. */
  position?: 'fixed' | 'absolute';
  /** Intensidade do véu escuro sobre o cenário (0–1). */
  veil?: number;
  /** Escurecimento uniforme extra (0–1), para cenas que não podem competir com o conteúdo. */
  dim?: number;
  className?: string;
}

export function Backdrop({ scene, position = 'fixed', veil = 0.55, dim = 0, className }: BackdropProps) {
  return (
    <div aria-hidden className={cn(position, 'inset-0 -z-10 overflow-hidden', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        {SCENES[scene]()}
      </svg>
      {/* Véu: escurece o centro (onde fica o conteúdo) mais que as bordas */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 70% 65% at 50% 45%, rgb(10 14 29 / ${veil}), rgb(10 14 29 / ${veil * 0.45}) 70%, rgb(10 14 29 / ${Math.min(1, veil + 0.25)}) 100%)`,
        }}
      />
      {dim > 0 && <div className="absolute inset-0" style={{ background: `rgb(10 14 29 / ${dim})` }} />}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink-950/80 to-transparent" />
    </div>
  );
}

