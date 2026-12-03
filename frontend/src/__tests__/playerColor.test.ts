import { describe, expect, it } from 'vitest';
import { contrast } from '@/lib/contrast';
import { PLAYER_COLORS, assignPlayerColors } from '@/lib/playerColor';

const p = (id: string, joinedAt: number) => ({ id, joinedAt });

describe('cor do jogador', () => {
  it('dez jogadores recebem dez cores diferentes', () => {
    const players = Array.from({ length: 10 }, (_, i) => p(`j${i}`, i));
    const colors = Object.values(assignPlayerColors(players));
    expect(new Set(colors).size).toBe(10);
  });

  it('segue a ordem de entrada, não a ordem da lista', () => {
    const a = assignPlayerColors([p('b', 2), p('a', 1), p('c', 3)]);
    expect(a).toEqual({ a: PLAYER_COLORS[0], b: PLAYER_COLORS[1], c: PLAYER_COLORS[2] });
  });

  it('empate no horário de entrada desempata pelo id', () => {
    expect(assignPlayerColors([p('z', 5), p('m', 5)])).toEqual({ m: PLAYER_COLORS[0], z: PLAYER_COLORS[1] });
  });

  it('quem sai não muda a cor de quem fica; quem entra pega a menor cor livre', () => {
    const first = assignPlayerColors([p('a', 1), p('b', 2), p('c', 3)]);
    const after = assignPlayerColors([p('b', 2), p('c', 3), p('d', 4)], first);
    expect(after.b).toBe(first.b);
    expect(after.c).toBe(first.c);
    expect(after.d).toBe(PLAYER_COLORS[0]);
  });

  it('desconectar ou virar anfitrião não muda a cor', () => {
    const first = assignPlayerColors([p('a', 1), p('b', 2)]);
    expect(assignPlayerColors([{ ...p('b', 2), connected: false }, { ...p('a', 1), isHost: true }], first)).toEqual(first);
  });

  it.each(PLAYER_COLORS)('%s legível sobre a superfície', (c) => {
    expect(contrast(c, '#141e45')).toBeGreaterThanOrEqual(4.5);
  });
});
