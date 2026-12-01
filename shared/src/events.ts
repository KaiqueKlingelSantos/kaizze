import type { ChatMessage, PrivateRole, PublicRoomState, Reaction, ReactionEvent, SessionCredentials } from './types';
import type { CreateRoomInput, JoinRoomInput, SettingsPatch } from './schemas';

export type ErrorCode =
  | 'invalid_payload'
  | 'rate_limited'
  | 'room_not_found'
  | 'room_full'
  | 'match_in_progress'
  | 'nickname_taken'
  | 'not_in_room'
  | 'not_host'
  | 'invalid_phase'
  | 'not_your_turn'
  | 'invalid_target'
  | 'not_enough_players'
  | 'already_voted'
  | 'early_vote_disabled'
  | 'early_vote_used'
  | 'not_spy'
  | 'invalid_session'
  | 'internal';

export type Ack<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: { code: ErrorCode; message: string } };

type AckFn<T = undefined> = (res: Ack<T>) => void;

export interface JoinedPayload {
  session: SessionCredentials;
  state: PublicRoomState;
}

export interface ClientToServerEvents {
  'room:create': (payload: CreateRoomInput, ack: AckFn<JoinedPayload>) => void;
  'room:join': (payload: JoinRoomInput, ack: AckFn<JoinedPayload>) => void;
  'room:resume': (payload: SessionCredentials, ack: AckFn<JoinedPayload>) => void;
  'room:leave': (payload: Record<string, never>, ack: AckFn) => void;
  'room:kick': (payload: { targetId: string }, ack: AckFn) => void;
  'room:settings': (payload: SettingsPatch, ack: AckFn) => void;
  'room:toLobby': (payload: Record<string, never>, ack: AckFn) => void;
  'room:resetScores': (payload: Record<string, never>, ack: AckFn) => void;
  'game:react': (payload: { emoji: Reaction }, ack: AckFn) => void;
  'game:start': (payload: Record<string, never>, ack: AckFn) => void;
  'game:ready': (payload: Record<string, never>, ack: AckFn) => void;
  'game:ask': (payload: { targetId: string; text?: string }, ack: AckFn) => void;
  'game:answered': (payload: { text?: string }, ack: AckFn) => void;
  'game:pass': (payload: Record<string, never>, ack: AckFn) => void;
  'game:callVote': (payload: Record<string, never>, ack: AckFn) => void;
  'game:vote': (payload: { targetId: string }, ack: AckFn) => void;
  'game:guess': (payload: { locationId: string }, ack: AckFn) => void;
  'game:end': (payload: Record<string, never>, ack: AckFn) => void;
  'chat:send': (payload: { text: string }, ack: AckFn) => void;
}

export interface ServerToClientEvents {
  'room:state': (state: PublicRoomState) => void;
  'room:kicked': (payload: { reason: string }) => void;
  'game:role': (role: PrivateRole | null) => void;
  'game:myVote': (payload: { targetId: string | null }) => void;
  'chat:message': (msg: ChatMessage) => void;
  'chat:history': (msgs: ChatMessage[]) => void;
  'presence:count': (payload: { online: number; rooms: number }) => void;
  'room:reaction': (payload: ReactionEvent) => void;
}
