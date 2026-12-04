import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Box } from 'lucide-react';
import { cn } from '@/lib/cn';
import { storage } from '@/lib/storage';
import { stage3dEnv } from './stage3d';
import { Fallback3D } from './Table3DSlot';
import type { Stage3DProps } from './Stage3D';

/** Carregado sob demanda: o three.js só baixa quando o palco 3D aparece. */
const Stage3D = lazy(() => import('./Stage3D'));

/** O aparelho desenha 3D sem incomodar: tem WebGL, sem menos-movimento, sem economia de dados. */
function capable(): boolean {
  const env = stage3dEnv();
  return env.webgl && !env.reducedMotion && !env.saveData;
}

/** Palco 3D da escolha e da sala: ligado por padrão onde o aparelho aguenta. */
export function useStage3d(): { available: boolean; on: boolean; setOn: (v: boolean) => void } {
  const [available] = useState(capable);
  const [pref, setPref] = useState(() => storage.stage3d.get());
  const setOn = (v: boolean) => {
    setPref(v);
    storage.stage3d.set(v);
  };
  return { available, on: available && pref, setOn };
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

/** Botão "3D" no canto do palco. Some quando o aparelho não desenha 3D. */
export function Stage3DToggle({ available, on, onChange, className }: { available: boolean; on: boolean; onChange: (v: boolean) => void; className?: string }) {
  if (!available) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Personagens em 3D"
      title={on ? 'Ver personagens em 2D' : 'Ver personagens em 3D'}
      onClick={() => onChange(!on)}
      className={cn(
        'inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-bold ring-1 transition-colors',
        on ? 'bg-brand text-on-brand ring-brand' : 'bg-ink-950/70 text-fg-muted ring-paper/15 hover:text-fg',
        className,
      )}
    >
      <Box className="size-3.5" aria-hidden /> 3D
    </button>
  );
}
