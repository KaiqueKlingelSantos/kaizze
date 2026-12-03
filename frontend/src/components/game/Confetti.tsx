import { useMemo } from 'react';

/** Papéis do caso voando: papel, papel envelhecido e, de vez em quando, o amarelo da marca. */
const COLORS = ['#ECE4D3', '#D6CCB8', '#ECE4D3', '#D6CCB8', '#FFC547'];

/** Chuva de papéis em CSS puro (some sozinha; desativada no modo leve e com movimento reduzido). */
export function Confetti({ count = 44 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.4 + Math.random() * 1.8,
        size: 9 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        drift: (Math.random() - 0.5) * 160,
      })),
    [count],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="kz-confetti absolute -top-4"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.3,
            background: p.color,
            borderRadius: 1,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            ['--drift' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
