import { forwardRef, useId, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Panel({
  className,
  children,
  flat,
  ...props
}: HTMLAttributes<HTMLDivElement> & { flat?: boolean }) {
  return (
    <div className={cn(flat ? 'surface-flat' : 'surface', 'relative', className)} {...props}>
      {children}
    </div>
  );
}

export function FileLabel({ index, children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full bg-signal-soft py-1 pl-1 pr-3 text-[13px] font-semibold text-signal',
        className,
      )}
    >
      {index && <span className="rounded-full bg-brand px-2 py-0.5 text-[12px] font-bold text-on-brand">{index}</span>}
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
    neutral: 'text-fg-muted border-paper/20',
    signal: 'text-signal border-signal/40',
    violet: 'text-violet border-violet/40',
    ok: 'text-ok border-ok/35',
    warn: 'text-warn border-warn/40',
    danger: 'text-danger border-danger/45',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1 rounded-full border px-2 text-[12px] font-semibold',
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
      <label htmlFor={inputId} className="text-[14px] font-medium text-fg-muted">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={!!error}
        className={cn(
          'h-11 w-full rounded-[8px] border border-paper/25 bg-ink-950/70 px-3.5 text-[16px] text-fg',
          'placeholder:text-fg-subtle transition-colors outline-none',
          'hover:border-paper/40 focus:border-paper focus:bg-ink-950 focus:ring-3 focus:ring-paper/12',
          error && 'border-danger/70 focus:border-danger focus:ring-danger/15',
          mono && 'font-code uppercase',
          className,
        )}
        {...props}
      />
      {(error || hint) && <p className={cn('text-[13px]', error ? 'text-danger' : 'text-fg-subtle')}>{error ?? hint}</p>}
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
        checked ? 'border-brand bg-brand' : 'border-paper/25 bg-paper/[0.06]',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <span
        className={cn(
          'absolute top-[2px] size-4 rounded-full shadow transition-[left] duration-200 ease-[var(--ease-out-quart)]',
          checked ? 'bg-on-brand' : 'bg-paper',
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
    'grid size-8 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-paper/[0.08] hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <div className="inline-flex items-center gap-1 rounded-[8px] border border-paper/20 bg-ink-950/50 p-0.5" aria-label={label}>
      <button type="button" className={btn} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label={`Diminuir ${label}`}>
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-[52px] text-center font-mono text-[14px] tabular-nums text-fg">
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
    <div className={cn('inline-flex rounded-[8px] border border-paper/20 bg-ink-950/60 p-1', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 flex-1 rounded-[6px] px-3 text-[14px] font-medium transition-colors',
            value === o.value ? 'bg-paper text-ink-text' : 'text-fg-muted hover:text-fg',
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
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[3px] border border-paper/20 px-1 font-mono text-[11px] text-fg-muted">
      {children}
    </kbd>
  );
}
