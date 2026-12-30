import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Backdrop } from '@/components/brand/Backdrops';
import { AppHeader } from '@/components/layout/AppHeader';

const CONTACT = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim();

function Contact() {
  return CONTACT ? (
    <a className="text-fg underline decoration-paper/40 underline-offset-2" href={`mailto:${CONTACT}`}>
      {CONTACT}
    </a>
  ) : (
    <span>o responsável pelo site (contato ainda não configurado)</span>
  );
}

function Page({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  const { hash } = useLocation();
  // Links com âncora (ex.: /termos#riot) rolam até a seção.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);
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
          Veja também: <Link className="text-fg underline decoration-paper/40 underline-offset-2" to="/privacidade">Privacidade</Link> ·{' '}
          <Link className="text-fg underline decoration-paper/40 underline-offset-2" to="/termos">Termos de uso</Link>
        </p>
      </main>
    </div>
  );
}

export function Privacy() {
  return (
    <Page title="Política de privacidade" updated="30 de dezembro de 2026">
      <section>
        <h2>O que coletamos</h2>
        <ul>
          <li><b className="text-fg">Para jogar:</b> apelido e avatar escolhidos por você. Não pedimos nome, e-mail ou senha.</li>
          <li><b className="text-fg">Perfil (opcional):</b> apelido, avatar e estatísticas de partidas (partidas, vitórias, votos no espião certo, acertos na última chance, sequência de vitórias e o progresso das missões do dia e da semana). O perfil é ligado a este navegador por um código aleatório; guardamos só uma versão embaralhada (hash) dele.</li>
          <li><b className="text-fg">Partidas terminadas:</b> local, vencedor, duração e quem jogou (apelidos), para histórico e estatísticas.</li>
          <li><b className="text-fg">Registros técnicos:</b> endereço IP e dados do navegador ficam por pouco tempo nos registros dos servidores, para segurança (limite contra spam) e para corrigir erros.</li>
        </ul>
      </section>
      <section>
        <h2>Salas em andamento</h2>
        <p>
          Para a partida não se perder se o servidor reiniciar, o estado da sala (apelidos, regras, chat, perguntas do modo texto e
          quem é o espião) é guardado temporariamente no banco de dados. Essa cópia é apagada quando a sala acaba e, de qualquer
          forma, não é usada depois de 30 minutos sem atividade. Ela não entra no seu perfil nem no histórico.
        </p>
      </section>
      <section>
        <h2>Contagem de uso</h2>
        <p>
          Para saber se o jogo está melhorando, contamos por dia quantas salas foram criadas, quantas partidas começaram,
          terminaram ou foram abandonadas, quantos convites foram enviados e aceitos, quantos perfis apareceram no dia, quantos
          voltaram depois de 1, 7 ou 30 dias, quantas vezes cada enfeite (moldura, adesivo, título) entrou numa sala e quantos erros
          os navegadores relataram. Guardamos só o número de cada dia e o tipo de aparelho (celular, tablet ou computador). Não guardamos apelido,
          IP nem nada que identifique quem jogou, e não usamos cookies para isso. Se o seu navegador pede para não ser rastreado
          (Do Not Track ou Global Privacy Control), ele não envia nenhuma contagem.
        </p>
      </section>
      <section>
        <h2>O que não guardamos</h2>
        <p>Depois que a sala acaba, o chat, as perguntas e as reações deixam de existir. Não usamos anúncios nem rastreadores de terceiros.</p>
      </section>
      <section>
        <h2>Onde ficam os dados</h2>
        <p>A página é servida pela Vercel, o servidor do jogo roda no Render e o banco de dados fica no Supabase, nos Estados Unidos. Esses serviços processam os dados apenas para manter o jogo funcionando.</p>
      </section>
      <section>
        <h2>No seu navegador</h2>
        <p>Usamos o armazenamento local do navegador para lembrar seu apelido, avatar, personalização escolhida, preferências de som e música, o código do perfil e a sala em que você está. Você pode apagar isso limpando os dados do site.</p>
      </section>
      <section>
        <h2>Seus direitos (LGPD)</h2>
        <p>Você pode ver, corrigir e apagar seu perfil a qualquer momento, e gerar um novo código de recuperação (o antigo deixa de valer), na página <Link className="text-fg underline decoration-paper/40 underline-offset-2" to="/perfil">Perfil</Link>. Ao apagar, suas partidas antigas ficam anônimas. Para outros pedidos, fale com <Contact />.</p>
      </section>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Termos de uso" updated="2 de dezembro de 2026">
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
        <p>
          Personagens, ilustrações, músicas e textos do KAIZZE são originais do projeto. Nomes de lugares reais (como os da categoria
          Brasil) aparecem apenas como tema das partidas.
        </p>
      </section>
      <section id="riot" className="scroll-mt-24">
        <h2>League of Legends (conteúdo de fã)</h2>
        <p>
          A categoria "League of Legends (fã)" e o modo "Campeão secreto" usam apenas nomes de regiões e campeões, como homenagem
          de fã, sem imagens, logotipos ou outros materiais da Riot Games, e sem fins comerciais.
        </p>
        <p className="mt-3 text-[14px]" lang="en">
          KAIZZE isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved
          in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered
          trademarks of Riot Games, Inc.
        </p>
        <p className="mt-2 text-[14px]">
          (O KAIZZE não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de quem participa oficialmente da
          produção ou gestão de suas propriedades. Riot Games e todas as propriedades associadas são marcas registradas da Riot Games,
          Inc.)
        </p>
      </section>
      <section>
        <h2>Mudanças</h2>
        <p>Estes termos podem mudar com novas versões do jogo; a data no topo mostra a última atualização. Dúvidas: <Contact />.</p>
      </section>
    </Page>
  );
}
