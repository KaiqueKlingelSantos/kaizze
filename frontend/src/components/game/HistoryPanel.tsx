import { Fragment, useEffect, useMemo, useRef } from 'react';
import { ArrowRight, TimerOff } from 'lucide-react';
import type { ExchangeEntry, PublicPlayer } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { cn } from '@/lib/cn';
import { usePlayerColors } from '@/hooks/usePlayerColor';

interface Props {
  history: ExchangeEntry[];
  byId: Map<string, PublicPlayer>;
  participantIds: string[];
  myId: string;
  /** Destaca os espiões — só depois do fim da partida. */
  spyIds?: string[];
  /** Resumo por jogador: perguntas feitas e recebidas. */
  summary?: boolean;
  /** Acompanha a troca mais recente (rola até o fim quando chega uma nova). */
  follow?: boolean;
  className?: string;
}

/** Quem perguntou para quem, rodada a rodada. */
export function HistoryPanel({ history, byId, participantIds, myId, spyIds = [], summary = true, follow = false, className }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const colors = usePlayerColors();

  useEffect(() => {
    if (!follow) return;
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [follow, history.length]);

  const counts = useMemo(
    () =>
      participantIds.map((id) => ({
        id,
        asked: history.filter((h) => h.askerId === id).length,
        answered: history.filter((h) => h.targetId === id).length,
      })),
    [history, participantIds],
  );
  // Só faz sentido apontar "nunca foi perguntado" depois de uma volta completa.
  const fullLap = history.length >= participantIds.length;

  const who = (id: string) => {
    const p = byId.get(id);
    const spy = spyIds.includes(id);
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        {p ? <Avatar id={p.avatar} size={22} /> : <span className="size-[22px] shrink-0 rounded-md bg-ink-700" />}
        <span className={cn('truncate font-bold', spy && 'text-violet')} style={spy ? undefined : { color: colors[id] ?? 'var(--color-fg)' }}>
          {id === myId ? 'Você' : (p?.nickname ?? 'Jogador que saiu')}
        </span>
        {spy && <span className="shrink-0 rounded-full bg-violet/15 px-1.5 text-[12.5px] font-bold text-violet">espião</span>}
      </span>
    );
  };

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      {summary && history.length > 0 && (
        <ul className="scrollbar-thin -mx-1 mb-3 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)]" aria-label="Perguntas por jogador">
          {counts.map((c) => {
            const p = byId.get(c.id);
            return (
              <li key={c.id} className="flex shrink-0 items-center gap-2 rounded-full bg-ink-950/60 py-1 pl-1 pr-3 ring-1 ring-paper/10">
                {p && <Avatar id={p.avatar} size={22} />}
                <span className={cn('max-w-[88px] truncate text-[12.5px] font-semibold', spyIds.includes(c.id) && 'text-violet')}>
                  {c.id === myId ? 'Você' : (p?.nickname ?? '—')}
                </span>
                <span className="text-[12.5px] tabular-nums text-fg-subtle" title="Perguntas feitas e recebidas">
                  fez {c.asked}, recebeu{' '}
                  <b className={cn('font-semibold', fullLap && c.answered === 0 ? 'text-warn' : 'text-fg-muted')}>{c.answered}</b>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {history.length === 0 ? (
        <p className="m-auto max-w-[260px] py-6 text-center text-[13px] leading-relaxed text-fg-subtle">
          Nenhuma pergunta concluída ainda. Cada troca aparece aqui, rodada a rodada.
        </p>
      ) : (
        <ol ref={listRef} className="scrollbar-thin min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {history.map((e, i) => (
            <Fragment key={`${e.at}-${e.askerId}-${i}`}>
              {(i === 0 || history[i - 1]!.round !== e.round) && (
                <li className="label-file flex items-center gap-2 px-1 pb-0.5 pt-2 first:pt-0" aria-hidden>
                  Rodada {e.round}
                  <span className="h-px flex-1 bg-[var(--line)]" />
                </li>
              )}
              <li className="rounded-[6px] bg-ink-950/50 px-3 py-2 ring-1 ring-paper/[0.07]">
                <div className="flex items-center gap-2 text-[13px]">
                  {who(e.askerId)}
                  <ArrowRight className="size-3.5 shrink-0 text-fg-subtle" aria-label="perguntou para" />
                  {who(e.targetId)}
                  {e.outcome === 'timeout' && (
                    <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-warn/12 px-2 py-0.5 text-[12.5px] font-semibold text-warn">
                      <TimerOff className="size-3" /> tempo
                    </span>
                  )}
                </div>
                {e.question && (
                  <div className="mt-1.5 space-y-0.5 border-l-2 border-paper/30 pl-2.5 text-[13px] leading-snug">
                    <p className="text-fg">“{e.question}”</p>
                    <p className="text-fg-muted">{e.answer ? `↳ ${e.answer}` : <span className="italic text-fg-subtle">↳ sem resposta</span>}</p>
                  </div>
                )}
              </li>
            </Fragment>
          ))}
        </ol>
      )}
    </div>
  );
}
