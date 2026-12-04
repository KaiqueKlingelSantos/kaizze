import type {
  AvatarId,
  ChatMessage,
  Cosmetics,
  ExchangeEntry,
  GameSettings,
  Location,
  MatchResult,
  Phase,
  TurnState,
} from '@kaizze/shared';

/** Estado interno (servidor). Nunca é enviado diretamente ao cliente. */
export interface Player {
  id: string;
  nickname: string;
  avatar: AvatarId;
  /** Personalização já conferida contra as conquistas do perfil. */
  cosmetics: Cosmetics;
  tokenHash: string;
  profileId: string | null;
  socketId: string | null;
  connected: boolean;
  joinedAt: number;
  disconnectedAt: number | null;
}

export interface Voting {
  kind: 'early' | 'final';
  round: number;
  calledBy: string | null;
  candidates: string[];
  voterIds: string[];
  votes: Map<string, string>;
  endsAt: number;
}

export interface Match {
  id: string;
  location: Location;
  pool: { id: string; name: string }[];
  spyIds: Set<string>;
  characters: Map<string, string | null>;
  /** Ordem de turnos, embaralhada no início. */
  participantIds: string[];
  /** Todos que começaram a partida (inclui quem saiu), para estatísticas. */
  originalParticipants: { id: string; nickname: string; profileId: string | null }[];
  readyIds: Set<string>;
  revealEndsAt: number;
  createdAt: number;
  investigationStartedAt: number | null;
  endsAt: number | null;
  remainingMs: number;
  turn: TurnState | null;
  /** Trocas concluídas (limitado a HISTORY_MAX). */
  history: ExchangeEntry[];
  questions: number;
  voting: Voting | null;
  votingRounds: number;
  earlyVotes: number;
  earlyVoteUsedBy: Set<string>;
  lastChance: { spyId: string; endsAt: number; accusedId: string } | null;
  lastVotes: Map<string, string>;
  result: MatchResult | null;
  recorded: boolean;
}

export interface DrawMemory {
  /** Partidas já sorteadas nesta sala. */
  matches: number;
  /** Índice da última partida em que cada jogador foi espião. */
  lastSpyAt: Map<string, number>;
  /** Quantas partidas cada jogador já jogou nesta sala. */
  played: Map<string, number>;
  /** Locais sorteados recentemente (mais recente por último). */
  recentLocations: string[];
}

export const emptyDraw = (): DrawMemory => ({ matches: 0, lastSpyAt: new Map(), played: new Map(), recentLocations: [] });

export interface Room {
  code: string;
  hostId: string;
  phase: Phase;
  settings: GameSettings;
  players: Map<string, Player>;
  match: Match | null;
  chat: ChatMessage[];
  /** Placar acumulado entre partidas da mesma sala. */
  scores: Map<string, number>;
  /** Memória dos sorteios da sala (sorteio equilibrado). */
  draw: DrawMemory;
  createdAt: number;
  lastActivityAt: number;
  /**
   * Depois de um reinício do servidor, até quando quem ainda não voltou
   * continua contando na votação e na revelação (todos voltam desconectados).
   */
  holdUntil?: number | null;
}
