import { useEffect, useState, type FormEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { parseRoomCode, type PrivateRole, type PublicRoomState } from '@kaizze/shared';
import { Backdrop, type Scene } from '@/components/brand/Backdrops';
import { PhaseIntro, type IntroCopy } from '@/components/game/PhaseIntro';
import { useGameAudio } from '@/hooks/useGameAudio';
import { AppHeader } from '@/components/layout/AppHeader';
import { RoomHeader } from '@/components/game/RoomHeader';
import { IdentityForm, validateNickname } from '@/components/game/IdentityForm';
import { WaitingRoom } from '@/components/game/screens/WaitingRoom';
import { RevealScreen } from '@/components/game/screens/RevealScreen';
import { InvestigationScreen } from '@/components/game/screens/InvestigationScreen';
import { VotingScreen } from '@/components/game/screens/VotingScreen';
import { ResultScreen } from '@/components/game/screens/ResultScreen';
import { LastChanceScreen } from '@/components/game/screens/LastChanceScreen';
import { Button } from '@/components/ui/Button';
import { FileLabel, Panel } from '@/components/ui/primitives';
import { toast } from '@/components/ui/Toast';
import { useIdentity } from '@/hooks/useIdentity';
import { request } from '@/lib/socket';
import { storage } from '@/lib/storage';
import { getCosmeticsChoice } from '@/lib/cosmetics';
import { splitCode } from '@/lib/cn';
import { useGame } from '@/store/game';
import { track } from '@/lib/track';

const SCREENS = {
  lobby: WaitingRoom,
  reveal: RevealScreen,
  investigation: InvestigationScreen,
  voting: VotingScreen,
  last_chance: LastChanceScreen,
  result: ResultScreen,
} as const;

export default function Room() {
  const params = useParams();
  const navigate = useNavigate();
  const code = parseRoomCode(params.code ?? '');
  // Só o que a tela usa: chat, reações e contagem de online não redesenham a partida inteira.
  const { session, state, resuming, connection, notice, clearNotice } = useGame(
    useShallow((s) => ({ session: s.session, state: s.state, resuming: s.resuming, connection: s.connection, notice: s.notice, clearNotice: s.clearNotice })),
  );

  // Sessão encerrada (expulso, sala expirada): volta ao lobby com aviso.
  useEffect(() => {
    if (notice && !session) {
      toast.info(notice);
      clearNotice();
      navigate('/jogar');
    }
  }, [notice, session, clearNotice, navigate]);

  if (!code) return <InvalidRoom />;

  const inThisRoom = session?.code === code;
  if (!inThisRoom) {
    if (resuming || (session && connection !== 'online')) return <Connecting />;
    return <JoinInvite code={code} />;
  }
  if (!state) return <Connecting />;
  return <LiveRoom state={state} />;
}

/** Cenário de fundo de cada momento da partida. */
function sceneFor(state: PublicRoomState): Scene {
  switch (state.phase) {
    case 'reveal':
    case 'investigation':
    case 'voting':
    case 'last_chance':
      return 'interrogation';
    case 'result':
      return state.match?.result?.winner === 'spies' ? 'city-violet' : 'city-dawn';
    default:
      return 'city';
  }
}

function introFor(state: PublicRoomState): IntroCopy | null {
  const m = state.match;
  const name = (id: string | null | undefined) => state.players.find((p) => p.id === id)?.nickname ?? 'Alguém';
  switch (state.phase) {
    case 'reveal':
      return { title: 'Cartas na mesa', subtitle: 'Revele seu papel — em segredo', tone: 'spy' };
    case 'investigation':
      return m?.turn && m.turn.turnCount === 0 && !m.earlyVoteUsedBy.length
        ? { title: 'A investigação começou', subtitle: `${name(m.turn.askerId)} faz a primeira pergunta`, tone: 'signal' }
        : { title: 'A investigação continua', subtitle: 'Ninguém foi acusado. Ainda.', tone: 'signal' };
    case 'voting':
      return m?.voting?.kind === 'early'
        ? { title: 'Votação convocada', subtitle: `${name(m.voting.calledBy)} acha que sabe quem é o espião`, tone: 'warn' }
        : { title: 'O tempo acabou', subtitle: 'Hora de apontar o espião', tone: 'warn' };
    case 'last_chance':
      return { title: 'Espião descoberto!', subtitle: `${name(m?.lastChance?.spyId)} tem 30 segundos para acertar o ${state.settings.mode === 'champions' ? 'campeão' : 'local'}`, tone: 'spy' };
    default:
      return null;
  }
}

function LiveRoom({ state }: { state: PublicRoomState }) {
  const session = useGame((s) => s.session)!;
  const role: PrivateRole | null = useGame((s) => s.role);
  useGameAudio(state, role, session.playerId);
  const scene = sceneFor(state);
  const Screen = SCREENS[state.phase];
  return (
    <div className="min-h-dvh">
      <AnimatePresence>
        <motion.div
          key={scene}
          className="fixed inset-0 -z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
        >
          <Backdrop scene={scene} position="absolute" veil={state.phase === 'result' ? 0.5 : 0.62}
            dim={state.phase === 'investigation' ? 0.4 : 0} />
        </motion.div>
      </AnimatePresence>
      <PhaseIntro phase={state.phase} copy={introFor(state)} />
      <RoomHeader code={state.code} phase={state.phase} />
      <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={state.phase + (state.match?.id ?? '')}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            transition={{ duration: 0.35, ease: [0.25, 1, 0.5, 1] }}
          >
            <Screen />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function Connecting() {
  return (
    <div className="min-h-dvh">
      <Backdrop scene="city" veil={0.7} />
      <AppHeader />
      <div className="flex flex-col items-center justify-center gap-3 py-32 text-fg-muted">
        <Loader2 className="size-5 animate-spin" />
        <span className="text-sm">Conectando à sala…</span>
      </div>
    </div>
  );
}

function InvalidRoom() {
  return (
    <div className="min-h-dvh">
      <Backdrop scene="interrogation" veil={0.7} />
      <AppHeader />
      <main className="mx-auto max-w-md px-4 py-24">
        <div className="label-file">Convite inválido</div>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em]">Esse código não parece certo.</h1>
        <p className="mt-3 text-fg-muted">Códigos têm 6 caracteres, sem 0, O, 1 ou I.</p>
        <Link to="/jogar" className="mt-8 inline-block">
          <Button variant="secondary">Ir para o lobby</Button>
        </Link>
      </main>
    </div>
  );
}

/** Quem abre o link de convite sem estar na sala entra por aqui. */
function JoinInvite({ code }: { code: string }) {
  const identity = useIdentity();
  const adopt = useGame((s) => s.adopt);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const err = validateNickname(identity.nickname);
    setError(err);
    if (err) return;
    identity.persist();
    setPending(true);
    try {
      const token = storage.profileToken.get();
      const data = await request('room:join', {
        code,
        nickname: identity.nickname,
        avatar: identity.avatar,
        ...(token ? { profileToken: token } : {}),
        cosmetics: getCosmeticsChoice(),
      });
      // Entrou pelo link do convite (/sala/CÓDIGO).
      track('invite_accepted');
      adopt(data);
    } catch (e2) {
      const message = e2 instanceof Error ? e2.message : 'Não foi possível entrar.';
      if (/apelido/i.test(message)) setError(message);
      else toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <Backdrop scene="city" veil={0.6} />
      <AppHeader />
      <main className="mx-auto max-w-[520px] px-4 py-12 sm:py-20">
        <FileLabel index="Convite">Sala {splitCode(code)}</FileLabel>
        <h1 className="mt-4 text-[34px] font-bold leading-[1.05] tracking-[-0.035em]">
          Você foi chamado para investigar.
        </h1>
        <form onSubmit={submit} noValidate>
          <Panel className="mt-8 p-5 sm:p-7">
            <IdentityForm
              nickname={identity.nickname}
              avatar={identity.avatar}
              onNickname={(v) => {
                identity.setNickname(v);
                if (error) setError(null);
              }}
              onAvatar={identity.setAvatar}
              error={error}
              autoFocus
            />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="mt-7 w-full"
              loading={pending}
              trailing={!pending && <ArrowRight className="size-4" />}
            >
              Entrar na sala
            </Button>
          </Panel>
        </form>
      </main>
    </div>
  );
}
