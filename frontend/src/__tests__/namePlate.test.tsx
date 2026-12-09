import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
// A etiqueta não usa a loja; ela puxa a conexão com o servidor, que precisa de window.
vi.mock('@/store/game', () => ({ useGame: () => null }));
import { NamePlate } from '@/components/game/Character';

const TIGHT = 'group-data-[tight=true]/tag:';

describe('NamePlate', () => {
  it('sem squeeze, fica numa linha só (como na mesa e na escolha)', () => {
    const html = renderToStaticMarkup(<NamePlate color="#f00">Agente3Comprido</NamePlate>);
    expect(html).toContain('truncate');
    expect(html).not.toContain(TIGHT);
    expect(html).not.toContain('title=');
  });

  it('com squeeze, quebra em até duas linhas quando a fila do palco está apertada', () => {
    const html = renderToStaticMarkup(<NamePlate squeeze>Agente3Comprido</NamePlate>);
    expect(html).toContain(`${TIGHT}line-clamp-2`);
    expect(html).toContain(`${TIGHT}whitespace-normal`);
    expect(html).toContain(`${TIGHT}[overflow-wrap:anywhere]`);
  });

  it('com squeeze, o nome inteiro fica no title (quem passa o mouse lê tudo)', () => {
    const html = renderToStaticMarkup(<NamePlate squeeze>Agente3Comprido (você)</NamePlate>);
    expect(html).toContain('title="Agente3Comprido (você)"');
  });
});
