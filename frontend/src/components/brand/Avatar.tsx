import type { AvatarId } from '@kaizze/shared';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cada avatar: matiz de fundo discreta + glifo geométrico. */
const ART: Record<AvatarId, { name: string; hue: string; glyph: ReactNode }> = {
  cipher: {
    name: 'Cifra',
    hue: '#5b8cff',
    glyph: (
      <>
        <rect x="12" y="12" width="16" height="16" rx="1.5" transform="rotate(45 20 20)" fill="none" strokeWidth="2" />
        <rect x="17" y="17" width="6" height="6" transform="rotate(45 20 20)" />
      </>
    ),
  },
  lens: {
    name: 'Lente',
    hue: '#8fb3ff',
    glyph: (
      <>
        <circle cx="20" cy="20" r="9" fill="none" strokeWidth="2" />
        <circle cx="22.5" cy="17.5" r="3" />
      </>
    ),
  },
  tower: {
    name: 'Torre',
    hue: '#9682ff',
    glyph: (
      <>
        <rect x="12" y="18" width="3.5" height="10" rx="1" />
        <rect x="18.25" y="11" width="3.5" height="17" rx="1" />
        <rect x="24.5" y="15" width="3.5" height="13" rx="1" />
      </>
    ),
  },
  orbit: {
    name: 'Órbita',
    hue: '#62c3d6',
    glyph: (
      <>
        <ellipse cx="20" cy="20" rx="10" ry="5" fill="none" strokeWidth="1.8" transform="rotate(-25 20 20)" />
        <circle cx="20" cy="20" r="3.5" />
        <circle cx="28" cy="15.5" r="1.8" />
      </>
    ),
  },
  shard: {
    name: 'Fragmento',
    hue: '#e3b35e',
    glyph: (
      <>
        <path d="M20 10 28 26H12z" fill="none" strokeWidth="2" strokeLinejoin="round" />
        <path d="M20 17 24 26h-8z" />
      </>
    ),
  },
  gate: {
    name: 'Portal',
    hue: '#c58bd6',
    glyph: <path d="M13 29V19a7 7 0 0 1 14 0v10h-3.5V19a3.5 3.5 0 0 0-7 0v10z" />,
  },
  pulse: {
    name: 'Pulso',
    hue: '#52c08d',
    glyph: (
      <path
        d="M10 21h5l2.5-6 4 12 2.5-6h6"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  knot: {
    name: 'Nó',
    hue: '#ea8f7c',
    glyph: (
      <>
        <circle cx="16.5" cy="20" r="6" fill="none" strokeWidth="2" />
        <circle cx="23.5" cy="20" r="6" fill="none" strokeWidth="2" />
      </>
    ),
  },
  prism: {
    name: 'Prisma',
    hue: '#7aa2ff',
    glyph: (
      <>
        <path d="M20 11 29 27H11z" />
        <path d="M20 11v16" stroke="var(--av-bg)" strokeWidth="1.6" />
      </>
    ),
  },
  grid: {
    name: 'Grade',
    hue: '#a3acc2',
    glyph: (
      <>
        {[0, 1, 2].flatMap((r) =>
          [0, 1, 2].map((c) => (
            <circle key={`${r}${c}`} cx={13 + c * 7} cy={13 + r * 7} r={r === 1 && c === 1 ? 2.6 : 1.6} />
          )),
        )}
      </>
    ),
  },
  moon: {
    name: 'Lua',
    hue: '#d9cfa8',
    glyph: <path d="M24 11a9.5 9.5 0 1 0 5 17.5A8 8 0 0 1 24 11z" />,
  },
  arrow: {
    name: 'Seta',
    hue: '#ff8a9a',
    glyph: (
      <path d="M13 15l7 6 7-6M13 22l7 6 7-6" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
};

export const avatarName = (id: AvatarId) => ART[id].name;

interface AvatarProps {
  id: AvatarId;
  size?: number;
  className?: string;
  dimmed?: boolean;
}

export function Avatar({ id, size = 40, className, dimmed }: AvatarProps) {
  const art = ART[id] ?? ART.cipher;
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      className={cn('shrink-0 rounded-[10px] transition-opacity', dimmed && 'opacity-40 grayscale', className)}
      style={{ ['--av-bg' as string]: '#10131d' }}
      role="img"
      aria-label={`Avatar ${art.name}`}
    >
      <rect width="40" height="40" rx="10" fill="#10131d" />
      <rect width="40" height="40" rx="10" fill={art.hue} fillOpacity=".13" />
      <rect x=".5" y=".5" width="39" height="39" rx="9.5" fill="none" stroke={art.hue} strokeOpacity=".28" />
      <g fill={art.hue} stroke={art.hue}>
        {art.glyph}
      </g>
    </svg>
  );
}
