import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AvatarId, Cosmetics } from '@kaizze/shared';
import { FRAME_STYLE, STICKER_STYLE } from '@/lib/cosmetics';
import { Avatar } from '@/components/brand/Avatar';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/game';
import { usePlayerColor } from '@/hooks/usePlayerColor';
import { ReactionGlyph } from './ReactionGlyph';

/** Atraso estável por jogador, para que ninguém "respire" em sincronia. */
const delayFor = (seed: string) => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `${(Math.abs(h) % 1600) / 1000}s`;
};

interface CharacterProps {
  playerId?: string;
  avatar: AvatarId | 'agente';
  size?: number;
  /** Destaque de estado: perguntando (luz de papel), respondendo (anel fraco), escolhido (lacre). */
  mood?: 'idle' | 'asking' | 'answering' | 'selected' | 'away';
  bubble?: ReactNode;
  label?: ReactNode;
  sublabel?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  bare?: boolean;
  /** Nome acessível quando o personagem é clicável (ex.: "Acusar Ana"). */
  ariaLabel?: string;
  /** Moldura e adesivo desbloqueados pelo jogador. */
  cosmetics?: Cosmetics;
  /** Largura máxima da placa de nome, em px (padrão 132). */
  labelMax?: number;
}

/**
 * Personagem vivo: balança de leve quando parado, pula ao reagir e
 * ganha anel colorido conforme o que está fazendo na partida.
 */
export function Character({
  playerId,
  avatar,
  size = 72,
  mood = 'idle',
  bubble,
  label,
  sublabel,
  onClick,
  disabled,
  className,
  bare,
  ariaLabel,
  cosmetics,
  labelMax,
}: CharacterProps) {
  const frame = cosmetics && cosmetics.frame !== 'nenhuma' ? FRAME_STYLE[cosmetics.frame] : null;
  const sticker = cosmetics && cosmetics.sticker !== 'nenhum' ? STICKER_STYLE[cosmetics.sticker] : null;
  const radius = Math.round(size * 0.16);
  const pad = Math.max(2, Math.round(size / 26));
  const reaction = useGame((s) => (playerId ? s.reactions[playerId] : undefined));
  const playerColor = usePlayerColor(playerId);
  const ring = {
    idle: 'ring-transparent',
    asking: 'ring-brand-light shadow-[0_0_0_7px_rgb(163_150_255/0.22)]',
    answering: 'ring-paper/55',
    selected: 'ring-danger shadow-[0_0_0_7px_rgb(255_122_125/0.22)]',
    away: 'ring-transparent',
  }[mood];
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      aria-label={onClick ? ariaLabel : undefined}
      className={cn(
        'group/char relative flex flex-col items-center',
        onClick && !disabled && 'cursor-pointer',
        onClick && disabled && 'cursor-not-allowed',
        className,
      )}
    >
      <div className="relative">
        {/* Balão (pergunta, resposta, voto) */}
        <AnimatePresence>
          {bubble && (
            <motion.div
              key="bubble"
              initial={{ opacity: 0, y: 6, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              className="absolute -right-3 -top-3 z-10"
            >
              {bubble}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reação: selo na cor do jogador */}
        <AnimatePresence>
          {reaction && (
            <motion.div
              key={reaction.key}
              initial={{ opacity: 0, y: 14, scale: 0.4, rotate: -8 }}
              animate={{ opacity: [0, 1, 1, 1], y: [14, -10, -18, -26], scale: [0.4, 1.15, 1, 1], rotate: [-8, 6, -3, 0] }}
              exit={{ opacity: 0, y: -46, scale: 0.85 }}
              transition={{ duration: 1.1, times: [0, 0.25, 0.6, 1], ease: 'easeOut' }}
              className="absolute -top-10 left-1/2 z-20 -translate-x-1/2"
            >
              <ReactionGlyph reaction={reaction.emoji} size={38} color={playerColor} />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          key={reaction?.key ?? 'still'}
          animate={reaction ? { y: [0, -14, 0, -6, 0] } : undefined}
          transition={{ duration: 0.6 }}
        >
          <div
            className={cn('kz-idle relative ring-4 transition-[box-shadow] duration-300', ring)}
            style={{ animationDelay: delayFor(playerId ?? String(avatar)), borderRadius: frame ? radius + pad + 1 : radius }}
          >
            {frame ? (
              <div style={{ padding: pad, borderRadius: radius + pad, background: frame.background, boxShadow: frame.glow }}>
                <Avatar
                  id={avatar}
                  size={size}
                  bare={bare}
                  dimmed={mood === 'away'}
                  className={cn(onClick && !disabled && 'transition-transform duration-150 group-hover/char:-translate-y-1 group-hover/char:scale-[1.04]')}
                />
              </div>
            ) : (
              <Avatar
                id={avatar}
                size={size}
                bare={bare}
                dimmed={mood === 'away'}
                className={cn(onClick && !disabled && 'transition-transform duration-150 group-hover/char:-translate-y-1 group-hover/char:scale-[1.04]')}
              />
            )}
            {sticker && <StickerBadge sticker={sticker} size={size} />}
          </div>
        </motion.div>
      </div>
      {label && (
        <NamePlate color={playerColor} className="mt-2" maxWidth={labelMax}>
          {label}
        </NamePlate>
      )}
      {sublabel && <div className="mt-1 text-[13px] font-semibold text-fg-muted">{sublabel}</div>}
    </Tag>
  );
}

/** Adesivo redondo no canto inferior direito do retrato. */
export function StickerBadge({ sticker, size }: { sticker: (typeof STICKER_STYLE)[keyof typeof STICKER_STYLE]; size: number }) {
  const s = Math.min(34, Math.max(18, Math.round(size * 0.34)));
  const Icon = sticker.icon;
  return (
    <span
      aria-hidden
      className="absolute -bottom-1.5 -right-1.5 grid place-items-center rounded-full ring-2 ring-ink-950"
      style={{ width: s, height: s, background: sticker.color, boxShadow: `0 2px 0 ${sticker.step}` }}
    >
      <Icon size={Math.round(s * 0.56)} strokeWidth={2.5} color="#fff" />
    </span>
  );
}

/** Balões prontos usados nas cenas. */
export function Bubble({
  children,
  tone = 'warn',
  color,
}: {
  children: ReactNode;
  tone?: 'warn' | 'signal' | 'spy' | 'danger' | 'ok';
  /** Cor do jogador: substitui o tom (texto sempre escuro por cima). */
  color?: string;
}) {
  const tones = {
    warn: 'bg-warn text-ink-text',
    signal: 'bg-brand text-on-brand',
    spy: 'bg-spy-fill text-white',
    danger: 'bg-danger-fill text-white',
    ok: 'bg-ok text-ink-950',
  } as const;
  return (
    <span
      className={cn(
        'grid min-w-8 place-items-center rounded-[8px] rounded-bl-[2px] px-2 py-1 font-display text-[15px] font-extrabold leading-none shadow-[0_3px_0_rgb(4_6_14/0.5)]',
        color ? 'text-on-brand' : tones[tone],
      )}
      style={color ? { background: color } : undefined}
    >
      {children}
    </span>
  );
}

/** Placa de identificação: faixa na cor do jogador. `fluid` encolhe até a largura de quem a contém. */
/** Com `squeeze`, quebra em até duas linhas quando um ancestral `group/tag` estiver com data-tight (fila do palco apertada). */
const SQUEEZE =
  'group-data-[tight=true]/tag:line-clamp-2 group-data-[tight=true]/tag:whitespace-normal group-data-[tight=true]/tag:[overflow-wrap:anywhere] group-data-[tight=true]/tag:px-1 group-data-[tight=true]/tag:text-[11.5px] group-data-[tight=true]/tag:leading-[1.15]';

export function NamePlate({ color, fluid, squeeze, className, maxWidth, children }: { color?: string; fluid?: boolean; squeeze?: boolean; className?: string; maxWidth?: number; children: ReactNode }) {
  return (
    <div
      style={maxWidth ? { maxWidth } : undefined}
      title={squeeze && typeof children === 'string' ? children : undefined}
      className={cn(
        'flex items-stretch overflow-hidden rounded-[3px] bg-ink-800 text-fg ring-1 ring-[var(--line-strong)] shadow-[0_2px_0_rgb(6_10_28/0.45)]',
        fluid ? 'max-w-full' : 'max-w-[132px]',
        className,
      )}
    >
      {color && <span aria-hidden className="w-1.5 shrink-0" style={{ background: color }} />}
      <span className={cn('truncate px-2 py-0.5 text-center text-[13px] font-bold', squeeze && SQUEEZE)}>{children}</span>
    </div>
  );
}
