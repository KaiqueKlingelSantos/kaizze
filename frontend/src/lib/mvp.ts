import type { ExchangeEntry, MatchResult } from '@kaizze/shared';

export interface Mvp {
  id: string;
  title: string;
  reason: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Destaque da rodada, calculado só com o que todos já veem no resultado:
 * espião vencedor = "Mestre do disfarce"; vitória dos investigadores =
 * quem mais perguntou entre os que votaram no espião.
 */
export function pickMvp(result: MatchResult, history: ExchangeEntry[], participantIds: string[]): Mvp | null {
  const asked = (id: string) => history.filter((h) => h.askerId === id).length;
  const answered = (id: string) => history.filter((h) => h.targetId === id).length;
  const order = (id: string) => participantIds.indexOf(id);

  if (result.winner === 'spies') {
    const id = [...result.spyIds].sort((a, b) => (result.points[b] ?? 0) - (result.points[a] ?? 0) || order(a) - order(b))[0];
    if (!id) return null;
    const n = answered(id);
    const guessed = result.reason === 'spy_guessed' || result.reason === 'spy_last_guess';
    return {
      id,
      title: 'Mestre do disfarce',
      reason: guessed
        ? 'Descobriu o local secreto e virou o jogo.'
        : n
          ? `Respondeu ${plural(n, 'pergunta', 'perguntas')} sem se entregar.`
          : 'Passou a partida inteira sem levantar suspeitas.',
    };
  }

  const investigators = participantIds.filter((id) => !result.spyIds.includes(id));
  const accusers = investigators.filter((id) => result.spyIds.includes(result.votes[id] ?? ''));
  const pool = accusers.length ? accusers : investigators;
  const id = [...pool].sort((a, b) => asked(b) - asked(a) || order(a) - order(b))[0];
  if (!id) return null;
  const n = asked(id);
  return {
    id,
    title: 'Melhor detetive',
    reason: accusers.includes(id)
      ? n
        ? `Votou no espião e fez ${plural(n, 'pergunta certeira', 'perguntas certeiras')}.`
        : 'Desconfiou certo e votou no espião.'
      : `Fez ${plural(n, 'pergunta', 'perguntas')} e apertou o espião.`,
  };
}
