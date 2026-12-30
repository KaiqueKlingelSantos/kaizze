/**
 * Nível e experiência. Calculados a partir das estatísticas que o perfil já
 * guarda: nada novo no banco, e o servidor continua sendo a fonte dos números.
 * Só partidas que contam no perfil (ver `PROFILE_MATCH_MIN`) somam.
 */
export const XP = {
  /** Toda partida concluída. */
  match: 10,
  /** Vitória, de qualquer lado. */
  win: 15,
  /** A mais quando a vitória é como espião (é mais difícil). */
  spyWinBonus: 10,
} as const;

export interface XpStats {
  gamesPlayed: number;
  winsInvestigator: number;
  winsSpy: number;
}

export function xpFromProgress(p: XpStats): number {
  return p.gamesPlayed * XP.match + (p.winsInvestigator + p.winsSpy) * XP.win + p.winsSpy * XP.spyWinBonus;
}

export function xpForMatch({ won, wasSpy }: { won: boolean; wasSpy: boolean }): number {
  return XP.match + (won ? XP.win + (wasSpy ? XP.spyWinBonus : 0) : 0);
}

/**
 * Experiência total para chegar a um nível: 0, 60, 180, 360, 600… Cada nível pede
 * 60 a mais que o anterior. Com ~20 por partida: nível 2 em 3 partidas, nível 5
 * em ~30, nível 10 em ~135.
 */
export const levelStart = (level: number): number => 30 * (level - 1) * level;

export interface LevelInfo {
  level: number;
  /** Experiência já feita dentro do nível atual. */
  current: number;
  /** Experiência que o nível atual pede, do começo ao próximo. */
  needed: number;
}

export function levelInfo(xp: number): LevelInfo {
  const total = Math.max(0, Math.floor(xp));
  // Inverso de levelStart: maior nível com levelStart(n) <= total.
  let level = Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * total) / 30)) / 2));
  while (levelStart(level + 1) <= total) level++;
  while (level > 1 && levelStart(level) > total) level--;
  return { level, current: total - levelStart(level), needed: levelStart(level + 1) - levelStart(level) };
}
