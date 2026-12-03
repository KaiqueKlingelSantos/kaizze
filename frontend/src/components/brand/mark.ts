/**
 * Símbolo "Infiltrado", versão Noite: o K claro com uma cópia violeta atrás e
 * uma faixa do meio deslocada, como um sinal interceptado. Cores fixas (não
 * usam variáveis CSS) para o mesmo desenho servir no site, nos ícones e no
 * cartão de compartilhar, que é desenhado num canvas.
 */
export const BRAND_MARK = { bg: '#0c1433', front: '#edf0fb', back: '#6a58ee' } as const;

/** Contorno do K do símbolo, numa caixa de 21,2 × 24. */
export const MARK_K = 'M0 0h6v9.6L13.6 0h7.6l-9 11 9.6 13h-7.6L7.4 15.2 6 16.9V24H0z';
/** Posição do K dentro do quadro de 64. */
export const MARK_K_TRANSFORM = 'translate(18.9 17.6) scale(1.2)';
/** Deslocamento da cópia violeta e da faixa do meio. */
export const MARK_BACK_SHIFT = 'translate(3.2 2.6)';
export const MARK_SLICE_SHIFT = 'translate(4.5 0)';
/** Faixas horizontais (y, altura) em que o K da frente é cortado; a do meio desliza. */
export const MARK_BANDS = [
  [0, 27],
  [27, 7],
  [34, 30],
] as const;

/** Letras do logotipo KAIZZE (caixa 118 × 24). */
export const WORD_LETTERS = [
  'M0 0h4.6v24H0z',
  'M4.6 10.2 12.8 0h5.4L9.4 10.4 18.4 24H13L6.6 13.9 4.6 16.3z',
  'M22.4 24 30 0h5l7.6 24h-4.6l-1.7-5.6h-7.8L26.8 24zm6.2-9.6h5.6L31.5 5.8z',
  'M46.2 0h4.6v24h-4.6z',
  'M55 0h16v4H55zM55 20h16v4H55z',
  'M75.4 0h16v4h-16zM75.4 20h16v4h-16z',
  'M65.6 4h5.4L60.4 20H55z',
  'M86 4h5.4L80.8 20h-5.4z',
  'M96 0h4.6v24H96zM96 0h14.6v4H96zM96 10h12v4H96zM96 20h14.6v4H96z',
] as const;
