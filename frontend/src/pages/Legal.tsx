import { Link } from 'react-router-dom';
import { Backdrop } from '@/components/brand/Backdrops';
import { AppHeader } from '@/components/layout/AppHeader';

const CONTACT = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim();

function Contact() {
  return CONTACT ? (
    <a className="text-signal underline" href={`mailto:${CONTACT}`}>
      {CONTACT}
    </a>
  ) : (
    <span>o responsável pelo site (contato ainda não configurado)</span>
  );
}

function Page({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <Backdrop scene="city" veil={0.8} />
      <AppHeader />
      <main className="mx-auto max-w-[760px] px-4 py-10 sm:py-16">
        <h1 className="text-[clamp(30px,4vw,42px)] font-extrabold">{title}</h1>
        <p className="mt-2 text-sm text-fg-subtle">Atualizado em {updated}</p>
        <div className="surface mt-8 space-y-6 p-6 text-[15.5px] leading-relaxed text-fg-muted sm:p-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:text-fg [&_li]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
        <p className="mt-6 text-sm text-fg-subtle">
          Veja também: <Link className="text-signal underline" to="/privacidade">Privacidade</Link> ·{' '}
          <Link className="text-signal underline" to="/termos">Termos de uso</Link>
        </p>
      </main>
    </div>
  );
}

export function Privacy() {
  return (
    <Page title="Política de privacidade" updated="1º de dezembro de 2026">
      <section>
        <h2>O que coletamos</h2>
        <ul>
          <li><b className="text-fg">Para jogar:</b> apelido e avatar escolhidos por você. Não pedimos nome, e-mail ou senha.</li>
          <li><b className="text-fg">Perfil (opcional):</b> apelido, avatar e estatísticas de partidas. O perfil é ligado a este navegador por um código aleatório; guardamos só uma versão embaralhada (hash) dele.</li>
          <li><b className="text-fg">Partidas terminadas:</b> local, vencedor, duração e quem jogou (apelidos), para histórico e estatísticas.</li>
          <li><b className="text-fg">Registros técnicos:</b> endereço IP e dados do navegador ficam por pouco tempo nos registros dos servidores, para segurança (limite contra spam) e para corrigir erros.</li>
        </ul>
      </section>
      <section>
        <h2>O que não guardamos</h2>
        <p>O chat, as perguntas do modo texto, as reações e quem é o espião ficam só na memória do servidor durante a partida e somem quando a sala acaba. Não usamos anúncios nem rastreadores de terceiros.</p>
      </section>
      <section>
        <h2>Onde ficam os dados</h2>
        <p>A página é servida pela Vercel, o servidor do jogo roda no Render e o banco de dados fica no Supabase, nos Estados Unidos. Esses serviços processam os dados apenas para manter o jogo funcionando.</p>
      </section>
      <section>
        <h2>No seu navegador</h2>
        <p>Usamos o armazenamento local do navegador para lembrar seu apelido, avatar, preferência de som, o código do perfil e a sala em que você está. Você pode apagar isso limpando os dados do site.</p>
      </section>
      <section>
        <h2>Seus direitos (LGPD)</h2>
        <p>Você pode ver, corrigir e apagar seu perfil a qualquer momento na página <Link className="text-signal underline" to="/perfil">Perfil</Link>. Ao apagar, suas partidas antigas ficam anônimas. Para outros pedidos, fale com <Contact />.</p>
      </section>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Termos de uso" updated="1º de dezembro de 2026">
      <section>
        <h2>O jogo</h2>
        <p>O KAIZZE é um jogo gratuito de dedução social para jogar com amigos. Ele é oferecido como está, sem garantia de disponibilidade contínua: o servidor pode reiniciar e partidas em andamento podem ser encerradas.</p>
      </section>
      <section>
        <h2>Convivência</h2>
        <ul>
          <li>Não use apelidos ou mensagens ofensivas, discriminatórias ou com dados pessoais de outras pessoas. Um filtro automático bloqueia parte disso.</li>
          <li>Não tente atrapalhar o funcionamento do jogo, burlar regras ou sobrecarregar os servidores.</li>
          <li>O anfitrião da sala pode remover jogadores.</li>
        </ul>
      </section>
      <section>
        <h2>Conteúdo</h2>
        <p>Personagens, ilustrações e textos do KAIZZE são originais do projeto. Nomes de locais são genéricos e usados apenas como tema do jogo.</p>
      </section>
      <section>
        <h2>Mudanças</h2>
        <p>Estes termos podem mudar com novas versões do jogo; a data no topo mostra a última atualização. Dúvidas: <Contact />.</p>
      </section>
    </Page>
  );
}
