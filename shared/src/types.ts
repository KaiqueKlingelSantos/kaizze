import type { Cosmetics } from './cosmetics';
import type { AvatarId, GameMode, TieRule } from './constants';

export type Phase = 'lobby' | 'reveal' | 'investigation' | 'voting' | 'last_chance' | 'result';

export interface GameSettings {
  maxPlayers: number;
  spyCount: number;
  roundMinutes: number;
  categories: string[];
  mode: GameMode;
  allowEarlyVote: boolean;
  voteSeconds: number;
  tieRule: TieRule;
  /** Quantos locais aparecem na lista da partida (sorteados entre as categorias). */
  poolSize: number;
  /** Espião acusado ganha uma última tentativa de acertar o local. */
  spyLastChance: boolean;
  /** Perguntas e respostas digitadas na tela, em vez de faladas por voz. */
  textMode: boolean;
  /** Tempo máximo de cada vez em segundos (0 = sem limite); depois passa sozinha. */
  turnSeconds: number;
  /** Sala aparece na lista de salas abertas. */
  isPublic: boolean;
  /** Sorteio equilibrado: quem foi espião há pouco cai menos, e locais recentes não repetem. */
  fairDraw: boolean;
  /** Locais criados pelo anfitrião (entram junto com as categorias). */
  customLocations: string[];
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  avatar: AvatarId;
  /** Personalização já conferida pelo servidor. */
  cosmetics: Cosmetics;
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
  /** Fim do tempo desta vez (nulo = sem limite ou pausado). */
  endsAt: number | null;
  /** Modo texto: a pergunta em andamento. */
  question: string | null;
  /** Modo texto: a última troca concluída, para todos lerem. */
  lastExchange: { askerId: string; targetId: string; question: string; answer: string | null } | null;
}

/** Uma troca concluída da investigação: quem perguntou para quem. */
export interface ExchangeEntry {
  round: number;
  askerId: string;
  targetId: string;
  /** Modo texto: a pergunta escrita. */
  question: string | null;
  /** Modo texto: a resposta (nula sem texto, por tempo esgotado ou encerrada por outro). */
  answer: string | null;
  outcome: 'answered' | 'timeout';
  at: number;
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
  | 'spy_left'
  | 'spy_last_guess';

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
  /** Pontos ganhos nesta partida, por jogador. */
  points: Record<string, number>;
  stats: {
    durationSec: number;
    questions: number;
    turns: number;
    rounds: number;
    votingRounds: number;
    earlyVotes: number;
  };
  /** Se a partida soma no perfil de quem jogou (ver `PROFILE_MATCH_MIN`). */
  countsForProfile: boolean;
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
  /** Trocas concluídas, da mais antiga para a mais recente (as últimas 40). */
  history: ExchangeEntry[];
  voting: PublicVoting | null;
  earlyVoteUsedBy: string[];
  /** Espião acusado tentando acertar o local antes do resultado. */
  lastChance: { spyId: string; endsAt: number } | null;
  result: MatchResult | null;
}

export interface PublicRoomState {
  code: string;
  hostId: string;
  phase: Phase;
  settings: GameSettings;
  players: PublicPlayer[];
  match: PublicMatch | null;
  /** Placar acumulado da sala (pontos por jogador). */
  scores: Record<string, number>;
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
  /** Conquistas (ver `achievements.ts`). Contam a partir de 30/12/2026. */
  correctVotes: number;
  lastChanceGuesses: number;
  winStreak: number;
  bestWinStreak: number;
  /** Experiência ganha com missões completas (soma no nível). */
  missionXp: number;
}

/** Uma missão ativa e o progresso do perfil nela. */
export interface MissionView {
  id: string;
  kind: 'daily' | 'weekly';
  goal: 'finish' | 'win' | 'correctVote' | 'askNew';
  label: string;
  target: number;
  progress: number;
  done: boolean;
  reward: number;
  /** Quando deixa de valer (ISO). */
  endsAt: string;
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

export const REACTIONS = ['🤔', '😂', '😱', '👀', '🤫', '👏'] as const;
export type Reaction = (typeof REACTIONS)[number];

export interface ReactionEvent {
  playerId: string;
  emoji: Reaction;
  at: number;
}

export interface PublicRoomSummary {
  code: string;
  hostNickname: string;
  hostAvatar: AvatarId;
  players: number;
  maxPlayers: number;
  mode: GameMode;
  textMode: boolean;
}

export interface BalanceStats {
  matches: number;
  investigatorWins: number;
  spyWins: number;
  avgDurationSec: number;
  byReason: Record<string, number>;
}
