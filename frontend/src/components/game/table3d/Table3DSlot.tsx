import { Component, lazy, Suspense, type ReactNode } from 'react';
import { Box } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Table3DProps } from './Table3D';

/** Carregado sob demanda: o three.js só baixa quando a mesa 3D abre. */
const Table3D = lazy(() => import('./Table3D'));

/** Se o 3D quebrar, volta para o 2D, registra o erro e avisa quem chamou. */
export class Fallback3D extends Component<{ children: ReactNode; fallback: ReactNode; onFail: () => void; where?: string }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    void import('@/lib/errorReporter').then((m) => m.reportError(error, this.props.where ?? 'mesa-3d'));
    this.props.onFail();
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Mesa 3D com a mesa 2D como reserva enquanto carrega ou se falhar. */
export function Table3DSlot({ fallback, onFail, ...props }: Table3DProps & { fallback: ReactNode }) {
  return (
    <Fallback3D fallback={fallback} onFail={onFail}>
      <Suspense fallback={fallback}>
        <Table3D {...props} onFail={onFail} />
      </Suspense>
    </Fallback3D>
  );
}

/** Interruptor da mesa 3D (beta). Some quando o aparelho não desenha 3D. */
export function TableModeToggle({ available, on, onChange }: { available: boolean; on: boolean; onChange: (v: boolean) => void }) {
  if (!available) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ring-1 transition-colors',
        on ? 'bg-brand text-on-brand ring-brand' : 'bg-ink-950/70 text-fg-muted ring-paper/10 hover:text-fg',
      )}
    >
      <Box className="size-3.5" aria-hidden /> Mesa 3D <span className={cn('text-[11px] font-bold', on ? 'opacity-80' : 'text-fg-subtle')}>beta</span>
    </button>
  );
}
