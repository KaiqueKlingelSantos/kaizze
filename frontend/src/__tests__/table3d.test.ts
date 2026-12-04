import { describe, expect, it } from 'vitest';
import { AVATAR_IDS } from '@kaizze/shared';
import { seatOrder, seatPositions } from '@/components/game/table3d/layout';
import { BODY_FOR } from '@/components/game/table3d/avatars3d';
import { hasWebGL } from '@/lib/webgl';
import { storage } from '@/lib/storage';

const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe('mesa 3D: ordem dos lugares', () => {
  const players = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));

  it('eu fico no primeiro lugar e a ordem da sala continua em volta', () => {
    expect(ids(seatOrder(players, 'c'))).toEqual(['c', 'd', 'e', 'a', 'b']);
  });

  it('sem meu id na lista, mantém a ordem da sala', () => {
    expect(ids(seatOrder(players, 'zz'))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('mesa 3D: posição dos lugares', () => {
  for (const portrait of [false, true]) {
    for (const n of [3, 6, 10]) {
      it(`${n} lugares distintos ${portrait ? 'em retrato' : 'na horizontal'}, virados para o centro`, () => {
        const seats = seatPositions(n, portrait);
        expect(seats).toHaveLength(n);
        const keys = new Set(seats.map((s) => `${s.x.toFixed(2)},${s.z.toFixed(2)}`));
        expect(keys.size).toBe(n);
        for (const s of seats) {
          expect(Math.hypot(s.x, s.z)).toBeGreaterThanOrEqual(1.35);
          // Olhando para o centro: o vetor da frente aponta de volta para a origem.
          const fx = Math.sin(s.face), fz = Math.cos(s.face);
          expect(fx * -s.x + fz * -s.z).toBeGreaterThan(0.99 * Math.hypot(s.x, s.z));
        }
      });
    }
  }

  it('o primeiro lugar (eu) fica do lado da câmera', () => {
    expect(seatPositions(6, false)[0]!.z).toBeGreaterThan(0);
    expect(seatPositions(6, true)[0]!.z).toBeGreaterThan(0);
  });
});

describe('mesa 3D: avatares', () => {
  it('todo avatar do jogo tem um corpo 3D', () => {
    for (const id of AVATAR_IDS) expect(BODY_FOR[id]).toBeTruthy();
    expect(BODY_FOR.agente).toBe('agente');
  });

  it('os corpos do protótipo aprovado continuam nos mesmos avatares', () => {
    expect(BODY_FOR['et-verde']).toBe('zorg');
    expect(BODY_FOR['neve-cartola']).toBe('floco');
    expect(BODY_FOR.cavaleira).toBe('cavaleira');
    expect(BODY_FOR.mago).toBe('arcano');
    expect(BODY_FOR.raposa).toBe('kitsune');
    expect(BODY_FOR.robo).toBe('k7');
  });

  it('cada avatar tem um boneco próprio, sem boneco provisório', () => {
    const bodies = [...AVATAR_IDS, 'agente' as const].map((id) => BODY_FOR[id]);
    expect(new Set(bodies).size).toBe(AVATAR_IDS.length + 1);
  });
});

describe('mesa 3D: preferência e suporte', () => {
  it('a opção começa desligada', () => {
    expect(storage.table3d.get()).toBe(false);
  });

  it('sem WebGL (ambiente de teste) a mesa 3D não é oferecida', () => {
    expect(hasWebGL()).toBe(false);
  });
});
