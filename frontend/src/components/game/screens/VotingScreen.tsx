import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Lock, Scale } from 'lucide-react';
import { Avatar } from '@/components/brand/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel, Tag } from '@/components/ui/primitives';
import { CountdownBar } from '@/components/game/Timer';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/game';
import { sfx } from '@/lib/sfx';
import { useCountdown } from '@/hooks/useCountdown';
import { useTickSound } from '@/hooks/useGameAudio';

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

  // Nova rodada (desempate): limpa a seleção.
  useEffect(() => setSelected(null), [voting?.round]);

  if (!voting) return null;
  const canVote = voting.voterIds.includes(myId);
  const hasVoted = voting.votedIds.includes(myId);
  const candidates = voting.candidates.map((id) => byId.get(id)).filter((p) => !!p);
  const votedName = myVote ? name(myVote) : null;

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <Tag tone={voting.kind === 'early' ? 'signal' : 'warn'}>
            {voting.kind === 'early' ? 'Votação antecipada' : 'Votação final'}
          </Tag>
          {voting.round > 1 && (
            <Tag tone="violet">
              <Scale className="size-3" /> Desempate
            </Tag>
          )}
        </div>
        <h1 className="mt-5 text-[clamp(30px,5vw,48px)] font-bold leading-none tracking-[-0.04em]">
          Quem é o espião?
        </h1>
        <p className="mt-4 max-w-md text-[14.5px] text-fg-muted">
          {voting.round > 1
            ? 'Empate na rodada anterior. Votem apenas entre os empatados.'
            : voting.calledBy
              ? `${name(voting.calledBy)} convocou a votação. O cronômetro da investigação está pausado.`
              : 'O tempo acabou. Esta votação decide a partida.'}
        </p>
      </div>

      <div className="mt-8">
        <CountdownBar endsAt={voting.endsAt} totalMs={state.settings.voteSeconds * 1000} />
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {candidates.map((p, i) => {
          const self = p.id === myId;
          const isSelected = (hasVoted ? myVote : selected) === p.id;
          return (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.3 }}
              disabled={self || hasVoted || !canVote}
              onClick={() => {
                sfx.select();
                setSelected(p.id);
              }}
              aria-pressed={isSelected}
              className={cn(
                'relative flex flex-col items-center gap-3 rounded-[14px] border px-3 py-5 transition-all duration-150',
                isSelected
                  ? 'border-danger/50 bg-danger/[0.07] shadow-[0_0_0_4px_rgb(234_103_98/0.08)]'
                  : 'border-[var(--line-strong)] bg-ink-850 shadow-[0_4px_0_rgb(4_6_14/0.55)] enabled:hover:-translate-y-0.5 enabled:hover:border-white/15',
                (self || (hasVoted && !isSelected)) && 'opacity-45',
              )}
            >
              {isSelected && (
                <span className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-danger text-ink-950">
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )}
              <Avatar id={p.avatar} size={84} dimmed={!p.connected} />
              <div className="max-w-full truncate text-[14.5px] font-medium">{p.nickname}</div>
              <div className="label-file !text-[10px]">{self ? 'Você' : p.connected ? 'Suspeito' : 'Offline'}</div>
            </motion.button>
          );
        })}
      </div>

      <Panel flat className="mt-8 flex flex-col items-center gap-4 p-5 sm:flex-row sm:justify-between">
        <div className="text-sm text-fg-muted">
          {!canVote ? (
            'Você não participa desta votação.'
          ) : hasVoted ? (
            <span className="flex items-center gap-2">
              <Lock className="size-3.5 text-ok" />
              Voto registrado em <span className="font-medium text-fg">{votedName}</span>. Os votos só são revelados no final.
            </span>
          ) : selected ? (
            <>
              Acusar <span className="font-medium text-fg">{name(selected)}</span>? O voto não pode ser alterado.
            </>
          ) : (
            'Selecione um suspeito. Não é possível votar em si mesmo.'
          )}
        </div>
        {canVote && !hasVoted && (
          <Button variant="primary" disabled={!selected} loading={vote.pending} onClick={() => selected && vote.run(selected)}>
            Confirmar voto
          </Button>
        )}
      </Panel>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between text-[13px]">
          <span className="label-file">Progresso</span>
          <span className="font-semibold tabular-nums text-fg-muted">
            {voting.votedIds.length}/{voting.voterIds.length} votaram
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {voting.voterIds.map((id) => {
            const p = byId.get(id);
            if (!p) return null;
            const done = voting.votedIds.includes(id);
            return (
              <span
                key={id}
                className={cn(
                  'inline-flex h-8 items-center gap-2 rounded-full border pl-1 pr-3 text-[12.5px] transition-colors',
                  done ? 'border-ok/25 bg-ok/[0.06] text-fg' : 'border-[var(--line)] text-fg-subtle',
                )}
              >
                <Avatar id={p.avatar} size={22} className="rounded-full" dimmed={!done} />
                {p.nickname}
                {done && <Check className="size-3 text-ok" />}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
