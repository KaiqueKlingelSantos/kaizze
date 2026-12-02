import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Lock, Scale } from 'lucide-react';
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

/** Mira desenhada sobre o suspeito escolhido. */
function Crosshair() {
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-[-14%] z-10 h-[128%] w-[128%]" aria-hidden>
      <circle cx="50" cy="50" r="40" fill="none" stroke="#ff5d6c" strokeWidth="4" strokeDasharray="10 7" className="origin-center animate-[spin_6s_linear_infinite]" />
      <path d="M50 2V20M50 80V98M2 50H20M80 50H98" stroke="#ff5d6c" strokeWidth="5" strokeLinecap="round" />
    </svg>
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
          <Tag tone={voting.kind === 'early' ? 'signal' : 'warn'}>{voting.kind === 'early' ? 'Votação antecipada' : 'Votação final'}</Tag>
          {voting.round > 1 && (
            <Tag tone="violet">
              <Scale className="size-3" /> Desempate
            </Tag>
          )}
        </div>
        <h1 className="mt-4 text-[clamp(32px,5vw,52px)] font-extrabold leading-none">Quem é o espião?</h1>
        <p className="mt-3 max-w-md text-[14.5px] text-fg-muted">
          {voting.round > 1
            ? 'Empate na rodada anterior. Votem apenas entre os empatados.'
            : voting.calledBy
              ? `${name(voting.calledBy)} convocou a votação. O cronômetro está pausado.`
              : 'O tempo acabou. Esta votação decide a partida.'}
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-[620px]">
        <CountdownBar endsAt={voting.endsAt} totalMs={state.settings.voteSeconds * 1000} />
      </div>

      {/* Parede de reconhecimento */}
      <div className="relative mt-8 overflow-hidden rounded-[28px] bg-[#141b33]/90 px-4 pb-6 pt-10 shadow-[0_8px_0_rgb(4_6_14/0.6)] ring-1 ring-white/10 sm:px-8">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="absolute inset-x-0 border-t-2 border-white/[0.06]" style={{ top: `${18 + i * 18}%` }}>
              <span className="ml-3 text-[11px] font-bold text-fg-subtle/70">{(1.8 - i * 0.2).toFixed(1).replace('.', ',')} m</span>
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
                  {isChosen && <Crosshair />}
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
                    'mt-3 min-w-[96px] rounded-xl px-3 py-1.5 text-center shadow-[0_4px_0_rgb(4_6_14/0.6)]',
                    isChosen ? 'bg-danger-fill text-white' : 'bg-paper text-ink-950',
                  )}
                >
                  <div className="font-display text-[11px] font-bold opacity-60">Suspeito {i + 1}</div>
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
            'Toque em um suspeito para mirar. Não é possível votar em si mesmo.'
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
