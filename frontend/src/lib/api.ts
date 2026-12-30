import type { AvatarId, BalanceStats, LocationCategory, MatchHistoryEntry, ProfileStats, PublicRoomSummary, MissionView } from '@kaizze/shared';
import { SERVER_URL } from './config';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
  }
}

async function http<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${SERVER_URL}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...rest.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'Não foi possível contatar o servidor.');
  }
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!res.ok) throw new ApiError(res.status, body.error ?? 'Erro inesperado.', body.code);
  return body as T;
}

export const api = {
  stats: () => http<{ online: number; rooms: number; locations: number; persistence: boolean }>('/api/stats'),
  categories: () => http<(LocationCategory & { count: number })[]>('/api/locations/categories'),
  createProfile: (nickname: string, avatar: AvatarId) =>
    http<{ token: string; profile: { id: string; nickname: string; avatar: AvatarId } }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify({ nickname, avatar }),
    }),
  profile: (token: string) => http<ProfileStats>('/api/profiles/me', { token }),
  updateProfile: (token: string, patch: { nickname?: string; avatar?: AvatarId }) =>
    http('/api/profiles/me', { method: 'PATCH', token, body: JSON.stringify(patch) }),
  publicRooms: () => http<PublicRoomSummary[]>('/api/rooms/public'),
  balance: () => http<BalanceStats & { days: number }>('/api/stats/balance?days=30'),
  deleteProfile: (token: string) => http<void>('/api/profiles/me', { method: 'DELETE', token }),
  rotateProfileToken: (token: string) =>
    http<{ token: string }>('/api/profiles/me/rotate', { method: 'POST', token }),
  history: (token: string) => http<MatchHistoryEntry[]>('/api/profiles/me/matches', { token }),
  missions: (token: string) => http<MissionView[]>('/api/profiles/me/missions', { token }),
};
