import { describe, expect, it } from 'vitest';
import { introAfterPhase, type IntroCopy } from '@/components/game/PhaseIntro';

const caught: IntroCopy = { title: 'Espião descoberto!', subtitle: 'Gabi tem 30 segundos', tone: 'violet' };

describe('vinheta de troca de fase', () => {
  it('não aparece no primeiro carregamento da sala', () => {
    expect(introAfterPhase(null, 'last_chance', caught)).toBeNull();
  });

  it('não muda nada se a fase continua a mesma', () => {
    expect(introAfterPhase('last_chance', 'last_chance', caught)).toBeNull();
  });

  it('aparece quando a fase muda para uma fase com vinheta', () => {
    expect(introAfterPhase('voting', 'last_chance', caught)).toEqual({ show: caught });
  });

  it('some quando a fase muda para uma fase sem vinheta (espião acertou rápido na última chance)', () => {
    // Antes, a vinheta "Espião descoberto!" ficava presa por cima do resultado.
    expect(introAfterPhase('last_chance', 'result', null)).toEqual({ show: null });
  });
});
