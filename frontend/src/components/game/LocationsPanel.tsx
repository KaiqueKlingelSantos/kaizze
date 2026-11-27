import { useMemo, useState } from 'react';
import { Crosshair, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';

interface Props {
  pool: { id: string; name: string }[];
  isSpy: boolean;
  canGuess: boolean;
  className?: string;
}

/**
 * Lista pública de locais possíveis. Investigadores usam como referência;
 * o espião pode marcar suspeitas e arriscar o palpite final.
 */
export function LocationsPanel({ pool, isSpy, canGuess, className }: Props) {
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
        <div className="label-file">Locais possíveis</div>
        <span className="font-mono text-[11px] tabular-nums text-fg-subtle">
          {pool.length - struck.size}/{pool.length}
        </span>
      </div>
      <label className="relative mt-3 block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar locais"
          aria-label="Filtrar locais"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-ink-950/60 pl-8 pr-2 text-[13px] outline-none placeholder:text-fg-subtle focus:border-signal/60"
        />
      </label>
      <p className="mt-2 px-1 text-[11.5px] text-fg-subtle">Toque para riscar o que você já descartou. Só você vê.</p>

      <ul className="scrollbar-thin mt-2 min-h-0 flex-1 overflow-y-auto pr-1">
        {filtered.map((l) => {
          const off = struck.has(l.id);
          return (
            <li key={l.id} className="group flex items-center gap-1">
              <button
                onClick={() => toggle(l.id)}
                className={cn(
                  'min-w-0 flex-1 truncate rounded-md px-2 py-[7px] text-left text-[13px] transition-colors hover:bg-white/[0.04]',
                  off ? 'text-fg-subtle line-through decoration-white/30' : 'text-fg-muted',
                )}
              >
                {l.name}
              </button>
              {isSpy && canGuess && (
                <button
                  onClick={() => setGuessing(l)}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-fg-subtle opacity-0 transition hover:bg-violet/15 hover:text-violet focus:opacity-100 group-hover:opacity-100 max-lg:opacity-60"
                  aria-label={`Arriscar ${l.name}`}
                  title="Arriscar este local"
                >
                  <Crosshair className="size-3.5" />
                </button>
              )}
            </li>
          );
        })}
        {filtered.length === 0 && <li className="px-2 py-4 text-[13px] text-fg-subtle">Nenhum local encontrado.</li>}
      </ul>

      <Dialog
        open={!!guessing}
        onClose={() => setGuessing(null)}
        title="Arriscar o local?"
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
              className="!bg-violet hover:!bg-[#a796ff]"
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
