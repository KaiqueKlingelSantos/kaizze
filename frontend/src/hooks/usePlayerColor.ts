import { assignPlayerColors } from '@/lib/playerColor';
import { useGame } from '@/store/game';

let memory: Record<string, string> = {};

/** Cores da sala atual, estáveis enquanto o jogador continua no cliente. */
export function usePlayerColors(): Record<string, string> {
  const players = useGame((s) => s.state?.players);
  if (!players) return {};
  memory = assignPlayerColors(players, memory);
  return memory;
}

/** Cor de um jogador da sala atual. */
export function usePlayerColor(id?: string): string | undefined {
  const colors = usePlayerColors();
  return id ? colors[id] : undefined;
}
