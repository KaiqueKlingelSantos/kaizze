import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Stage3DSlot, Stage3DToggle } from '@/components/game/table3d/Stage3DSlot';

describe('palco 3D: reserva 2D e botão', () => {
  it('sem WebGL mostra o 2D e não oferece o botão 3D', () => {
    const html = renderToStaticMarkup(
      <Stage3DSlot mode="bust" figures={[{ id: 'a', body: 'zorg', away: false }]} fallback={<span>retrato-2d</span>} onFail={() => {}} />,
    );
    expect(html).toContain('retrato-2d');
    expect(html).not.toContain('Personagens em 3D');
  });

  it('o botão 3D anuncia o estado', () => {
    const html = renderToStaticMarkup(<Stage3DToggle available on onChange={() => {}} />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Personagens em 3D');
    expect(renderToStaticMarkup(<Stage3DToggle available={false} on onChange={() => {}} />)).toBe('');
  });
});
