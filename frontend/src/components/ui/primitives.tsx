import { forwardRef, useId, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Marcas de registro nos cantos — assinatura visual de "documento". */
export function CornerMarks({ className, tone = 'subtle' }: { className?: string; tone?: 'subtle' | 'signal' }) {
  const color = tone === 'signal' ? 'border-signal/70' : 'border-white/25';
  const base = cn('pointer-events-none absolute size-2.5', color);
  return (
    <span aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      <span className={cn(base, '-left-px -top-px border-l border-t')} />
      <span className={cn(base, '-right-px -top-px border-r border-t')} />
      <span className={cn(base, '-bottom-px -left-px border-b border-l')} />
      <span className={cn(base, '-bottom-px -right-px border-b border-r')} />
    </span>
  );
}

export function Panel({
  className,
  children,
  marks,
  flat,
  ...props
}: HTMLAttributes<HTMLDivElement> & { marks?: boolean; flat?: boolean }) {
  return (
    <div className={cn(flat ? 'surface-flat' : 'surface', 'relative', className)} {...props}>
      {marks && <CornerMarks />}
      {children}
    </div>
  );
}

export function FileLabel({ index, children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('label-file flex items-center gap-2 whitespace-nowrap', className)}>
      {index && <span className="text-signal/80">{index}</span>}
      {index && <span className="h-px w-4 bg-white/15" />}
      <span>{children}</span>
    </div>
  );
}

export function Tag({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'signal' | 'violet' | 'ok' | 'warn' | 'danger';
  className?: string;
}) {
  const tones = {
    neutral: 'text-fg-muted border-white/10 bg-white/[0.03]',
    signal: 'text-signal border-signal/25 bg-signal-soft',
    violet: 'text-violet border-violet/25 bg-violet-soft',
    ok: 'text-ok border-ok/25 bg-ok/10',
    warn: 'text-warn border-warn/25 bg-warn/10',
    danger: 'text-danger border-danger/25 bg-danger/10',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1 rounded-md border px-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusDot({ online, className }: { online: boolean; className?: string }) {
  return (
    <span className={cn('relative inline-flex size-2', className)} aria-label={online ? 'Conectado' : 'Desconectado'}>
      {online && <span className="absolute inset-0 animate-ping rounded-full bg-ok/40 [animation-duration:2.4s]" />}
      <span className={cn('relative size-2 rounded-full', online ? 'bg-ok' : 'bg-fg-subtle')} />
    </span>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string | null;
  mono?: boolean;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, mono, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] font-medium text-fg-muted">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={!!error}
        className={cn(
          'h-11 w-full rounded-[10px] border border-[var(--line-strong)] bg-ink-950/60 px-3.5 text-[15px] text-fg',
          'placeholder:text-fg-subtle transition-colors outline-none',
          'hover:border-white/20 focus:border-signal/70 focus:bg-ink-950 focus:ring-4 focus:ring-signal/10',
          error && 'border-danger/60 focus:border-danger focus:ring-danger/10',
          mono && 'font-mono tracking-[0.2em] uppercase',
          className,
        )}
        {...props}
      />
      {(error || hint) && <p className={cn('text-xs', error ? 'text-danger' : 'text-fg-subtle')}>{error ?? hint}</p>}
    </div>
  );
});

export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[22px] w-[38px] shrink-0 rounded-full border transition-colors duration-200',
        checked ? 'border-signal/60 bg-signal/80' : 'border-white/12 bg-white/[0.06]',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <span
        className={cn(
          'absolute top-[2px] size-4 rounded-full bg-white shadow transition-[left] duration-200 ease-[var(--ease-out-quart)]',
          checked ? 'left-[18px]' : 'left-[2px]',
        )}
      />
    </button>
  );
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  disabled,
  suffix,
  label,
  step = 1,
}: {
  step?: number;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  suffix?: string;
  label: string;
}) {
  const btn =
    'grid size-7 place-items-center rounded-md text-fg-muted transition-colors hover:bg-white/[0.06] hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-ink-950/50 p-0.5" aria-label={label}>
      <button type="button" className={btn} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label={`Diminuir ${label}`}>
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-[52px] text-center font-mono text-[13px] tabular-nums text-fg">
        {value}
        {suffix && <span className="text-fg-subtle">{suffix}</span>}
      </span>
      <button type="button" className={btn} disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + step))} aria-label={`Aumentar ${label}`}>
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex rounded-[10px] border border-[var(--line)] bg-ink-950/60 p-1', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-8 flex-1 rounded-[7px] px-3 text-[13px] font-medium transition-colors',
            value === o.value ? 'bg-white/[0.08] text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]' : 'text-fg-muted hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-white/10 bg-white/[0.04] px-1 font-mono text-[10px] text-fg-muted">
      {children}
    </kbd>
  );
}
