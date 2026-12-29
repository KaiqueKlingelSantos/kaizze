/** Endereço público do site (links canônicos, sitemap, prévias). */
export const SITE_URL = 'https://kaizze.vercel.app';

const BRAND = 'KAIZZE';
const HOME_TITLE = 'KAIZZE — Observe. Investigue. Descubra.';

export interface PageSeo {
  title: string;
  /** Endereço canônico; ausente em páginas que não devem ir para o Google. */
  canonical: string | null;
  index: boolean;
}

const PUBLIC_PAGES: Record<string, string> = {
  '/': HOME_TITLE,
  '/jogar': `Jogar — ${BRAND}`,
  '/privacidade': `Privacidade — ${BRAND}`,
  '/termos': `Termos de uso — ${BRAND}`,
};

/**
 * Título e indexação de cada rota. Salas e perfis são pessoais e passageiros:
 * ficam fora do Google. Rotas desconhecidas também (são a página 404).
 */
export function seoFor(pathname: string): PageSeo {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const title = PUBLIC_PAGES[path];
  if (title) return { title, canonical: `${SITE_URL}${path === '/' ? '/' : path}`, index: true };
  if (path.startsWith('/sala/')) return { title: `Sala ${path.slice(6).toUpperCase()} — ${BRAND}`, canonical: null, index: false };
  if (path === '/perfil') return { title: `Perfil — ${BRAND}`, canonical: null, index: false };
  if (path === '/admin') return { title: `Painel — ${BRAND}`, canonical: null, index: false };
  return { title: `Página não encontrada — ${BRAND}`, canonical: null, index: false };
}

/** Aplica o resultado de `seoFor` ao <head>. */
export function applySeo(seo: PageSeo, doc: Document = document): void {
  doc.title = seo.title;
  let canonical = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (seo.canonical) {
    if (!canonical) {
      canonical = doc.createElement('link');
      canonical.rel = 'canonical';
      doc.head.appendChild(canonical);
    }
    canonical.href = seo.canonical;
  } else {
    canonical?.remove();
  }
  let robots = doc.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (seo.index) {
    robots?.remove();
  } else {
    if (!robots) {
      robots = doc.createElement('meta');
      robots.name = 'robots';
      doc.head.appendChild(robots);
    }
    robots.content = 'noindex';
  }
}
