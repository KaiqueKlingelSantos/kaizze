import { describe, expect, it } from 'vitest';
import { activeMissions, askedNewCounts, DAILY_MISSIONS, missionEndsAt, missionPeriods, missionProgress, WEEKLY_MISSIONS } from './missions';

const at = (iso: string) => Date.parse(iso);

describe('períodos das missões (horário de Brasília)', () => {
  it('o dia vira à meia-noite de Brasília e a semana começa na segunda', () => {
    // Quarta, 30/12/2026, 12h em Brasília.
    expect(missionPeriods(at('2026-12-30T15:00:00Z'))).toEqual({ daily: '2026-12-30', weekly: '2026-12-28' });
    // 01h UTC de segunda (04/01) ainda é domingo (03/01) em Brasília: semana anterior.
    expect(missionPeriods(at('2027-01-04T01:00:00Z'))).toEqual({ daily: '2027-01-03', weekly: '2026-12-28' });
    expect(missionPeriods(at('2027-01-04T03:00:00Z'))).toEqual({ daily: '2027-01-04', weekly: '2027-01-04' });
  });
});

describe('missões do período', () => {
  it('duas diárias diferentes e uma semanal; iguais para todo mundo no mesmo dia', () => {
    const a = activeMissions(at('2026-12-30T15:00:00Z'));
    const b = activeMissions(at('2026-12-30T23:00:00Z'));
    expect(a).toEqual(b);
    const daily = a.filter((m) => m.kind === 'daily');
    expect(daily).toHaveLength(2);
    expect(daily[0]!.id).not.toBe(daily[1]!.id);
    expect(a.filter((m) => m.kind === 'weekly')).toHaveLength(1);
  });

  it('as diárias trocam de um dia para o outro e todas aparecem em alguns dias', () => {
    const seen = new Set<string>();
    for (let d = 0; d < 8; d++) {
      for (const m of activeMissions(at('2026-12-28T15:00:00Z') + d * 86_400_000)) if (m.kind === 'daily') seen.add(m.id);
    }
    expect(seen.size).toBe(DAILY_MISSIONS.length);
    expect(activeMissions(at('2026-12-30T15:00:00Z'))).not.toEqual(activeMissions(at('2026-12-31T15:00:00Z')));
  });

  it('recompensas: 30 por diária, 100 pela semanal; nenhuma missão pede só vitória na semanal', () => {
    for (const m of DAILY_MISSIONS) expect(m.reward).toBe(30);
    for (const m of WEEKLY_MISSIONS) expect(m.reward).toBe(100);
  });
});

describe('progresso de uma partida', () => {
  it('soma o que a partida rendeu em cada objetivo', () => {
    const counters = { finished: 1, won: 1, votedSpy: 0, askedNew: 2 };
    expect(missionProgress('finish', counters)).toBe(1);
    expect(missionProgress('win', counters)).toBe(1);
    expect(missionProgress('correctVote', counters)).toBe(0);
    expect(missionProgress('askNew', counters)).toBe(2);
  });
});

describe('perguntas para quem ainda não tinha sido perguntado', () => {
  it('conta, por quem perguntou, os alvos novos na partida', () => {
    const h = [
      { askerId: 'a', targetId: 'b' }, // novo
      { askerId: 'b', targetId: 'c' }, // novo
      { askerId: 'c', targetId: 'b' }, // b já foi perguntado
      { askerId: 'b', targetId: 'a' }, // novo
      { askerId: 'a', targetId: 'c' }, // c já foi
    ];
    expect(askedNewCounts(h)).toEqual({ a: 1, b: 2 });
  });
});

describe('quando a missão acaba', () => {
  it('a diária à meia-noite de Brasília; a semanal na segunda à meia-noite', () => {
    const now = at('2026-12-30T15:00:00Z'); // quarta, 12h em Brasília
    expect(new Date(missionEndsAt('daily', now)).toISOString()).toBe('2026-12-31T03:00:00.000Z');
    expect(new Date(missionEndsAt('weekly', now)).toISOString()).toBe('2027-01-04T03:00:00.000Z');
  });
});
