import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCheck, Gavel, MapPinned, MessageSquare, SkipForward, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Panel, Segmented } from '@/components/ui/primitives';
import { ChatPanel } from '@/components/game/ChatPanel';
import { LocationsPanel } from '@/components/game/LocationsPanel';
import { RolePeek } from '@/components/game/RoleCard';
import { Timer } from '@/components/game/Timer';
import { TableScene, type Note } from '@/components/game/TableScene';
import { ReactionBar } from '@/components/game/ReactionBar';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { useCountdown } from '@/hooks/useCountdown';
import { useTickSound } from '@/hooks/useGameAudio';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/game';

/** Anotações privadas (suspeito/confiável), guardadas por partida nesta aba. */
function useNotes(matchId: string) {
  const key = `kaizze.notes.${matchId}`;
  const [notes, setNotes] = useState<Record<string, Note>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? '{}') as Record<string, Note>;
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(notes));
    } catch {
      /* armazenamento indisponível */
    }
  }, [key, notes]);
  const toggle = useCallback(
    (id: string) =>
      setNotes((n) => {
        const next = { ...n };
        if (!n[id]) next[id] = 'suspect';
        else if (n[id] === 'suspect') next[id] = 'trusted';
        else delete next[id];
        return next;
      }),
    [],
  );
  return { notes, toggle };
}

export function InvestigationScreen() {
  const room = useRoom();
  const { match, state, myId, isHost, participants, byId, name } = room;
  const role = useGame((s) => s.role);
  const [peek, setPeek] = useState(false);
  const [mobileTab, setMobileTab] = useState<'chat' | 'locais'>('chat');
  const [confirmVote, setConfirmVote] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const callVote = useAction(() => request('game:callVote', {}));
  const endMatch = useAction(() => request('game:end', {}));
  const ask = useAction((targetId: string) => request('game:ask', { targetId }));
  const answered = useAction(() => request('game:answered', {}));
  const pass = useAction(() => request('game:pass', {}));
  const { notes, toggle } = useNotes(match?.id ?? 'none');
  useTickSound(useCountdown(match?.endsAt, match?.remainingMs ?? 0), 10);

  const turn = match?.turn;
  const choosable = useMemo(() => {
    if (!turn || turn.askerId !== myId || turn.targetId) return new Set<string>();
    return new Set(
      participants
        .filter((p) => p.id !== myId && p.connected && !(participants.length > 3 && p.id === turn.previousAskerId))
        .map((p) => p.id),
    );
  }, [turn, myId, participants]);

  if (!match || !turn) return null;
  const isSpy = role?.role === 'spy';
  const iAsk = turn.askerId === myId;
  const iAnswer = turn.targetId === myId;
  const askerOffline = !byId.get(turn.askerId)?.connected;
  const canPass = iAsk || isHost || askerOffline;
  const canCallVote = state.settings.allowEarlyVote && !match.earlyVoteUsedBy.includes(myId);

  const headline = turn.targetId
    ? iAnswer
      ? 'Sua vez de responder!'
      : `${name(turn.askerId)} pergunta para ${name(turn.targetId)}`
    : iAsk
      ? 'Sua vez de perguntar!'
      : `${name(turn.askerId)} vai perguntar`;
  const subline = turn.targetId
    ? iAnswer
      ? 'Responda em voz alta — sem entregar o local.'
      : 'Observe a resposta com atenção.'
    : iAsk
      ? 'Toque em um agente para escolher quem responde.'
      : 'Aguardando a escolha de quem responde.';

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <section className="space-y-4 lg:col-span-8">
        {/* Barra superior compacta no celular */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Panel className="flex-1 px-4 py-3">
            <Timer endsAt={match.endsAt} remainingMs={match.remainingMs} totalMs={state.settings.roundMinutes * 60_000} />
          </Panel>
        </div>

        <div className="flex items-center justify-between px-1">
          <span className="rounded-full bg-ink-950/70 px-3 py-1 text-[13px] font-semibold ring-1 ring-white/10">
            Rodada {turn.round} · Vez {turn.turnCount + 1}
          </span>
          <span className="hidden text-[12px] text-fg-subtle sm:block">Toque no “?” de um agente para anotar suspeitas</span>
        </div>

        <TableScene
          players={participants}
          turn={turn}
          myId={myId}
          choosable={choosable}
          onChoose={(id) => !ask.pending && ask.run(id)}
          notes={notes}
          onToggleNote={toggle}
          headline={headline}
          subline={subline}
        />

        {/* Ações do turno */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {turn.targetId && (iAnswer || iAsk || isHost) && (
            <Button
              variant={iAnswer ? 'primary' : 'secondary'}
              size={iAnswer ? 'lg' : 'md'}
              icon={<CheckCheck className="size-4" />}
              loading={answered.pending}
              onClick={() => answered.run()}
            >
              {iAnswer ? 'Respondi — minha vez de perguntar' : 'Marcar como respondida'}
            </Button>
          )}
          {canPass && (
            <Button variant="secondary" icon={<SkipForward className="size-4" />} loading={pass.pending} onClick={() => pass.run()}>
              Passar a vez
            </Button>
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
            <Button variant="ghost" icon={<Square className="size-3.5" />} onClick={() => setConfirmEnd(true)}>
              Encerrar
            </Button>
          )}
        </div>
        <div className="flex justify-center">
          <ReactionBar />
        </div>

        {/* Celular: abas Chat / Locais */}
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
        <Panel className={cn('h-[300px] flex-col p-4', mobileTab === 'chat' ? 'flex' : 'hidden lg:flex')}>
          <div className="label-file mb-3 flex items-center gap-2 px-1">
            <MessageSquare className="size-3.5" /> Canal da sala
          </div>
          <ChatPanel myId={myId} className="flex-1" />
        </Panel>
        <Panel className={cn('h-[420px] p-4 lg:hidden', mobileTab === 'locais' ? 'flex' : 'hidden')}>
          <LocationsPanel pool={match.locationPool} isSpy={isSpy} canGuess className="flex-1" />
        </Panel>
      </section>

      <aside className="hidden space-y-5 lg:col-span-4 lg:block">
        <Panel className="p-5">
          <Timer endsAt={match.endsAt} remainingMs={match.remainingMs} totalMs={state.settings.roundMinutes * 60_000} />
          <div className="mt-4">
            <RolePeek role={role} shown={peek} onToggle={() => setPeek((v) => !v)} />
          </div>
          {isSpy && (
            <p className="mt-3 flex items-start gap-2 text-[12.5px] leading-snug text-violet">
              <MapPinned className="mt-px size-3.5 shrink-0" />
              Descobriu o local? Use a mira ao lado dele para arriscar.
            </p>
          )}
        </Panel>
        <Panel className="flex h-[480px] p-4">
          <LocationsPanel pool={match.locationPool} isSpy={isSpy} canGuess className="flex-1" />
        </Panel>
      </aside>

      {/* Papel no celular */}
      <div className="lg:hidden">
        <RolePeek role={role} shown={peek} onToggle={() => setPeek((v) => !v)} />
      </div>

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
