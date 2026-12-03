import { Brain, Eye, Laugh, Lock, PartyPopper, Zap, type LucideIcon } from 'lucide-react';
import type { Reaction } from '@kaizze/shared';
import { cn } from '@/lib/cn';

/**
 * O protocolo continua mandando os seis emojis de `REACTIONS`; aqui cada um
 * ganha um ícone no traço da marca e um nome para leitores de tela.
 */
export const REACTION_META: Record<Reaction, { label: string; icon: LucideIcon }> = {
  '🤔': { label: 'Pensando', icon: Brain },
  '😂': { label: 'Rindo', icon: Laugh },
  '😱': { label: 'Chocado', icon: Zap },
  '👀': { label: 'De olho', icon: Eye },
  '🤫': { label: 'Segredo', icon: Lock },
  '👏': { label: 'Aplausos', icon: PartyPopper },
};

/** Selo redondo na cor do jogador, com o ícone em tinta escura por cima. */
export function ReactionGlyph({
  reaction,
  size = 36,
  color = 'var(--color-paper)',
  className,
}: {
  reaction: Reaction;
  size?: number;
  color?: string;
  className?: string;
}) {
  const meta = REACTION_META[reaction];
  const Icon = meta.icon;
  return (
    <span
      role="img"
      aria-label={meta.label}
      className={cn('grid place-items-center rounded-full text-ink-text shadow-[0_3px_0_rgb(6_10_28/0.55)]', className)}
      style={{ width: size, height: size, background: color }}
    >
      <Icon aria-hidden size={Math.round(size * 0.55)} strokeWidth={2.4} />
    </span>
  );
}
