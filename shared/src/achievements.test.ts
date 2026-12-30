import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementsFor, type AchievementStats } from './achievements';

const zero: AchievementStats = {
  gamesPlayed: 0,
  gamesAsSpy: 0,
  winsInvestigator: 0,
  winsSpy: 0,
  correctVotes: 0,
  lastChanceGuesses: 0,
  bestWinStreak: 0,
};

describe('conquistas', () => {
  it('cada conquista tem nome, explicação e meta positiva, sem repetir id', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      expect(a.label.length).toBeGreaterThan(2);
      expect(a.description.length).toBeGreaterThan(10);
      expect(a.goal).toBeGreaterThan(0);
    }
  });

  it('perfil novo: nenhuma conquistada, todas com progresso zero', () => {
    const list = achievementsFor(zero);
    expect(list.every((a) => !a.done && a.value === 0)).toBe(true);
  });

  it('o progresso para na meta e marca como conquistada', () => {
    const list = achievementsFor({ ...zero, correctVotes: 12, bestWinStreak: 3 });
    expect(list.find((a) => a.id === 'primeira-pista')).toMatchObject({ value: 1, goal: 1, done: true });
    expect(list.find((a) => a.id === 'faro-fino')).toMatchObject({ value: 10, goal: 10, done: true });
    expect(list.find((a) => a.id === 'embalado')).toMatchObject({ done: true });
    expect(list.find((a) => a.id === 'imparavel')).toMatchObject({ value: 3, goal: 5, done: false });
  });

  it('as conquistadas vêm primeiro, sem mudar a ordem entre as outras', () => {
    const list = achievementsFor({ ...zero, lastChanceGuesses: 1 });
    expect(list[0]!.id).toBe('ultima-cartada');
    const rest = list.slice(1).map((a) => a.id);
    expect(rest).toEqual(ACHIEVEMENTS.map((a) => a.id).filter((id) => id !== 'ultima-cartada'));
  });
});
