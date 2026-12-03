import { REACTIONS, type Reaction } from '@kaizze/shared';
import { request } from '@/lib/socket';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';
import { REACTION_META } from './ReactionGlyph';

/** Reações rápidas: aparecem sobre o seu personagem para todos da sala. */
export function ReactionBar({ className }: { className?: string }) {
  const send = (emoji: Reaction) => {
    sfx.select();
    request('game:react', { emoji }).catch(() => undefined);
  };
  return (
    <div
      role="group"
      className={cn('flex items-center gap-0.5 rounded-[8px] bg-ink-950/80 p-1 ring-1 ring-paper/15', className)}
      aria-label="Reações"
    >
      {REACTIONS.map((e) => {
        const { label, icon: Icon } = REACTION_META[e];
        return (
          <button
            key={e}
            type="button"
            onClick={() => send(e)}
            title={label}
            aria-label={`Reagir: ${label}`}
            className="grid size-11 place-items-center rounded-[6px] text-fg-muted transition-[color,background-color,transform] duration-150 ease-out hover:bg-paper/10 hover:text-fg active:scale-[0.94]"
          >
            <Icon aria-hidden size={20} strokeWidth={2.2} />
          </button>
        );
      })}
    </div>
  );
}
