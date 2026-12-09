import { describe, expect, it } from 'vitest';
import { CLIENT_METRIC_EVENTS, isClientMetricEvent, metricDay, retentionEvent } from './metrics';

const at = (iso: string) => Date.parse(iso);

describe('dia das métricas (horário de Brasília)', () => {
  it('21h de Brasília ainda é o mesmo dia, mesmo já sendo o dia seguinte em UTC', () => {
    expect(metricDay(at('2026-12-10T00:30:00Z'))).toBe('2026-12-09');
  });
  it('3h da manhã em UTC (meia-noite em Brasília) já é o dia novo', () => {
    expect(metricDay(at('2026-12-10T03:00:00Z'))).toBe('2026-12-10');
  });
});

describe('retenção sem identificador', () => {
  const created = at('2026-12-01T15:00:00Z');

  it('volta no dia seguinte conta como D1', () => {
    expect(retentionEvent(created, created, at('2026-12-02T12:00:00Z'))).toBe('returned_d1');
  });
  it('volta no 7º e no 30º dia contam como D7 e D30', () => {
    expect(retentionEvent(created, created, at('2026-12-08T12:00:00Z'))).toBe('returned_d7');
    expect(retentionEvent(created, created, at('2026-12-31T12:00:00Z'))).toBe('returned_d30');
  });
  it('só conta a primeira visita do dia', () => {
    expect(retentionEvent(created, at('2026-12-02T10:00:00Z'), at('2026-12-02T20:00:00Z'))).toBeNull();
  });
  it('outros dias não contam', () => {
    expect(retentionEvent(created, created, at('2026-12-01T20:00:00Z'))).toBeNull();
    expect(retentionEvent(created, created, at('2026-12-04T12:00:00Z'))).toBeNull();
  });
});

describe('eventos que o navegador pode enviar', () => {
  it('aceita só a lista fechada', () => {
    for (const e of CLIENT_METRIC_EVENTS) expect(isClientMetricEvent(e)).toBe(true);
    expect(isClientMetricEvent('match_completed')).toBe(false);
    expect(isClientMetricEvent('qualquer')).toBe(false);
  });
});
