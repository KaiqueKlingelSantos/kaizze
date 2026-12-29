import { describe, expect, it } from 'vitest';
import { lastDays, summarize, type MetricRow } from '@/lib/adminMetrics';

const row = (day: string, event: string, count: number, device: MetricRow['device'] = 'all'): MetricRow => ({ day, event, device, count });
const NOW = Date.parse('2026-12-10T15:00:00Z'); // 12h em Brasília

describe('dias do período', () => {
  it('termina hoje no horário de Brasília e não pula dias', () => {
    expect(lastDays(3, NOW)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    // 01h UTC do dia 11 ainda é dia 10 em Brasília.
    expect(lastDays(1, Date.parse('2026-12-11T01:00:00Z'))).toEqual(['2026-12-10']);
  });
});

describe('resumo do painel', () => {
  it('soma só os dias do período e preenche dias sem nada com zero', () => {
    const s = summarize([row('2026-12-01', 'match_started', 50), row('2026-12-09', 'match_started', 4), row('2026-12-10', 'match_started', 2)], 3, NOW);
    expect(s.totals.match_started).toBe(6);
    expect(s.daily.map((d) => d.started)).toEqual([0, 4, 2]);
  });

  it('abandono e conclusão sobre as partidas iniciadas; sem partidas, sem taxa', () => {
    const s = summarize([row('2026-12-10', 'match_started', 10), row('2026-12-10', 'match_completed', 7), row('2026-12-10', 'match_abandoned', 3)], 7, NOW);
    expect(s.completionRate).toBeCloseTo(0.7);
    expect(s.abandonRate).toBeCloseTo(0.3);
    expect(summarize([], 7, NOW).abandonRate).toBeNull();
  });

  it('retenção D1 compara a volta de um dia com os perfis criados no dia anterior', () => {
    const s = summarize(
      [
        row('2026-12-08', 'user_registered', 10),
        row('2026-12-09', 'returned_d1', 4),
        row('2026-12-09', 'user_registered', 5),
        row('2026-12-10', 'returned_d1', 1),
      ],
      3,
      NOW,
    );
    expect(s.retention.d1).toEqual({ returned: 5, base: 15, rate: 5 / 15 });
  });

  it('retenção sem base dentro do período fica sem taxa', () => {
    const s = summarize([row('2026-12-10', 'returned_d30', 2)], 7, NOW);
    expect(s.retention.d30).toEqual({ returned: 2, base: 0, rate: null });
  });

  it('aparelhos vêm das sessões, com a fatia de cada um', () => {
    const s = summarize(
      [row('2026-12-10', 'session_started', 6, 'mobile'), row('2026-12-10', 'session_started', 3, 'desktop'), row('2026-12-10', 'session_started', 1, 'tablet')],
      7,
      NOW,
    );
    expect(s.devices).toEqual([
      { device: 'mobile', count: 6, share: 0.6 },
      { device: 'desktop', count: 3, share: 0.3 },
      { device: 'tablet', count: 1, share: 0.1 },
    ]);
  });

  it('enfeites mais usados primeiro, com o nome legível', () => {
    const s = summarize([row('2026-12-10', 'cosmetic:frame:ouro', 2), row('2026-12-09', 'cosmetic:title:lenda', 5), row('2026-12-10', 'cosmetic:frame:ouro', 1)], 7, NOW);
    expect(s.cosmetics).toEqual([
      { kind: 'title', id: 'lenda', count: 5 },
      { kind: 'frame', id: 'ouro', count: 3 },
    ]);
  });
});
