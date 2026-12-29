import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const vercel = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8')) as { rewrites: { source: string }[] };
const app = readFileSync(new URL('src/App.tsx', root), 'utf8');

/** Rotas fixas do site, como estão no App (fora a inicial, a 404 e as de desenvolvimento). */
const pages = [...app.matchAll(/<Route path="\/([a-z-]+)"/g)].map((m) => m[1]!).filter((p) => p !== 'dev');

/** O padrão `/:page(a|b|c)` da Vercel, convertido para testar cada rota. */
function covered(page: string): boolean {
  return vercel.rewrites.some(({ source }) => {
    const alt = source.match(/^\/:page\(([^)]+)\)$/);
    return alt ? alt[1]!.split('|').includes(page) : source === `/${page}`;
  });
}

describe('rotas na Vercel', () => {
  it('encontrou as rotas do App', () => {
    expect(pages).toContain('jogar');
  });

  it.each(pages)('/%s abre o site com status 200, não com a página 404', (page) => {
    expect(covered(page)).toBe(true);
  });
});
