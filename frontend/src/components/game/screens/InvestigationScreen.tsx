import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCheck, Eye, EyeOff, Gavel, History, MapPinned, MessageSquare, SkipForward, Square } from 'lucide-react';
import { HistoryPanel } from '@/components/game/HistoryPanel';
import { secretTerms } from '@/lib/secret';
import { OverflowMenu, type MenuItem } from '@/components/ui/Menu';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Panel, Segmented } from '@/components/ui/primitives';
import { ChatPanel } from '@/components/game/ChatPanel';
import { LocationsPanel } from '@/components/game/LocationsPanel';
import { RolePeek } from '@/components/game/RoleCard';
import { Timer } from '@/components/game/Timer';
import { TableScene, type Note } from '@/components/game/TableScene';
import { ReactionBar } from '@/components/game/ReactionBar';
import { QAComposer } from '@/components/game/QAComposer';
import { HowToAsk } from '@/components/game/HowToAsk';
import { Table3DSlot, TableModeToggle } from '@/components/game/table3d/Table3DSlot';
import { hasWebGL } from '@/lib/webgl';
import { storage } from '@/lib/storage';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { useCountdown } from '@/hooks/useCountdown';
import { useTickSound } from '@/hooks/useGameAudio';
import { request } from '@/lib/socket';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/game';
import { usePlayerColors } from '@/hooks/usePlayerColor';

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
  const colors = usePlayerColors();
  const [peek, setPeek] = useState(false);
  const [mobileTab, setMobileTab] = useState<'chat' | 'locais' | 'historico'>('chat');
  const [deskTab, setDeskTab] = useState<'chat' | 'historico'>('chat');
  const [confirmVote, setConfirmVote] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const callVote = useAction(() => request('game:callVote', {}));
  const endMatch = useAction(() => request('game:end', {}));
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const ask = useAction(async (targetId: string, text?: string) => {
    await request('game:ask', text ? { targetId, text } : { targetId });
    setPendingTarget(null);
  });
  const answered = useAction((text?: string) => request('game:answered', text ? { text } : {}));
  const pass = useAction(() => request('game:pass', {}));
  const { notes, toggle } = useNotes(match?.id ?? 'none');
  const [can3d] = useState(hasWebGL);
  const [use3d, setUse3d] = useState(() => can3d && storage.table3d.get());
  const switch3d = useCallback((on: boolean) => {
    setUse3d(on);
    storage.table3d.set(on);
  }, []);
  const fail3d = useCallback(() => switch3d(false), [switch3d]);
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

  const textMode = state.settings.textMode;
  const headline = turn.question
    ? `“${turn.question}”`
    : turn.targetId
    ? iAnswer
      ? 'Sua vez de responder!'
      : `${name(turn.askerId)} pergunta para ${name(turn.targetId)}`
    : iAsk
      ? 'Sua vez de perguntar!'
      : `${name(turn.askerId)} vai perguntar`;
  const subline = turn.question
    ? `${name(turn.askerId)} pergunta para ${iAnswer ? 'você' : name(turn.targetId)}`
    : turn.targetId
    ? iAnswer
      ? 'Responda em voz alta — sem entregar o local.'
      : 'Observe a resposta com atenção.'
    : iAsk
      ? textMode
        ? 'Toque em um agente e escreva a pergunta.'
        : 'Toque em um agente para escolher quem responde.'
      : 'Aguardando a escolha de quem responde.';

  const tableProps = {
    players: participants,
    turn,
    myId,
    choosable,
    onChoose: (id: string) => (textMode ? setPendingTarget(id) : !ask.pending && ask.run(id)),
    notes,
    onToggleNote: toggle,
    headline,
    subline,
  };

  // Ação principal em destaque; o resto vai para o menu "⋯".
  const canMarkAnswered = !!turn.targetId && !(textMode && iAnswer) && (iAnswer || iAsk || isHost);
  const markLabel = textMode ? 'Encerrar sem resposta' : 'Marcar como respondida';
  const primary =
    canMarkAnswered && iAnswer ? (
      <Button variant="primary" size="lg" icon={<CheckCheck className="size-4" />} loading={answered.pending} onClick={() => answered.run()} aria-label="Respondi — minha vez de perguntar">
        <span className="lg:hidden">Respondi</span>
        <span className="hidden lg:inline">Respondi — minha vez de perguntar</span>
      </Button>
    ) : canMarkAnswered && iAsk ? (
      <Button variant="secondary" icon={<CheckCheck className="size-4" />} loading={answered.pending} onClick={() => answered.run()}>
        {markLabel}
      </Button>
    ) : null;
  const showPassInline = canPass && iAsk && !turn.targetId;
  const menu: MenuItem[] = [];
  if (canMarkAnswered && !iAnswer && !iAsk) menu.push({ label: markLabel, icon: <CheckCheck className="size-4" />, onSelect: () => answered.run() });
  if (canPass && !showPassInline) menu.push({ label: 'Passar a vez', icon: <SkipForward className="size-4" />, onSelect: () => pass.run() });
  if (isHost) menu.push({ label: 'Encerrar partida', icon: <Square className="size-3.5" />, tone: 'danger', onSelect: () => setConfirmEnd(true) });

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <section className="min-w-0 space-y-4 pb-24 lg:col-span-8 lg:pb-0">
        {/* Celular: barra fixa com tempo, rodada e papel */}
        <div className="sticky top-14 z-30 -mx-4 flex items-center gap-3 border-b border-[var(--line)] bg-ink-950/95 px-4 py-2 sm:-mx-6 sm:px-6 lg:hidden">
          <Timer compact endsAt={match.endsAt} remainingMs={match.remainingMs} totalMs={state.settings.roundMinutes * 60_000} />
          <span className="text-[13px] font-semibold text-fg-subtle">
            R{turn.round}, vez {turn.turnCount + 1}
          </span>
          {role && (
            <button
              type="button"
              onClick={() => setPeek((v) => !v)}
              aria-pressed={peek}
              aria-label={peek ? 'Esconder meu papel' : 'Ver meu papel'}
              className="ml-auto flex min-h-10 min-w-0 items-center gap-2 rounded-[8px] bg-paper/[0.06] py-1.5 pl-3 pr-2.5 text-[13px] ring-1 ring-paper/15"
            >
              <span className="min-w-0 truncate">
                {peek ? (
                  isSpy ? <span className="text-spy">Espião</span> : <span className="font-semibold">{role.role === 'investigator' ? role.location.name : ''}</span>
                ) : (
                  <span className="text-fg-muted">Meu papel</span>
                )}
              </span>
              {peek ? <EyeOff className="size-4 shrink-0 text-fg-muted" /> : <Eye className="size-4 shrink-0 text-fg-muted" />}
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-1">
          <TableModeToggle available={can3d} on={use3d} onChange={switch3d} />
          <HowToAsk />
        </div>

        {use3d ? <Table3DSlot {...tableProps} onFail={fail3d} fallback={<TableScene {...tableProps} />} /> : <TableScene {...tableProps} />}

        {/* Modo texto: escrever a pergunta / a resposta */}
        {textMode && iAsk && !turn.targetId && pendingTarget && (
          <QAComposer
            key={pendingTarget}
            label={`Sua pergunta para ${name(pendingTarget)}`}
            placeholder="Ex.: Que cheiro você sente aqui?"
            submitLabel="Perguntar"
            pending={ask.pending}
            onSubmit={(text) => ask.run(pendingTarget, text)}
            onCancel={() => setPendingTarget(null)}
          />
        )}
        {textMode && iAnswer && turn.question && (
          <QAComposer
            key={`a-${turn.turnCount}`}
            label="Sua resposta"
            placeholder="Responda sem entregar o local…"
            submitLabel="Responder"
            tone="spy"
            pending={answered.pending}
            onSubmit={(text) => answered.run(text)}
          />
        )}
        {textMode && turn.lastExchange && (
          <div className="mx-auto w-full max-w-[620px] rounded-[var(--radius-card)] bg-ink-950/80 px-4 py-3 text-[14px] ring-1 ring-paper/10">
            <div className="text-[13px] font-semibold text-fg-subtle">Última troca</div>
            <p className="mt-1">
              <b style={{ color: colors[turn.lastExchange.askerId] }}>{name(turn.lastExchange.askerId)}:</b> {turn.lastExchange.question}
            </p>
            <p className="mt-0.5">
              <b style={{ color: colors[turn.lastExchange.targetId] }}>{name(turn.lastExchange.targetId)}:</b>{' '}
              {turn.lastExchange.answer ?? <span className="text-fg-subtle">(sem resposta)</span>}
            </p>
          </div>
        )}

        {/* Ações do turno: no celular ficam fixas embaixo, ao alcance do polegar */}
        <TurnActions>
          {primary}
          {showPassInline && (
            <Button variant="secondary" icon={<SkipForward className="size-4" />} loading={pass.pending} onClick={() => pass.run()} aria-label="Passar a vez">
              <span className="lg:hidden">Passar</span>
              <span className="hidden lg:inline">Passar a vez</span>
            </Button>
          )}
          {state.settings.allowEarlyVote && (
            <Button
              variant="secondary"
              icon={<Gavel className="size-4" />}
              disabled={!canCallVote}
              onClick={() => setConfirmVote(true)}
              title={canCallVote ? undefined : 'Você já convocou uma votação nesta partida'}
              aria-label="Convocar votação"
            >
              <span className="lg:hidden">Votação</span>
              <span className="hidden lg:inline">Convocar votação</span>
            </Button>
          )}
          <OverflowMenu items={menu} />
        </TurnActions>
        <div className="flex justify-center">
          <ReactionBar />
        </div>

        {/* Celular: abas Chat / Locais / Histórico */}
        <div className="lg:hidden">
          <Segmented
            className="w-full"
            value={mobileTab}
            onChange={setMobileTab}
            options={[
              { value: 'chat', label: 'Chat' },
              { value: 'locais', label: `${secretTerms(state.settings.mode).plural} (${match.locationPool.length})` },
              { value: 'historico', label: `Histórico (${match.history.length})` },
            ]}
          />
        </div>
        <Panel className={cn('h-[300px] flex-col p-4', mobileTab === 'chat' ? 'flex' : 'hidden', textMode || deskTab !== 'chat' ? 'lg:hidden' : 'lg:flex')}>
          <div className={cn('label-file mb-3 flex items-center gap-2 px-1', !textMode && 'lg:hidden')}>
            <MessageSquare className="size-3.5" /> Canal da sala
          </div>
          {!textMode && <PanelTabs value={deskTab} onChange={setDeskTab} historyCount={match.history.length} />}
          <ChatPanel myId={myId} className="flex-1" />
        </Panel>
        <Panel
          className={cn(
            'h-[300px] flex-col p-4',
            mobileTab === 'historico' ? 'flex' : 'hidden',
            textMode || deskTab === 'historico' ? 'lg:flex' : 'lg:hidden',
          )}
        >
          <div className={cn('label-file mb-3 flex items-center gap-2 px-1', !textMode && 'lg:hidden')}>
            <History className="size-3.5" /> Histórico da rodada
          </div>
          {!textMode && <PanelTabs value={deskTab} onChange={setDeskTab} historyCount={match.history.length} />}
          <HistoryPanel history={match.history} byId={byId} participantIds={match.participantIds} myId={myId} follow className="flex-1" />
        </Panel>
        <Panel className={cn('h-[420px] p-4 lg:hidden', mobileTab === 'locais' ? 'flex' : 'hidden')}>
          <LocationsPanel pool={match.locationPool} isSpy={isSpy} canGuess mode={state.settings.mode} className="flex-1" />
        </Panel>
      </section>

      <aside className="hidden min-w-0 space-y-5 lg:col-span-4 lg:block">
        <Panel className="p-5">
          <Timer endsAt={match.endsAt} remainingMs={match.remainingMs} totalMs={state.settings.roundMinutes * 60_000} />
          <div className="mt-4">
            <RolePeek role={role} shown={peek} onToggle={() => setPeek((v) => !v)} />
          </div>
          {isSpy && (
            <p className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-spy">
              <MapPinned className="mt-px size-3.5 shrink-0" />
              {secretTerms(state.settings.mode).spyHint}
            </p>
          )}
        </Panel>
        {textMode && (
          <Panel className="flex h-[300px] flex-col p-4">
            <div className="label-file mb-3 flex items-center gap-2 px-1">
              <MessageSquare className="size-3.5" /> Canal da sala
            </div>
            <ChatPanel myId={myId} className="flex-1" />
          </Panel>
        )}
        <Panel className={cn('flex p-4', textMode ? 'h-[360px]' : 'h-[480px]')}>
          <LocationsPanel pool={match.locationPool} isSpy={isSpy} canGuess mode={state.settings.mode} className="flex-1" />
        </Panel>
      </aside>

      <Dialog
        open={confirmVote}
        onClose={() => setConfirmVote(false)}
        title="Convocar votação antecipada?"
        description="O cronômetro pausa e todos votam em quem acham que é o espião. Só vale acusação com mais da metade dos votos; se acusarem um inocente, o espião vence. Você só pode convocar uma vez por partida."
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

/** Barra de ações: inline no computador, fixa no rodapé no celular. */
function TurnActions({ children }: { children: React.ReactNode }) {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const on = () => setMobile(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  if (!mobile) return <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>;
  // Portal: ancestrais animados com transform quebrariam o position: fixed.
  return createPortal(
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-ink-950/95 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
      <div className="mx-auto flex max-w-[640px] items-center justify-center gap-2 [&>button:first-child]:flex-1">{children}</div>
    </div>,
    document.body,
  );
}

/** Abas do painel inferior no computador: conversa ou histórico. */
function PanelTabs({
  value,
  onChange,
  historyCount,
}: {
  value: 'chat' | 'historico';
  onChange: (v: 'chat' | 'historico') => void;
  historyCount: number;
}) {
  const tab = (v: 'chat' | 'historico', label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={value === v}
      onClick={() => onChange(v)}
      className={cn(
        'label-file flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 transition-colors',
        value === v ? 'bg-paper/10 !text-fg' : '!text-fg-subtle hover:!text-fg-muted',
      )}
    >
      {icon}
      {label}
    </button>
  );
  return (
    <div role="tablist" className="-mt-1 mb-2.5 hidden items-center gap-1 lg:flex">
      {tab('chat', 'Canal da sala', <MessageSquare className="size-3.5" />)}
      {tab('historico', historyCount ? `Histórico (${historyCount})` : 'Histórico', <History className="size-3.5" />)}
    </div>
  );
}
