import { useMemo } from 'react';
import type { PublicPlayer } from '@kaizze/shared';
import { useGame } from '@/store/game';

/** Dados derivados do estado da sala, prontos para a interface. */
export function useRoom() {
  const state = useGame((s) => s.state)!;
  const session = useGame((s) => s.session)!;
  return useMemo(() => {
    const byId = new Map<string, PublicPlayer>(state.players.map((p) => [p.id, p]));
    const me = byId.get(session.playerId);
    const match = state.match;
    const participants = match ? match.participantIds.map((id) => byId.get(id)).filter(Boolean) as PublicPlayer[] : [];
    return {
      state,
      match,
      me,
      myId: session.playerId,
      isHost: state.hostId === session.playerId,
      byId,
      participants,
      name: (id: string | null | undefined) => (id ? (byId.get(id)?.nickname ?? 'Jogador que saiu') : '—'),
    };
  }, [state, session.playerId]);
}
