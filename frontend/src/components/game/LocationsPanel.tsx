import { useMemo, useState } from 'react';
import { Crosshair, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';
import { LocationBadge } from '@/components/game/LocationArt';
import { secretTerms } from '@/lib/secret';
import type { GameMode } from '@kaizze/shared';

interface Props {
  pool: { id: string; name: string }[];
  isSpy: boolean;
  canGuess: boolean;
  /** Modo da sala: no "Campeão secreto" a lista é de campeões. */
  mode?: GameMode;
  className?: string;
}

/**
 * Lista pública de locais possíveis. Investigadores usam como referência;
 * o espião pode marcar suspeitas e arriscar o palpite final.
 */
export function LocationsPanel({ pool, isSpy, canGuess, mode, className }: Props) {
  const terms = secretTerms(mode);
  const [query, setQuery] = useState('');
  const [struck, setStruck] = useState<Set<string>>(new Set());
  const [guessing, setGuessing] = useState<{ id: string; name: string } | null>(null);
  const guess = useAction((locationId: string) => request('game:guess', { locationId }));

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pt-BR');
    return q ? pool.filter((l) => l.name.toLocaleLowerCase('pt-BR').includes(q)) : pool;
  }, [pool, query]);

  const toggle = (id: string) =>
    setStruck((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="flex items-center justify-between px-1">
        <div className="label-file">{terms.listTitle}</div>
        <span className="font-mono text-[11px] tabular-nums text-fg-subtle">
          {pool.length - struck.size}/{pool.length}
        </span>
      </div>
      <label className="relative mt-3 block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={terms.filter}
          aria-label={terms.filter}
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-ink-950/60 pl-8 pr-2 text-[13px] outline-none placeholder:text-fg-subtle focus:border-signal/60"
        />
      </label>
      <p className="mt-2 px-1 text-[11.5px] text-fg-subtle">Toque para carimbar o que você já descartou. Só você vê.</p>

      <ul className="scrollbar-thin mt-2 grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto p-1 pb-2">
        {filtered.map((l) => {
          const off = struck.has(l.id);
          return (
            <li key={l.id} className="group relative">
              <button
                type="button"
                onClick={() => toggle(l.id)}
                aria-pressed={off}
                aria-label={off ? `${l.name} (descartado)` : l.name}
                className={cn(
                  'flex h-full w-full items-center gap-2.5 rounded-xl p-2 pr-2.5 text-left ring-1 transition-[background-color,box-shadow,transform] duration-150',
                  off
                    ? 'bg-ink-900/50 ring-white/[0.04]'
                    : 'bg-ink-800/80 ring-white/[0.07] hover:-translate-y-px hover:bg-ink-700/80 hover:ring-white/15',
                )}
              >
                <LocationBadge id={l.id} size={36} muted={off} />
                <span className={cn('line-clamp-2 min-w-0 flex-1 text-[12.5px] font-medium leading-[1.2]', off ? 'text-fg-subtle' : 'text-fg')}>
                  {l.name}
                </span>
              </button>
              {off && (
                <span
                  aria-hidden
                  className="kz-stamp pointer-events-none absolute right-1.5 top-1/2 -mt-[11px] rounded-[5px] border-2 border-danger/85 bg-ink-950/75 px-1.5 py-[1px] font-display text-[9.5px] font-extrabold tracking-[0.14em] text-danger"
                >
                  DESCARTADO
                </span>
              )}
              {isSpy && canGuess && (
                <button
                  type="button"
                  onClick={() => setGuessing(l)}
                  className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-violet text-white opacity-0 shadow-[0_2px_0_var(--color-violet-deep)] ring-2 ring-ink-950 transition hover:scale-110 focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-90"
                  aria-label={`Arriscar ${l.name}`}
                  title="Arriscar este local"
                >
                  <Crosshair className="size-3.5" />
                </button>
              )}
            </li>
          );
        })}
        {filtered.length === 0 && <li className="col-span-2 px-2 py-4 text-[13px] text-fg-subtle">Nenhum local encontrado.</li>}
      </ul>

      <Dialog
        open={!!guessing}
        onClose={() => setGuessing(null)}
        title={terms.guessTitle}
        description={
          <>
            Seu palpite: <span className="font-medium text-fg">{guessing?.name}</span>. Se acertar, o espião vence na hora. Se
            errar, os investigadores vencem. Não dá para desfazer.
          </>
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setGuessing(null)}>
              Cancelar
            </Button>
            <Button
              variant="signal"
              className="!bg-violet-fill hover:!bg-[#7043ff]"
              loading={guess.pending}
              onClick={async () => {
                if (guessing && (await guess.run(guessing.id))) setGuessing(null);
              }}
            >
              Confirmar palpite
            </Button>
          </>
        }
      />
    </div>
  );
}
