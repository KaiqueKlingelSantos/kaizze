import { Check } from 'lucide-react';
import type { MissionView } from '@kaizze/shared';
import { Panel, Tag } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

/** Quanto falta para a missão trocar, em texto curto. */
export function timeLeft(endsAt: string, now = Date.now()): string {
  const min = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? '1 dia' : `${d} dias`;
}

function MissionCard({ m, now }: { m: MissionView; now: number }) {
  return (
    <li className={cn('rounded-[8px] border p-4', m.done ? 'border-brand-light/40 bg-brand/10' : 'border-[var(--line)] bg-ink-950/60')}>
      <div className="font-semibold">{m.label}</div>
      <p className="mt-0.5 text-[13.5px] text-fg-muted">
        +{m.reward} de experiência. Troca em {timeLeft(m.endsAt, now)}.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-paper/[0.08]"
          role="progressbar"
          aria-label={`Progresso de: ${m.label}`}
          aria-valuemin={0}
          aria-valuemax={m.target}
          aria-valuenow={m.progress}
        >
          <div className="h-full rounded-full bg-brand-light" style={{ width: `${(m.progress / m.target) * 100}%` }} />
        </div>
        {m.done ? (
          <Tag tone="ok" className="shrink-0">
            <Check className="size-3.5" aria-hidden /> Completa
          </Tag>
        ) : (
          <span className="text-[13px] text-fg-subtle tabular-nums">
            {m.progress}/{m.target}
          </span>
        )}
      </div>
    </li>
  );
}

/** Missões do dia e da semana. O progresso vem do servidor, que soma ao fim de cada partida. */
export function MissionsPanel({ missions, now = Date.now() }: { missions: MissionView[]; now?: number }) {
  if (!missions.length) return null;
  const daily = missions.filter((m) => m.kind === 'daily');
  const weekly = missions.filter((m) => m.kind === 'weekly');
  return (
    <Panel className="p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="label-file">Missões do dia</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {daily.map((m) => (
              <MissionCard key={m.id} m={m} now={now} />
            ))}
          </ul>
        </section>
        <section>
          <h2 className="label-file">Missão da semana</h2>
          <ul className="mt-3 grid gap-3">
            {weekly.map((m) => (
              <MissionCard key={m.id} m={m} now={now} />
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-4 text-[13px] text-fg-subtle">Todo mundo tem as mesmas missões no mesmo dia. Contam as partidas que entram no perfil.</p>
    </Panel>
  );
}
