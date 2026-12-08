import { describe, expect, it } from 'vitest';
import { diffFigures, lineupCols, lineupFit, lineupPositions, stage3dAvailable, stage3dEnabled, stage3dWhyOff, type Figure } from '@/components/game/table3d/stage3d';
import { storage } from '@/lib/storage';

describe('palco 3D: quando aparece', () => {
  const env = { webgl: true, fastGL: true, reducedMotion: false, saveData: false, touch: false };

  it('sem escolha da pessoa: liga sozinho só com placa de vídeo, sem menos-movimento e sem economia de dados', () => {
    expect(stage3dEnabled({ ...env, pref: null })).toBe(true);
    expect(stage3dEnabled({ ...env, fastGL: false, pref: null })).toBe(false);
    expect(stage3dEnabled({ ...env, reducedMotion: true, pref: null })).toBe(false);
    expect(stage3dEnabled({ ...env, saveData: true, pref: null })).toBe(false);
    // Celular (toque como entrada principal): começa no 2D para poupar bateria.
    expect(stage3dEnabled({ ...env, touch: true, pref: null })).toBe(false);
    expect(stage3dEnabled({ ...env, touch: true, pref: true })).toBe(true);
  });

  it('o botão 3D aparece sempre que há WebGL, e a escolha da pessoa vale', () => {
    expect(stage3dAvailable({ ...env, fastGL: false, reducedMotion: true })).toBe(true);
    expect(stage3dAvailable({ ...env, webgl: false, fastGL: false })).toBe(false);
    expect(stage3dEnabled({ ...env, reducedMotion: true, pref: true })).toBe(true);
    expect(stage3dEnabled({ ...env, fastGL: false, pref: true })).toBe(true);
    expect(stage3dEnabled({ ...env, pref: false })).toBe(false);
    expect(stage3dEnabled({ ...env, webgl: false, fastGL: false, pref: true })).toBe(false);
  });

  it('explica por que o 3D veio desligado', () => {
    expect(stage3dWhyOff(env)).toBeNull();
    expect(stage3dWhyOff({ ...env, webgl: false, fastGL: false })).toMatch(/aceleração de hardware/);
    expect(stage3dWhyOff({ ...env, fastGL: false })).toMatch(/placa de vídeo/);
    expect(stage3dWhyOff({ ...env, reducedMotion: true })).toMatch(/menos movimento/);
    expect(stage3dWhyOff({ ...env, saveData: true })).toMatch(/economia de dados/);
    expect(stage3dWhyOff({ ...env, touch: true })).toMatch(/celular/);
  });

  it('preferência do palco 3D começa sem escolha', () => {
    expect(storage.stage3d.get()).toBeNull();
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
