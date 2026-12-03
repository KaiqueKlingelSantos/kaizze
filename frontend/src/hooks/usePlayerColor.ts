import { useMemo } from 'react';
import { assignPlayerColors } from '@/lib/playerColor';
import { useGame } from '@/store/game';

/** Cores da sala atual; as mesmas em todos os clientes (ver assignPlayerColors). */
export function usePlayerColors(): Record<string, string> {
  const players = useGame((s) => s.state?.players);
  return useMemo(() => (players ? assignPlayerColors(players) : {}), [players]);
}

/** Cor de um jogador da sala atual. */
export function usePlayerColor(id?: string): string | undefined {
  const colors = usePlayerColors();
  return id ? colors[id] : undefined;
}
