import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { setMuted, sfx, useMuted } from '@/lib/sfx';
import { music, useMusicPrefs } from '@/lib/music';
import { Switch } from '@/components/ui/primitives';
import { Logo } from '@/components/brand/Logo';
import { useGame } from '@/store/game';
import { cn } from '@/lib/cn';

/** Cabeçalho das telas de jogo: compacto, com status de conexão real. */
export function AppHeader({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <header className={cn('border-b border-[var(--line)] bg-ink-950/95', className)}>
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

/** Menu de som: efeitos e música com chaves separadas, e volume da trilha. */
export function SoundToggle() {
  const muted = useMuted();
  const musicPrefs = useMusicPrefs();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const allOff = muted && !musicPrefs.enabled;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="kz-hit relative grid size-8 shrink-0 place-items-center rounded-full border border-paper/10 text-fg-muted transition-colors hover:text-fg"
        aria-label="Som e música"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Som e música"
      >
        {allOff ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Som e música"
          className="absolute right-0 top-full z-50 mt-2 w-[268px] rounded-[var(--radius-card)] bg-ink-850 p-4 shadow-[0_18px_40px_rgb(0_0_0/0.5)] ring-1 ring-paper/10"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold">Efeitos sonoros</div>
              <div className="text-[12px] text-fg-subtle">Cliques, avisos e vinhetas</div>
            </div>
            <Switch
              label="Efeitos sonoros"
              checked={!muted}
              onChange={(on) => {
                setMuted(!on);
                if (on) sfx.select();
              }}
            />
          </div>
          <div className="my-3 h-px bg-[var(--line)]" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Music className="size-4 text-spy" />
              <div>
                <div className="text-[14px] font-semibold">Música</div>
                <div className="text-[12px] text-fg-subtle">Trilha própria de cada fase</div>
              </div>
            </div>
            <Switch label="Música" checked={musicPrefs.enabled} onChange={(on) => music.setEnabled(on)} />
          </div>
          <label className={cn('mt-3 block', !musicPrefs.enabled && 'opacity-50')}>
            <span className="flex items-baseline justify-between text-[12px] font-semibold text-fg-subtle">
              Volume da música <span className="tabular-nums">{Math.round(musicPrefs.volume * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(musicPrefs.volume * 100)}
              disabled={!musicPrefs.enabled}
              onChange={(e) => music.setVolume(Number(e.target.value) / 100)}
              className="mt-2 w-full accent-[var(--color-signal)]"
              aria-label="Volume da música"
            />
          </label>
        </div>
      )}
    </div>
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
        online ? 'border-paper/10 text-fg-muted' : 'border-warn/30 bg-warn/10 text-warn',
      )}
      role="status"
    >
      <span className={cn('size-1.5 rounded-full', online ? 'bg-ok' : 'animate-pulse bg-warn')} />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}
