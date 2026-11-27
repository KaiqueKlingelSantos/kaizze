import { AVATAR_IDS, LIMITS, nicknameSchema, type AvatarId } from '@kaizze/shared';
import { Avatar, avatarName } from '@/components/brand/Avatar';
import { Field } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

interface Props {
  nickname: string;
  avatar: AvatarId;
  onNickname: (v: string) => void;
  onAvatar: (v: AvatarId) => void;
  error?: string | null;
  autoFocus?: boolean;
}

export function validateNickname(nickname: string): string | null {
  const r = nicknameSchema.safeParse(nickname);
  return r.success ? null : (r.error.issues[0]?.message ?? 'Apelido inválido');
}

export function IdentityForm({ nickname, avatar, onNickname, onAvatar, error, autoFocus }: Props) {
  return (
    <div className="space-y-6">
      <Field
        label="Apelido"
        placeholder="Como os outros vão te chamar"
        value={nickname}
        maxLength={LIMITS.nickname.max}
        onChange={(e) => onNickname(e.target.value)}
        error={error}
        autoComplete="nickname"
        autoFocus={autoFocus}
        hint={`${LIMITS.nickname.min} a ${LIMITS.nickname.max} caracteres`}
      />

      <fieldset>
        <legend className="mb-2.5 flex w-full items-center justify-between text-[13px] font-medium text-fg-muted">
          <span>Avatar</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-fg-subtle">{avatarName(avatar)}</span>
        </legend>
        <div className="grid grid-cols-6 gap-2">
          {AVATAR_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onAvatar(id)}
              aria-pressed={avatar === id}
              aria-label={avatarName(id)}
              className={cn(
                'relative grid aspect-square place-items-center rounded-xl border transition-all duration-150',
                avatar === id
                  ? 'border-signal/70 bg-signal/[0.06] shadow-[0_0_0_3px_rgb(91_140_255/0.12)]'
                  : 'border-transparent hover:border-white/10 hover:bg-white/[0.03]',
              )}
            >
              <Avatar id={id} size={38} className={avatar === id ? '' : 'opacity-70'} />
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
