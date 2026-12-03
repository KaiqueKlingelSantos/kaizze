import { describe, expect, it } from 'vitest';
import { contrast } from '@/lib/contrast';
import { PLAYER_COLORS, assignPlayerColors, preferredPlayerColor } from '@/lib/playerColor';

const p = (id: string, joinedAt: number) => ({ id, joinedAt });

describe('cor do jogador', () => {
  it('dez jogadores recebem dez cores diferentes', () => {
    const players = Array.from({ length: 10 }, (_, i) => p(`j${i}`, i));
    const colors = Object.values(assignPlayerColors(players));
    expect(new Set(colors).size).toBe(10);
  });

  it('mesmo conjunto de jogadores, em qualquer ordem, dá as mesmas cores', () => {
    const room = [p('b', 2), p('a', 1), p('c', 3), p('m', 3)];
    expect(assignPlayerColors([...room].reverse())).toEqual(assignPlayerColors(room));
  });

  it('cliente que viu alguém sair e cliente que chegou depois concordam (sem memória)', () => {
    // Sala A, B, C, D → B sai → E entra. Quem estava desde o início e quem
    // abriu a aba agora calculam só a partir da lista atual.
    const before = assignPlayerColors([p('A', 1), p('B', 2), p('C', 3), p('D', 4)]);
    const now = assignPlayerColors([p('A', 1), p('C', 3), p('D', 4), p('E', 5)]);
    for (const id of ['A', 'C', 'D']) expect(now[id]).toBe(before[id]);
  });

  it('quem ficou com a cor preferida não muda quando qualquer outro sai', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let round = 0; round < 300; round++) {
      const size = 2 + Math.floor(rnd() * 9);
      const room = Array.from({ length: size }, (_, i) => p(Math.floor(rnd() * 1e9).toString(36), i));
      const full = assignPlayerColors(room);
      const gone = room[Math.floor(rnd() * size)]!;
      const after = assignPlayerColors(room.filter((x) => x !== gone));
      for (const x of room) {
        if (x === gone || full[x.id] !== preferredPlayerColor(x.id)) continue;
        expect(after[x.id]).toBe(full[x.id]);
      }
    }
  });

  it('desconectar ou virar anfitrião não muda a cor', () => {
    const first = assignPlayerColors([p('a', 1), p('b', 2)]);
    expect(assignPlayerColors([{ ...p('b', 2), connected: false }, { ...p('a', 1), isHost: true }])).toEqual(first);
  });

  it.each(PLAYER_COLORS)('%s legível sobre a superfície', (c) => {
    expect(contrast(c, '#141e45')).toBeGreaterThanOrEqual(4.5);
  });
});
