import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { setMuted, sfx, useMuted } from '@/lib/sfx';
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
          <SoundToggle />
          <ConnectionBadge />
        </div>
      </div>
    </header>
  );
}

export function SoundToggle() {
  const muted = useMuted();
  return (
    <button
      type="button"
      onClick={() => {
        setMuted(!muted);
        if (muted) sfx.select();
      }}
      className="grid size-8 shrink-0 place-items-center rounded-full border border-white/10 text-fg-muted transition-colors hover:text-fg"
      aria-label={muted ? 'Ativar sons' : 'Silenciar sons'}
      title={muted ? 'Ativar sons' : 'Silenciar sons'}
    >
      {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
    </button>
  );
}

export function ConnectionBadge() {
  const connection = useGame((s) => s.connection);
  const online = connection === 'online';
  const label = online ? 'Conectado' : connection === 'reconnecting' ? 'Reconectando' : 'Conectando';
  return (
    <span
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-2 rounded-full border px-2.5 text-[12px] font-semibold',
        online ? 'border-white/10 text-fg-muted' : 'border-warn/30 bg-warn/10 text-warn',
      )}
      role="status"
    >
      <span className={cn('size-1.5 rounded-full', online ? 'bg-ok' : 'animate-pulse bg-warn')} />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}
