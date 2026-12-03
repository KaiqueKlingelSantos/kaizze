/**
 * Cor de identidade de cada jogador (como num jogo .io): aparece na placa,
 * no nome, no chat, no voto e no histórico. Dez cores para até dez jogadores.
 */
export const PLAYER_COLORS = [
  '#FF6B5B', // coral
  '#FFB547', // âmbar
  '#A8E063', // lima
  '#3DDC97', // menta
  '#4CC9F0', // céu
  '#6E9BFF', // azul
  '#A78BFA', // lavanda
  '#FF7AC6', // rosa
  '#E3C796', // areia
  '#E070F0', // magenta
] as const;


/** Hash FNV-1a de 32 bits: igual em todos os navegadores. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Cor que o jogador recebe se ninguém que entrou antes já estiver com ela. */
export function preferredPlayerColor(id: string): string {
  return PLAYER_COLORS[hash(id) % PLAYER_COLORS.length]!;
}

/**
 * Cores da sala calculadas só a partir da lista atual, sem memória: todos os
 * clientes (inclusive quem abriu a aba agora ou deu F5) veem as mesmas cores.
 * Cada jogador tenta a cor preferida pelo próprio id; em colisão, quem entrou
 * antes fica com ela e o outro pega a próxima livre. Quem sai só pode mudar a
 * cor de quem tinha colidido com ele.
 */
export function assignPlayerColors<T extends { id: string; joinedAt: number }>(players: readonly T[]): Record<string, string> {
  const ordered = [...players].sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const result: Record<string, string> = {};
  const taken = new Set<number>();
  const n = PLAYER_COLORS.length;
  for (const { id } of ordered) {
    const start = hash(id) % n;
    let slot = start;
    for (let step = 0; step < n && taken.has(slot); step++) slot = (start + step + 1) % n;
    if (taken.size >= n) slot = start; // mais jogadores que cores: repete a preferida
    taken.add(slot);
    result[id] = PLAYER_COLORS[slot]!;
  }
  return result;
}
