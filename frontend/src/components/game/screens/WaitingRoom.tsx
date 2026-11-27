import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, Copy, Link2, Play, UserMinus } from 'lucide-react';
import { LIMITS } from '@kaizze/shared';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { PlayerRow } from '@/components/game/PlayerRow';
import { SettingsPanel } from '@/components/game/SettingsPanel';
import { ChatPanel } from '@/components/game/ChatPanel';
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

  const count = state.players.length;
  const missing = Math.max(0, LIMITS.players.min - count);
  const offline = state.players.filter((p) => !p.connected).length;
  const inviteUrl = `${window.location.origin}/sala/${state.code}`;

  const doCopy = async (kind: 'link' | 'code') => {
    const ok = await copy(kind === 'link' ? inviteUrl : state.code);
    if (!ok) return toast.error('Não foi possível copiar. Selecione e copie manualmente.');
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  };

  const emptySlots = Math.max(0, state.settings.maxPlayers - count);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {/* Código da sala */}
        <Panel className="overflow-hidden p-5 sm:p-7" marks>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="label-file">Código da sala</div>
              <div
                className="mt-3 select-all font-mono text-[40px] font-medium leading-none tracking-[0.2em] sm:text-[52px]"
                aria-label={`Código ${state.code.split('').join(' ')}`}
              >
                {splitCode(state.code)}
              </div>
              <p className="mt-3 text-[13px] text-fg-subtle">Compartilhe o link ou dite o código para seus amigos.</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="md"
                icon={copied === 'link' ? <Check className="size-4" /> : <Link2 className="size-4" />}
                onClick={() => doCopy('link')}
              >
                {copied === 'link' ? 'Copiado' : 'Copiar convite'}
              </Button>
              <Button
                variant="secondary"
                size="md"
                aria-label="Copiar código"
                icon={copied === 'code' ? <Check className="size-4" /> : <Copy className="size-4" />}
                onClick={() => doCopy('code')}
              />
            </div>
          </div>
        </Panel>

        {/* Participantes */}
        <Panel className="p-3 sm:p-4">
          <div className="flex items-center justify-between px-2 pb-3 pt-1">
            <div className="label-file">Agentes na sala</div>
            <span className="font-mono text-[12px] tabular-nums text-fg-muted">
              {count}
              <span className="text-fg-subtle">/{state.settings.maxPlayers}</span>
            </span>
          </div>
          <ul className="space-y-1">
            <AnimatePresence initial={false}>
              {state.players.map((p) => (
                <motion.li
                  key={p.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                >
                  <PlayerRow
                    player={p}
                    isMe={p.id === myId}
                    meta={p.isHost ? (p.connected ? 'Anfitrião · online' : 'Anfitrião · reconectando…') : undefined}
                    trailing={
                      isHost &&
                      p.id !== myId && (
                        <button
                          onClick={() => kick.run(p.id)}
                          className="grid size-8 place-items-center rounded-lg text-fg-subtle opacity-70 transition hover:bg-danger/10 hover:text-danger hover:opacity-100"
                          aria-label={`Remover ${p.nickname}`}
                          title="Remover da sala"
                        >
                          <UserMinus className="size-4" />
                        </button>
                      )
                    }
                  />
                </motion.li>
              ))}
            </AnimatePresence>
            {Array.from({ length: Math.min(emptySlots, 4) }).map((_, i) => (
              <li
                key={`empty-${i}`}
                className="flex items-center gap-3 rounded-xl border border-dashed border-white/[0.07] px-3 py-2.5"
              >
                <span className="size-9 rounded-[10px] border border-dashed border-white/10" />
                <span className="text-[13.5px] text-fg-subtle">Vaga aberta</span>
              </li>
            ))}
            {emptySlots > 4 && <li className="px-3 pt-1 text-xs text-fg-subtle">+ {emptySlots - 4} vagas</li>}
          </ul>
        </Panel>

        {/* Início */}
        <Panel flat className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3 text-sm">
            {missing > 0 ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
                <span>
                  Faltam <strong className="font-medium text-warn">{missing}</strong> {missing === 1 ? 'jogador' : 'jogadores'} para
                  começar. Mínimo de {LIMITS.players.min}.
                </span>
              </>
            ) : offline > 0 ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
                <span>Aguardando {offline} {offline === 1 ? 'jogador reconectar' : 'jogadores reconectarem'}.</span>
              </>
            ) : isHost ? (
              <span className="text-fg-muted">Todos prontos. Combine a chamada de voz e inicie quando quiser.</span>
            ) : (
              <span className="text-fg-muted">
                Aguardando o anfitrião iniciar<span className="animate-blink">_</span>
              </span>
            )}
          </div>
          {isHost && (
            <Button
              variant="primary"
              size="lg"
              icon={<Play className="size-4" />}
              disabled={missing > 0 || offline > 0}
              loading={start.pending}
              onClick={() => start.run()}
              className="shrink-0"
            >
              Iniciar partida
            </Button>
          )}
        </Panel>
      </div>

      <div className="space-y-6 lg:col-span-5">
        <SettingsPanel settings={state.settings} editable={isHost} playerCount={count} />
        <Panel className="flex h-[300px] flex-col p-4">
          <div className="label-file mb-3 px-1">Canal da sala</div>
          <ChatPanel myId={myId} className="flex-1" />
        </Panel>
      </div>
    </div>
  );
}
