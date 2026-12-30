import { describe, expect, it } from 'vitest';
import { levelInfo, levelStart, xpForMatch, xpFromProgress } from './progression';

describe('experiência', () => {
  it('cada partida dá 10; vencer, mais 15; vencer como espião, mais 10', () => {
    expect(xpForMatch({ won: false, wasSpy: false })).toBe(10);
    expect(xpForMatch({ won: true, wasSpy: false })).toBe(25);
    expect(xpForMatch({ won: true, wasSpy: true })).toBe(35);
    expect(xpForMatch({ won: false, wasSpy: true })).toBe(10);
  });

  it('o total do perfil sai das estatísticas que já existem', () => {
    expect(xpFromProgress({ gamesPlayed: 0, winsInvestigator: 0, winsSpy: 0 })).toBe(0);
    // 10 partidas, 4 vitórias como investigador e 2 como espião: 100 + 90 + 20.
    expect(xpFromProgress({ gamesPlayed: 10, winsInvestigator: 4, winsSpy: 2 })).toBe(210);
  });
});

describe('nível', () => {
  it('começa no 1 e cada nível pede um pouco mais que o anterior', () => {
    expect(levelStart(1)).toBe(0);
    expect(levelStart(2)).toBe(60);
    expect(levelStart(3)).toBe(180);
    expect(levelStart(10)).toBe(2700);
  });

  it('mostra o nível e quanto falta para o próximo', () => {
    expect(levelInfo(0)).toEqual({ level: 1, current: 0, needed: 60 });
    expect(levelInfo(59)).toEqual({ level: 1, current: 59, needed: 60 });
    expect(levelInfo(60)).toEqual({ level: 2, current: 0, needed: 120 });
    expect(levelInfo(210)).toEqual({ level: 3, current: 30, needed: 180 });
  });

  it('não quebra com valores estranhos', () => {
    expect(levelInfo(-5).level).toBe(1);
    expect(levelInfo(1_000_000).level).toBeGreaterThan(100);
  });
});
