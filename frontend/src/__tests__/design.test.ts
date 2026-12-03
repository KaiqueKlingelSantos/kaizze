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

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
/** Matiz (0–360) e saturação (0–1) de uma cor hex. */
const hsl = (hex: string) => {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s };
};
const themeHexes = [...theme.matchAll(/--color-[\w-]+:\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => m[1]!);

describe('contraste dos tokens', () => {
  it.each(['fg', 'fg-muted', 'fg-subtle'])('%s legível sobre o fundo e as superfícies', (t) => {
    expect(contrast(token(t), token('ink-950'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(t), token('ink-850'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(t), token('doc'))).toBeGreaterThanOrEqual(4.5);
  });
  it('texto sobre o violeta da marca', () => expect(contrast(token('on-brand'), token('brand'))).toBeGreaterThanOrEqual(4.5));
  it.each(['brand-light', 'spy', 'danger'])('%s legível sobre a noite', (t) => expect(contrast(token(t), token('ink-950'))).toBeGreaterThanOrEqual(4.5));
  it.each(['spy-fill', 'danger-fill'])('branco sobre %s', (t) => expect(contrast('#ffffff', token(t))).toBeGreaterThanOrEqual(4.5));
});

describe('paleta da noite', () => {
  it('não tem amarelo de destaque (a marca é violeta)', () => {
    const yellows = themeHexes.filter((hex) => {
      const { h, s } = hsl(hex);
      return h >= 35 && h <= 65 && s > 0.6;
    });
    // âmbar de atenção do relógio é a única exceção
    expect(yellows.filter((y) => y.toLowerCase() !== token('warn').toLowerCase())).toEqual([]);
    expect(hsl(token('brand')).h).toBeGreaterThan(240);
    expect(hsl(token('brand')).h).toBeLessThan(260);
  });
  it('o texto é branco frio, não creme', () => {
    const [r, , b] = rgb(token('fg'));
    expect(b).toBeGreaterThanOrEqual(r);
  });
  it('o espião tem cor própria, longe do violeta da marca', () => {
    expect(Math.abs(hsl(token('spy')).h - hsl(token('brand')).h)).toBeGreaterThan(50);
  });
  it('documentos do jogo são superfícies da noite, não papel', () => {
    const doc = css.slice(css.indexOf('.doc {'), css.indexOf('}', css.indexOf('.doc {')));
    expect(doc).toContain('var(--color-doc)');
    expect(contrast(token('doc'), token('ink-950'))).toBeLessThan(1.5);
  });

  it('a tarja que esconde o papel é neutra (não usa a cor do espião)', () => {
    const start = css.indexOf('.redact {');
    const redact = css.slice(start, css.indexOf('}', start));
    expect(redact).not.toMatch(/--color-spy/);
  });
});

describe('nave com movimento reduzido', () => {
  // Sem animação, a nave voltaria para translate(0,0): um pedaço no canto superior esquerdo.
  const rest = /\.kz-ufo\s*\{[^}]*animation:\s*none[^}]*transform:\s*translate\(/;
  it('para numa posição de descanso no céu quando o sistema pede menos movimento', () => {
    const blocks = css.split('@media (prefers-reduced-motion: reduce)').slice(1).map((b) => b.slice(0, b.indexOf('}\n')+1));
    expect(blocks.some((b) => rest.test(b))).toBe(true);
  });
  it('para numa posição de descanso no modo leve', () => {
    expect(css).toMatch(/\.kz-lite \.kz-ufo\s*\{[^}]*animation:\s*none[^}]*transform:\s*translate\(/);
  });
});
