import { describe, expect, it } from 'vitest';
import { REACTIONS } from '@kaizze/shared';
import { REACTION_META } from '@/components/game/ReactionGlyph';

describe('reações desenhadas', () => {
  it('cada reação do protocolo tem rótulo e ícone', () => {
    for (const r of REACTIONS) {
      expect(REACTION_META[r]?.label).toBeTruthy();
      expect(REACTION_META[r]?.icon).toBeTruthy();
    }
    expect(Object.keys(REACTION_META).sort()).toEqual([...REACTIONS].sort());
  });

  it('nenhum rótulo se repete', () => {
    const labels = REACTIONS.map((r) => REACTION_META[r].label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(labels).toEqual(['Pensando', 'Rindo', 'Chocado', 'De olho', 'Segredo', 'Aplausos']);
  });
});
