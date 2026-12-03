import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LogoMark, Wordmark } from '@/components/brand/Logo';
import { BRAND_MARK } from '@/components/brand/mark';

const pub = (f: string) => readFileSync(resolve(__dirname, '../../public', f), 'utf8');
const hexes = (svg: string) => [...svg.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase());
const YELLOWS = ['#ffc547', '#ffd066', '#ece4d3'];

describe('logo Noite', () => {
  it('o símbolo usa noite, luz fria e violeta, sem amarelo nem papel', () => {
    const svg = renderToStaticMarkup(<LogoMark size={64} />);
    const used = hexes(svg);
    expect(used).toContain(BRAND_MARK.bg);
    expect(used).toContain(BRAND_MARK.front);
    expect(used).toContain(BRAND_MARK.back);
    for (const y of YELLOWS) expect(used).not.toContain(y);
  });

  it('o corte do K é deslocado (a assinatura "infiltrado")', () => {
    const svg = renderToStaticMarkup(<LogoMark size={64} />);
    expect(svg).toContain('translate(4.5 0)');
    expect((svg.match(/clip-path=/g) ?? []).length).toBe(3);
  });

  it('dois símbolos na mesma página não dividem o mesmo recorte', () => {
    const svg = renderToStaticMarkup(
      <>
        <LogoMark />
        <LogoMark />
      </>,
    );
    const ids = [...svg.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('o logotipo não tem amarelo', () => {
    const svg = renderToStaticMarkup(<Wordmark />);
    expect(svg).not.toMatch(/--color-brand\)|ffc547/i);
    expect(hexes(svg)).toContain(BRAND_MARK.back);
  });

  it('favicon e manifesto apontam para os ícones novos, sem amarelo', () => {
    const fav = pub('favicon-k2.svg');
    for (const y of YELLOWS) expect(hexes(fav)).not.toContain(y);
    expect(hexes(fav)).toContain(BRAND_MARK.back);
    const manifest = pub('manifest.webmanifest');
    expect(manifest).toContain('/icon-k2-512.png');
    expect(manifest).not.toContain('"/icon-512.png"');
    const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');
    expect(html).toContain('/favicon-k2.svg');
    expect(html).toContain('/icon-k2-192.png');
  });
});
