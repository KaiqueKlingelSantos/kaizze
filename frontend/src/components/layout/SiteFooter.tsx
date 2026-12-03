import { Link } from 'react-router-dom';
import { CATALOG_STATS } from '@kaizze/shared';
import { Logo } from '@/components/brand/Logo';

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-[var(--line)]">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-fg-muted">
            Jogo multiplayer de investigação e dedução social. Feito para jogar com amigos, no navegador.
          </p>
          <p className="mt-6 font-display text-[22px] font-extrabold text-fg">Observe. Investigue. Descubra.</p>
        </div>

        <div className="grid grid-cols-2 gap-8 md:col-span-7 md:grid-cols-3">
          <FooterCol title="Jogo">
            <Link to="/jogar">Jogar agora</Link>
            <a href="/#como-jogar">Como jogar</a>
            <a href="/#regras">Regras</a>
          </FooterCol>
          <FooterCol title="Conta">
            <Link to="/perfil">Perfil e estatísticas</Link>
            <Link to="/perfil">Levar o perfil a outro aparelho</Link>
          </FooterCol>
          <FooterCol title="Acervo">
            <span>{CATALOG_STATS.locations} locais</span>
            <span>{CATALOG_STATS.categories} categorias</span>
            <span>{CATALOG_STATS.champions} campeões (modo LoL)</span>
            <span>3 a 10 jogadores</span>
          </FooterCol>
        </div>
      </div>
      <div className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-5 text-[13px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <span>© {new Date().getFullYear()} KAIZZE, projeto independente</span>
            <Link to="/privacidade" className="underline hover:text-fg">Privacidade</Link>
            <Link to="/termos" className="underline hover:text-fg">Termos</Link>
          </span>
          <span>
            Conteúdo de LoL é de fã: não afiliado nem endossado pela Riot Games.{' '}
            <Link to="/termos#riot" className="underline hover:text-fg">Saiba mais</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label-file mb-4">{title}</div>
      <div className="flex flex-col gap-2.5 text-sm text-fg-muted [&_a:hover]:text-fg [&_a]:transition-colors">
        {children}
      </div>
    </div>
  );
}
