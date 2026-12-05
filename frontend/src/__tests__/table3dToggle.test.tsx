import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnState } from '@kaizze/shared';
import { Table3DSlot, TableModeToggle } from '@/components/game/table3d/Table3DSlot';

const noop = () => {};

describe('opção da mesa 3D', () => {
  it('sem WebGL aparece apagado e explica como ligar o 3D no navegador', () => {
    const html = renderToStaticMarkup(<TableModeToggle available={false} on={false} onChange={noop} />);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('aceleração de hardware');
  });

  it('aparece como beta e informa se está ligada', () => {
    const off = renderToStaticMarkup(<TableModeToggle available on={false} onChange={noop} />);
    expect(off).toContain('Mesa 3D');
    expect(off).toContain('beta');
    expect(off).toContain('aria-pressed="false"');
    expect(renderToStaticMarkup(<TableModeToggle available on onChange={noop} />)).toContain('aria-pressed="true"');
  });

  it('enquanto o 3D carrega, mostra a mesa 2D', () => {
    const turn = { askerId: 'a', targetId: null, turnCount: 0, round: 1, endsAt: null } as unknown as TurnState;
    const html = renderToStaticMarkup(
      <Table3DSlot
        fallback={<div data-testid="mesa-2d" />}
        players={[]}
        turn={turn}
        myId="a"
        choosable={new Set()}
        onChoose={noop}
        notes={{}}
        onToggleNote={noop}
        headline=""
        subline=""
        onFail={noop}
      />,
    );
    expect(html).toContain('data-testid="mesa-2d"');
  });
});
