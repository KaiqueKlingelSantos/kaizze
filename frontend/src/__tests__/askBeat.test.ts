import { describe, expect, it } from 'vitest';
import { askBanner, beamReveal, frameDue, perfStart, perfStep, pointWeight } from '@/components/game/table3d/askBeat';

describe('quem pergunta aponta para quem responde', () => {
  it('o braço sobe logo no começo, fica apontando e depois desce', () => {
    expect(pointWeight(0)).toBe(0);
    expect(pointWeight(0.35)).toBe(1);
    expect(pointWeight(2)).toBe(1);
    expect(pointWeight(2.85)).toBeGreaterThan(0);
    expect(pointWeight(2.85)).toBeLessThan(1);
    expect(pointWeight(3.2)).toBe(0);
    expect(pointWeight(-1)).toBe(0);
  });

  it('o arco entre os dois se desenha em pouco mais de meio segundo', () => {
    expect(beamReveal(0)).toBe(0);
    expect(beamReveal(0.3)).toBeCloseTo(0.5, 5);
    expect(beamReveal(0.6)).toBe(1);
    expect(beamReveal(9)).toBe(1);
  });
});

describe('anúncio da pergunta na tela', () => {
  const name = (id: string) => ({ a: 'Fabi', b: 'Ana', c: 'Caio' })[id] ?? '?';

  it('quem assiste vê os dois nomes', () => {
    expect(askBanner('a', 'b', 'c', name)).toEqual({ from: 'Fabi', to: 'Ana', who: 'other' });
  });
  it('quem responde lê "você"', () => {
    expect(askBanner('a', 'b', 'b', name)).toEqual({ from: 'Fabi', to: 'você', who: 'target' });
  });
  it('quem pergunta lê "Você"', () => {
    expect(askBanner('a', 'b', 'a', name)).toEqual({ from: 'Você', to: 'Ana', who: 'asker' });
  });
  it('sem alguém escolhido não há anúncio', () => {
    expect(askBanner('a', null, 'c', name)).toBeNull();
  });
});

describe('limite de quadros', () => {
  it('tela de 60 Hz desenha todo quadro', () => {
    expect(frameDue(16.7, 60)).toBe(true);
  });
  it('tela de 120 Hz desenha um sim, um não', () => {
    expect(frameDue(8.3, 60)).toBe(false);
    expect(frameDue(16.6, 60)).toBe(true);
  });
});

describe('qualidade que se ajusta sozinha quando o aparelho sofre', () => {
  const run = (p: ReturnType<typeof perfStart>, dt: number, secs: number) => {
    for (let t = 0; t < secs; t += dt) p = perfStep(p, dt);
    return p;
  };

  it('a 60 quadros por segundo nada muda', () => {
    const p = run(perfStart(2, true), 1 / 60, 20);
    expect(p).toMatchObject({ ratio: 2, shadows: true });
  });

  it('lento por uns segundos: baixa a resolução primeiro, sem passar de 1', () => {
    const p = run(perfStart(2, true), 1 / 25, 3.5);
    expect(p.ratio).toBe(1.75);
    expect(p.shadows).toBe(true);
    const q = run(p, 1 / 25, 30);
    expect(q.shadows).toBe(false);
    expect(q.ratio).toBe(0.75);
  });

  it('com a resolução já em 1, a sombra sai antes de borrar a imagem', () => {
    const p = run(perfStart(1, true), 1 / 25, 3.5);
    expect(p).toMatchObject({ ratio: 1, shadows: false });
  });

  it('a aba voltando depois de escondida (pulo enorme) não conta', () => {
    let p = perfStart(2, true);
    for (let i = 0; i < 10; i++) p = perfStep(p, 1.5);
    p = run(p, 1 / 60, 2);
    expect(p).toMatchObject({ ratio: 2, shadows: true });
  });

  it('um engasgo de meio segundo (compilação) no meio de quadros bons não conta', () => {
    let p = run(perfStart(2, true), 1 / 60, 1);
    p = perfStep(p, 0.5);
    p = run(p, 1 / 60, 10);
    expect(p).toMatchObject({ ratio: 2, shadows: true });
  });

  it('aparelho muito lento (3 quadros por segundo) também baixa a qualidade', () => {
    const p = run(perfStart(2, true), 1 / 3, 4);
    expect(p.ratio).toBe(1.75);
  });

  it('depois de baixar, espera assentar antes de baixar de novo', () => {
    const p = run(perfStart(2, true), 1 / 25, 2.4);
    expect(p.ratio).toBe(1.75);
    const q = run(p, 1 / 25, 1.5);
    expect(q.ratio).toBe(1.75);
  });
});
