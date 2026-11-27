import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { useGame } from '@/store/game';
import { cn } from '@/lib/cn';

/** Cabeçalho das telas de jogo: compacto, com status de conexão real. */
export function AppHeader({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <header className={cn('border-b border-[var(--line)] bg-ink-950/70 backdrop-blur-xl', className)}>
      <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="KAIZZE — início" className="shrink-0 rounded-md">
          <Logo />
        </Link>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          {children}
          <ConnectionBadge />
        </div>
      </div>
    </header>
  );
}

export function ConnectionBadge() {
  const connection = useGame((s) => s.connection);
  const online = connection === 'online';
  const label = online ? 'Conectado' : connection === 'reconnecting' ? 'Reconectando' : 'Conectando';
  return (
    <span
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-2 rounded-full border px-2.5 font-mono text-[10.5px] uppercase tracking-[0.1em]',
        online ? 'border-white/10 text-fg-muted' : 'border-warn/30 bg-warn/10 text-warn',
      )}
      role="status"
    >
      <span className={cn('size-1.5 rounded-full', online ? 'bg-ok' : 'animate-pulse bg-warn')} />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}
