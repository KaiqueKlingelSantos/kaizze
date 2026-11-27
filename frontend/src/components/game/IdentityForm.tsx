import { AVATAR_IDS, LIMITS, nicknameSchema, type AvatarId } from '@kaizze/shared';
import { Avatar, avatarGroup, avatarName } from '@/components/brand/Avatar';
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
          <span className="text-[12.5px] font-semibold text-fg">
            {avatarName(avatar)} <span className="font-normal text-fg-subtle">· {avatarGroup(avatar)}</span>
          </span>
        </legend>
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {AVATAR_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onAvatar(id)}
              aria-pressed={avatar === id}
              aria-label={avatarName(id)}
              className={cn(
                'relative grid aspect-square place-items-center rounded-[20px] p-1 transition-transform duration-150',
                avatar === id
                  ? 'scale-[1.04] bg-signal shadow-[0_4px_0_var(--color-signal-deep)]'
                  : 'hover:-translate-y-0.5',
              )}
            >
              <Avatar id={id} size={64} className="h-auto w-full" />
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
