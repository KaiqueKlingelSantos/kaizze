import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { ResultReason } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { Button } from '@/components/ui/Button';
import { CornerMarks, Panel } from '@/components/ui/primitives';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn, formatDuration } from '@/lib/cn';
import { useGame } from '@/store/game';

const REASONS: Record<ResultReason, string> = {
  spy_caught: 'A votação acusou o espião.',
  wrong_accusation: 'A votação acusou um inocente.',
  no_consensus: 'Sem acusação definida a tempo.',
  spy_guessed: 'O espião descobriu o local.',
  spy_wrong_guess: 'O espião arriscou o local e errou.',
  spy_left: 'O espião abandonou a partida.',
};

const ease = [0.25, 1, 0.5, 1] as const;

export function ResultScreen() {
  const navigate = useNavigate();
  const { match, isHost, myId, byId, name, state } = useRoom();
  const role = useGame((s) => s.role);
  const leave = useGame((s) => s.leave);
  const again = useAction(() => request('game:start', {}));
  const toLobby = useAction(() => request('room:toLobby', {}));
  const result = match?.result;
  if (!result) return null;

  const investigatorsWon = result.winner === 'investigators';
  const iWasSpy = result.spyIds.includes(myId);
  const iWon = investigatorsWon !== iWasSpy && !!role;
  const maxVotes = Math.max(1, ...result.tally.map((t) => t.votes));
  const voteEntries = Object.entries(result.votes);
  const guessed = result.guessedLocationId ? match.locationPool.find((l) => l.id === result.guessedLocationId) : null;

  return (
    <div className="mx-auto max-w-[980px]">
      {/* Veredito */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center text-center"
      >
        <div className="label-file">Caso encerrado</div>
        <motion.h1
          initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.8, ease, delay: 0.1 }}
          className="mt-4 text-[clamp(36px,6.5vw,72px)] font-medium leading-[0.95] tracking-[-0.045em]"
        >
          {investigatorsWon ? (
            <>
              Investigadores <span className="font-serif font-normal italic text-signal">venceram.</span>
            </>
          ) : (
            <>
              {result.spyIds.length > 1 ? 'Os espiões' : 'O espião'}{' '}
              <span className="font-serif font-normal italic text-violet">
                {result.spyIds.length > 1 ? 'venceram.' : 'venceu.'}
              </span>
            </>
          )}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-4 text-[15px] text-fg-muted"
        >
          {REASONS[result.reason]}
          {role && (
            <span className={cn('ml-2 font-medium', iWon ? 'text-ok' : 'text-fg-subtle')}>
              {iWon ? 'Você venceu.' : 'Você perdeu.'}
            </span>
          )}
        </motion.p>
      </motion.div>

      {/* Revelações */}
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <Reveal delay={0.7} label={result.spyIds.length > 1 ? 'Os espiões eram' : 'O espião era'} tone="violet">
          <div className="flex flex-col gap-3">
            {result.spyIds.map((id) => {
              const p = byId.get(id);
              return (
                <div key={id} className="flex items-center gap-3">
                  {p ? <Avatar id={p.avatar} size={44} /> : <span className="size-11 rounded-[10px] bg-white/5" />}
                  <RedactReveal delay={1.0} className="text-[26px] font-medium tracking-[-0.025em]">
                    {name(id)}
                    {id === myId && <span className="ml-2 align-middle text-sm font-normal text-fg-subtle">(você)</span>}
                  </RedactReveal>
                </div>
              );
            })}
          </div>
        </Reveal>

        <Reveal delay={0.85} label="O local era" tone="signal">
          <RedactReveal delay={1.25} className="font-serif text-[40px] leading-none">
            {result.location.name}
          </RedactReveal>
          <div className="mt-2 text-[13px] text-fg-subtle">{result.location.category}</div>
          {guessed && (
            <div className="mt-3 text-[13px] text-fg-muted">
              Palpite do espião: <span className={result.reason === 'spy_guessed' ? 'text-ok' : 'text-danger'}>{guessed.name}</span>
            </div>
          )}
        </Reveal>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-12">
        {/* Votação */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 0.5, ease }}
          className="md:col-span-7"
        >
          <Panel className="h-full p-5 sm:p-6">
            <div className="label-file">Resultado da votação</div>
            {voteEntries.length === 0 ? (
              <p className="mt-4 text-sm text-fg-subtle">Nenhum voto registrado nesta partida.</p>
            ) : (
              <>
                <ul className="mt-5 space-y-3">
                  {result.tally
                    .filter((t) => t.votes > 0)
                    .map((t, i) => {
                      const spy = result.spyIds.includes(t.playerId);
                      return (
                        <li key={t.playerId} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 sm:grid-cols-[140px_1fr_28px]">
                          <span className="truncate text-[13.5px]">
                            {name(t.playerId)}
                            {spy && <span className="ml-1.5 text-[11px] text-violet">espião</span>}
                          </span>
                          <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(t.votes / maxVotes) * 100}%` }}
                              transition={{ delay: 1.7 + i * 0.08, duration: 0.6, ease }}
                              className={cn('h-full rounded-full', spy ? 'bg-violet' : 'bg-fg-subtle')}
                            />
                          </div>
                          <span className="text-right font-mono text-[13px] tabular-nums">{t.votes}</span>
                        </li>
                      );
                    })}
                </ul>
                <div className="mt-6 border-t border-[var(--line)] pt-4">
                  <div className="label-file mb-3">Quem votou em quem</div>
                  <ul className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
                    {voteEntries.map(([voter, target]) => (
                      <li key={voter} className="flex items-center gap-1.5 text-fg-muted">
                        <span className="truncate text-fg">{name(voter)}</span>
                        <span className="text-fg-subtle">→</span>
                        <span className={cn('truncate', result.spyIds.includes(target) ? 'text-violet' : '')}>{name(target)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </Panel>
        </motion.div>

        {/* Estatísticas */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.6, duration: 0.5, ease }}
          className="md:col-span-5"
        >
          <Panel className="h-full p-5 sm:p-6">
            <div className="label-file">Estatísticas da rodada</div>
            <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--line)]">
              <Stat label="Duração" value={formatDuration(result.stats.durationSec)} />
              <Stat label="Perguntas" value={String(result.stats.questions)} />
              <Stat label="Rodadas" value={String(result.stats.rounds)} />
              <Stat label="Votações" value={String(result.stats.votingRounds)} />
            </dl>
            <p className="mt-4 text-[12.5px] text-fg-subtle">
              {state.players.length} na sala · modo {state.settings.mode === 'classic' ? 'clássico' : 'sem funções'}
            </p>
          </Panel>
        </motion.div>
      </div>

      {/* Ações */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.9 }}
        className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center"
      >
        {isHost ? (
          <>
            <Button variant="secondary" size="lg" icon={<ArrowLeft className="size-4" />} loading={toLobby.pending} onClick={() => toLobby.run()}>
              Voltar ao lobby da sala
            </Button>
            <Button
              variant="primary"
              size="lg"
              icon={<RotateCcw className="size-4" />}
              loading={again.pending}
              disabled={state.players.length < 3}
              onClick={() => again.run()}
            >
              Jogar novamente
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              size="lg"
              icon={<ArrowLeft className="size-4" />}
              onClick={async () => {
                await leave();
                navigate('/jogar');
              }}
            >
              Voltar ao lobby
            </Button>
            <Button variant="primary" size="lg" icon={<RotateCcw className="size-4" />} disabled>
              Jogar novamente — aguardando anfitrião
            </Button>
          </>
        )}
      </motion.div>
    </div>
  );
}

function Reveal({ label, children, delay, tone }: { label: string; children: React.ReactNode; delay: number; tone: 'signal' | 'violet' }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.6, ease }}>
      <div className="relative h-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-ink-900/70 p-6">
        <CornerMarks tone="signal" className="m-2.5" />
        <div
          aria-hidden
          className={cn('pointer-events-none absolute -right-16 -top-16 size-48 rounded-full blur-3xl', tone === 'signal' ? 'bg-signal/12' : 'bg-violet/15')}
        />
        <div className={cn('label-file relative', tone === 'signal' ? '!text-signal' : '!text-violet')}>{label}</div>
        <div className="relative mt-5">{children}</div>
      </div>
    </motion.div>
  );
}

/** Texto que surge debaixo de uma tarja de censura. */
function RedactReveal({ children, delay, className }: { children: React.ReactNode; delay: number; className?: string }) {
  return (
    <span className={cn('relative inline-block', className)}>
      {children}
      <motion.span
        aria-hidden
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ delay, duration: 0.55, ease: [0.7, 0, 0.3, 1] }}
        className="absolute inset-y-[8%] -inset-x-1 origin-right rounded-[3px] bg-fg"
      />
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-ink-950/80 p-4">
      <dt className="label-file !text-[10px]">{label}</dt>
      <dd className="mt-1.5 font-mono text-[20px] tabular-nums">{value}</dd>
    </div>
  );
}
