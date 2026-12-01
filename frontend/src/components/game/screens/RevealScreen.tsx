import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { Avatar } from '@/components/brand/Avatar';
import { RoleCardBack, RoleCardFace } from '@/components/game/RoleCard';
import { Button } from '@/components/ui/Button';
import { useRoom } from '@/hooks/useRoom';
import { useAction } from '@/hooks/useAction';
import { useCountdown } from '@/hooks/useCountdown';
import { request } from '@/lib/socket';
import { cn, formatClock } from '@/lib/cn';
import { useGame } from '@/store/game';
import { sfx } from '@/lib/sfx';
import { Tutorial, useTutorialSeen } from '@/components/game/Tutorial';

export function RevealScreen() {
  const { match, myId, participants } = useRoom();
  const role = useGame((s) => s.role);
  const [revealed, setRevealed] = useState(false);
  const tutorial = useTutorialSeen();
  const ready = useAction(() => request('game:ready', {}));
  const remaining = useCountdown(match?.revealEndsAt);
  const iAmReady = !!match?.readyIds.includes(myId);
  const readyCount = match?.readyIds.length ?? 0;

  useEffect(() => {
    if (revealed) sfx.reveal();
  }, [revealed]);

  // Esconde o cartão se a aba perder o foco (ex.: alguém pegou o celular).
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && setRevealed(false);
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  if (!match) return null;
  const serial = match.id.slice(0, 4).toUpperCase();

  return (
    <div className="mx-auto flex max-w-[460px] flex-col items-center pt-2 sm:pt-6">
      <Tutorial open={!tutorial.seen} onClose={tutorial.markSeen} />
      <div className="label-file">Revelação · Ficha {serial}</div>
      <h1 className="mt-3 text-center text-[clamp(26px,4vw,36px)] font-bold leading-tight tracking-[-0.03em]">
        Seu cartão chegou.
      </h1>
      <p className="mt-3 flex items-center gap-2 text-center text-[13.5px] text-fg-muted">
        <ShieldAlert className="size-4 text-warn" />
        Garanta que ninguém está olhando sua tela.
      </p>

      {/* Cartão com virada 3D */}
      <div className="mt-8 w-full [perspective:1400px]">
        <motion.button
          type="button"
          onClick={() => role && setRevealed((r) => !r)}
          className="relative block h-[400px] w-full rounded-[18px] text-left [transform-style:preserve-3d] focus-visible:outline-offset-4"
          animate={{ rotateY: revealed ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18, mass: 0.9 }}
          aria-label={revealed ? 'Ocultar papel' : 'Revelar meu papel'}
        >
          <div className="absolute inset-0 [backface-visibility:hidden]">
            <RoleCardBack hint={role ? 'Toque para revelar' : 'Recebendo papel…'} />
          </div>
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            {role && revealed && <RoleCardFace role={role} serial={serial} />}
          </div>
        </motion.button>
      </div>

      <div className="mt-6 flex w-full gap-2">
        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          disabled={!role}
          icon={revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          onClick={() => setRevealed((r) => !r)}
        >
          {revealed ? 'Ocultar' : 'Revelar meu papel'}
        </Button>
        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          disabled={iAmReady || !role}
          loading={ready.pending}
          icon={iAmReady ? <Check className="size-4" /> : undefined}
          onClick={() => {
            setRevealed(false);
            void ready.run();
          }}
        >
          {iAmReady ? 'Pronto' : 'Estou pronto'}
        </Button>
      </div>

      <div className="mt-10 w-full border-t border-[var(--line)] pt-5">
        <div className="flex items-center justify-between text-[13px]">
          <span className="text-fg-muted">
            <span className="font-semibold tabular-nums text-fg">{readyCount}</span> de {participants.length} prontos
          </span>
          <span className="text-[12.5px] tabular-nums text-fg-subtle">Início automático em {formatClock(remaining)}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {participants.map((p) => {
            const ok = match.readyIds.includes(p.id);
            return (
              <div key={p.id} className="relative" title={`${p.nickname}${ok ? ' — pronto' : ''}`}>
                <Avatar id={p.avatar} size={42} dimmed={!ok} />
                {ok && (
                  <span className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-ok text-ink-950 ring-2 ring-ink-950">
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className={cn('mt-4 text-xs text-fg-subtle')}>A investigação começa quando todos confirmarem.</p>
      </div>
    </div>
  );
}
