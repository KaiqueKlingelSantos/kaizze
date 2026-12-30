import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { MissionView } from '@kaizze/shared';
import { MissionsPanel, timeLeft } from '@/components/game/MissionsPanel';

const NOW = Date.parse('2026-12-30T15:00:00Z');
const m = (over: Partial<MissionView>): MissionView => ({
  id: 'd-finish',
  kind: 'daily',
  goal: 'finish',
  label: 'Termine 3 partidas',
  target: 3,
  progress: 1,
  done: false,
  reward: 30,
  endsAt: '2026-12-31T03:00:00.000Z',
  ...over,
});

describe('painel de missões', () => {
  it('separa diárias e semanal, com progresso e recompensa', () => {
    const html = renderToStaticMarkup(
      <MissionsPanel missions={[m({}), m({ id: 'w-vote', kind: 'weekly', label: 'Vote no espião certo em 5 partidas', target: 5, progress: 5, done: true, reward: 100, endsAt: '2027-01-04T03:00:00.000Z' })]} now={NOW} />,
    );
    expect(html).toContain('Missões do dia');
    expect(html).toContain('Missão da semana');
    expect(html).toContain('+30 de experiência');
    expect(html).toContain('1/3');
    expect(html).toContain('Completa');
    expect((html.match(/role="progressbar"/g) ?? []).length).toBe(2);
  });

  it('sem missões (servidor sem banco), não mostra nada', () => {
    expect(renderToStaticMarkup(<MissionsPanel missions={[]} now={NOW} />)).toBe('');
  });
});

describe('tempo que falta', () => {
  it('horas e minutos até a troca; dias para a semanal', () => {
    expect(timeLeft('2026-12-31T03:00:00.000Z', NOW)).toBe('12 h');
    expect(timeLeft('2026-12-30T15:40:00.000Z', NOW)).toBe('40 min');
    expect(timeLeft('2027-01-04T03:00:00.000Z', NOW)).toBe('4 dias');
  });
});
