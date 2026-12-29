import { Backdrop } from '@/components/brand/Backdrops';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import { CATALOG_STATS, type AvatarId } from '@kaizze/shared';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CaseCard, type CaseRole } from '@/components/game/CaseCard';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/brand/Avatar';
import { SpyPeek } from '@/components/brand/SpyPeek';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TURN_QUESTIONS, nextQuestion } from '@/lib/turnQuestions';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/primitives';
import { useGame } from '@/store/game';

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.25, 1, 0.5, 1] },
} as const;

export default function Landing() {
  return (
    <>
      <SiteHeader />
      <main>
        <div className="relative">
          <Backdrop scene="city" position="absolute" veil={0.5} className="-top-16" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-80 bg-gradient-to-b from-transparent via-ink-950/70 to-ink-950" />
          <Hero />
        </div>
        <TurnQuestionStrip />
        <HowToPlay />
        <Rules />
        <Features />
        <FinalCall />
      </main>
      <SiteFooter />
    </>
  );
}

/* ───────────────────────────── Hero ───────────────────────────── */

const ROLE_OPTIONS: { value: CaseRole; label: string }[] = [
  { value: 'investigator', label: 'Investigador' },
  { value: 'spy', label: 'Espião' },
];

function Hero() {
  const presence = useGame((s) => s.presence);
  const [role, setRole] = useState<CaseRole>('investigator');
  return (
    <section className="relative mx-auto max-w-[1200px] px-4 pb-20 pt-8 sm:px-6 sm:pt-16 lg:pb-28 lg:pt-24">
      <div className="grid items-center gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:gap-y-8">
        <h1 className="order-1 font-display text-[clamp(42px,7.2vw,92px)] font-extrabold leading-[0.92] tracking-[-0.02em] text-balance lg:col-start-1 lg:row-start-1">
          Um de vocês não sabe onde está.
        </h1>

        <div className="order-2 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <div className="mb-4 flex flex-col items-start gap-2 sm:mb-6">
            <div role="group" aria-label="Ver a carta como" className="inline-flex gap-1 rounded-[10px] border border-paper/20 bg-ink-950/60 p-1">
              {ROLE_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={role === o.value}
                  onClick={() => setRole(o.value)}
                  className={cn(
                    'h-10 rounded-[7px] px-4 text-[15px] font-semibold [font-stretch:90%] transition-colors duration-150',
                    role === o.value ? 'bg-ink-700 text-fg' : 'text-fg-muted hover:text-fg',
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <p className="hidden max-w-[220px] text-[13.5px] text-fg-subtle sm:block">Troque o papel: é o que cada jogador vê na partida.</p>
          </div>
          {/* O espião fica em pé em cima da carta e dá um passo à frente no papel de espião */}
          <div className="relative mx-auto mt-14 max-w-[420px] lg:mt-0">
            <SpyPeek role={role} className="absolute bottom-full right-[3%] w-[100px] sm:w-[120px] lg:w-[150px]" />
            <CaseCard role={role} location="Hotel fazenda" className="relative z-10" />
          </div>
        </div>

        <p className="order-4 max-w-[520px] text-[17px] leading-[1.6] text-fg-muted lg:col-start-1 lg:row-start-2">
          Todos recebem o mesmo local secreto, menos o espião. Perguntem, desconfiem e votem antes que ele descubra
          onde vocês estão.
        </p>

        <div className="order-3 grid gap-3 sm:flex sm:flex-wrap sm:items-center lg:col-start-1 lg:row-start-3 lg:self-start">
          <Link to="/jogar" className="block">
            <Button variant="primary" size="lg" className="w-full sm:w-auto">
              Criar sala
            </Button>
          </Link>
          <Link to="/jogar?modo=entrar" className="block">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Entrar com código
            </Button>
          </Link>
        </div>

        <ul className="order-5 flex flex-wrap justify-center gap-2 text-[13px] text-fg-muted max-lg:justify-start lg:col-start-2 lg:row-start-4">
          <li className="rounded-full border border-paper/15 px-2.5 py-1">{CATALOG_STATS.locations} locais</li>
          <li className="rounded-full border border-paper/15 px-2.5 py-1">3 a 10 jogadores</li>
          <li className="rounded-full border border-paper/15 px-2.5 py-1">Sem cadastro</li>
          {presence && (
            <li className="flex items-center gap-1.5 rounded-full border border-paper/15 px-2.5 py-1">
              <span className="size-1.5 rounded-full bg-ok" />
              {presence.online} online agora
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────────── Pergunta da vez ───────────────────────────── */

/** Um exemplo de jogada por vez: ensina o jogo numa frase. Troca a cada 5 s (parado com movimento reduzido). */
function TurnQuestionStrip() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex((i) => nextQuestion(i, 1)), 5000);
    return () => window.clearInterval(id);
  }, [paused]);

  const go = (step: 1 | -1) => {
    setManual(true);
    setIndex((i) => nextQuestion(i, step));
  };
  const q = TURN_QUESTIONS[index]!;

  return (
    <section
      aria-label="Pergunta da vez"
      className="border-y border-[var(--line)] bg-ink-900/60"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 px-4 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6">
        <span className="col-span-2 text-[14px] text-fg-subtle sm:col-span-1">Pergunta da vez</span>
        <div aria-live={manual ? 'polite' : 'off'} className="min-h-[76px]">
          <motion.div key={index} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <p className="text-[14px] text-fg-muted">
              <b className="font-semibold text-fg">{q.from}</b> pergunta para <b className="font-semibold text-fg">{q.to}</b>
            </p>
            <p className="font-display text-[clamp(18px,2vw,22px)] font-bold leading-snug [font-stretch:85%]">“{q.question}”</p>
            <p className="text-[15px] text-fg-muted">
              {q.to}: “{q.answer}”
            </p>
          </motion.div>
          <div aria-hidden className="mt-2 flex gap-1.5">
            {TURN_QUESTIONS.map((_, i) => (
              <span key={i} className={cn('h-1.5 rounded-full transition-[width,background-color] duration-300', i === index ? 'w-5 bg-brand-light' : 'w-1.5 bg-paper/20')} />
            ))}
          </div>
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => go(-1)} aria-label="Pergunta anterior" className="grid size-11 place-items-center rounded-[8px] bg-paper/[0.06] text-fg transition-colors hover:bg-paper/[0.12]">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Próxima pergunta" className="grid size-11 place-items-center rounded-[8px] bg-paper/[0.06] text-fg transition-colors hover:bg-paper/[0.12]">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────── Como jogar ───────────────────────────── */

const STEPS = [
  {
    art: ['et-verde', 'mago', 'neve-gorro'] as AvatarId[],
    title: 'Monte a sala',
    text: 'Crie uma sala e mande o código para 2 a 9 amigos. A conversa por voz pode ficar no Discord.',
    note: 'Código de 6 caracteres',
  },
  {
    art: 'card' as const,
    title: 'Receba seu cartão',
    text: 'O servidor sorteia o local e o espião. Cada um revela o próprio papel, em segredo, na sua tela.',
    note: 'Sorteio no servidor',
  },
  {
    art: ['raposa', 'orc'] as AvatarId[],
    title: 'Pergunte e observe',
    text: 'Na sua vez, escolha alguém e pergunte algo sobre o local. Vago demais entrega o espião; específico demais entrega o local.',
    note: 'Quem responde, pergunta',
  },
  {
    art: ['pirata'] as AvatarId[],
    title: 'Vote ou arrisque',
    text: 'Investigadores votam para acusar o infiltrado. O espião pode, a qualquer momento, tentar adivinhar o local.',
    note: 'Votos ocultos até o fim',
  },
];

function HowToPlay() {
  return (
    <section id="como-jogar" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-24 sm:px-6 lg:pt-32">
      <SectionHeading>
        Perguntas simples. <Serif>Respostas perigosas.</Serif>
      </SectionHeading>

      <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <motion.li
            key={s.title}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: i * 0.06 }}
            className="surface group relative flex flex-col overflow-hidden"
          >
            <StepArt art={s.art} step={i + 1} />
            <div className="flex flex-1 flex-col p-6 pt-5">
            <h3 className="text-lg">{s.title}</h3>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-fg-muted">{s.text}</p>
            <div className="mt-auto pt-6 text-[13px] font-semibold text-fg-subtle">{s.note}</div>
            </div>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

function StepArt({ art, step }: { art: AvatarId[] | 'card'; step: number }) {
  return (
    <div className="relative flex h-36 items-center justify-center bg-ink-800">
      <span className="absolute left-4 top-4 grid size-8 place-items-center rounded-full border-2 border-paper/70 font-display text-[15px] font-extrabold text-fg">
        {step}
      </span>
      {art === 'card' ? (
        <div className="doc relative h-24 w-[72px] rotate-[-6deg] overflow-hidden">
          <Avatar id="agente" bare size={80} className="absolute -bottom-1 left-1/2 -translate-x-1/2" />
        </div>
      ) : art.length === 2 ? (
        <div className="flex items-center gap-3">
          <Avatar id={art[0]!} size={64} />
          <span className="doc rounded-bl-none px-3 py-1.5 font-display text-xl font-extrabold">?</span>
          <Avatar id={art[1]!} size={64} />
        </div>
      ) : art.length === 1 ? (
        <div className="relative">
          <Avatar id={art[0]!} size={72} />
          <span className="absolute -right-3 -top-3 grid size-9 place-items-center rounded-full bg-danger-fill font-display text-lg font-extrabold text-white">
            !
          </span>
        </div>
      ) : (
        <div className="flex -space-x-4">
          {art.map((id) => (
            <Avatar key={id} id={id} size={64} className="rounded-[10px] ring-4 ring-ink-800" />
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── Regras ───────────────────────────── */

const RULES: [string, ReactNode][] = [
  ['Turnos', 'Quem responde faz a próxima pergunta. Não vale devolver a pergunta para quem acabou de te perguntar.'],
  ['Tempo', 'De 3 a 15 minutos, definido pelo anfitrião. Quando o cronômetro zera, a votação final começa.'],
  ['Votação antecipada', 'Cada jogador pode convocar uma por partida, se o anfitrião permitir. O cronômetro pausa. Só vale acusação com mais da metade dos votos: acusou um inocente, o espião vence.'],
  ['Empate', 'Nova votação apenas entre os empatados — ou vantagem do espião. A regra é escolhida antes da partida.'],
  ['Palpite do espião', 'O espião pode chutar o local durante a investigação. Acertou, venceu. Errou, entregou o jogo.'],
  ['Desistência', 'Se o espião abandona, os investigadores vencem. Com menos de 3 jogadores, a partida é cancelada.'],
];

function Rules() {
  return (
    <section id="regras" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-24 sm:px-6 lg:pt-32">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionHeading>
              O protocolo <Serif>da investigação.</Serif>
            </SectionHeading>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-fg-muted">
              O servidor é o juiz: valida cada pergunta, voto e palpite. Ninguém consegue trapacear pelo navegador.
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          <dl className="border-t border-[var(--line)]">
            {RULES.map(([term, desc]) => (
              <motion.div
                key={term}
                {...fadeUp}
                className="grid gap-2 border-b border-[var(--line)] py-5 sm:grid-cols-[200px_1fr] sm:gap-8"
              >
                <dt className="label-file pt-0.5 !text-fg-muted">{term}</dt>
                <dd className="text-[15px] leading-relaxed text-fg">{desc}</dd>
              </motion.div>
            ))}
          </dl>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <WinPanel
              tone="ok"
              title="Investigadores vencem"
              items={['Quando a votação acusa o espião.', 'Quando o espião erra o palpite do local.', 'Quando o espião abandona a partida.']}
            />
            <WinPanel
              tone="spy"
              title="O espião vence"
              items={['Quando acerta o local secreto.', 'Quando um inocente é acusado.', 'Quando o tempo acaba sem acusação definida.']}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function WinPanel({ tone, title, items }: { tone: 'ok' | 'spy'; title: string; items: string[] }) {
  return (
    <motion.div {...fadeUp}>
      <Panel className="h-full p-6">
        <div className={tone === 'ok' ? 'label-file !text-ok' : 'label-file !text-spy'}>Condição de vitória</div>
        <h3 className="mt-3 text-xl font-bold tracking-[-0.015em]">{title}</h3>
        <ul className="mt-5 space-y-3">
          {items.map((it) => (
            <li key={it} className="flex gap-3 text-[14.5px] leading-snug text-fg-muted">
              <span className={`mt-[7px] h-px w-3 shrink-0 ${tone === 'ok' ? 'bg-ok' : 'bg-spy'}`} />
              {it}
            </li>
          ))}
        </ul>
      </Panel>
    </motion.div>
  );
}

/* ───────────────────────────── Diferenciais ───────────────────────────── */

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Servidor autoritativo',
    text: 'Papéis são sorteados e guardados no servidor. Seu navegador recebe apenas o que é seu — nem o código-fonte entrega o espião.',
  },
  {
    icon: RefreshCw,
    title: 'Reconexão automática',
    text: 'Caiu a internet ou recarregou a página? Volte em até 90 segundos e continue com o mesmo papel.',
  },
  {
    icon: MapPin,
    title: `${CATALOG_STATS.locations} locais, ${CATALOG_STATS.categories} categorias`,
    text: 'De pronto-socorro a colônia em Marte. O anfitrião escolhe quais categorias entram na partida.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Regras sob medida',
    text: 'Tempo, número de espiões, modo com ou sem funções, votação antecipada e critério de desempate.',
  },
  {
    icon: UserRound,
    title: 'Sem cadastro',
    text: 'Escolha um apelido e jogue. Um perfil opcional guarda vitórias, taxa de acerto e histórico.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Celular na mão',
    text: 'Interface pensada para o telefone ao lado do Discord — e que também funciona bem no computador.',
  },
];

function Features() {
  return (
    <section id="diferenciais" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-24 sm:px-6 lg:pt-32">
      <SectionHeading>
        Feito para jogar <Serif>de verdade.</Serif>
      </SectionHeading>

      <div className="mt-14 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: (i % 3) * 0.05 }}
            className="border-t border-[var(--line)] py-8"
          >
            <span className="grid size-11 place-items-center rounded-[8px] border border-paper/20 text-fg">
              <f.icon className="size-5" strokeWidth={2} />
            </span>
            <h3 className="mt-5 text-[16.5px] font-bold tracking-[-0.01em]">{f.title}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-fg-muted">{f.text}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────────── Chamada final ───────────────────────────── */

function FinalCall() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-24 sm:px-6 lg:pt-32">
      <motion.div
        {...fadeUp}
        className="relative overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-ink-900/70 px-6 py-14 sm:px-12 sm:py-20"
      >
        <div className="relative flex flex-col items-start justify-between gap-10 md:flex-row md:items-end">
          <div>
            <h2 className="text-[clamp(34px,5vw,60px)] font-bold leading-[0.98] tracking-[-0.04em]">
              Os agentes já chegaram.
              <br />
              <Serif>Falta você.</Serif>
            </h2>
          </div>
          <Link to="/jogar">
            <Button variant="primary" size="lg">
              Criar sala
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>
  );
}

/* ───────────────────────────── Helpers ───────────────────────────── */

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <motion.div {...fadeUp}>
      <h2 className="max-w-[720px] font-display text-[clamp(34px,4.8vw,58px)] font-extrabold leading-[0.98] tracking-[-0.015em] text-balance">
        {children}
      </h2>
    </motion.div>
  );
}

/** Segunda frase do título: mesma cor, só quebra de linha. */
function Serif({ children }: { children: ReactNode }) {
  return <span className="block">{children}</span>;
}
