import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Box } from 'lucide-react';
import { cn } from '@/lib/cn';
import { storage } from '@/lib/storage';
import { stage3dAvailable, stage3dEnabled, stage3dEnv, stage3dWhyOff } from './stage3d';
import { Fallback3D } from './Table3DSlot';
import type { Stage3DProps } from './Stage3D';

/** Carregado sob demanda: o three.js só baixa quando o palco 3D aparece. */
const Stage3D = lazy(() => import('./Stage3D'));

/** O navegador desenha 3D (mesmo que a pessoa precise ligar). */
const capable = () => stage3dAvailable(stage3dEnv());

/** Palco 3D da escolha e da sala: ligado sozinho onde o aparelho aguenta; o botão vale sempre. */
export function useStage3d(): { available: boolean; on: boolean; setOn: (v: boolean) => void; why: string | null } {
  const [env] = useState(stage3dEnv);
  const [pref, setPref] = useState(() => storage.stage3d.get());
  const setOn = (v: boolean) => {
    setPref(v);
    storage.stage3d.set(v);
  };
  return { available: stage3dAvailable(env), on: stage3dEnabled({ ...env, pref }), setOn, why: stage3dWhyOff(env) };
}

/** Bonecos 3D com o 2D como reserva: enquanto baixa, sem 3D no aparelho ou se falhar. */
export function Stage3DSlot({ fallback, ...props }: Stage3DProps & { fallback: ReactNode }) {
  const [ok] = useState(capable);
  if (!ok) return <>{fallback}</>;
  return (
    <Fallback3D fallback={fallback} onFail={props.onFail} where="palco-3d">
      <Suspense fallback={fallback}>
        <Stage3D {...props} placeholder={fallback} />
      </Suspense>
    </Fallback3D>
  );
}

/**
 * Botão "3D" no canto do palco. Sem 3D no navegador fica apagado e, ao tocar,
 * explica como ligar; com o 3D desligado por causa do aparelho, o motivo vai no `title`.
 */
export function Stage3DToggle({
  available,
  on,
  onChange,
  why,
  className,
}: {
  available: boolean;
  on: boolean;
  onChange: (v: boolean) => void;
  why?: string | null;
  className?: string;
}) {
  const [hint, setHint] = useState(false);
  const tip = on ? 'Ver personagens em 2D' : (why ?? 'Ver personagens em 3D');
  return (
    <span className={cn('inline-flex flex-col items-start', className)}>
      <button
        type="button"
        aria-pressed={available ? on : undefined}
        aria-disabled={available ? undefined : true}
        aria-label="Personagens em 3D"
        title={tip}
        onClick={() => (available ? onChange(!on) : setHint((h) => !h))}
        className={cn(
          'kz-hit relative inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-bold ring-1 transition-colors',
          !available && 'bg-ink-950/70 text-fg-subtle line-through ring-paper/10',
          available && on && 'bg-brand text-on-brand ring-brand',
          available && !on && 'bg-ink-950/70 text-fg-muted ring-paper/15 hover:text-fg',
        )}
      >
        <Box className="size-3.5" aria-hidden /> 3D
      </button>
      {!available && (
        <span role="status" className={cn('mt-1 max-w-[240px] rounded-[8px] bg-ink-950/95 px-2.5 py-1.5 text-[12px] leading-snug text-fg-muted ring-1 ring-paper/15', !hint && 'sr-only')}>
          {why}
        </span>
      )}
    </span>
  );
}
