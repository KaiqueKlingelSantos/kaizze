import { Check } from 'lucide-react';
import { achievementsFor, type AchievementStats } from '@kaizze/shared';
import { Panel, Tag } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

/** Conquistas do perfil com o progresso de cada uma. Os números vêm do servidor. */
export function AchievementsPanel({ stats }: { stats: AchievementStats & { winStreak: number } }) {
  const list = achievementsFor(stats);
  const done = list.filter((a) => a.done).length;
  return (
    <Panel className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="label-file">Conquistas</div>
        <span className="flex flex-wrap gap-x-4 text-[14px] text-fg-muted tabular-nums">
          <span>
            {done} de {list.length} conquistadas
          </span>
          {stats.winStreak > 1 && <span>{stats.winStreak} vitórias seguidas agora</span>}
        </span>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {list.map((a) => (
          <li key={a.id} className={cn('rounded-[8px] border p-4', a.done ? 'border-brand-light/40 bg-brand/10' : 'border-[var(--line)] bg-ink-950/60')}>
            <div className="font-semibold">{a.label}</div>
            <p className="mt-0.5 text-[13.5px] text-fg-muted">{a.description}</p>
            <div className="mt-3 flex items-center gap-3">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full bg-paper/[0.08]"
                role="progressbar"
                aria-label={`Progresso de ${a.label}`}
                aria-valuemin={0}
                aria-valuemax={a.goal}
                aria-valuenow={a.value}
              >
                <div className="h-full rounded-full bg-brand-light" style={{ width: `${(a.value / a.goal) * 100}%` }} />
              </div>
              {a.done ? (
                <Tag tone="ok" className="shrink-0">
                  <Check className="size-3.5" aria-hidden /> Conquistada
                </Tag>
              ) : (
                <span className="text-[13px] text-fg-subtle tabular-nums">
                  {a.value}/{a.goal}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-fg-subtle">Votos certos, última chance e sequências contam a partir de 30/12/2026.</p>
    </Panel>
  );
}
