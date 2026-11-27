import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'signal' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  // Papel: ação principal. Evita o clichê do botão roxo com gradiente.
  primary:
    'bg-paper text-ink-950 hover:bg-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.18),0_1px_0_rgb(255_255_255/0.1)] disabled:bg-paper/40',
  secondary:
    'bg-white/[0.03] text-fg border border-[var(--line-strong)] hover:bg-white/[0.06] hover:border-white/20',
  ghost: 'text-fg-muted hover:text-fg hover:bg-white/[0.04]',
  signal: 'bg-signal text-white hover:bg-[#6d99ff] shadow-[inset_0_-1px_0_rgb(0_0_0/0.2)] disabled:bg-signal/40',
  danger: 'bg-danger/10 text-danger border border-danger/25 hover:bg-danger/15',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-[10px]',
  lg: 'h-11 px-5 text-[15px] gap-2 rounded-[11px]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  trailing?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, trailing, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'group/btn relative inline-flex select-none items-center justify-center font-medium tracking-[-0.005em]',
        'transition-[background-color,border-color,color,transform] duration-150 ease-out',
        'active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
      {trailing}
    </button>
  );
});
