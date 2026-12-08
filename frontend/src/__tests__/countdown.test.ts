import { describe, expect, it } from 'vitest';
import { formatClock, wholeSeconds } from '@/lib/cn';

describe('cronômetro por segundo', () => {
  it('arredonda para cima no segundo inteiro (o relógio na tela não muda)', () => {
    for (const ms of [0, 1, 999, 1000, 1001, 9_250, 59_999, 60_000, 61_500]) expect(formatClock(wholeSeconds(ms))).toBe(formatClock(ms));
  });
  it('dentro do mesmo segundo devolve o mesmo valor (a tela não redesenha)', () => {
    expect(wholeSeconds(9_001)).toBe(wholeSeconds(9_999));
    expect(wholeSeconds(9_001)).not.toBe(wholeSeconds(8_999));
  });
  it('acabou o tempo é zero', () => {
    expect(wholeSeconds(0)).toBe(0);
    expect(wholeSeconds(-5)).toBe(0);
  });
});
