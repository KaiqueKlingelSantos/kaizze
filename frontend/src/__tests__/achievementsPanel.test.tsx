import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AchievementsPanel } from '@/components/game/AchievementsPanel';

const stats = { gamesPlayed: 4, gamesAsSpy: 1, winsInvestigator: 2, winsSpy: 1, correctVotes: 1, lastChanceGuesses: 0, winStreak: 2, bestWinStreak: 2 };

describe('painel de conquistas', () => {
  it('mostra quantas foram conquistadas e marca as feitas', () => {
    const html = renderToStaticMarkup(<AchievementsPanel stats={stats} />);
    expect(html).toContain('1 de 7');
    expect(html).toContain('Primeira pista');
    expect(html).toContain('Conquistada');
  });

  it('cada uma tem barra de progresso acessível com o valor e a meta', () => {
    const html = renderToStaticMarkup(<AchievementsPanel stats={stats} />);
    expect(html).toMatch(/role="progressbar"[^>]*aria-valuenow="2"[^>]*aria-valuemax="3"|aria-valuemax="3"[^>]*aria-valuenow="2"/);
    expect((html.match(/role="progressbar"/g) ?? []).length).toBe(7);
  });

  it('mostra a sequência atual de vitórias', () => {
    expect(renderToStaticMarkup(<AchievementsPanel stats={stats} />)).toContain('2 vitórias seguidas agora');
    expect(renderToStaticMarkup(<AchievementsPanel stats={{ ...stats, winStreak: 0 }} />)).not.toContain('seguidas agora');
  });
});
