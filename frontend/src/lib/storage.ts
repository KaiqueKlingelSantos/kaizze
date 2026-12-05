import { AVATAR_IDS, type AvatarId, type SessionCredentials } from '@kaizze/shared';

/** Acesso seguro ao armazenamento do navegador (pode falhar com cookies bloqueados). */
type StoreRef = () => Storage;
const local: StoreRef = () => localStorage;
const perTab: StoreRef = () => sessionStorage;

function read<T>(key: string, guard: (v: unknown) => v is T, store: StoreRef = local): T | null {
  try {
    const raw = store().getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return guard(value) ? value : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown, store: StoreRef = local): void {
  try {
    if (value === null) store().removeItem(key);
    else store().setItem(key, JSON.stringify(value));
  } catch {
    /* armazenamento indisponível: segue sem persistir */
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export interface Identity {
  nickname: string;
  avatar: AvatarId;
}

const isAvatar = (v: unknown): v is AvatarId => (AVATAR_IDS as readonly string[]).includes(v as string);

/** Aceita identidades antigas: mantém o apelido mesmo se o avatar não existir mais. */
const isIdentityLike = (v: unknown): v is { nickname: string; avatar?: unknown } =>
  isObj(v) && typeof v.nickname === 'string';

const isSession = (v: unknown): v is SessionCredentials =>
  isObj(v) && typeof v.code === 'string' && typeof v.playerId === 'string' && typeof v.token === 'string';

const isString = (v: unknown): v is string => typeof v === 'string';

export const storage = {
  identity: {
    get: (): Identity | null => {
      const saved = read('kaizze.identity', isIdentityLike);
      if (!saved) return null;
      return { nickname: saved.nickname, avatar: isAvatar(saved.avatar) ? saved.avatar : AVATAR_IDS[0] };
    },
    set: (v: Identity) => write('kaizze.identity', v),
  },
  /**
   * Credenciais da sala atual, por aba (sessionStorage): sobrevivem ao F5 e
   * à queda de conexão, e permitem vários jogadores no mesmo navegador.
   */
  session: {
    get: () => read('kaizze.session', isSession, perTab),
    set: (v: SessionCredentials | null) => write('kaizze.session', v, perTab),
  },
  /** Mesa 3D (beta): escolha do jogador neste navegador. */
  table3d: {
    get: () => read('kaizze.table3d', (v): v is boolean => typeof v === 'boolean') ?? false,
    set: (v: boolean) => write('kaizze.table3d', v),
  },
  /** Personagens em 3D na escolha e na sala de espera (ligado por padrão). */
  stage3d: {
    /** null: a pessoa ainda não escolheu (o aparelho decide; ver stage3dEnabled). */
    get: (): boolean | null => read('kaizze.stage3d', (v): v is boolean => typeof v === 'boolean'),
    set: (v: boolean) => write('kaizze.stage3d', v),
  },
  /** Câmera e qualidade da mesa 3D. */
  table3dView: {
    get: (): { cam: 'top' | 'pov'; q: 'alta' | 'leve' | null } => {
      const v = read('kaizze.table3d.view', isObj);
      return { cam: v?.cam === 'pov' ? 'pov' : 'top', q: v?.q === 'alta' || v?.q === 'leve' ? v.q : null };
    },
    set: (v: { cam: 'top' | 'pov'; q: 'alta' | 'leve' | null }) => write('kaizze.table3d.view', v),
  },
  profileToken: {
    get: () => read('kaizze.profile', isString),
    set: (v: string | null) => write('kaizze.profile', v),
  },
};
