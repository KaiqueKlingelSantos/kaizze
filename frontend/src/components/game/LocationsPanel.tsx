import { useMemo, useState } from 'react';
import { Crosshair, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { LocationBadge } from '@/components/game/LocationArt';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';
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
        <span className="font-code text-[12.5px] text-fg-subtle">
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
          className="h-10 w-full rounded-[8px] border border-[var(--line)] bg-ink-950/60 pl-8 pr-2 text-[14px] outline-none placeholder:text-fg-subtle focus:border-paper/60"
        />
      </label>
      <p className="mt-2 px-1 text-[13px] text-fg-subtle">Toque para riscar o que você já descartou. Só você vê.</p>

      <ul className="scrollbar-thin mt-2 grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-x-3 overflow-y-auto px-1 pb-2">
        {filtered.map((l) => {
          const off = struck.has(l.id);
          return (
            <li key={l.id} className="group relative flex items-stretch border-b border-[var(--line)]">
              <button
                type="button"
                onClick={() => toggle(l.id)}
                aria-pressed={off}
                aria-label={off ? `${l.name} (descartado)` : l.name}
                className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[6px] px-1.5 py-1.5 text-left transition-colors duration-150 hover:bg-paper/[0.05]"
              >
                <span data-location-icon aria-hidden="true" className="shrink-0">
                  <LocationBadge id={l.id} size={30} muted={off} />
                </span>
                <span
                  className={cn(
                    'line-clamp-2 text-[14px] leading-[1.2] decoration-danger decoration-2 transition-colors',
                    off ? 'text-fg-subtle line-through' : 'text-fg',
                  )}
                >
                  {l.name}
                </span>
              </button>
              {isSpy && canGuess && (
                <button
                  type="button"
                  onClick={() => setGuessing(l)}
                  className="grid w-9 shrink-0 place-items-center rounded-[4px] text-spy opacity-0 transition-opacity hover:bg-spy/10 focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                  aria-label={`Arriscar ${l.name}`}
                  title="Arriscar este local"
                >
                  <Crosshair className="size-4" />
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
