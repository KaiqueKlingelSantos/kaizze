import type { AvatarId } from '@kaizze/shared';
import { CHARACTERS } from './characters';

type CharacterKey = AvatarId | 'agente';

/** Personagem posicionado dentro de uma cena SVG maior. */
function Figure({ id, x, y, size, opacity = 1 }: { id: CharacterKey; x: number; y: number; size: number; opacity?: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 64 64" opacity={opacity} overflow="visible">
      {CHARACTERS[id].art}
    </svg>
  );
}

const LINEUP: { id: CharacterKey; plate: string }[] = [
  { id: 'et-verde', plate: '1' },
  { id: 'cavaleira', plate: '2' },
  { id: 'agente', plate: '?' },
  { id: 'neve-cartola', plate: '4' },
  { id: 'raposa', plate: '5' },
];

/**
 * Cena principal: fila de reconhecimento de suspeitos.
 * Quatro personagens comuns e, sob o holofote, o agente sem rosto.
 */
export function SuspectLineup({ className }: { className?: string }) {
  const W = 560;
  const floor = 318;
  const slots = [72, 176, 280, 384, 488];
  return (
    <svg viewBox={`0 0 ${W} 420`} className={className} role="img" aria-label="Fila de suspeitos com um agente misterioso no centro">
      <defs>
        <linearGradient id="spot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity=".55" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="pool" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity=".35" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
        <clipPath id="wall">
          <rect width={W} height="420" rx="28" />
        </clipPath>
      </defs>

      <g clipPath="url(#wall)">
        <rect width={W} height="420" fill="#141B33" />

        {/* Régua de altura */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const y = 70 + i * 42;
          return (
            <g key={i}>
              <line x1="0" x2={W} y1={y} y2={y} stroke="#fff" strokeOpacity={i % 2 ? 0.05 : 0.09} strokeWidth="2" />
              {i < 3 && (
                <text x="18" y={y - 8} fill="#6C7699" fontSize="12" fontFamily="var(--font-display)" fontWeight="600">
                  {(2 - i * 0.2).toFixed(1).replace('.', ',')} m
                </text>
              )}
            </g>
          );
        })}

        {/* Holofote */}
        <path d="M250 0H310L370 330H190Z" fill="url(#spot)" />
        <ellipse cx="280" cy="330" rx="110" ry="22" fill="url(#pool)" />

        {/* Chão */}
        <rect y={floor} width={W} height={420 - floor} fill="#0E1326" />
        <rect y={floor} width={W} height="3" fill="#222C4F" />

        {/* Suspeitos */}
        {LINEUP.map((s, i) => {
          const center = i === 2;
          const size = center ? 150 : 118;
          return <Figure key={s.id} id={s.id} x={slots[i]! - size / 2} y={floor - size} size={size} opacity={center ? 1 : 0.92} />;
        })}

        {/* Placas */}
        {LINEUP.map((s, i) => {
          const center = i === 2;
          return (
            <g key={`p-${s.id}`} transform={`translate(${slots[i]! - 26} ${floor + 18})`}>
              <rect width="52" height="34" rx="9" fill={center ? '#9B7BFF' : '#E9E5DA'} />
              <rect y="28" width="52" height="6" rx="3" fill={center ? '#6F4FE0' : '#B9B3A3'} />
              <text
                x="26"
                y="23"
                textAnchor="middle"
                fontSize="19"
                fontWeight="800"
                fontFamily="var(--font-display)"
                fill={center ? '#fff' : '#1A1B2E'}
              >
                {s.plate}
              </text>
            </g>
          );
        })}

        {/* Balão de dúvida */}
        <g transform="translate(330 96)">
          <rect width="58" height="46" rx="16" fill="#FFC547" />
          <path d="M12 44L6 58L24 46Z" fill="#FFC547" />
          <text x="29" y="34" textAnchor="middle" fontSize="30" fontWeight="800" fontFamily="var(--font-display)" fill="#1A1B2E">
            ?
          </text>
        </g>

        {/* Estrelas de cena */}
        <g fill="#fff" opacity=".5">
          <circle cx="480" cy="34" r="1.6" />
          <circle cx="120" cy="22" r="1.2" />
          <circle cx="430" cy="58" r="1" />
        </g>
      </g>
    </svg>
  );
}

/** Lupa ilustrada (cartão de investigador). */
export function MagnifierArt({ size = 96 }: { size?: number }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden>
      <rect x="58" y="60" width="14" height="34" rx="7" transform="rotate(-45 65 77)" fill="#8B5A3C" />
      <rect x="60" y="62" width="10" height="10" rx="2" transform="rotate(-45 65 67)" fill="#5C3A26" />
      <circle cx="40" cy="40" r="28" fill="#D7E4FF" fillOpacity=".18" stroke="#BCC5D7" strokeWidth="8" />
      <path d="M24 32A18 18 0 0 1 36 20" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".8" />
    </svg>
  );
}
