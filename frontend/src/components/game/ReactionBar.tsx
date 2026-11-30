import { REACTIONS, type Reaction } from '@kaizze/shared';
import { request } from '@/lib/socket';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';

/** Reações rápidas: aparecem sobre o seu personagem para todos da sala. */
export function ReactionBar({ className }: { className?: string }) {
  const send = (emoji: Reaction) => {
    sfx.select();
    request('game:react', { emoji }).catch(() => undefined);
  };
  return (
    <div className={cn('flex items-center gap-1 rounded-2xl bg-ink-950/70 p-1 ring-1 ring-white/10', className)} aria-label="Reações">
      {REACTIONS.map((e) => (
        <button
          key={e}
          type="button"
          onClick={() => send(e)}
          className="grid size-9 place-items-center rounded-xl text-xl transition-transform hover:-translate-y-0.5 hover:scale-110 hover:bg-white/10 active:scale-95"
          aria-label={`Reagir com ${e}`}
        >
          {e}
        </button>
      ))}
    </div>
  );
}
