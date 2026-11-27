import type { AvatarId, MatchHistoryEntry, ProfileStats, ResultReason, Winner } from '@kaizze/shared';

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
  participants: { nickname: string; profileId: string | null; wasSpy: boolean; won: boolean }[];
}

export interface MatchRecorder {
  record(summary: MatchSummary): Promise<void>;
}

export interface HealthProbe {
  status(): Promise<'up' | 'down' | 'disabled'>;
}
