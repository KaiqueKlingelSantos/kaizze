import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  Repeat2,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import { CATEGORIES, LOCATIONS, type PrivateRole } from '@kaizze/shared';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { RoleCardFace } from '@/components/game/RoleCard';
import { Button } from '@/components/ui/Button';
import { CornerMarks, FileLabel, Panel } from '@/components/ui/primitives';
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
        <Hero />
        <LocationTicker />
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

function Hero() {
  const presence = useGame((s) => s.presence);
  return (
    <section className="relative mx-auto max-w-[1200px] px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:pb-24">
      <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            <FileLabel index="Caso aberto">3 a 10 jogadores</FileLabel>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1], delay: 0.05 }}
            className="mt-6 text-[clamp(42px,5.4vw,76px)] font-medium leading-[0.96] tracking-[-0.045em] text-balance"
          >
            Um de vocês
            <br />
            <span className="font-serif font-normal italic tracking-[-0.02em] text-paper">não sabe</span> onde está.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-7 max-w-[540px] text-[17px] leading-[1.6] text-fg-muted"
          >
            KAIZZE é um jogo de perguntas e blefes. Todos conhecem o local secreto — menos o espião. Perguntem,
            desconfiem e votem antes que ele descubra onde vocês estão.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Link to="/jogar">
              <Button variant="primary" size="lg" trailing={<ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />}>
                Jogar agora
              </Button>
            </Link>
            <a href="#como-jogar">
              <Button variant="ghost" size="lg">
                Como jogar
              </Button>
            </a>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-[var(--line)] pt-6"
          >
            <HeroStat label="Locais" value={String(LOCATIONS.length)} />
            <HeroStat label="Categorias" value={String(CATEGORIES.length)} />
            <HeroStat label="Cadastro" value="Opcional" />
            <HeroStat
              label="Online agora"
              value={presence ? String(presence.online) : '—'}
              live={!!presence}
            />
          </motion.dl>
        </div>

        <div className="lg:col-span-5">
          <DossierDemo />
        </div>
      </div>
    </section>
  );
}

function HeroStat({ label, value, live }: { label: string; value: string; live?: boolean }) {
  return (
    <div>
      <dt className="label-file flex items-center gap-1.5">
        {live && <span className="size-1.5 rounded-full bg-ok" />}
        {label}
      </dt>
      <dd className="mt-1.5 font-mono text-lg tabular-nums text-fg">{value}</dd>
    </div>
  );
}

/** Demonstração: os dois lados de uma mesma partida. Dados vêm do catálogo real. */
const DEMO_LOCATION = LOCATIONS.find((l) => l.id === 'estacao-espacial') ?? LOCATIONS[0]!;
const DEMO_ROLES: Record<'investigator' | 'spy', PrivateRole> = {
  investigator: {
    matchId: 'demo',
    role: 'investigator',
    location: { id: DEMO_LOCATION.id, name: DEMO_LOCATION.name, category: 'Ambientes profissionais' },
    character: DEMO_LOCATION.roles[1] ?? null,
  },
  spy: { matchId: 'demo', role: 'spy', spyCount: 1 },
};

function DossierDemo() {
  const [view, setView] = useState<'investigator' | 'spy'>('investigator');
  const other = view === 'investigator' ? 'spy' : 'investigator';
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 1, 0.5, 1] }}
      className="relative mx-auto w-full max-w-[420px]"
    >
      <div className="relative h-[400px] sm:h-[430px]">
        {/* Cartão de trás: sugere a outra perspectiva */}
        <div className="absolute inset-x-6 top-0 h-full translate-y-[-14px] rotate-[3deg] opacity-50 blur-[0.3px]">
          <RoleCardFace role={DEMO_ROLES[other]} serial="0417-B" />
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, rotate: -4, y: 24 }}
            animate={{ opacity: 1, rotate: -1.2, y: 0 }}
            exit={{ opacity: 0, rotate: 5, y: -10, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="absolute inset-0 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]"
          >
            <RoleCardFace role={DEMO_ROLES[view]} serial="0417-A" />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <p className="text-[13px] leading-snug text-fg-subtle">
          Mesma partida, dois cartões.
          <br />
          Cada jogador vê só o seu.
        </p>
        <Button size="sm" variant="secondary" icon={<Repeat2 className="size-3.5" />} onClick={() => setView(other)}>
          Ver como {other === 'spy' ? 'espião' : 'investigador'}
        </Button>
      </div>
    </motion.div>
  );
}

/* ───────────────────────────── Ticker ───────────────────────────── */

function LocationTicker() {
  const names = LOCATIONS.map((l) => l.name);
  const row = [...names, ...names];
  return (
    <div className="relative border-y border-[var(--line)] bg-ink-900/40 py-3.5" aria-hidden>
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max animate-ticker gap-6 whitespace-nowrap font-mono text-[12px] uppercase tracking-[0.14em] text-fg-subtle hover:[animation-play-state:paused]">
          {row.map((n, i) => (
            <span key={i} className="flex items-center gap-6">
              {n}
              <span className="text-signal/50">/</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── Como jogar ───────────────────────────── */

const STEPS = [
  {
    title: 'Monte a sala',
    text: 'Crie uma sala e mande o código para 2 a 9 amigos. A conversa por voz pode ficar no Discord.',
    note: 'Código de 6 caracteres',
  },
  {
    title: 'Receba seu cartão',
    text: 'O servidor sorteia o local e o espião. Cada um revela o próprio papel, em segredo, na sua tela.',
    note: 'Sorteio no servidor',
  },
  {
    title: 'Pergunte e observe',
    text: 'Na sua vez, escolha alguém e pergunte algo sobre o local. Vago demais entrega o espião; específico demais entrega o local.',
    note: 'Quem responde, pergunta',
  },
  {
    title: 'Vote ou arrisque',
    text: 'Investigadores votam para acusar o infiltrado. O espião pode, a qualquer momento, tentar adivinhar o local.',
    note: 'Votos ocultos até o fim',
  },
];

function HowToPlay() {
  return (
    <section id="como-jogar" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-24 sm:px-6 lg:pt-32">
      <SectionHeading index="01" label="Como jogar">
        Perguntas simples. <Serif>Respostas perigosas.</Serif>
      </SectionHeading>

      <ol className="mt-14 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <motion.li
            key={s.title}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: i * 0.06 }}
            className="group relative flex flex-col bg-ink-950 p-6 sm:p-7"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[13px] text-signal">{String(i + 1).padStart(2, '0')}</span>
              <span className="h-px flex-1 translate-y-px bg-gradient-to-r from-white/10 to-transparent ml-4" />
            </div>
            <h3 className="mt-8 text-lg font-medium tracking-[-0.01em]">{s.title}</h3>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-fg-muted">{s.text}</p>
            <div className="mt-auto pt-8 label-file">{s.note}</div>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

/* ───────────────────────────── Regras ───────────────────────────── */

const RULES: [string, ReactNode][] = [
  ['Turnos', 'Quem responde faz a próxima pergunta. Não vale devolver a pergunta para quem acabou de te perguntar.'],
  ['Tempo', 'De 3 a 15 minutos, definido pelo anfitrião. Quando o cronômetro zera, a votação final começa.'],
  ['Votação antecipada', 'Cada jogador pode convocar uma por partida, se o anfitrião permitir. O cronômetro pausa enquanto votam.'],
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
            <SectionHeading index="02" label="Regras">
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
              tone="signal"
              title="Investigadores vencem"
              items={['Quando a votação acusa o espião.', 'Quando o espião erra o palpite do local.', 'Quando o espião abandona a partida.']}
            />
            <WinPanel
              tone="violet"
              title="O espião vence"
              items={['Quando acerta o local secreto.', 'Quando um inocente é acusado.', 'Quando o tempo acaba sem acusação definida.']}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function WinPanel({ tone, title, items }: { tone: 'signal' | 'violet'; title: string; items: string[] }) {
  return (
    <motion.div {...fadeUp}>
      <Panel className="h-full p-6" marks>
        <div className={tone === 'signal' ? 'label-file !text-signal' : 'label-file !text-violet'}>Condição de vitória</div>
        <h3 className="mt-3 text-xl font-medium tracking-[-0.015em]">{title}</h3>
        <ul className="mt-5 space-y-3">
          {items.map((it) => (
            <li key={it} className="flex gap-3 text-[14.5px] leading-snug text-fg-muted">
              <span className={`mt-[7px] h-px w-3 shrink-0 ${tone === 'signal' ? 'bg-signal' : 'bg-violet'}`} />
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
    title: `${LOCATIONS.length} locais, ${CATEGORIES.length} categorias`,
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
      <SectionHeading index="03" label="Diferenciais">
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
            <span className="grid size-9 place-items-center rounded-lg border border-[var(--line-strong)] bg-white/[0.02] text-fg-muted">
              <f.icon className="size-[18px]" strokeWidth={1.6} />
            </span>
            <h3 className="mt-5 text-[16.5px] font-medium tracking-[-0.01em]">{f.title}</h3>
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
        className="relative overflow-hidden rounded-[22px] border border-[var(--line)] bg-ink-900/60 px-6 py-14 sm:px-12 sm:py-20"
      >
        <CornerMarks className="m-4" tone="signal" />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-signal/10 blur-3xl"
        />
        <div className="relative flex flex-col items-start justify-between gap-10 md:flex-row md:items-end">
          <div>
            <div className="label-file">Sala aberta</div>
            <h2 className="mt-4 text-[clamp(34px,5vw,60px)] font-medium leading-[0.98] tracking-[-0.04em]">
              Os agentes já chegaram.
              <br />
              <Serif>Falta você.</Serif>
            </h2>
          </div>
          <Link to="/jogar">
            <Button variant="primary" size="lg" trailing={<ArrowRight className="size-4" />}>
              Criar uma sala
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>
  );
}

/* ───────────────────────────── Helpers ───────────────────────────── */

function SectionHeading({ index, label, children }: { index: string; label: string; children: ReactNode }) {
  return (
    <motion.div {...fadeUp}>
      <FileLabel index={index}>{label}</FileLabel>
      <h2 className="mt-5 max-w-[720px] text-[clamp(30px,4.2vw,50px)] font-medium leading-[1.02] tracking-[-0.035em] text-balance">
        {children}
      </h2>
    </motion.div>
  );
}

function Serif({ children }: { children: ReactNode }) {
  return <span className="font-serif font-normal italic tracking-[-0.01em] text-paper">{children}</span>;
}
