import { describe, expect, it } from 'vitest';
import { tableShape, tableSeats } from '@/components/game/tableLayout2d';

describe('mesa 2D: lugares em volta da mesa', () => {
  it('eu fico embaixo, no meio, e os outros seguem em volta', () => {
    const s = tableSeats(6, tableShape(6, false));
    expect(s).toHaveLength(6);
    expect(s[0]!.x).toBeCloseTo(50, 5);
    expect(s[0]!.y).toBeGreaterThan(80);
  });

  it('no celular com muita gente a mesa fica mais alta que larga e os nomes são mais curtos', () => {
    const wide = tableShape(8, false), tall = tableShape(8, true);
    expect(tall.aspect).toBeLessThan(1);
    expect(wide.aspect).toBeGreaterThan(1);
    expect(tall.labelMax).toBeLessThan(wide.labelMax);
    expect(tall.ry).toBeGreaterThan(tall.rx);
  });

  it('no celular com pouca gente continua quadrada', () => {
    expect(tableShape(4, true).aspect).toBe(1);
  });

  it('os bonecos do celular cheio ficam mais espalhados na vertical que na horizontal', () => {
    const s = tableSeats(10, tableShape(10, true));
    const ys = s.map((p) => p.y), xs = s.map((p) => p.x);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(Math.max(...xs) - Math.min(...xs));
    for (const p of s) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(100);
    }
  });
});
