import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PublicPlayer, TurnState } from '@kaizze/shared';
import { Bubble, Character } from './Character';
import { cn, formatClock } from '@/lib/cn';
import { sfx } from '@/lib/sfx';
import { useCountdown } from '@/hooks/useCountdown';

export type Note = 'suspect' | 'trusted';

interface TableSceneProps {
  players: PublicPlayer[];
  turn: TurnState;
  myId: string;
  /** Jogadores que posso escolher para responder (vazio se não é minha vez). */
  choosable: Set<string>;
  onChoose: (id: string) => void;
  notes: Record<string, Note>;
  onToggleNote: (id: string) => void;
  headline: React.ReactNode;
  subline: React.ReactNode;
}

function useCompact() {
  const [compact, setCompact] = useState(() => window.innerWidth < 640);
  useEffect(() => {
    const onResize = () => setCompact(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return compact;
}

/**
 * Mesa de interrogatório vista de cima: os agentes sentados em volta,
 * quem pergunta e quem responde em destaque, ligados por uma linha animada.
 */
export function TableScene({ players, turn, myId, choosable, onChoose, notes, onToggleNote, headline, subline }: TableSceneProps) {
  const compact = useCompact();
  const size = compact ? (players.length > 7 ? 48 : 56) : players.length > 8 ? 64 : 76;

  // Posição de cada jogador numa elipse ao redor da mesa (eu sempre embaixo).
  const seats = useMemo(() => {
    const meIndex = Math.max(0, players.findIndex((p) => p.id === myId));
    const ordered = [...players.slice(meIndex), ...players.slice(0, meIndex)];
    return ordered.map((p, i) => {
      const angle = Math.PI / 2 + (i / ordered.length) * Math.PI * 2;
      return { player: p, x: 50 + 41 * Math.cos(angle), y: 50 + 37 * Math.sin(angle) };
    });
  }, [players, myId]);

  const turnLeft = useCountdown(turn.endsAt);
  const pos = (id: string | null) => seats.find((s) => s.player.id === id);
  const asker = pos(turn.askerId);
  const target = pos(turn.targetId);
  /** Holofote: alguém foi escolhido e a dupla da pergunta vira o centro da cena. */
  const focus = !!(asker && target);
  const focusKey = focus ? `${turn.turnCount}-${turn.targetId}` : null;

  useEffect(() => {
    if (focusKey) sfx.spotlight();
  }, [focusKey]);

  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-[760px] sm:aspect-[16/11]">
      {/* Escurece o cenário em volta para os jogadores se destacarem */}
      <div aria-hidden className="pointer-events-none absolute -inset-x-4 -inset-y-6 rounded-[48px] sm:-inset-x-10 bg-[radial-gradient(ellipse_at_center,rgb(10_14_29/0.88)_35%,rgb(10_14_29/0.55)_70%,transparent_100%)]" />
      {/* Mesa */}
      <div className="absolute inset-[16%_14%] sm:inset-[17%_15%]">
        <div className="absolute inset-0 rounded-[50%] bg-[#2a1a10] shadow-[0_18px_0_#160d07,0_30px_60px_rgb(0_0_0/0.5)]" />
        <div className="absolute inset-[3%] rounded-[50%] bg-[radial-gradient(ellipse_at_40%_35%,#7a5236,#4a2f1d_70%)]" />
        <div
          className="absolute inset-[3%] rounded-[50%] opacity-25"
          style={{ backgroundImage: 'repeating-linear-gradient(100deg, transparent 0 18px, rgb(0 0 0 / 0.35) 18px 20px)' }}
        />
        {/* Pasta do caso sob a placa: único objeto, sem competir com os jogadores */}
        <div aria-hidden className="absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-md bg-[#c9a66b]/35 shadow-[0_6px_14px_rgb(0_0_0/0.35)]" />
        <div className="absolute inset-[-10%] rounded-[50%] bg-[radial-gradient(ellipse_at_50%_45%,rgb(255_233_168/0.22),transparent_60%)]" />
      </div>

      {/* Holofote: escurece a cena e abre dois focos de luz sobre a dupla */}
      <AnimatePresence>
        {focus && asker && target && (
          <motion.svg
            key={focusKey}
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <defs>
              <radialGradient id="kz-spot-hole">
                <stop offset="0" stopColor="#000" />
                <stop offset="0.5" stopColor="#000" />
                <stop offset="1" stopColor="#fff" />
              </radialGradient>
              <radialGradient id="kz-spot-fade">
                <stop offset="0" stopColor="rgb(4 6 14)" stopOpacity="0.62" />
                <stop offset="0.72" stopColor="rgb(4 6 14)" stopOpacity="0.5" />
                <stop offset="1" stopColor="rgb(4 6 14)" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="kz-spot-light">
                <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.22" />
                <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
              </radialGradient>
              <mask id="kz-spot-mask">
                <rect width="100%" height="100%" fill="#fff" />
                <circle cx={`${asker.x}%`} cy={`${asker.y}%`} r="17%" fill="url(#kz-spot-hole)" />
                <circle cx={`${target.x}%`} cy={`${target.y}%`} r="17%" fill="url(#kz-spot-hole)" />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="url(#kz-spot-fade)" mask="url(#kz-spot-mask)" />
            <circle cx={`${asker.x}%`} cy={`${asker.y}%`} r="15%" fill="url(#kz-spot-light)" />
            <circle cx={`${target.x}%`} cy={`${target.y}%`} r="15%" fill="url(#kz-spot-light)" />
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Linha animada: quem pergunta → quem responde */}
      {asker && target && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="ask-line" x1={`${asker.x}%`} y1={`${asker.y}%`} x2={`${target.x}%`} y2={`${target.y}%`} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#4f7dff" />
              <stop offset="1" stopColor="#9b7bff" />
            </linearGradient>
          </defs>
          <line
            x1={asker.x}
            y1={asker.y}
            x2={target.x}
            y2={target.y}
            stroke="url(#ask-line)"
            strokeWidth="3"
            strokeDasharray="8 8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="kz-dash"
          />
        </svg>
      )}

      {/* Placa central com o andamento do turno (acima da linha da pergunta) */}
      <div className="pointer-events-none absolute inset-[16%_14%] grid place-items-center px-[8%] text-center sm:inset-[17%_15%]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${turn.turnCount}-${turn.targetId ?? 'choose'}`}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="rounded-2xl bg-ink-950/85 px-4 py-2.5 shadow-[0_4px_0_rgb(4_6_14/0.6)] ring-1 ring-white/10 backdrop-blur-sm sm:px-5 sm:py-3"
          >
            <div className={cn('font-display font-bold leading-tight', turn.question ? 'text-[14px] sm:text-[17px]' : 'text-[15px] sm:text-[19px]')}>{headline}</div>
            <div className="mt-1 text-[12px] text-fg-muted sm:text-[13px]">{subline}</div>
            {turn.endsAt !== null && (
              <div
                className={cn(
                  'mx-auto mt-2 w-fit rounded-full px-2.5 py-0.5 font-display text-[13px] font-bold tabular-nums',
                  turnLeft <= 10_000 ? 'bg-warn text-ink-950' : 'bg-white/10 text-fg',
                )}
              >
                ⏱ {formatClock(turnLeft)}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Agentes */}
      {seats.map(({ player, x, y }) => {
        const isAsker = player.id === turn.askerId;
        const isTarget = player.id === turn.targetId;
        const can = choosable.has(player.id);
        const note = notes[player.id];
        return (
          <div
            key={player.id}
            className={cn('absolute -translate-x-1/2 -translate-y-1/2', (isAsker || isTarget) && 'z-10')}
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <motion.div
              className="relative"
              initial={false}
              animate={
                focus
                  ? isAsker || isTarget
                    ? { scale: 1.12, opacity: 1, filter: 'saturate(1) brightness(1)' }
                    : { scale: 0.93, opacity: 0.55, filter: 'saturate(0.4) brightness(0.85)' }
                  : { scale: 1, opacity: 1, filter: 'saturate(1) brightness(1)' }
              }
              transition={{ type: 'spring', stiffness: 240, damping: 22 }}
            >
              {can && (
                <span aria-hidden className="kz-pulse-ring pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-[24px] ring-4 ring-signal/60" style={{ width: size + 8, height: size + 8, marginTop: -4 }} />
              )}
              <Character
                playerId={player.id}
                avatar={player.avatar}
                size={size}
                mood={!player.connected ? 'away' : isAsker ? 'asking' : isTarget ? 'answering' : 'idle'}
                bubble={isAsker ? <Bubble>?</Bubble> : isTarget ? <Bubble tone="violet">!</Bubble> : undefined}
                label={player.id === myId ? 'Você' : player.nickname}
                onClick={can ? () => onChoose(player.id) : undefined}
                ariaLabel={`Perguntar para ${player.nickname}`}
                cosmetics={player.cosmetics}
              />
              {player.id !== myId && (
                <button
                  type="button"
                  onClick={() => onToggleNote(player.id)}
                  className={cn(
                    'absolute -left-2 top-0 grid size-6 place-items-center rounded-full text-[11px] font-bold ring-2 ring-ink-950 transition-colors',
                    note === 'suspect' && 'bg-danger-fill text-white',
                    note === 'trusted' && 'bg-ok text-ink-950',
                    !note && 'bg-ink-700 text-fg-subtle opacity-0 hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-70',
                  )}
                  title={note === 'suspect' ? 'Suspeito (só você vê)' : note === 'trusted' ? 'Confiável (só você vê)' : 'Anotar: suspeito ou confiável'}
                  aria-label={`Anotação sobre ${player.nickname}`}
                >
                  {note === 'suspect' ? '!' : note === 'trusted' ? '✓' : '?'}
                </button>
              )}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
