import { useCountdown } from '@/hooks/useCountdown';
import { cn, formatClock } from '@/lib/cn';

/** Estágio de urgência do cronômetro: normal → atenção (≤ 60 s) → crítico (≤ 30 s). */
export function timerStage(ms: number): 'ok' | 'warn' | 'danger' {
  return ms <= 30_000 ? 'danger' : ms <= 60_000 ? 'warn' : 'ok';
}

const STAGE_COLOR = { ok: 'var(--color-signal)', warn: 'var(--color-warn)', danger: 'var(--color-danger)' } as const;
const STAGE_TEXT = { ok: 'text-fg', warn: 'text-warn', danger: 'text-danger' } as const;

/** Cronômetro com anel que esvazia e muda de cor. Pausado quando `endsAt` é nulo. */
export function Timer({
  endsAt,
  remainingMs,
  totalMs,
  label = 'Tempo restante',
  compact = false,
}: {
  endsAt: number | null;
  remainingMs: number;
  totalMs: number;
  label?: string;
  /** Versão de uma linha, para a barra fixa do celular. */
  compact?: boolean;
}) {
  const ms = useCountdown(endsAt, remainingMs);
  const pct = totalMs ? Math.min(1, ms / totalMs) : 0;
  const stage = timerStage(ms);
  const urgent = stage === 'danger' && endsAt !== null && ms > 0;
  const R = 36;
  const C = 2 * Math.PI * R;

  const ring = (
    <svg viewBox="0 0 88 88" className={cn('shrink-0 -rotate-90', compact ? 'size-9' : 'size-[76px]')} aria-hidden>
      <circle cx="44" cy="44" r={R} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth={compact ? 10 : 7} />
      <circle
        cx="44"
        cy="44"
        r={R}
        fill="none"
        stroke={STAGE_COLOR[stage]}
        strokeWidth={compact ? 10 : 7}
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - pct)}
        style={{ transition: 'stroke-dashoffset 250ms linear, stroke 400ms' }}
      />
      {!compact &&
        Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1="44" y1="17" x2="44" y2="21" stroke="rgb(255 255 255 / 0.16)" strokeWidth="1.5" transform={`rotate(${i * 30} 44 44)`} />
        ))}
    </svg>
  );

  const clock = (
    <div
      className={cn(
        'font-mono font-medium leading-none tabular-nums tracking-tight transition-colors',
        compact ? 'text-[20px]' : 'mt-1 text-[34px]',
        STAGE_TEXT[stage],
        urgent && 'kz-urgent',
      )}
      role="timer"
      aria-live="off"
      aria-label={`${endsAt ? label : 'Cronômetro pausado'}: ${formatClock(ms)}`}
    >
      {formatClock(ms)}
    </div>
  );

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {ring}
        {clock}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-5">
      {ring}
      <div>
        <div className="label-file">{endsAt ? (stage === 'danger' ? 'Últimos segundos!' : label) : 'Cronômetro pausado'}</div>
        {clock}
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
