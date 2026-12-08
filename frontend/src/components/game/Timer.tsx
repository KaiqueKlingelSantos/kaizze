import { useCountdown } from '@/hooks/useCountdown';
import { cn, formatClock } from '@/lib/cn';

/** Estágio de urgência do cronômetro: normal → atenção (≤ 60 s) → crítico (≤ 30 s). */
export function timerStage(ms: number): 'ok' | 'warn' | 'danger' {
  return ms <= 30_000 ? 'danger' : ms <= 60_000 ? 'warn' : 'ok';
}

const STAGE_COLOR = { ok: 'var(--color-paper)', warn: 'var(--color-warn)', danger: 'var(--color-danger)' } as const;
const STAGE_TEXT = { ok: 'text-fg', warn: 'text-warn', danger: 'text-danger' } as const;

/**
 * Cronômetro como linha fina que esvazia: papel no normal, âmbar no último
 * minuto e lacre nos últimos 30 s. Pausado quando `endsAt` é nulo.
 */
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

  const line = (
    <div aria-hidden className={cn('h-[3px] overflow-hidden rounded-full bg-paper/12', compact ? 'w-14' : 'mt-3 w-full')}>
      <div
        className="h-full rounded-full"
        style={{ width: `${pct * 100}%`, background: STAGE_COLOR[stage], transition: 'width 1000ms linear, background-color 400ms' }}
      />
    </div>
  );

  const clock = (
    <div
      className={cn('font-code leading-none transition-colors', compact ? 'text-[19px]' : 'text-[34px]', STAGE_TEXT[stage], urgent && 'kz-urgent')}
      role="timer"
      aria-live="off"
      aria-label={`${endsAt ? label : 'Cronômetro pausado'}: ${formatClock(ms)}`}
    >
      {formatClock(ms)}
    </div>
  );

  if (compact) {
    return (
      <div className="flex items-center gap-2.5">
        {clock}
        {line}
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div className="label-file pb-1">{endsAt ? (stage === 'danger' ? 'Últimos segundos' : label) : 'Cronômetro pausado'}</div>
        {clock}
      </div>
      {line}
    </div>
  );
}

/** Barra fina de contagem regressiva (votação, revelação). */
export function CountdownBar({ endsAt, totalMs }: { endsAt: number | null; totalMs: number }) {
  const ms = useCountdown(endsAt);
  const pct = totalMs ? Math.min(1, ms / totalMs) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/12">
        <div
          className={cn('h-full rounded-full transition-[width] duration-300 ease-linear', ms < 10_000 ? 'bg-danger' : 'bg-brand-light')}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <span className={cn('font-code text-[13px]', ms < 10_000 ? 'text-danger' : 'text-fg-muted')}>
        {formatClock(ms)}
      </span>
    </div>
  );
}
