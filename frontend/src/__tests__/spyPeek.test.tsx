import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SPY_FRAMES, SPY_OFFSET, SpyPeek, lookFrame } from '@/components/brand/SpyPeek';
import { wakeNoticeAllowed } from '@/lib/wakeNotice';
import { nextQuestion, TURN_QUESTIONS } from '@/lib/turnQuestions';

describe('espião que olha para o ponteiro', () => {
  it('olha para a frente quando o ponteiro está no meio dele', () => {
    expect(lookFrame(500, 500, 1280)).toBe(3);
  });

  it('vira a cabeça para o lado do ponteiro, sem passar das pontas', () => {
    expect(lookFrame(1280, 500, 1280)).toBe(6);
    expect(lookFrame(0, 500, 1280)).toBe(0);
    expect(lookFrame(620, 500, 1280)).toBeGreaterThan(3);
    expect(lookFrame(380, 500, 1280)).toBeLessThan(3);
  });

  it('tem as 7 imagens no site', () => {
    expect(SPY_FRAMES).toHaveLength(7);
    for (const src of SPY_FRAMES) expect(existsSync(resolve(__dirname, '../../public', src.slice(1)))).toBe(true);
  });

  it('é decorativo e não captura cliques', () => {
    const html = renderToStaticMarkup(<SpyPeek role="investigator" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('pointer-events-none');
    expect((html.match(/<img /g) ?? []).length).toBe(7);
  });

  it('sai de trás da carta só no papel de espião', () => {
    const inv = renderToStaticMarkup(<SpyPeek role="investigator" />);
    const spy = renderToStaticMarkup(<SpyPeek role="spy" />);
    expect(inv).toContain('data-out="false"');
    expect(spy).toContain('data-out="true"');
  });
});

describe('pergunta da vez', () => {
  it('tem exemplos com quem pergunta, para quem, pergunta e resposta', () => {
    expect(TURN_QUESTIONS.length).toBeGreaterThanOrEqual(4);
    for (const q of TURN_QUESTIONS) {
      expect(q.from).not.toBe(q.to);
      expect(q.question.endsWith('?')).toBe(true);
      expect(q.answer.length).toBeGreaterThan(3);
    }
  });

  it('avança e volta em círculo', () => {
    const n = TURN_QUESTIONS.length;
    expect(nextQuestion(0, 1)).toBe(1);
    expect(nextQuestion(n - 1, 1)).toBe(0);
    expect(nextQuestion(0, -1)).toBe(n - 1);
  });
});

describe('espião na posição de espiar', () => {
  it('no papel de investigador mostra chapéu e óculos por cima da carta, não só a ponta do chapéu', () => {
    // a parte visível acima da carta é (1 − deslocamento) da altura do boneco; os óculos ficam em ~31% da altura
    expect(1 - SPY_OFFSET.investigator).toBeGreaterThanOrEqual(0.38);
    expect(1 - SPY_OFFSET.investigator).toBeLessThanOrEqual(0.46);
    expect(SPY_OFFSET.spy).toBeLessThan(SPY_OFFSET.investigator);
  });
});

describe('aviso de servidor acordando', () => {
  it('não cobre a página inicial nem as páginas de texto, que não usam o servidor', () => {
    expect(wakeNoticeAllowed('/')).toBe(false);
    expect(wakeNoticeAllowed('/privacidade')).toBe(false);
    expect(wakeNoticeAllowed('/termos')).toBe(false);
  });
  it('aparece onde a pessoa espera o servidor', () => {
    expect(wakeNoticeAllowed('/jogar')).toBe(true);
    expect(wakeNoticeAllowed('/sala/ABC234')).toBe(true);
    expect(wakeNoticeAllowed('/perfil')).toBe(true);
  });
});
