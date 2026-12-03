import type { ReactNode } from 'react';
import type { PublicPlayer } from '@kaizze/shared';
import { Crown } from 'lucide-react';
import { Avatar } from '@/components/brand/Avatar';
import { StatusDot, Tag } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { usePlayerColor } from '@/hooks/usePlayerColor';

interface Props {
  player: PublicPlayer;
  isMe: boolean;
  trailing?: ReactNode;
  meta?: ReactNode;
  highlight?: 'signal' | 'violet' | null;
  compact?: boolean;
}

export function PlayerRow({ player, isMe, trailing, meta, highlight, compact }: Props) {
  const color = usePlayerColor(player.id);
  return (
    <div
      className={cn(
        'relative flex items-center gap-3 rounded-[6px] border px-3 transition-colors',
        compact ? 'py-2' : 'py-2.5',
        highlight === 'signal' && 'border-paper/30 bg-paper/[0.06]',
        highlight === 'violet' && 'border-violet/30 bg-violet/[0.06]',
        !highlight && 'border-transparent',
      )}
    >
      {highlight && (
        <span
          className={cn(
            'absolute -left-px top-2 bottom-2 w-[2px] rounded-full',
            highlight === 'signal' ? 'bg-paper' : 'bg-violet',
          )}
        />
      )}
      <Avatar id={player.avatar} size={compact ? 40 : 46} dimmed={!player.connected} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {color && <span aria-hidden className="size-2.5 shrink-0 rounded-[2px]" style={{ background: color }} />}
          <span className={cn('truncate text-[14.5px] font-semibold', !player.connected && 'text-fg-subtle')}>
            {player.nickname}
          </span>
          {isMe && <Tag>Você</Tag>}
          {player.isHost && (
            <span className="text-warn/90" title="Anfitrião" aria-label="Anfitrião">
              <Crown className="size-3.5" />
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-fg-subtle">
          <StatusDot online={player.connected} className="scale-75" />
          {meta ?? (player.connected ? 'Online' : 'Reconectando…')}
        </div>
      </div>
      {trailing}
    </div>
  );
}
