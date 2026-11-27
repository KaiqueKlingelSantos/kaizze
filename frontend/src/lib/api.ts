import type { AvatarId, LocationCategory, MatchHistoryEntry, ProfileStats } from '@kaizze/shared';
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
  history: (token: string) => http<MatchHistoryEntry[]>('/api/profiles/me/matches', { token }),
};
