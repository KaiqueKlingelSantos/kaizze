import { useNavigate } from 'react-router-dom';
import { LocationScene } from '@/components/game/LocationArt';
import { motion } from 'motion/react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { ResultReason } from '@kaizze/shared';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/primitives';
import { Character } from '@/components/game/Character';
import { Confetti } from '@/components/game/Confetti';
import { Scoreboard } from '@/components/game/Scoreboard';
import { ReactionBar } from '@/components/game/ReactionBar';
import { HistoryPanel } from '@/components/game/HistoryPanel';
import { ShareResult } from '@/components/game/ShareResult';
import { pickMvp } from '@/lib/mvp';
import { isChampionId } from '@/lib/secret';
import { Medal } from 'lucide-react';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { request } from '@/lib/socket';
import { cn, formatDuration } from '@/lib/cn';
import { TarjaText } from '@/components/game/CaseCard';
import { useEffect, useState } from 'react';
import { useGame } from '@/store/game';
import { profileGain } from '@/lib/profileGain';
import { storage } from '@/lib/storage';
import { PROFILE_MATCH_MIN } from '@kaizze/shared';

const REASONS: Record<ResultReason, string> = {
  spy_caught: 'A votação desmascarou o espião.',
  wrong_accusation: 'A votação acusou um inocente.',
  no_consensus: 'Ninguém foi acusado a tempo.',
  spy_guessed: 'O espião descobriu o local secreto.',
  spy_wrong_guess: 'O espião arriscou o local e errou.',
  spy_left: 'O espião abandonou a partida.',
  spy_last_guess: 'Descoberto, o espião acertou o local na última chance!',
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
  // A tarja do local recolhe depois que o carimbo bate (~1,6 s).
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setLifted(true), 1600);
    return () => window.clearTimeout(id);
  }, []);
  if (!result) return null;

  const investigatorsWon = result.winner === 'investigators';
  const iWasSpy = result.spyIds.includes(myId);
  const iWon = !!role && investigatorsWon !== iWasSpy;
  const maxVotes = Math.max(1, ...result.tally.map((t) => t.votes));
  const voteEntries = Object.entries(result.votes);
  const mvp = pickMvp(result, match.history, match.participantIds);
  const guessed = result.guessedLocationId ? match.locationPool.find((l) => l.id === result.guessedLocationId) : null;

  return (
    <div className="mx-auto max-w-[1040px]">
      {iWon && <Confetti />}

      {/* Revelação do espião com carimbo */}
      <div className="flex flex-col items-center text-center">
        <div className="text-[13px] font-semibold text-fg-muted">Caso encerrado</div>
        <div className="relative mt-6 flex flex-wrap items-end justify-center gap-8">
          {result.spyIds.map((id, i) => {
            const p = byId.get(id);
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 30, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.15, type: 'spring', stiffness: 220, damping: 18 }}
                className="relative"
              >
                <Character
                  playerId={id}
                  avatar={p?.avatar ?? 'agente'}
                  size={140}
                  mood={investigatorsWon ? 'selected' : 'answering'}
                  label={`${name(id)}${id === myId ? ' (você)' : ''}`}
                  sublabel="era o espião"
                  cosmetics={p?.cosmetics}
                />
                <div
                  className={cn(
                    'kz-stamp absolute bottom-[78px] left-[30%] whitespace-nowrap rounded-[3px] border-[3px] bg-ink-950 px-2 py-0.5 font-code text-[15px] sm:left-[58%] sm:px-2.5 sm:text-[22px]',
                    investigatorsWon ? 'border-danger text-danger' : 'border-spy text-spy',
                  )}
                  style={{ animationDelay: `${0.7 + i * 0.15}s` }}
                >
                  {investigatorsWon ? 'CAPTURADO' : 'ESCAPOU'}
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 1.1 }}
          className="mt-8 font-display text-[clamp(40px,6.4vw,72px)] font-extrabold leading-[0.95]"
        >
          {investigatorsWon ? 'Investigadores venceram.' : result.spyIds.length > 1 ? 'Os espiões venceram.' : 'O espião venceu.'}
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} className="mt-3 text-[15px] text-fg-muted">
          {REASONS[result.reason]}
          {role && (
            <span className={cn('ml-2 font-semibold', iWon ? 'text-ok' : 'text-fg-subtle')}>{iWon ? 'Você venceu!' : 'Você perdeu.'}</span>
          )}
        </motion.p>
      </div>

      {/* Local + placar */}
      <div className="mt-10 grid gap-4 md:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.6, duration: 0.5, ease }}
          className="md:col-span-5"
        >
          <LocationScene
            id={result.location.id}
            category={result.location.category}
            medallion={96}
            align="end"
            className="h-full min-h-[250px] rounded-[var(--radius-card)] p-6 shadow-[0_4px_0_rgb(4_6_14/0.55)]"
          >
            {/* Etiqueta em papel: a tarja se retira e revela o local */}
            <div className="doc relative max-w-[calc(100%-6.5rem)] -rotate-1 px-4 py-3 sm:max-w-[80%]">
              <div className="text-[13px] text-fg-subtle">{isChampionId(result.location.id) ? 'O campeão secreto era' : 'O local secreto era'}</div>
              <TarjaText covered={!lifted} className="mt-1.5 text-[30px] sm:text-[34px]">
                {result.location.name}
              </TarjaText>
              <div className="mt-1.5 text-[13px] text-fg-subtle">{result.location.category}</div>
              {guessed && (
                <div className="mt-2 border-t border-dashed border-[var(--line-strong)] pt-2 text-[13px] text-fg">
                  Palpite do espião:{' '}
                  <b className={result.reason === 'spy_guessed' || result.reason === 'spy_last_guess' ? 'text-ok' : 'text-danger'}>
                    {guessed.name}
                  </b>
                </div>
              )}
            </div>
          </LocationScene>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.75, duration: 0.5, ease }}
          className="md:col-span-7"
        >
          <Scoreboard players={state.players} scores={state.scores} deltas={result.points} myId={myId} className="h-full" />
        </motion.div>
      </div>

      {/* MVP da rodada */}
      {mvp && byId.get(mvp.id) && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.85, duration: 0.5, ease }} className="mt-4">
          <Panel className="flex items-center gap-5 overflow-hidden p-5 sm:p-6">
            <div className="relative shrink-0">
              <Character playerId={mvp.id} avatar={byId.get(mvp.id)!.avatar} size={76} cosmetics={byId.get(mvp.id)!.cosmetics} />
              <span className="absolute -left-2 -top-2 grid size-8 place-items-center rounded-full bg-brand text-on-brand ring-2 ring-ink-950">
                <Medal className="size-4" strokeWidth={2.5} />
              </span>
            </div>
            <div className="min-w-0">
              <div className="label-file">MVP da rodada</div>
              <div className="mt-1 font-display text-[22px] font-extrabold leading-tight">
                {name(mvp.id)}
                {mvp.id === myId && <span className="ml-2 text-[14px] font-semibold text-fg-subtle">(você)</span>}
              </div>
              <div className="text-[14px] font-bold text-fg">{mvp.title}</div>
              <p className="mt-1 text-[14px] text-fg-muted">{mvp.reason}</p>
            </div>
          </Panel>
        </motion.div>
      )}

      {/* Votação + estatísticas */}
      <div className="mt-4 grid gap-4 md:grid-cols-12">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9, duration: 0.5, ease }} className="md:col-span-7">
          <Panel className="h-full p-5 sm:p-6">
            <h3 className="text-[17px]">Resultado da votação</h3>
            {voteEntries.length === 0 ? (
              <p className="mt-4 text-sm text-fg-subtle">Nenhum voto registrado nesta partida.</p>
            ) : (
              <>
                <ul className="mt-4 space-y-3">
                  {result.tally
                    .filter((t) => t.votes > 0)
                    .map((t, i) => {
                      const spy = result.spyIds.includes(t.playerId);
                      return (
                        <li key={t.playerId} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 sm:grid-cols-[140px_1fr_28px]">
                          <span className="truncate text-[13.5px] font-semibold">
                            {name(t.playerId)}
                            {spy && <span className="ml-1.5 text-[12.5px] text-spy">espião</span>}
                          </span>
                          <div className="h-3 overflow-hidden rounded-full bg-paper/10">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(t.votes / maxVotes) * 100}%` }}
                              transition={{ delay: 2.1 + i * 0.08, duration: 0.6, ease }}
                              className={cn('h-full rounded-full', spy ? 'bg-spy' : 'bg-fg-subtle')}
                            />
                          </div>
                          <span className="text-right font-display text-[15px] font-bold tabular-nums">{t.votes}</span>
                        </li>
                      );
                    })}
                </ul>
                <div className="mt-5 border-t border-[var(--line)] pt-4">
                  <div className="label-file mb-2">Quem votou em quem</div>
                  <ul className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
                    {voteEntries.map(([voter, target]) => (
                      <li key={voter} className="flex items-center gap-1.5 text-fg-muted">
                        <span className="truncate text-fg">{name(voter)}</span>
                        <span className="text-fg-subtle">→</span>
                        <span className={cn('truncate', result.spyIds.includes(target) && 'text-spy')}>{name(target)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </Panel>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2, duration: 0.5, ease }} className="md:col-span-5">
          <Panel className="h-full p-5 sm:p-6">
            <h3 className="text-[17px]">Estatísticas da rodada</h3>
            <dl className="mt-4 grid grid-cols-2 gap-2">
              {[
                ['Duração', formatDuration(result.stats.durationSec)],
                ['Perguntas', String(result.stats.questions)],
                ['Rodadas', String(result.stats.rounds)],
                ['Votações', String(result.stats.votingRounds)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[6px] bg-ink-950/60 p-3.5">
                  <dt className="text-[13px] font-semibold text-fg-subtle">{label}</dt>
                  <dd className="mt-1 font-display text-[22px] font-extrabold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <GainNote result={result} myId={myId} />
          </Panel>
        </motion.div>
      </div>

      {/* Linha do tempo: quem perguntou para quem, agora com os espiões revelados */}
      {match.history.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.1, duration: 0.5, ease }} className="mt-4">
          <Panel className="p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[17px]">Linha do tempo do caso</h3>
              <span className="text-[13px] text-fg-subtle">
                {match.history.length} {match.history.length === 1 ? 'troca' : 'trocas'}, espiões marcados
              </span>
            </div>
            <HistoryPanel
              history={match.history}
              byId={byId}
              participantIds={match.participantIds}
              myId={myId}
              spyIds={result.spyIds}
              className="mt-4 max-h-[440px]"
            />
          </Panel>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.2 }}
        className="mt-8 flex flex-col items-center gap-4"
      >
        <ReactionBar />
        <ShareResult
          result={result}
          players={match.participantIds.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => !!p)}
          reason={REASONS[result.reason]}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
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
                Aguardando o anfitrião
              </Button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/** O que a partida rendeu no perfil (ou por que não rendeu). */
function GainNote({ result, myId }: { result: Parameters<typeof profileGain>[0]; myId: string }) {
  const gain = profileGain(result, myId, !!storage.profileToken.get());
  const text =
    gain.kind === 'short'
      ? `Partida rápida: vale no placar da sala, mas não conta no perfil (precisa de ${PROFILE_MATCH_MIN.seconds / 60} minuto de investigação ou ${PROFILE_MATCH_MIN.questions} perguntas).`
      : gain.kind === 'gain'
        ? `+${gain.xp} de experiência no seu perfil.`
        : `Com um perfil, esta partida daria +${gain.xp} de experiência.`;
  return <p className={cn('mt-4 text-[13.5px]', gain.kind === 'gain' ? 'font-semibold text-fg' : 'text-fg-subtle')}>{text}</p>;
}
