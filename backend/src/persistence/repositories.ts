import type { AvatarId, BalanceStats, MatchHistoryEntry, ProfileStats, ResultReason, ServerMetricEvent, Winner, MissionView } from '@kaizze/shared';

export interface ProfileRecord {
  id: string;
  nickname: string;
  avatar: AvatarId;
}

export interface ProfileRepository {
  readonly enabled: boolean;
  create(input: { nickname: string; avatar: AvatarId }): Promise<{ token: string; profile: ProfileRecord }>;
  findByToken(token: string): Promise<ProfileRecord | null>;
  update(token: string, patch: { nickname?: string; avatar?: AvatarId }): Promise<ProfileRecord | null>;
  stats(token: string): Promise<ProfileStats | null>;
  history(token: string, limit: number): Promise<MatchHistoryEntry[] | null>;
  /** Troca a chave do perfil: a antiga deixa de valer. Devolve a nova (ou null se não existir). */
  rotate(token: string): Promise<string | null>;
  /** Apaga o perfil (as partidas ficam anônimas). */
  remove(token: string): Promise<boolean>;
  /**
   * Primeira visita do dia: atualiza a última visita e devolve o que contar
   * ("perfil ativo" e, nos dias 1, 7 e 30, a retenção), sem guardar quem foi.
   */
  markSeen(token: string): Promise<ServerMetricEvent[]>;
  /** Missões ativas agora e o progresso do perfil (null = perfil não existe). */
  missions(token: string): Promise<MissionView[] | null>;
}

export interface MatchSummary {
  id: string;
  roomCode: string;
  location: { id: string; name: string; category: string };
  mode: string;
  winner: Winner;
  reason: ResultReason;
  spyCount: number;
  questions: number;
  votingRounds: number;
  durationSec: number;
  startedAt: Date;
  participants: {
    nickname: string;
    profileId: string | null;
    wasSpy: boolean;
    won: boolean;
    /** Votou num espião na última votação da partida. */
    votedSpy: boolean;
    /** Era o espião acusado e acertou o local na última chance. */
    lastChanceHit: boolean;
    /** Perguntas feitas a quem ainda não tinha sido perguntado na partida. */
    askedNew: number;
  }[];
}

export interface MatchRecorder {
  record(summary: MatchSummary): Promise<void>;
}

/** Estatísticas agregadas de equilíbrio (null = sem banco). */
export interface BalanceRepository {
  balance(sinceDays: number): Promise<BalanceStats | null>;
}

export interface HealthProbe {
  status(): Promise<'up' | 'down' | 'disabled'>;
}

/** Fotos das salas em andamento (sobrevivem a reinícios e deploys). */
export interface RoomStore {
  readonly enabled: boolean;
  save(code: string, data: unknown): Promise<void>;
  load(code: string): Promise<unknown | null>;
  remove(code: string): Promise<void>;
  /** Apaga fotos sem atividade desde a data. */
  purge(olderThan: Date): Promise<void>;
}
