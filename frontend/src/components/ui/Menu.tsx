import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';
import { sfx } from '@/lib/sfx';

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

/** Botão "⋯" que abre ações secundárias. Fecha com Esc ou clique fora. */
export function OverflowMenu({
  items,
  label = 'Mais ações',
  placement = 'top',
  className,
}: {
  items: MenuItem[];
  label?: string;
  placement?: 'top' | 'bottom';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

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

  if (items.length === 0) return null;
  return (
    <div ref={root} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          sfx.click();
          setOpen((v) => !v);
        }}
        className="grid size-11 place-items-center rounded-xl border border-white/10 bg-ink-700 text-fg-muted shadow-[0_4px_0_rgb(4_6_14/0.7)] transition-colors hover:bg-ink-600 hover:text-fg active:translate-y-[3px] active:shadow-[0_1px_0_rgb(4_6_14/0.7)]"
      >
        <MoreHorizontal className="size-5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role="menu"
            initial={{ opacity: 0, y: placement === 'top' ? 6 : -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute right-0 z-50 min-w-[200px] overflow-hidden rounded-2xl bg-ink-850 p-1.5 shadow-[0_18px_40px_rgb(0_0_0/0.5)] ring-1 ring-white/10',
              placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
            )}
          >
            {items.map((it) => (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onSelect();
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition-colors disabled:opacity-40',
                  it.tone === 'danger' ? 'text-danger hover:bg-danger/10' : 'text-fg hover:bg-white/[0.06]',
                )}
              >
                {it.icon}
                {it.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
