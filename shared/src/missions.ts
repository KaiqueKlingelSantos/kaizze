/**
 * Missões diárias e semanais. Todo mundo tem as mesmas missões no mesmo dia
 * (o rodízio sai da data), para os amigos jogarem atrás do mesmo objetivo.
 * Recompensa: experiência para o nível, nada que dê vantagem no jogo. O servidor
 * grava o progresso ao fim de cada partida que conta no perfil.
 */

/** O que uma partida pode render para uma missão. */
export type MissionGoal = 'finish' | 'win' | 'correctVote' | 'askNew';

export interface MissionDef {
  id: string;
  kind: 'daily' | 'weekly';
  goal: MissionGoal;
  target: number;
  label: string;
  reward: number;
}

export const DAILY_MISSIONS: readonly MissionDef[] = [
  { id: 'd-finish', kind: 'daily', goal: 'finish', target: 3, label: 'Termine 3 partidas', reward: 30 },
  { id: 'd-vote', kind: 'daily', goal: 'correctVote', target: 1, label: 'Vote no espião certo', reward: 30 },
  { id: 'd-ask', kind: 'daily', goal: 'askNew', target: 3, label: 'Faça 3 perguntas a quem ainda não tinha sido perguntado', reward: 30 },
  { id: 'd-win', kind: 'daily', goal: 'win', target: 1, label: 'Vença uma partida, de qualquer lado', reward: 30 },
];

export const WEEKLY_MISSIONS: readonly MissionDef[] = [
  { id: 'w-finish', kind: 'weekly', goal: 'finish', target: 15, label: 'Termine 15 partidas na semana', reward: 100 },
  { id: 'w-vote', kind: 'weekly', goal: 'correctVote', target: 5, label: 'Vote no espião certo em 5 partidas', reward: 100 },
  { id: 'w-ask', kind: 'weekly', goal: 'askNew', target: 12, label: 'Faça 12 perguntas a quem ainda não tinha sido perguntado', reward: 100 },
];

export const MISSIONS: readonly MissionDef[] = [...DAILY_MISSIONS, ...WEEKLY_MISSIONS];
export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);

/** Brasília não tem horário de verão desde 2019: UTC−3 o ano todo. */
const BRT_OFFSET_MS = 3 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const dayIndex = (ms: number) => Math.floor((ms - BRT_OFFSET_MS) / DAY_MS);
const dayKey = (index: number) => new Date(index * DAY_MS).toISOString().slice(0, 10);
/** 01/01/1970 foi quinta: recua até a segunda-feira da semana. */
const weekStart = (d: number) => d - ((((d + 3) % 7) + 7) % 7);

/** Chave do período: o dia (AAAA-MM-DD) e a segunda-feira da semana, em Brasília. */
export function missionPeriods(nowMs: number): { daily: string; weekly: string } {
  const d = dayIndex(nowMs);
  return { daily: dayKey(d), weekly: dayKey(weekStart(d)) };
}

export interface ActiveMission extends MissionDef {
  period: string;
}

/** Missões valendo agora: duas diárias (trocam todo dia) e uma semanal. */
export function activeMissions(nowMs: number): ActiveMission[] {
  const d = dayIndex(nowMs);
  const w = Math.floor(weekStart(d) / 7);
  const { daily, weekly } = missionPeriods(nowMs);
  const n = DAILY_MISSIONS.length;
  const i = ((d % n) + n) % n;
  return [
    { ...DAILY_MISSIONS[i]!, period: daily },
    { ...DAILY_MISSIONS[(i + 2) % n]!, period: daily },
    { ...WEEKLY_MISSIONS[((w % WEEKLY_MISSIONS.length) + WEEKLY_MISSIONS.length) % WEEKLY_MISSIONS.length]!, period: weekly },
  ];
}

/** O que uma partida rendeu para um jogador. */
export interface MatchCounters {
  finished: number;
  won: number;
  votedSpy: number;
  askedNew: number;
}

export function missionProgress(goal: MissionGoal, c: MatchCounters): number {
  switch (goal) {
    case 'finish':
      return c.finished;
    case 'win':
      return c.won;
    case 'correctVote':
      return c.votedSpy;
    case 'askNew':
      return c.askedNew;
  }
}

/**
 * Por quem perguntou: quantas perguntas foram para alguém que ainda não tinha
 * sido perguntado naquela partida (premia incluir todo mundo).
 */
export function askedNewCounts(history: readonly { askerId: string; targetId: string }[]): Record<string, number> {
  const asked = new Set<string>();
  const out: Record<string, number> = {};
  for (const h of history) {
    if (!asked.has(h.targetId)) out[h.askerId] = (out[h.askerId] ?? 0) + 1;
    asked.add(h.targetId);
  }
  return out;
}

/** Quando a missão do tipo dado deixa de valer (meia-noite de Brasília; a semanal na segunda). */
export function missionEndsAt(kind: MissionDef['kind'], nowMs: number): number {
  const d = dayIndex(nowMs);
  const endDay = kind === 'daily' ? d + 1 : weekStart(d) + 7;
  return endDay * DAY_MS + BRT_OFFSET_MS;
}
