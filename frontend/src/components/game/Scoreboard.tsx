import { AnimatePresence, motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import type { PublicPlayer } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { titleLabel } from '@/lib/cosmetics';
import { cn } from '@/lib/cn';

interface Props {
  players: PublicPlayer[];
  scores: Record<string, number>;
  /** Pontos ganhos na última partida, para mostrar "+2". */
  deltas?: Record<string, number>;
  myId: string;
  className?: string;
  action?: React.ReactNode;
}

/** Placar acumulado da sala, ordenado por pontos. */
export function Scoreboard({ players, scores, deltas, myId, className, action }: Props) {
  const rows = [...players]
    .map((p) => ({ p, pts: scores[p.id] ?? 0 }))
    .sort((a, b) => b.pts - a.pts || a.p.joinedAt - b.p.joinedAt);
  const top = rows[0]?.pts ?? 0;
  const anyPoints = rows.some((r) => r.pts > 0);

  return (
    <div className={cn('surface p-4 sm:p-5', className)}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-warn/15 text-warn">
            <Trophy className="size-4" />
          </span>
          <h3 className="text-[17px]">Placar da sala</h3>
        </div>
        {action}
      </div>
      {!anyPoints && <p className="mb-2 text-[13px] text-fg-subtle">Ninguém pontuou ainda. Os pontos acumulam a cada partida.</p>}
      <ol className="space-y-1.5">
        <AnimatePresence initial={false}>
          {rows.map(({ p, pts }, i) => {
            const delta = deltas?.[p.id] ?? 0;
            const leader = anyPoints && pts === top && pts > 0;
            return (
              <motion.li
                key={p.id}
                layout
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-2.5 py-1.5',
                  leader ? 'bg-warn/10 ring-1 ring-warn/30' : 'bg-ink-950/40',
                )}
              >
                <span className={cn('w-5 text-center font-display text-sm font-bold', leader ? 'text-warn' : 'text-fg-subtle')}>
                  {i + 1}
                </span>
                <Avatar id={p.avatar} size={32} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                  {p.nickname}
                  {p.id === myId && <span className="ml-1.5 text-[11.5px] font-normal text-fg-subtle">(você)</span>}
                  {titleLabel(p.cosmetics?.title) && (
                    <span className="ml-2 text-[10.5px] font-bold uppercase tracking-[0.08em] text-warn/90">{titleLabel(p.cosmetics?.title)}</span>
                  )}
                </span>
                {delta > 0 && (
                  <motion.span
                    initial={{ opacity: 0, y: 8, scale: 0.6 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 2.1 + i * 0.08, type: 'spring', stiffness: 500, damping: 20 }}
                    className="rounded-full bg-ok/15 px-2 py-0.5 font-display text-[12.5px] font-bold text-ok"
                  >
                    +{delta}
                  </motion.span>
                )}
                <span className="w-8 text-right font-display text-lg font-extrabold tabular-nums">{pts}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </div>
  );
}
