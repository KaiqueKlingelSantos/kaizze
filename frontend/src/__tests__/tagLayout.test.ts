import { describe, expect, it } from 'vitest';
import { denseTags, spreadTags, type TagBox } from '@/components/game/table3d/tagLayout';

const box = (id: string, x: number, y: number, w = 100, h = 30): TagBox => ({ id, x, y, w, h });
const rect = (b: TagBox, p: { x: number; y: number }) => ({ l: p.x - b.w / 2, r: p.x + b.w / 2, t: p.y - b.h, b: p.y });
const overlaps = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

describe('spreadTags', () => {
  it('não mexe em etiquetas que já não se tocam', () => {
    const tags = [box('a', 60, 100), box('b', 200, 100), box('c', 60, 200)];
    const out = spreadTags(tags, 0);
    for (const t of tags) expect(out.get(t.id)).toEqual({ x: t.x, y: t.y });
  });

  it('sobe a etiqueta de trás (menor y) e deixa a da frente no lugar', () => {
    const front = box('front', 100, 200);
    const back = box('back', 120, 190);
    const out = spreadTags([back, front], 0);
    expect(out.get('front')).toEqual({ x: 100, y: 200 });
    expect(out.get('back')!.y).toBeLessThanOrEqual(200 - 30 - 2);
    expect(overlaps(rect(front, out.get('front')!), rect(back, out.get('back')!))).toBe(false);
  });

  it('com 10 etiquetas amontoadas no fundo, nenhuma fica por cima de outra', () => {
    const tags = Array.from({ length: 10 }, (_, i) => box(String(i), 120 + (i % 3) * 30, 300 - i * 6, 90, 26));
    const out = spreadTags(tags, 0);
    const rs = tags.map((t) => rect(t, out.get(t.id)!));
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) expect(overlaps(rs[i]!, rs[j]!)).toBe(false);
  });

  it('com rank, quem tem o menor rank fica no lugar mesmo estando mais acima', () => {
    const near = { ...box('near', 100, 190), rank: 1 };
    const far = { ...box('far', 110, 200), rank: 2 };
    const out = spreadTags([far, near], 0);
    expect(out.get('near')).toEqual({ x: 100, y: 190 });
    expect(out.get('far')!.y).not.toBe(200);
  });

  it('quando não cabe em cima, desce abaixo da etiqueta em vez de sair da tela', () => {
    const front = box('front', 100, 40);
    const back = box('back', 100, 35);
    const out = spreadTags([front, back], 4);
    const p = out.get('back')!;
    expect(p.y - back.h).toBeGreaterThanOrEqual(4);
    expect(overlaps(rect(front, out.get('front')!), rect(back, p))).toBe(false);
  });
});

describe('denseTags', () => {
  it('fica compacto com mesa cheia em tela estreita', () => {
    expect(denseTags(10, 360)).toBe(true);
    expect(denseTags(8, 420)).toBe(true);
  });
  it('fica normal com poucos jogadores ou tela larga', () => {
    expect(denseTags(6, 360)).toBe(false);
    expect(denseTags(10, 1280)).toBe(false);
  });
});
