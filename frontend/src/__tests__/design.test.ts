import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast } from '@/lib/contrast';

const css = readFileSync(resolve(__dirname, '../styles/index.css'), 'utf8');
const theme = css.slice(css.indexOf('@theme'), css.indexOf('@layer base'));
const token = (name: string) => {
  const m = theme.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`));
  if (!m?.[1]) throw new Error(`token --color-${name} ausente`);
  return m[1];
};

describe('contraste dos tokens', () => {
  it.each(['fg', 'fg-muted', 'fg-subtle'])('%s legível sobre o fundo e as superfícies', (t) => {
    expect(contrast(token(t), token('ink-950'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(t), token('ink-850'))).toBeGreaterThanOrEqual(4.5);
  });
  it('tinta sobre papel', () => expect(contrast(token('ink-text'), token('paper'))).toBeGreaterThanOrEqual(4.5));
  it('texto sobre o amarelo da marca', () => expect(contrast(token('on-brand'), token('brand'))).toBeGreaterThanOrEqual(4.5));
  it.each(['violet-fill', 'danger-fill'])('branco sobre %s', (t) => expect(contrast('#ffffff', token(t))).toBeGreaterThanOrEqual(4.5));
});
