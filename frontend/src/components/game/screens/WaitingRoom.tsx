import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, Copy, Crown, Link2, Play, RotateCcw, X } from 'lucide-react';
import { LIMITS } from '@kaizze/shared';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/brand/Avatar';
import { Character } from '@/components/game/Character';
import { titleLabel } from '@/lib/cosmetics';
import { SettingsPanel } from '@/components/game/SettingsPanel';
import { ChatPanel } from '@/components/game/ChatPanel';
import { Scoreboard } from '@/components/game/Scoreboard';
import { ReactionBar } from '@/components/game/ReactionBar';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { splitCode } from '@/lib/cn';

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

  const doCopy = async (kind: 'link' | 'code') => {
    const ok = await copy(kind === 'link' ? inviteUrl : state.code);
    if (!ok) return toast.error('Não foi possível copiar. Selecione e copie manualmente.');
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Palco: os agentes reunidos */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#141b33]/85 shadow-[0_8px_0_rgb(4_6_14/0.6)] ring-1 ring-white/10">
        <div className="flex flex-col gap-5 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <div className="label-file">Código da sala</div>
            <div className="mt-1 select-all font-display text-[38px] font-extrabold leading-none tracking-[0.18em] sm:text-[46px]">
              {splitCode(state.code)}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="primary"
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
          <span className="absolute right-4 top-4 z-10 rounded-full bg-ink-950/80 px-3 py-1 font-display text-[13px] font-bold ring-1 ring-white/10 sm:right-6">
            {count}/{state.settings.maxPlayers} agentes
          </span>
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-full w-[70%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgb(255_233_168/0.14),transparent_70%)]" />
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
                    <span className="absolute -top-7 left-1/2 z-10 -translate-x-1/2 text-warn" title="Anfitrião">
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
                        <span className="rounded-full bg-warn/10 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-warn">
                          {titleLabel(p.cosmetics?.title)}
                        </span>
                      ) : undefined
                    }
                  />
                  {isHost && p.id !== myId && (
                    <button
                      onClick={() => kick.run(p.id)}
                      className="absolute -right-2 -top-2 z-10 grid size-7 place-items-center rounded-full bg-danger text-white opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-80"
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
                <div className="relative grid size-[86px] place-items-center overflow-hidden rounded-[22px] border-2 border-dashed border-white/25">
                  <Avatar id="agente" bare size={86} className="absolute -bottom-1 opacity-40 grayscale" />
                  <span className="relative font-display text-3xl font-extrabold text-white/70">?</span>
                </div>
                <div className="mt-2 rounded-full px-2.5 py-0.5 text-[13px] font-semibold text-fg-subtle">Vaga aberta</div>
              </div>
            ))}
          </div>
          {/* Piso do palco */}
          <div className="h-4 rounded-t-[50%] bg-[#0e1326]" />
        </div>

        <div className="flex flex-col items-center gap-4 border-t border-white/10 bg-ink-950/50 p-4 sm:flex-row sm:justify-between sm:p-5">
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

      <div className="grid gap-6 lg:grid-cols-12">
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
