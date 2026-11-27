import { AVATAR_IDS, type AvatarId, type SessionCredentials } from '@kaizze/shared';

/** Acesso seguro ao localStorage (pode falhar em aba anônima ou bloqueio de cookies). */
function read<T>(key: string, guard: (v: unknown) => v is T): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return guard(value) ? value : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* armazenamento indisponível: segue sem persistir */
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export interface Identity {
  nickname: string;
  avatar: AvatarId;
}

const isIdentity = (v: unknown): v is Identity =>
  isObj(v) && typeof v.nickname === 'string' && (AVATAR_IDS as readonly string[]).includes(v.avatar as string);

const isSession = (v: unknown): v is SessionCredentials =>
  isObj(v) && typeof v.code === 'string' && typeof v.playerId === 'string' && typeof v.token === 'string';

const isString = (v: unknown): v is string => typeof v === 'string';

export const storage = {
  identity: {
    get: () => read('kaizze.identity', isIdentity),
    set: (v: Identity) => write('kaizze.identity', v),
  },
  /** Credenciais da sala atual: usadas para reconectar após queda ou recarga. */
  session: {
    get: () => read('kaizze.session', isSession),
    set: (v: SessionCredentials | null) => write('kaizze.session', v),
  },
  profileToken: {
    get: () => read('kaizze.profile', isString),
    set: (v: string | null) => write('kaizze.profile', v),
  },
};
