import { describe, expect, it } from 'vitest';
import type { MatchResult } from '@kaizze/shared';
import { profileGain } from '@/lib/profileGain';

const base = { winner: 'spies', spyIds: ['spy'], countsForProfile: true } as Pick<MatchResult, 'winner' | 'spyIds' | 'countsForProfile'>;

describe('o que a partida deu para o perfil', () => {
  it('espião que venceu, com perfil: 35 de experiência', () => {
    expect(profileGain(base, 'spy', true)).toEqual({ kind: 'gain', xp: 35 });
  });

  it('investigador que perdeu ainda ganha a experiência da partida', () => {
    expect(profileGain(base, 'inv', true)).toEqual({ kind: 'gain', xp: 10 });
  });

  it('sem perfil, mostra quanto teria ganhado', () => {
    expect(profileGain({ ...base, winner: 'investigators' }, 'inv', false)).toEqual({ kind: 'guest', xp: 25 });
  });

  it('partida curta avisa que não conta, com ou sem perfil', () => {
    expect(profileGain({ ...base, countsForProfile: false }, 'spy', true)).toEqual({ kind: 'short' });
    expect(profileGain({ ...base, countsForProfile: false }, 'spy', false)).toEqual({ kind: 'short' });
  });

  it('resultado de antes da regra (sem o campo) conta como sempre contou', () => {
    const old = { winner: 'spies', spyIds: ['spy'] } as unknown as MatchResult;
    expect(profileGain(old, 'spy', true)).toEqual({ kind: 'gain', xp: 35 });
  });
});
