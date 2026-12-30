import { xpForMatch, type MatchResult } from '@kaizze/shared';

export type ProfileGain = { kind: 'gain'; xp: number } | { kind: 'guest'; xp: number } | { kind: 'short' };

/**
 * O que a partida rendeu para o perfil de quem está vendo o resultado.
 * O servidor é quem grava; aqui é só o mesmo cálculo para mostrar na tela.
 */
export function profileGain(
  result: Pick<MatchResult, 'winner' | 'spyIds' | 'countsForProfile'>,
  myId: string,
  hasProfile: boolean,
): ProfileGain {
  if (result.countsForProfile === false) return { kind: 'short' };
  const wasSpy = result.spyIds.includes(myId);
  const won = (result.winner === 'spies') === wasSpy;
  const xp = xpForMatch({ won, wasSpy });
  return hasProfile ? { kind: 'gain', xp } : { kind: 'guest', xp };
}
