import type { Progress } from './cosmetics';

/**
 * Conquistas: metas que premiam jogar bem e jogar junto. Só aparência e
 * reconhecimento, nenhuma vantagem de jogo. Os números vêm do perfil, que o
 * servidor atualiza ao gravar uma partida que conta (ver `PROFILE_MATCH_MIN`).
 */
export interface AchievementStats extends Progress {
  /** Partidas em que votou num espião (na última votação). */
  correctVotes: number;
  /** Vezes que, acusado, acertou o local na última chance. */
  lastChanceGuesses: number;
  /** Maior sequência de vitórias seguidas. */
  bestWinStreak: number;
}

type CountedStat = keyof AchievementStats;

export interface Achievement {
  id: string;
  label: string;
  description: string;
  stat: CountedStat;
  goal: number;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'primeira-pista', label: 'Primeira pista', description: 'Vote no espião certo pela primeira vez.', stat: 'correctVotes', goal: 1 },
  { id: 'faro-fino', label: 'Faro fino', description: 'Vote no espião certo em 10 partidas.', stat: 'correctVotes', goal: 10 },
  { id: 'ultima-cartada', label: 'Última cartada', description: 'Acusado, acerte o local na última chance.', stat: 'lastChanceGuesses', goal: 1 },
  { id: 'sangue-frio', label: 'Sangue frio', description: 'Acerte o local na última chance 5 vezes.', stat: 'lastChanceGuesses', goal: 5 },
  { id: 'embalado', label: 'Embalado', description: 'Vença 3 partidas seguidas.', stat: 'bestWinStreak', goal: 3 },
  { id: 'imparavel', label: 'Imparável', description: 'Vença 5 partidas seguidas.', stat: 'bestWinStreak', goal: 5 },
  { id: 'veterano', label: 'Veterano', description: 'Jogue 100 partidas até o fim.', stat: 'gamesPlayed', goal: 100 },
];

export interface AchievementProgress extends Achievement {
  /** Progresso, limitado à meta. */
  value: number;
  done: boolean;
}

/** Lista com o progresso de cada conquista; as já conquistadas primeiro. */
export function achievementsFor(stats: AchievementStats): AchievementProgress[] {
  const list = ACHIEVEMENTS.map((a) => {
    const value = Math.min(a.goal, Math.max(0, stats[a.stat] ?? 0));
    return { ...a, value, done: value >= a.goal };
  });
  return [...list.filter((a) => a.done), ...list.filter((a) => !a.done)];
}
