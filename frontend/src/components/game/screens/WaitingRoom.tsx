import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, Copy, Crown, Link2, Play, RotateCcw, X } from 'lucide-react';
import { LIMITS } from '@kaizze/shared';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/brand/Avatar';
import { Character, NamePlate } from '@/components/game/Character';
import { BODY_FOR } from '@/components/game/table3d/avatars3d';
import { Stage3DSlot, Stage3DToggle, useStage3d } from '@/components/game/table3d/Stage3DSlot';
import { usePlayerColors } from '@/hooks/usePlayerColor';
import { titleLabel } from '@/lib/cosmetics';
import { SettingsPanel } from '@/components/game/SettingsPanel';
import { ChatPanel } from '@/components/game/ChatPanel';
import { Scoreboard } from '@/components/game/Scoreboard';
import { ReactionBar } from '@/components/game/ReactionBar';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn, splitCode } from '@/lib/cn';
import { track } from '@/lib/track';

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function WaitingRoom() {
  const { state, isHost, myId } = useRoom();
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);
  const start = useAction(() => request('game:start', {}));
  const kick = useAction((targetId: string) => request('room:kick', { targetId }));
  const reset = useAction(() => request('room:resetScores', {}));

  const count = state.players.length;
  const missing = Math.max(0, LIMITS.players.min - count);
  const offline = state.players.filter((p) => !p.connected).length;
  const inviteUrl = `${window.location.origin}/sala/${state.code}`;
  const openSlots = Math.max(0, state.settings.maxPlayers - count);
  const hasScores = Object.values(state.scores).some((v) => v > 0);
  const s3d = useStage3d();
  // Se o 3D falhar aqui, a sala fica no 2D até recarregar (a preferência não muda).
  const [failed, setFailed] = useState(false);
  const show3d = s3d.on && !failed;
  const colors = usePlayerColors();
  const figures = useMemo(() => state.players.map((p) => ({ id: p.id, body: BODY_FOR[p.avatar], away: !p.connected })), [state.players]);
  const byId = useMemo(() => new Map(state.players.map((p) => [p.id, p])), [state.players]);

  const doCopy = async (kind: 'link' | 'code') => {
    const ok = await copy(kind === 'link' ? inviteUrl : state.code);
    if (!ok) return toast.error('Não foi possível copiar. Selecione e copie manualmente.');
    track('invite_sent');
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  };

  // A fila 2D de sempre: reserva do 3D e o que aparece com ele desligado.
  const lineup = (
    <div className="relative flex flex-wrap items-end justify-center gap-x-5 gap-y-10 pb-6 sm:gap-x-8">
      <AnimatePresence initial={false}>
        {state.players.map((p) => (
          <motion.div
            key={p.id}
            layout
            initial={{ opacity: 0, y: 40, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="group relative"
          >
            {p.isHost && (
              <span className="absolute -top-7 left-1/2 z-10 -translate-x-1/2 text-paper" title="Anfitrião">
                <Crown className="size-6 drop-shadow" fill="currentColor" />
              </span>
            )}
            <Character
              playerId={p.id}
              avatar={p.avatar}
              size={86}
              mood={p.connected ? 'idle' : 'away'}
              label={p.id === myId ? `${p.nickname} (você)` : p.nickname}
              cosmetics={p.cosmetics}
              sublabel={
                !p.connected ? (
                  'Reconectando…'
                ) : titleLabel(p.cosmetics?.title) ? (
                  <span className="text-[12.5px] font-semibold text-fg-subtle">
                    {titleLabel(p.cosmetics?.title)}
                  </span>
                ) : undefined
              }
            />
            {isHost && p.id !== myId && (
              <button
                onClick={() => kick.run(p.id)}
                className="kz-hit absolute -right-2 -top-2 z-10 grid size-8 place-items-center rounded-full bg-danger-fill text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-90"
                aria-label={`Remover ${p.nickname}`}
                title="Remover da sala"
              >
                <X className="size-4" />
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
      {Array.from({ length: Math.min(openSlots, 4) }).map((_, i) => (
        <div key={`open-${i}`} className="flex flex-col items-center opacity-40">
          <div className="relative grid size-[86px] place-items-center overflow-hidden rounded-[14px] border-2 border-dashed border-paper/25">
            <Avatar id="agente" bare size={86} className="absolute -bottom-1 opacity-40 grayscale" />
            <span className="relative font-display text-3xl font-extrabold text-paper/70">?</span>
          </div>
          <div className="mt-2 rounded-full px-2.5 py-0.5 text-[13px] font-semibold text-fg-subtle">Vaga aberta</div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Palco: os agentes reunidos */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-ink-900/90 ring-1 ring-paper/10">
        <div className="flex flex-col gap-5 border-b border-[var(--line)] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          {/* Etiqueta de evidência: fácil de ditar numa chamada */}
          <div className="doc w-fit -rotate-1 px-4 py-3 sm:px-5">
            <div className="text-[13px] text-fg-subtle">Código da sala</div>
            <div className="mt-1 select-all font-code text-[36px] leading-none sm:text-[44px]">{splitCode(state.code)}</div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              icon={copied === 'link' ? <Check className="size-4" /> : <Link2 className="size-4" />}
              onClick={() => doCopy('link')}
            >
              {copied === 'link' ? 'Copiado!' : 'Copiar convite'}
            </Button>
            <Button
              variant="secondary"
              aria-label="Copiar código"
              icon={copied === 'code' ? <Check className="size-4" /> : <Copy className="size-4" />}
              onClick={() => doCopy('code')}
            />
          </div>
        </div>

        <div className="relative px-4 pb-0 pt-12 sm:px-8">
          <Stage3DToggle available={s3d.available && !failed} on={s3d.on} onChange={s3d.setOn} why={failed ? 'O 3D falhou neste aparelho; recarregue a página para tentar de novo.' : s3d.why} className="absolute left-4 top-4 z-10 sm:left-6" />
          <span className="absolute right-4 top-4 z-10 rounded-full bg-ink-950/80 px-3 py-1 text-[13px] font-bold ring-1 ring-paper/15 sm:right-6">
            {count}/{state.settings.maxPlayers} agentes
          </span>
          {/* Régua de altura da fila de suspeitos */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-3 top-6 bg-[repeating-linear-gradient(0deg,rgb(237_240_251/0.09)_0_1px,transparent_1px_22px)]"
          >
            {['1,2', '1,4', '1,6', '1,8'].map((m, i) => (
              <span key={m} className="absolute left-3 hidden font-code text-[12px] text-fg-subtle sm:block" style={{ bottom: 44 * (i + 1) - 7 }}>
                {m}
              </span>
            ))}
          </div>
          {show3d ? (
            <Stage3DSlot
              mode="lineup"
              figures={figures}
              open={Math.min(openSlots, 4)}
              fallback={lineup}
              onFail={() => setFailed(true)}
              renderHead={(id) => {
                const p = byId.get(id);
                if (!p) return null;
                if (p.isHost)
                  return (
                    <span className="block pb-1 text-paper" title="Anfitrião">
                      <Crown className="size-6 drop-shadow" fill="currentColor" />
                    </span>
                  );
                // Remover fica em cima da cabeça: o anfitrião (que tem a coroa) nunca é removido.
                return isHost && p.id !== myId ? (
                  <button
                    onClick={() => kick.run(p.id)}
                    className="kz-hit pointer-events-auto relative mb-1 grid size-8 place-items-center rounded-full bg-danger-fill text-white opacity-80 transition-opacity hover:opacity-100 focus:opacity-100"
                    aria-label={`Remover ${p.nickname}`}
                    title="Remover da sala"
                  >
                    <X className="size-4" />
                  </button>
                ) : null;
              }}
              renderTag={(id) => {
                const p = byId.get(id);
                if (!p) return null;
                const title = titleLabel(p.cosmetics?.title);
                return (
                  <>
                    <NamePlate color={colors[p.id]} fluid squeeze className={cn(!p.connected && 'opacity-60')}>
                      {p.id === myId ? `${p.nickname} (você)` : p.nickname}
                    </NamePlate>
                    {!p.connected ? (
                      <div className="mt-1 max-w-full truncate text-[13px] font-semibold text-fg-muted">Reconectando…</div>
                    ) : title ? (
                      <div className="mt-1 max-w-full truncate text-[12.5px] font-semibold text-fg-subtle">{title}</div>
                    ) : null}
                  </>
                );
              }}
            />
          ) : (
            lineup
          )}
          {/* Piso */}
          <div className="relative h-3 bg-ink-950" />
        </div>

        <div className="flex flex-col items-center gap-4 border-t border-[var(--line)] bg-ink-950/60 p-4 sm:flex-row sm:justify-between sm:p-5">
          <div className="flex items-start gap-3 text-sm">
            {missing > 0 ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
                <span>
                  Faltam <strong className="font-semibold text-warn">{missing}</strong> {missing === 1 ? 'agente' : 'agentes'} para começar
                  (mínimo {LIMITS.players.min}). Mande o convite!
                </span>
              </>
            ) : offline > 0 ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
                <span>Aguardando {offline} {offline === 1 ? 'agente reconectar' : 'agentes reconectarem'}.</span>
              </>
            ) : isHost ? (
              <span className="text-fg-muted">Todos prontos. Abram a chamada de voz e comecem!</span>
            ) : (
              <span className="text-fg-muted">
                Aguardando o anfitrião iniciar<span className="animate-blink">_</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <ReactionBar />
            {isHost && (
              <Button
                variant="primary"
                size="lg"
                icon={<Play className="size-4" fill="currentColor" />}
                disabled={missing > 0 || offline > 0}
                loading={start.pending}
                onClick={() => start.run()}
              >
                Iniciar partida
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SettingsPanel settings={state.settings} editable={isHost} playerCount={count} />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <Scoreboard
            players={state.players}
            scores={state.scores}
            myId={myId}
            action={
              isHost && hasScores ? (
                <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" />} loading={reset.pending} onClick={() => reset.run()}>
                  Zerar
                </Button>
              ) : undefined
            }
          />
          <Panel className="flex h-[300px] flex-col p-4">
            <div className="label-file mb-3 px-1">Canal da sala</div>
            <ChatPanel myId={myId} className="flex-1" />
          </Panel>
        </div>
      </div>
    </div>
  );
}
