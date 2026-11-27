import type { AvatarId, GameMode, TieRule } from './constants';

export type Phase = 'lobby' | 'reveal' | 'investigation' | 'voting' | 'result';

export interface GameSettings {
  maxPlayers: number;
  spyCount: number;
  roundMinutes: number;
  categories: string[];
  mode: GameMode;
  allowEarlyVote: boolean;
  voteSeconds: number;
  tieRule: TieRule;
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  avatar: AvatarId;
  isHost: boolean;
  connected: boolean;
  joinedAt: number;
}

export interface TurnState {
  askerId: string;
  targetId: string | null;
  previousAskerId: string | null;
  turnCount: number;
  round: number;
}

export interface PublicVoting {
  kind: 'early' | 'final';
  round: number;
  calledBy: string | null;
  candidates: string[];
  voterIds: string[];
  votedIds: string[];
  endsAt: number;
}

export type Winner = 'investigators' | 'spies';

export type ResultReason =
  | 'spy_caught'
  | 'wrong_accusation'
  | 'no_consensus'
  | 'spy_guessed'
  | 'spy_wrong_guess'
  | 'spy_left';

export interface VoteTallyEntry {
  playerId: string;
  votes: number;
}

export interface MatchResult {
  winner: Winner;
  reason: ResultReason;
  spyIds: string[];
  location: { id: string; name: string; category: string };
  accusedId: string | null;
  guessedLocationId: string | null;
  tally: VoteTallyEntry[];
  /** Votos individuais, revelados apenas após o encerramento. */
  votes: Record<string, string>;
  stats: {
    durationSec: number;
    questions: number;
    turns: number;
    rounds: number;
    votingRounds: number;
    earlyVotes: number;
  };
}

export interface PublicMatch {
  id: string;
  participantIds: string[];
  locationPool: { id: string; name: string }[];
  readyIds: string[];
  revealEndsAt: number | null;
  /** Fim do cronômetro; nulo enquanto pausado (votação). */
  endsAt: number | null;
  remainingMs: number;
  turn: TurnState | null;
  voting: PublicVoting | null;
  earlyVoteUsedBy: string[];
  result: MatchResult | null;
}

export interface PublicRoomState {
  code: string;
  hostId: string;
  phase: Phase;
  settings: GameSettings;
  players: PublicPlayer[];
  match: PublicMatch | null;
  serverNow: number;
}

/** Informação privada: enviada somente ao próprio jogador. */
export type PrivateRole =
  | { matchId: string; role: 'spy'; spyCount: number }
  | {
      matchId: string;
      role: 'investigator';
      location: { id: string; name: string; category: string };
      character: string | null;
    };

export interface ChatMessage {
  id: string;
  playerId: string;
  nickname: string;
  text: string;
  at: number;
  system?: boolean;
}

export interface SessionCredentials {
  code: string;
  playerId: string;
  token: string;
}

export interface LocationCategory {
  id: string;
  name: string;
}

export interface Location {
  id: string;
  name: string;
  categoryId: string;
  description?: string;
  roles: string[];
}

export interface ProfileStats {
  nickname: string;
  avatar: AvatarId;
  gamesPlayed: number;
  gamesAsSpy: number;
  winsInvestigator: number;
  winsSpy: number;
  winRate: number;
  createdAt: string;
}

export interface MatchHistoryEntry {
  id: string;
  endedAt: string;
  locationName: string;
  wasSpy: boolean;
  won: boolean;
  winner: Winner;
  reason: ResultReason;
  playerCount: number;
  durationSec: number;
}
