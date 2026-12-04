import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WOOD_GRAIN, WoodTable } from '@/components/game/WoodTable';

describe('mesa de madeira', () => {
  it('é cenário: escondida do leitor de tela e com a marca gravada', () => {
    const html = renderToStaticMarkup(<WoodTable />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('KAIZZE');
  });

  it('os veios são um SVG embutido (a CSP só aceita imagens data:) e iguais a cada carregamento', () => {
    expect(WOOD_GRAIN.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(WOOD_GRAIN).not.toMatch(/https?%3A%2F%2F(?!www\.w3\.org)/);
    expect(WOOD_GRAIN.length).toBeLessThan(40_000);
  });
});
