import { AnimatePresence, motion } from 'motion/react';
import { AVATAR_IDS, LIMITS, nicknameSchema, type AvatarId } from '@kaizze/shared';
import { Avatar, avatarGroup, avatarName } from '@/components/brand/Avatar';
import { Field } from '@/components/ui/primitives';
import { sfx } from '@/lib/sfx';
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

/** Pequena explosão de estrelas quando um personagem é escolhido. */
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 size-2 rounded-full"
            style={{ background: i % 2 ? '#ffc547' : '#9b7bff' }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(angle) * 80, y: Math.sin(angle) * 80, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        );
      })}
    </span>
  );
}

export function IdentityForm({ nickname, avatar, onNickname, onAvatar, error, autoFocus }: Props) {
  const choose = (id: AvatarId) => {
    if (id === avatar) return;
    sfx.select();
    onAvatar(id);
  };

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
        <legend className="mb-3 text-[13px] font-medium text-fg-muted">Escolha seu personagem</legend>

        {/* Palco: o personagem escolhido, grande e animado */}
        <div className="relative mb-4 flex items-center gap-5 overflow-hidden rounded-[22px] bg-[#141b33] px-5 py-4 ring-1 ring-white/10">
          <div aria-hidden className="absolute -left-10 top-1/2 size-48 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_233_168/0.18),transparent_65%)]" />
          <div className="relative grid size-[104px] shrink-0 place-items-center">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={avatar}
                initial={{ scale: 0.4, rotate: -14, y: 30, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, y: 0, opacity: 1 }}
                exit={{ scale: 0.6, rotate: 12, y: -10, opacity: 0, transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                className="relative"
              >
                <Burst />
                <div className="kz-idle">
                  <Avatar id={avatar} size={104} />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="relative min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={avatar}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
              >
                <div className="text-[12px] font-semibold text-violet">{avatarGroup(avatar)}</div>
                <div className="font-display text-[26px] font-extrabold leading-tight">{avatarName(avatar)}</div>
                <div className="mt-1 text-[13px] text-fg-muted">{nickname.trim() ? `Jogando como ${nickname.trim()}` : 'Toque em outro personagem para trocar'}</div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Grade: todos os personagens se mexendo */}
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {AVATAR_IDS.map((id, i) => {
            const active = avatar === id;
            return (
              <motion.button
                key={id}
                type="button"
                onClick={() => choose(id)}
                aria-pressed={active}
                aria-label={avatarName(id)}
                title={`${avatarName(id)} · ${avatarGroup(id)}`}
                initial={{ opacity: 0, y: 12, scale: 0.9 }}
                animate={active ? { opacity: 1, y: [0, -10, 0], scale: 1.06 } : { opacity: 1, y: 0, scale: 1 }}
                whileHover={{ y: -4, rotate: i % 2 ? 3 : -3 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18, delay: active ? 0 : i * 0.02 }}
                className={cn(
                  'relative grid aspect-square place-items-center rounded-[20px] p-1',
                  active ? 'bg-signal shadow-[0_4px_0_var(--color-signal-deep)]' : 'bg-transparent',
                )}
              >
                <div className="kz-idle w-full" style={{ animationDelay: `${(i * 0.23) % 2}s`, animationDuration: `${3 + (i % 4) * 0.4}s` }}>
                  <Avatar id={id} size={64} className="h-auto w-full" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
