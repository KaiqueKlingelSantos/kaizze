import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCheck, Gavel, MessageSquare, SkipForward, Square, MapPinned } from 'lucide-react';
import type { PublicPlayer } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Panel, Segmented, Tag } from '@/components/ui/primitives';
import { PlayerRow } from '@/components/game/PlayerRow';
import { ChatPanel } from '@/components/game/ChatPanel';
import { LocationsPanel } from '@/components/game/LocationsPanel';
import { RolePeek } from '@/components/game/RoleCard';
import { Timer } from '@/components/game/Timer';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/game';
import { useCountdown } from '@/hooks/useCountdown';
import { useTickSound } from '@/hooks/useGameAudio';

export function InvestigationScreen() {
  const room = useRoom();
  const { match, state, myId, isHost, participants } = room;
  const role = useGame((s) => s.role);
  const [peek, setPeek] = useState(false);
  const [mobileTab, setMobileTab] = useState<'chat' | 'locais'>('chat');
  const [confirmVote, setConfirmVote] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const callVote = useAction(() => request('game:callVote', {}));
  const endMatch = useAction(() => request('game:end', {}));
  useTickSound(useCountdown(match?.endsAt, match?.remainingMs ?? 0), 10);

  if (!match?.turn) return null;
  const turn = match.turn;
  const isSpy = role?.role === 'spy';
  const canCallVote = state.settings.allowEarlyVote && !match.earlyVoteUsedBy.includes(myId);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Coluna esquerda: participantes */}
      <aside className="order-3 lg:order-1 lg:col-span-3">
        <Panel className="p-3">
          <div className="flex items-center justify-between px-2 pb-2 pt-1">
            <div className="label-file">Agentes</div>
            <span className="font-mono text-[11px] text-fg-subtle">{participants.length}</span>
          </div>
          <ul className="space-y-1">
            {participants.map((p) => {
              const asking = p.id === turn.askerId;
              const answering = p.id === turn.targetId;
              return (
                <li key={p.id}>
                  <PlayerRow
                    compact
                    player={p}
                    isMe={p.id === myId}
                    highlight={asking ? 'signal' : answering ? 'violet' : null}
                    meta={asking ? 'Perguntando' : answering ? 'Respondendo' : p.connected ? 'Aguardando' : 'Reconectando…'}
                  />
                </li>
              );
            })}
          </ul>
        </Panel>
      </aside>

      {/* Centro: palco do turno + chat */}
      <section className="order-2 space-y-5 lg:col-span-6">
        <TurnStage room={room} />

        <div className="flex flex-wrap gap-2">
          {(turn.askerId === myId || isHost || !room.byId.get(turn.askerId)?.connected) && (
            <PassButton disabled={!!turn.targetId && turn.askerId !== myId && !isHost} />
          )}
          {state.settings.allowEarlyVote && (
            <Button
              variant="secondary"
              icon={<Gavel className="size-4" />}
              disabled={!canCallVote}
              onClick={() => setConfirmVote(true)}
              title={canCallVote ? undefined : 'Você já convocou uma votação nesta partida'}
            >
              Convocar votação
            </Button>
          )}
          {isHost && (
            <Button variant="ghost" icon={<Square className="size-3.5" />} className="ml-auto" onClick={() => setConfirmEnd(true)}>
              Encerrar
            </Button>
          )}
        </div>

        {/* Mobile: abas Chat / Locais */}
        <div className="lg:hidden">
          <Segmented
            className="w-full"
            value={mobileTab}
            onChange={setMobileTab}
            options={[
              { value: 'chat', label: 'Chat' },
              { value: 'locais', label: `Locais (${match.locationPool.length})` },
            ]}
          />
        </div>

        <Panel className={cn('h-[340px] flex-col p-4', mobileTab === 'chat' ? 'flex' : 'hidden lg:flex')}>
          <div className="label-file mb-3 flex items-center gap-2 px-1">
            <MessageSquare className="size-3" /> Canal da sala
          </div>
          <ChatPanel myId={myId} className="flex-1" />
        </Panel>
        <Panel className={cn('h-[420px] p-4 lg:hidden', mobileTab === 'locais' ? 'flex' : 'hidden')}>
          <LocationsPanel pool={match.locationPool} isSpy={isSpy} canGuess className="flex-1" />
        </Panel>
      </section>

      {/* Direita: tempo, papel, locais */}
      <aside className="order-1 space-y-5 lg:order-3 lg:col-span-3">
        <Panel className="p-5">
          <Timer endsAt={match.endsAt} remainingMs={match.remainingMs} totalMs={state.settings.roundMinutes * 60_000} />
          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--line)] text-center">
            <MiniStat label="Rodada" value={turn.round} />
            <MiniStat label="Turnos" value={turn.turnCount} />
          </div>
          <div className="mt-4">
            <RolePeek role={role} shown={peek} onToggle={() => setPeek((v) => !v)} />
          </div>
          {isSpy && (
            <p className="mt-3 flex items-start gap-2 text-[12px] leading-snug text-violet/90">
              <MapPinned className="mt-px size-3.5 shrink-0" />
              Descobriu o local? Use a mira ao lado de um local para arriscar.
            </p>
          )}
        </Panel>
        <Panel className="hidden h-[420px] p-4 lg:flex">
          <LocationsPanel pool={match.locationPool} isSpy={isSpy} canGuess className="flex-1" />
        </Panel>
      </aside>

      <Dialog
        open={confirmVote}
        onClose={() => setConfirmVote(false)}
        title="Convocar votação antecipada?"
        description="O cronômetro pausa e todos votam em quem acham que é o espião. Você só pode convocar uma vez por partida."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmVote(false)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              loading={callVote.pending}
              onClick={async () => {
                if (await callVote.run()) setConfirmVote(false);
              }}
            >
              Convocar agora
            </Button>
          </>
        }
      />
      <Dialog
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        title="Encerrar a partida?"
        description="A partida é cancelada sem vencedor e todos voltam para a sala de espera."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmEnd(false)}>
              Continuar jogando
            </Button>
            <Button
              variant="danger"
              loading={endMatch.pending}
              onClick={async () => {
                if (await endMatch.run()) setConfirmEnd(false);
              }}
            >
              Encerrar partida
            </Button>
          </>
        }
      />
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-ink-950/80 px-3 py-2.5">
      <div className="label-file !text-[10px]">{label}</div>
      <div className="mt-0.5 font-mono text-lg tabular-nums">{value}</div>
    </div>
  );
}

function PassButton({ disabled }: { disabled?: boolean }) {
  const pass = useAction(() => request('game:pass', {}));
  return (
    <Button variant="secondary" icon={<SkipForward className="size-4" />} disabled={disabled} loading={pass.pending} onClick={() => pass.run()}>
      Passar a vez
    </Button>
  );
}

/** Palco central: quem pergunta, para quem, e as ações do turno. */
function TurnStage({ room }: { room: ReturnType<typeof useRoom> }) {
  const { match, myId, byId, isHost, participants } = room;
  const turn = match!.turn!;
  const asker = byId.get(turn.askerId);
  const target = turn.targetId ? byId.get(turn.targetId) : null;
  const ask = useAction((targetId: string) => request('game:ask', { targetId }));
  const answered = useAction(() => request('game:answered', {}));

  const iAsk = turn.askerId === myId;
  const iAnswer = turn.targetId === myId;
  const choices = participants.filter(
    (p) => p.id !== myId && p.connected && !(participants.length > 3 && p.id === turn.previousAskerId),
  );

  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3">
        <div className="label-file">
          Rodada {turn.round} · Vez {turn.turnCount + 1}
        </div>
        {iAsk && !target && <Tag tone="signal">Sua vez</Tag>}
        {iAnswer && <Tag tone="violet">Você responde</Tag>}
      </div>

      <div className="px-5 py-7 sm:px-7">
        <AnimatePresence mode="wait" initial={false}>
          {target ? (
            <motion.div
              key={`q-${turn.turnCount}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex items-center gap-3 sm:gap-5">
                <Duo player={asker} label="Pergunta" />
                <div className="relative flex flex-1 items-center">
                  <span className="h-px flex-1 bg-gradient-to-r from-signal/60 to-violet/60" />
                  <ArrowRight className="-ml-1 size-4 text-violet" />
                </div>
                <Duo player={target} label="Responde" align="right" />
              </div>
              <p className="mt-6 text-center text-[14px] text-fg-muted">
                {iAnswer
                  ? 'Responda em voz alta. Seja convincente — sem entregar o local.'
                  : iAsk
                    ? 'Faça sua pergunta em voz alta e aguarde a resposta.'
                    : 'Pergunta em andamento. Observe a resposta com atenção.'}
              </p>
              {(iAnswer || iAsk || isHost) && (
                <div className="mt-5 flex justify-center">
                  <Button
                    variant={iAnswer ? 'primary' : 'secondary'}
                    icon={<CheckCheck className="size-4" />}
                    loading={answered.pending}
                    onClick={() => answered.run()}
                  >
                    {iAnswer ? 'Respondi — minha vez de perguntar' : 'Marcar como respondida'}
                  </Button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`c-${turn.turnCount}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex items-center gap-4">
                {asker && <Avatar id={asker.avatar} size={64} />}
                <div>
                  <div className="text-[20px] font-medium tracking-[-0.02em] sm:text-[22px]">
                    {iAsk ? 'Sua vez de perguntar.' : `${asker?.nickname ?? 'Jogador'} vai perguntar.`}
                  </div>
                  <div className="mt-1 text-[13.5px] text-fg-muted">
                    {iAsk ? 'Escolha quem vai responder.' : 'Aguardando a escolha de quem responde.'}
                  </div>
                </div>
              </div>

              {iAsk && (
                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {choices.map((p) => (
                    <button
                      key={p.id}
                      disabled={ask.pending}
                      onClick={() => ask.run(p.id)}
                      className="group flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-ink-950/40 p-2.5 text-left transition-all hover:-translate-y-px hover:border-signal/40 hover:bg-signal/[0.05]"
                    >
                      <Avatar id={p.avatar} size={40} />
                      <span className="min-w-0 truncate text-[13.5px]">{p.nickname}</span>
                    </button>
                  ))}
                  {choices.length === 0 && (
                    <p className="col-span-full text-sm text-fg-subtle">Ninguém disponível agora. Passe a vez.</p>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}

function Duo({ player, label, align }: { player: PublicPlayer | null | undefined; label: string; align?: 'right' }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', align === 'right' ? 'items-end text-right' : 'items-start')}>
      {player && <Avatar id={player.avatar} size={60} />}
      <div className="min-w-0">
        <div className="label-file !text-[10px]">{label}</div>
        <div className="max-w-[120px] truncate text-[15px] font-medium sm:max-w-[160px]">{player?.nickname ?? '—'}</div>
      </div>
    </div>
  );
}
