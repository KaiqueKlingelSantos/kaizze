import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CHAMPIONS } from '@kaizze/shared';

vi.mock('@/lib/socket', () => ({ request: vi.fn() }));
vi.mock('@/components/ui/Dialog', () => ({ Dialog: () => null }));
const { LocationsPanel } = await import('@/components/game/LocationsPanel');

const items = (html: string) => html.split('<li ').slice(1);

describe('lista de locais possíveis', () => {
  it('cada local tem o seu ícone ao lado do nome', () => {
    const pool = [
      { id: 'hotel-fazenda', name: 'Hotel fazenda' },
      { id: 'caverna', name: 'Caverna' },
      { id: 'sala-1', name: 'Casa da vó' },
    ];
    const html = renderToStaticMarkup(<LocationsPanel pool={pool} isSpy={false} canGuess={false} />);
    const lis = items(html);
    expect(lis).toHaveLength(3);
    for (const li of lis) {
      expect(li).toContain('data-location-icon');
      expect(li).toMatch(/<svg/);
    }
  });

  it('o ícone é decorativo: o leitor de tela continua lendo só o nome', () => {
    const html = renderToStaticMarkup(<LocationsPanel pool={[{ id: 'caverna', name: 'Caverna' }]} isSpy={false} canGuess={false} />);
    const li = items(html)[0]!;
    expect(li).toMatch(/data-location-icon[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-location-icon/);
    expect(li).toContain('aria-label="Caverna"');
  });

  it('campeões também ganham ícone (o da região)', () => {
    const jinx = CHAMPIONS.find((c) => c.name === 'Jinx')!;
    const html = renderToStaticMarkup(<LocationsPanel pool={[{ id: jinx.id, name: 'Jinx' }]} isSpy={false} canGuess={false} mode="champions" />);
    expect(items(html)[0]).toContain('data-location-icon');
  });
});
