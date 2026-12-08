import { memo, startTransition, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AVATAR_IDS, LIMITS, nicknameProblem, type AvatarId } from '@kaizze/shared';
import { Avatar, avatarGroup, avatarName } from '@/components/brand/Avatar';
import { Field } from '@/components/ui/primitives';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';
import { PLAYER_COLORS } from '@/lib/playerColor';
import { BODY_FOR } from './table3d/avatars3d';
import { Stage3DSlot, Stage3DToggle, useStage3d } from './table3d/Stage3DSlot';

interface Props {
  nickname: string;
  avatar: AvatarId;
  onNickname: (v: string) => void;
  onAvatar: (v: AvatarId) => void;
  error?: string | null;
  autoFocus?: boolean;
}

export function validateNickname(nickname: string): string | null {
  // Sem Zod no navegador: a mesma regra do servidor, numa função pequena (o servidor revalida).
  return nicknameProblem(nickname);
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
            style={{ background: PLAYER_COLORS[i % PLAYER_COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(angle) * 80, y: Math.sin(angle) * 80, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        );
      })}
    </span>
  );
}

/**
 * Um quadradinho da grade. Memorizado: ao trocar de personagem, só o antigo e o
 * novo se redesenham (antes eram os 18, com as animações de todos).
 */
const AvatarTile = memo(function AvatarTile({ id, i, active, onChoose }: { id: AvatarId; i: number; active: boolean; onChoose: (id: AvatarId) => void }) {
  return (
    <motion.button
      type="button"
      onClick={() => onChoose(id)}
      aria-pressed={active}
      aria-label={avatarName(id)}
      title={`${avatarName(id)} · ${avatarGroup(id)}`}
      initial={{ opacity: 0, y: 12, scale: 0.9 }}
      animate={active ? { opacity: 1, y: [0, -10, 0], scale: 1.06 } : { opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -4, rotate: i % 2 ? 3 : -3 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18, delay: active ? 0 : i * 0.02 }}
      className={cn('relative grid aspect-square place-items-center rounded-[12px] p-1', active && 'ring-2 ring-paper')}
    >
      <div className="kz-idle w-full" style={{ animationDelay: `${(i * 0.23) % 2}s`, animationDuration: `${3 + (i % 4) * 0.4}s` }}>
        <Avatar id={id} size={64} className="h-auto w-full" />
      </div>
    </motion.button>
  );
});

export function IdentityForm({ nickname, avatar, onNickname, onAvatar, error, autoFocus }: Props) {
  // Função estável para a grade memorizada; lê sempre o personagem e o callback atuais.
  const latest = useRef({ avatar, onAvatar });
  latest.current = { avatar, onAvatar };
  const [choose] = useState(() => (id: AvatarId) => {
    if (id === latest.current.avatar) return;
    sfx.select();
    latest.current.onAvatar(id);
  });
  const s3d = useStage3d();
  // Se o 3D falhar aqui, esta tela fica no 2D até recarregar (a preferência não muda).
  const [failed, setFailed] = useState(false);
  // Os 18 retratos são o maior trabalho da tela. Entram logo depois do primeiro quadro, em partes
  // (transição), para a página não travar no celular; o lugar de cada um já fica reservado.
  const [gridReady, setGridReady] = useState(false);
  useEffect(() => startTransition(() => setGridReady(true)), []);
  const show3d = s3d.on && !failed;

  const portrait = (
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
  );

  return (
    <div className="space-y-6">
      <Field
        label="Apelido"
        placeholder="Como os outros vão te chamar…"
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
        {/* Palco de ficha policial: régua de altura atrás do retrato */}
        <div className="relative mb-4 flex items-center gap-5 overflow-hidden rounded-[var(--radius-card)] bg-ink-800 px-5 py-4 ring-1 ring-paper/10">
          <Stage3DToggle available={s3d.available && !failed} on={s3d.on} onChange={s3d.setOn} why={failed ? 'O 3D falhou neste aparelho; recarregue a página para tentar de novo.' : s3d.why} className="absolute left-2 top-2 z-10" />
          <div aria-hidden className="absolute inset-y-0 left-0 w-[150px] bg-[repeating-linear-gradient(180deg,rgb(237_240_251/0.16)_0_1px,transparent_1px_14px)]" />
          <div className="relative grid size-[104px] shrink-0 place-items-center">
            {show3d ? (
              <Stage3DSlot
                mode="bust"
                figures={[{ id: 'eu', body: BODY_FOR[avatar], away: false }]}
                fallback={portrait}
                onFail={() => setFailed(true)}
                className="absolute left-1/2 top-1/2 grid size-[124px] -translate-x-1/2 -translate-y-1/2 place-items-center"
              />
            ) : (
              portrait
            )}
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
                <div className="text-[13px] font-semibold text-fg-subtle">{avatarGroup(avatar)}</div>
                <div className="font-display text-[26px] font-extrabold leading-tight">{avatarName(avatar)}</div>
                <div className="mt-1 text-[13px] text-fg-muted">{nickname.trim() ? `Jogando como ${nickname.trim()}` : 'Toque em outro personagem para trocar'}</div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Grade: todos os personagens se mexendo */}
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {AVATAR_IDS.map((id, i) =>
            gridReady ? (
              <AvatarTile key={id} id={id} i={i} active={avatar === id} onChoose={choose} />
            ) : (
              <div key={id} data-slot="avatar" aria-hidden className="aspect-square" />
            ),
          )}
        </div>
      </fieldset>
    </div>
  );
}
