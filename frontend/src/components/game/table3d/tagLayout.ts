// Etiquetas de nome da mesa 3D: com a mesa cheia, as de trás se amontoam na perspectiva.

/** Etiqueta na tela: x é o centro, y é a base (a etiqueta fica acima do ponto). */
export interface TagBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Quem tem o menor valor fica no lugar primeiro (a da frente). Sem ele, vale o maior y. */
  rank?: number;
}

const GAP = 2;

function hits(a: TagBox, ay: number, b: TagBox, by: number): boolean {
  return a.x - a.w / 2 < b.x + b.w / 2 && b.x - b.w / 2 < a.x + a.w / 2 && ay - a.h < by && by - b.h < ay;
}

function settle(tag: TagBox, start: number, placed: { tag: TagBox; y: number }[], dir: -1 | 1): number {
  let y = start;
  for (let guard = 0; guard <= placed.length; guard++) {
    const other = placed.find((p) => hits(tag, y, p.tag, p.y));
    if (!other) return y;
    y = dir < 0 ? other.y - other.tag.h - GAP : other.y + tag.h + GAP;
  }
  return y;
}

/**
 * Afasta as etiquetas que se sobrepõem. A da frente (maior y) fica no lugar; a de trás sobe.
 * Se subir a tiraria do topo (`minY`), ela desce abaixo da que atrapalha.
 */
export function spreadTags(tags: readonly TagBox[], minY: number): Map<string, { x: number; y: number }> {
  const placed: { tag: TagBox; y: number }[] = [];
  const out = new Map<string, { x: number; y: number }>();
  for (const tag of [...tags].sort((a, b) => (a.rank ?? -a.y) - (b.rank ?? -b.y))) {
    let y = settle(tag, tag.y, placed, -1);
    if (y - tag.h < minY) y = settle(tag, Math.max(tag.y, minY + tag.h), placed, 1);
    placed.push({ tag, y });
    out.set(tag.id, { x: tag.x, y });
  }
  return out;
}

/** Mesa cheia em tela estreita: etiquetas menores e nomes cortados. */
export function denseTags(players: number, width: number): boolean {
  return players >= 8 && width < 640;
}
