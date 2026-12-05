import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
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

/** Interruptor da mesa 3D (beta). Sem 3D no navegador fica apagado e, ao tocar, explica como ligar. */
export function TableModeToggle({ available, on, onChange }: { available: boolean; on: boolean; onChange: (v: boolean) => void }) {
  const [hint, setHint] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-pressed={available ? on : undefined}
        aria-disabled={available ? undefined : true}
        onClick={() => (available ? onChange(!on) : setHint((h) => !h))}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ring-1 transition-colors',
          !available && 'bg-ink-950/70 text-fg-subtle ring-paper/10',
          available && on && 'bg-brand text-on-brand ring-brand',
          available && !on && 'bg-ink-950/70 text-fg-muted ring-paper/15 hover:text-fg',
        )}
      >
        <Box className="size-3.5" aria-hidden /> Mesa 3D <span className={cn('text-[11px] font-bold', on ? 'opacity-80' : 'text-fg-subtle')}>beta</span>
      </button>
      {!available && (
        <span
          role="status"
          className={cn(
            'absolute right-0 top-full z-20 mt-1 w-[260px] rounded-[8px] bg-ink-950/95 px-2.5 py-1.5 text-[12px] leading-snug text-fg-muted ring-1 ring-paper/15',
            !hint && 'sr-only',
          )}
        >
          Seu navegador está sem 3D. No Chrome, ligue em Configurações › Sistema › "Usar aceleração de hardware quando disponível" e reabra o navegador.
        </span>
      )}
    </span>
  );
}
