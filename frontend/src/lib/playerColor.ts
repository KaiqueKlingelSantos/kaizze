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

type Seat = { id: string; joinedAt: number; [key: string]: unknown };

/**
 * Atribui cores por ordem de entrada. Quem já tinha cor (em `previous`) fica
 * com ela; quem chega pega a menor cor livre. Assim, alguém sair da sala não
 * muda a cor de quem ficou.
 */
export function assignPlayerColors(players: Seat[], previous: Record<string, string> = {}): Record<string, string> {
  const ordered = [...players].sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const result: Record<string, string> = {};
  const taken = new Set<string>();
  for (const { id } of ordered) {
    const kept = previous[id];
    if (kept && !taken.has(kept)) {
      result[id] = kept;
      taken.add(kept);
    }
  }
  for (const { id } of ordered) {
    if (result[id]) continue;
    const free: string = PLAYER_COLORS.find((c) => !taken.has(c)) ?? PLAYER_COLORS[taken.size % PLAYER_COLORS.length] ?? PLAYER_COLORS[0];
    result[id] = free;
    taken.add(free);
  }
  return result;
}
