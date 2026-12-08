/**
 * Geometria da mesa 2D, pura (sem React): formato da mesa e lugar de cada jogador
 * numa elipse, em porcentagem da caixa. Eu fico sempre embaixo, no meio.
 */
export interface TableShape {
  /** Largura ÷ altura da caixa da mesa. */
  aspect: number;
  /** Raios da elipse dos lugares, em % da largura e da altura. */
  rx: number;
  ry: number;
  /** Largura máxima da placa de nome, em px. */
  labelMax: number;
}

/**
 * No computador a mesa é larga. No celular fica quadrada; com 7 ou mais jogadores,
 * mais alta que larga, para os bonecos se espalharem na vertical e os nomes caberem.
 */
export function tableShape(players: number, compact: boolean): TableShape {
  if (!compact) return { aspect: 16 / 11, rx: 41, ry: 37, labelMax: 132 };
  if (players <= 6) return { aspect: 1, rx: 40, ry: 38, labelMax: 104 };
  return { aspect: 4 / 5, rx: 37, ry: 41, labelMax: 84 };
}

export function tableSeats(n: number, shape: TableShape): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: 50 + shape.rx * Math.cos(a), y: 50 + shape.ry * Math.sin(a) };
  });
}
