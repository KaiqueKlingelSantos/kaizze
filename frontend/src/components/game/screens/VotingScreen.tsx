import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Gavel, Lock, Scale } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Panel, Tag } from '@/components/ui/primitives';
import { CountdownBar } from '@/components/game/Timer';
import { Bubble, Character } from '@/components/game/Character';
import { ReactionBar } from '@/components/game/ReactionBar';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { useCountdown } from '@/hooks/useCountdown';
import { useTickSound } from '@/hooks/useGameAudio';
import { request } from '@/lib/socket';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/game';

/** Lacre de cera que trava sobre o suspeito escolhido (350 ms, sem loop). */
function WaxSeal() {
  return (
    <motion.span
      aria-hidden
      initial={{ scale: 1.35, opacity: 0, rotate: -12 }}
      animate={{ scale: 1, opacity: 1, rotate: -8 }}
      transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
      className="pointer-events-none absolute -bottom-3 -right-4 z-20 grid size-12 place-items-center rounded-full bg-danger-fill text-white shadow-[0_3px_0_#7d1f24,inset_0_0_0_3px_rgb(255_255_255/0.18)]"
    >
      <Gavel className="size-5" strokeWidth={2.4} />
    </motion.span>
  );
}

export function VotingScreen() {
  const { match, state, myId, byId, name } = useRoom();
  const myVote = useGame((s) => s.myVote);
  const [selected, setSelected] = useState<string | null>(null);
  const vote = useAction(async (targetId: string) => {
    await request('game:vote', { targetId });
    sfx.vote();
  });
  const voting = match?.voting;
  useTickSound(useCountdown(voting?.endsAt), 5);
  useEffect(() => setSelected(null), [voting?.round]);

  if (!voting) return null;
  const canVote = voting.voterIds.includes(myId);
  const hasVoted = voting.votedIds.includes(myId);
  const candidates = voting.candidates.map((id) => byId.get(id)).filter((p) => !!p);
  const chosen = hasVoted ? myVote : selected;

  return (
    <div className="mx-auto max-w-[980px]">
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <Tag tone={voting.kind === 'early' ? 'neutral' : 'warn'}>{voting.kind === 'early' ? 'Votação antecipada' : 'Votação final'}</Tag>
          {voting.round > 1 && (
            <Tag tone="warn">
              <Scale className="size-3" /> Desempate
            </Tag>
          )}
        </div>
        <h1 className="mt-4 font-display text-[clamp(40px,6vw,64px)] font-extrabold leading-[0.95]">Quem é o espião?</h1>
        <p className="mt-3 max-w-md text-[14.5px] text-fg-muted">
          {voting.round > 1
            ? 'Empate na rodada anterior. Votem apenas entre os empatados.'
            : voting.calledBy
              ? `${name(voting.calledBy)} convocou a votação. O cronômetro está pausado.`
              : 'O tempo acabou. Esta votação decide a partida.'}
          {voting.kind === 'early' && ' Só vale acusação com mais da metade dos votos. Se acusarem um inocente, o espião vence.'}
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-[620px]">
        <CountdownBar endsAt={voting.endsAt} totalMs={state.settings.voteSeconds * 1000} />
      </div>

      {/* Parede de reconhecimento */}
      <div className="relative mt-8 overflow-hidden rounded-[var(--radius-card)] bg-ink-900/90 px-4 pb-6 pt-10 ring-1 ring-paper/10 sm:px-8">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="absolute inset-x-0 border-t-2 border-paper/[0.08]" style={{ top: `${18 + i * 18}%` }}>
              <span className="ml-3 hidden font-code text-[12px] text-fg-subtle sm:inline">{(1.8 - i * 0.2).toFixed(1).replace('.', ',')}</span>
            </div>
          ))}
        </div>
        <div className="relative flex flex-wrap items-end justify-center gap-x-6 gap-y-8 sm:gap-x-10">
          {candidates.map((p, i) => {
            const self = p.id === myId;
            const isChosen = chosen === p.id;
            const votedAlready = voting.votedIds.includes(p.id);
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, type: 'spring', stiffness: 300, damping: 24 }}
                className="flex flex-col items-center"
              >
                <div className="relative">
                  {isChosen && <WaxSeal key={p.id} />}
                  <Character
                    playerId={p.id}
                    avatar={p.avatar}
                    size={92}
                    mood={isChosen ? 'selected' : !p.connected ? 'away' : 'idle'}
                    bubble={votedAlready ? <Bubble tone="ok">✓</Bubble> : undefined}
                    onClick={!self && !hasVoted && canVote ? () => { sfx.select(); setSelected(p.id); } : undefined}
                    disabled={self || hasVoted || !canVote}
                    ariaLabel={`Acusar ${p.nickname}`}
                    cosmetics={p.cosmetics}
                  />
                </div>
                {/* Placa numerada */}
                <div
                  className={cn(
                    'mt-3 min-w-[96px] rounded-[3px] px-3 py-1.5 text-center shadow-[0_3px_0_rgb(6_10_28/0.5)] transition-colors duration-200',
                    isChosen ? 'bg-danger-fill text-white' : 'bg-ink-800 text-fg ring-1 ring-brand-light/30',
                  )}
                >
                  <div className={cn('font-code text-[12px]', isChosen ? 'text-white/85' : 'text-fg-subtle')}>Suspeito {i + 1}</div>
                  <div className="max-w-[120px] truncate font-display text-[14px] font-extrabold">{self ? 'Você' : p.nickname}</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <Panel className="mt-6 flex flex-col items-center gap-4 p-5 sm:flex-row sm:justify-between">
        <div className="text-sm text-fg-muted">
          {!canVote ? (
            'Você não participa desta votação.'
          ) : hasVoted ? (
            <span className="flex items-center gap-2">
              <Lock className="size-3.5 text-ok" />
              Voto registrado em <span className="font-semibold text-fg">{name(myVote)}</span>. Os votos só aparecem no final.
            </span>
          ) : selected ? (
            <>
              Acusar <span className="font-semibold text-fg">{name(selected)}</span>? O voto não pode ser alterado.
            </>
          ) : (
            'Toque em um suspeito para marcar. Não é possível votar em si mesmo.'
          )}
        </div>
        {canVote && !hasVoted && (
          <Button variant="danger" size="lg" disabled={!selected} loading={vote.pending} onClick={() => selected && vote.run(selected)}>
            Confirmar voto
          </Button>
        )}
      </Panel>

      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <span className="flex items-center gap-2 text-[13px] font-semibold text-fg-muted">
          <Check className="size-4 text-ok" />
          {voting.votedIds.length} de {voting.voterIds.length} votaram
        </span>
        <ReactionBar />
      </div>
    </div>
  );
}
