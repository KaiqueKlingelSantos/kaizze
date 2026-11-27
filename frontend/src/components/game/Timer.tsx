import { useCountdown } from '@/hooks/useCountdown';
import { cn, formatClock } from '@/lib/cn';

/** Cronômetro com anel de progresso. Pausado quando `endsAt` é nulo. */
export function Timer({
  endsAt,
  remainingMs,
  totalMs,
  label = 'Tempo restante',
}: {
  endsAt: number | null;
  remainingMs: number;
  totalMs: number;
  label?: string;
}) {
  const ms = useCountdown(endsAt, remainingMs);
  const pct = totalMs ? Math.min(1, ms / totalMs) : 0;
  const warn = ms <= 60_000;
  const R = 38;
  const C = 2 * Math.PI * R;

  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 88 88" className="size-[76px] shrink-0 -rotate-90" aria-hidden>
        <circle cx="44" cy="44" r={R} fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth="3" />
        <circle
          cx="44"
          cy="44"
          r={R}
          fill="none"
          stroke={warn ? 'var(--color-warn)' : 'var(--color-signal)'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 250ms linear, stroke 400ms' }}
        />
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="44"
            y1="2"
            x2="44"
            y2="5"
            stroke="rgb(255 255 255 / 0.18)"
            strokeWidth="1"
            transform={`rotate(${i * 30} 44 44)`}
          />
        ))}
      </svg>
      <div>
        <div className="label-file">{endsAt ? label : 'Cronômetro pausado'}</div>
        <div
          className={cn(
            'mt-1 font-mono text-[34px] font-medium leading-none tabular-nums tracking-tight',
            warn ? 'text-warn' : 'text-fg',
          )}
          role="timer"
          aria-live="off"
        >
          {formatClock(ms)}
        </div>
      </div>
    </div>
  );
}

/** Barra fina de contagem regressiva (votação, revelação). */
export function CountdownBar({ endsAt, totalMs }: { endsAt: number | null; totalMs: number }) {
  const ms = useCountdown(endsAt);
  const pct = totalMs ? Math.min(1, ms / totalMs) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={cn('h-full rounded-full transition-[width] duration-300 ease-linear', ms < 10_000 ? 'bg-warn' : 'bg-signal')}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <span className={cn('font-mono text-[13px] tabular-nums', ms < 10_000 ? 'text-warn' : 'text-fg-muted')}>
        {formatClock(ms)}
      </span>
    </div>
  );
}
