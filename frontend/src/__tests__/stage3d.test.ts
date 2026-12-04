import { describe, expect, it } from 'vitest';
import { diffFigures, lineupCols, lineupFit, lineupPositions, stage3dEnabled, type Figure } from '@/components/game/table3d/stage3d';
import { storage } from '@/lib/storage';

describe('palco 3D: quando aparece', () => {
  it('3D só com WebGL, preferência ligada, sem menos-movimento e sem economia de dados', () => {
    const ok = { webgl: true, pref: true, reducedMotion: false, saveData: false };
    expect(stage3dEnabled(ok)).toBe(true);
    for (const k of ['webgl', 'pref'] as const) expect(stage3dEnabled({ ...ok, [k]: false })).toBe(false);
    for (const k of ['reducedMotion', 'saveData'] as const) expect(stage3dEnabled({ ...ok, [k]: true })).toBe(false);
  });

  it('preferência do palco 3D começa ligada', () => {
    expect(storage.stage3d.get()).toBe(true);
  });
});

describe('palco 3D: fila da sala', () => {
  it('1 a 10 bonecos, centrada, sem dois no mesmo lugar, uma ou duas fileiras', () => {
    for (const n of [1, 4, 10])
      for (const cols of [n, Math.ceil(n / 2)]) {
        const p = lineupPositions(n, cols);
        expect(p).toHaveLength(n);
        expect(new Set(p.map((q) => `${q.x},${q.z}`)).size).toBe(n);
        for (const row of [0, 1]) {
          const xs = p.filter((q) => q.row === row).map((q) => q.x);
          if (xs.length) expect(Math.abs(Math.min(...xs) + Math.max(...xs))).toBeLessThan(1e-9);
        }
        expect(p.some((q) => q.row === 1)).toBe(n > cols);
      }
  });

  it('colunas: tela larga uma fileira, estreita duas', () => {
    expect(lineupCols(800, 8)).toBe(8);
    expect(lineupCols(360, 8)).toBe(4);
    expect(lineupCols(360, 1)).toBe(1);
  });

  it('colunas: cada boneco tem espaço para o nome (uns 72 px); poucos cabem numa fileira mesmo no celular', () => {
    expect(lineupCols(300, 4)).toBe(4);
    expect(lineupCols(300, 2)).toBe(2);
    expect(lineupCols(300, 5)).toBe(3);
    expect(lineupCols(700, 10)).toBe(5);
    expect(lineupCols(1100, 10)).toBe(10);
  });
});

describe('palco 3D: vagas abertas na fila', () => {
  it('numa fileira as vagas entram nela; com duas, só ocupam o que sobrar', () => {
    expect(lineupFit(1100, 6, 4)).toEqual({ cols: 10, open: 4, rows: 1 });
    expect(lineupFit(300, 3, 4)).toEqual({ cols: 3, open: 0, rows: 1 });
    expect(lineupFit(300, 5, 4)).toEqual({ cols: 3, open: 1, rows: 2 });
    expect(lineupFit(300, 10, 0)).toEqual({ cols: 5, open: 0, rows: 2 });
  });
});

describe('palco 3D: quem entra, sai ou troca', () => {
  it('entra, sai, troca de avatar refaz só aquele; cair da conexão não refaz', () => {
    const a: Figure = { id: 'a', body: 'zorg', away: false }, b: Figure = { id: 'b', body: 'k7', away: false };
    const d = diffFigures([a, b], [{ ...a, away: true }, { id: 'b', body: 'grom', away: false }, { id: 'c', body: 'lyra', away: false }]);
    expect(d.remove).toEqual([]);
    expect(d.rebuild.map((f) => f.id)).toEqual(['b']);
    expect(d.add.map((f) => f.id)).toEqual(['c']);
    expect(diffFigures([a, b], [b]).remove).toEqual(['a']);
  });
});
