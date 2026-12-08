import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PublicPlayer, TurnState } from '@kaizze/shared';
import { Bubble, Character } from './Character';
import { WoodTable } from './WoodTable';
import { tableSeats, tableShape } from './tableLayout2d';
import { cn, formatClock } from '@/lib/cn';
import { sfx } from '@/lib/sfx';
import { useCountdown } from '@/hooks/useCountdown';
import { usePlayerColors } from '@/hooks/usePlayerColor';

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
 * Mesa de interrogatório: os agentes sentados em volta, a luminária sobre
 * quem pergunta e uma linha tracejada na cor dele até quem responde.
 */
export function TableScene({ players, turn, myId, choosable, onChoose, notes, onToggleNote, headline, subline }: TableSceneProps) {
  const compact = useCompact();
  const size = compact ? (players.length > 7 ? 48 : 56) : players.length > 8 ? 64 : 76;

  // Posição de cada jogador numa elipse ao redor da mesa (eu sempre embaixo).
  // No celular com muita gente a mesa fica mais alta que larga e os nomes mais curtos.
  const shape = useMemo(() => tableShape(players.length, compact), [players.length, compact]);
  const seats = useMemo(() => {
    const meIndex = Math.max(0, players.findIndex((p) => p.id === myId));
    const ordered = [...players.slice(meIndex), ...players.slice(0, meIndex)];
    const pos = tableSeats(ordered.length, shape);
    return ordered.map((p, i) => ({ player: p, ...pos[i]! }));
  }, [players, myId, shape]);
  /** Metade da placa de nome + folga: o lugar não chega tão perto da borda que o nome saia da tela. */
  const edge = shape.labelMax / 2 + 4;

  const turnLeft = useCountdown(turn.endsAt);
  const pos = (id: string | null) => seats.find((s) => s.player.id === id);
  const asker = pos(turn.askerId);
  const target = pos(turn.targetId);
  /** Holofote: alguém foi escolhido e a dupla da pergunta vira o centro da cena. */
  const focus = !!(asker && target);
  const focusKey = focus ? `${turn.turnCount}-${turn.targetId}` : null;
  const colors = usePlayerColors();

  useEffect(() => {
    if (focusKey) sfx.spotlight();
  }, [focusKey]);

  const lineColor = (asker && colors[asker.player.id]) || 'var(--color-paper)';

  return (
    <div className="relative mx-auto w-full max-w-[760px]" style={{ aspectRatio: shape.aspect }}>
      {/* Chão da sala: separa a mesa do cenário atrás */}
      <div aria-hidden className="pointer-events-none absolute -inset-x-4 -inset-y-6 rounded-[48px] sm:-inset-x-10 bg-[radial-gradient(ellipse_at_center,rgb(11_18_48/0.9)_38%,rgb(11_18_48/0.55)_68%,transparent_100%)]" />
      {/* Mesa de nogueira com veios, verniz e a marca gravada */}
      <WoodTable className="absolute inset-[16%_14%] sm:inset-[17%_15%]" />

      {/* Luminária: a poça de luz fica sobre quem está na vez */}
      {asker && (
        <div
          aria-hidden
          className="pointer-events-none absolute aspect-square w-[30%] -translate-x-1/2 -translate-y-[55%] rounded-full bg-[radial-gradient(closest-side,rgb(255_226_160/0.34),rgb(255_226_160/0.12)_60%,transparent)] transition-[left,top] duration-[600ms] ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none"
          style={{ left: `${asker.x}%`, top: `${asker.y}%` }}
        />
      )}

      {/* Linha tracejada na cor de quem pergunta: quem pergunta → quem responde */}
      {asker && target && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <line
            x1={asker.x}
            y1={asker.y}
            x2={target.x}
            y2={target.y}
            stroke={lineColor}
            strokeWidth="3"
            strokeDasharray="7 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="kz-dash"
          />
        </svg>
      )}

      {/* Pasta do caso no centro da mesa: o andamento do turno */}
      <div className="pointer-events-none absolute inset-[16%_14%] grid place-items-center px-[6%] text-center sm:inset-[17%_15%]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${turn.turnCount}-${turn.targetId ?? 'choose'}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="doc grid w-[78%] max-w-[340px] -rotate-[2deg] gap-1 px-3 py-2.5 sm:w-full sm:px-5 sm:py-3.5"
          >
            <div className="text-left text-[12px] text-fg-subtle sm:text-[13px]">Rodada {turn.round}, vez {turn.turnCount + 1}</div>
            <div className={cn('font-display font-extrabold leading-[1.02]', turn.question ? 'text-[15px] sm:text-[19px]' : 'text-[17px] sm:text-[23px]')}>{headline}</div>
            <div className="hidden text-[13px] text-fg-subtle sm:block">{subline}</div>
            {turn.endsAt !== null && (
              <div
                className={cn(
                  'mx-auto mt-0.5 w-fit rounded-full px-2.5 py-0.5 font-code text-[12.5px]',
                  turnLeft <= 10_000 ? 'bg-danger-fill text-white' : 'bg-ink-950 text-fg ring-1 ring-brand-light/40',
                )}
              >
                {formatClock(turnLeft)}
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
            style={{ left: `clamp(${edge}px, ${x}%, calc(100% - ${edge}px))`, top: `${y}%` }}
          >
            {/* Só escala e opacidade (aceleradas pela placa de vídeo): animar `filter` redesenhava a mesa a cada quadro no celular. */}
            <motion.div
              className="relative"
              initial={false}
              animate={
                focus
                  ? isAsker || isTarget
                    ? { scale: 1.12, opacity: 1 }
                    : { scale: 0.93, opacity: 0.5 }
                  : { scale: 1, opacity: 1 }
              }
              transition={{ type: 'spring', stiffness: 240, damping: 22 }}
            >
              {can && (
                <span aria-hidden className="kz-pulse-ring pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-[14px] ring-4 ring-brand-light/70" style={{ width: size + 8, height: size + 8, marginTop: -4 }} />
              )}
              <Character
                playerId={player.id}
                avatar={player.avatar}
                size={size}
                mood={!player.connected ? 'away' : isAsker ? 'asking' : isTarget ? 'answering' : 'idle'}
                bubble={isAsker ? <Bubble color={colors[player.id]}>?</Bubble> : isTarget ? <Bubble color={colors[player.id]}>!</Bubble> : undefined}
                label={player.id === myId ? 'Você' : player.nickname}
                onClick={can ? () => onChoose(player.id) : undefined}
                ariaLabel={`Perguntar para ${player.nickname}`}
                cosmetics={player.cosmetics}
                labelMax={shape.labelMax}
              />
              {player.id !== myId && (
                <button
                  type="button"
                  onClick={() => onToggleNote(player.id)}
                  className={cn(
                    'absolute -left-2 top-0 grid size-7 place-items-center rounded-full text-[12px] font-bold ring-2 ring-ink-950 transition-colors',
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
