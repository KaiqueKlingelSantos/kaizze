import { DEFAULT_COSMETICS, type PublicRoomState } from '@kaizze/shared';

/**
 * Tolera um servidor de versão anterior (ex.: durante uma publicação, quando a
 * página nova chega antes do servidor novo): preenche campos que ele não envia.
 */
export function normalize(state: PublicRoomState): PublicRoomState {
  return {
    ...state,
    scores: state.scores ?? {},
    players: state.players.map((p) => ({ ...p, cosmetics: p.cosmetics ?? DEFAULT_COSMETICS })),
    settings: {
      ...state.settings,
      poolSize: state.settings.poolSize ?? 24,
      spyLastChance: state.settings.spyLastChance ?? true,
      textMode: state.settings.textMode ?? false,
      turnSeconds: state.settings.turnSeconds ?? 0,
      isPublic: state.settings.isPublic ?? false,
      fairDraw: state.settings.fairDraw ?? false,
      customLocations: state.settings.customLocations ?? [],
    },
    match: state.match
      ? {
          ...state.match,
          lastChance: state.match.lastChance ?? null,
          history: state.match.history ?? [],
          turn: state.match.turn
            ? { ...state.match.turn, endsAt: state.match.turn.endsAt ?? null, question: state.match.turn.question ?? null, lastExchange: state.match.turn.lastExchange ?? null }
            : null,
        }
      : null,
  };
}
