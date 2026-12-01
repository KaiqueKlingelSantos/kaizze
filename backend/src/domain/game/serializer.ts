import type { PrivateRole, PublicMatch, PublicRoomState } from '@kaizze/shared';
import type { LocationCatalog } from '../locations/LocationCatalog';
import type { Match, Room } from './model';

/** Quantas trocas recentes vão no estado público (mantém a mensagem leve). */
const PUBLIC_HISTORY = 40;

/**
 * Converte o estado interno em estado público.
 *
 * Regra de segurança: nada aqui pode revelar local, espiões ou votos
 * individuais antes de `match.result` existir. Os campos são copiados
 * um a um (lista de permissão) para que novos campos internos nunca
 * vazem por acidente.
 */
export function toPublicState(room: Room, now: number): PublicRoomState {
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    settings: { ...room.settings, categories: [...room.settings.categories] },
    players: [...room.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        cosmetics: { ...p.cosmetics },
        isHost: p.id === room.hostId,
        connected: p.connected,
        joinedAt: p.joinedAt,
      })),
    match: room.match ? toPublicMatch(room.match, room.phase, now) : null,
    scores: Object.fromEntries(room.scores),
    serverNow: now,
  };
}

function toPublicMatch(match: Match, phase: Room['phase'], now: number): PublicMatch {
  const v = match.voting;
  return {
    id: match.id,
    participantIds: [...match.participantIds],
    locationPool: match.pool,
    readyIds: [...match.readyIds],
    revealEndsAt: phase === 'reveal' ? match.revealEndsAt : null,
    endsAt: match.endsAt,
    remainingMs: match.endsAt !== null ? Math.max(0, match.endsAt - now) : match.remainingMs,
    turn: match.turn ? { ...match.turn } : null,
    history: match.history.slice(-PUBLIC_HISTORY).map((h) => ({ ...h })),
    voting: v
      ? {
          kind: v.kind,
          round: v.round,
          calledBy: v.calledBy,
          candidates: [...v.candidates],
          voterIds: [...v.voterIds],
          votedIds: [...v.votes.keys()],
          endsAt: v.endsAt,
        }
      : null,
    earlyVoteUsedBy: [...match.earlyVoteUsedBy],
    lastChance: match.lastChance ? { spyId: match.lastChance.spyId, endsAt: match.lastChance.endsAt } : null,
    result: match.result,
  };
}

/** Papel privado de um jogador. Deve ser enviado apenas ao socket dele. */
export function toPrivateRole(match: Match, playerId: string, catalog: LocationCatalog): PrivateRole | null {
  if (!match.originalParticipants.some((p) => p.id === playerId)) return null;
  if (match.spyIds.has(playerId)) {
    return { matchId: match.id, role: 'spy', spyCount: match.spyIds.size };
  }
  return {
    matchId: match.id,
    role: 'investigator',
    location: {
      id: match.location.id,
      name: match.location.name,
      category: catalog.categoryName(match.location.categoryId),
    },
    character: match.characters.get(playerId) ?? null,
  };
}
