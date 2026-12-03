import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LOCATION_NAMES, type PrivateRole } from '@kaizze/shared';
import { RoleCardFace, RolePeek } from '@/components/game/RoleCard';

const investigator: PrivateRole = {
  matchId: 'm1',
  role: 'investigator',
  location: { id: 'hotel-fazenda', name: 'Hotel fazenda', category: 'Viagem' },
  character: 'Recepcionista',
};
const spy: PrivateRole = { matchId: 'm1', role: 'spy', spyCount: 1 };

/** Nenhum nome de local do catálogo pode aparecer no HTML do espião. */
function leaksAnyLocation(html: string) {
  return LOCATION_NAMES.filter((n) => n.length > 3 && html.includes(n));
}

describe('sigilo da carta', () => {
  it('carta do espião não traz nenhum local nem atributo de local', () => {
    const html = renderToStaticMarkup(<RoleCardFace role={spy} serial="0417" />);
    expect(leaksAnyLocation(html)).toEqual([]);
    expect(html).not.toContain('data-location');
    expect(html).toContain('Você é o infiltrado');
  });

  it('carta do investigador mostra o local', () => {
    const html = renderToStaticMarkup(<RoleCardFace role={investigator} serial="0417" />);
    expect(html).toContain('Hotel fazenda');
    expect(html).toContain('Recepcionista');
    expect(leaksAnyLocation(html)).toContain('Hotel fazenda');
  });

  it('espiar o papel na partida não vaza o local do espião, aberto ou fechado', () => {
    for (const shown of [true, false]) {
      const html = renderToStaticMarkup(<RolePeek role={spy} shown={shown} onToggle={() => undefined} />);
      expect(leaksAnyLocation(html)).toEqual([]);
    }
    const closed = renderToStaticMarkup(<RolePeek role={investigator} shown={false} onToggle={() => undefined} />);
    expect(closed).not.toContain('Hotel fazenda');
  });
});
