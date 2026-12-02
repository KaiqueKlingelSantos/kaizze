import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { sfx } from '@/lib/sfx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'signal' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  // Botões de jogo: cor sólida com "degrau" inferior que afunda ao clicar.
  primary:
    'bg-signal-fill text-white shadow-[0_4px_0_var(--color-signal-deep)] hover:bg-[#1e59ff] active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-signal-deep)] disabled:shadow-none',
  secondary:
    'bg-ink-700 text-fg border border-white/10 shadow-[0_4px_0_rgb(4_6_14/0.7)] hover:bg-ink-600 active:translate-y-[3px] active:shadow-[0_1px_0_rgb(4_6_14/0.7)] disabled:shadow-none',
  ghost: 'text-fg-muted hover:text-fg hover:bg-white/[0.06]',
  signal:
    'bg-violet-fill text-white shadow-[0_4px_0_var(--color-violet-deep)] hover:bg-[#7043ff] active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-violet-deep)] disabled:shadow-none',
  danger:
    'bg-danger-fill text-white shadow-[0_4px_0_#9e2532] hover:bg-[#c22c3b] active:translate-y-[3px] active:shadow-[0_1px_0_#9e2532] disabled:shadow-none',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13.5px] gap-1.5 rounded-xl',
  md: 'h-11 px-4.5 text-[14.5px] gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[16px] gap-2 rounded-2xl',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  trailing?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, trailing, className, children, disabled, onClick, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'group/btn relative inline-flex select-none items-center justify-center font-display font-semibold',
        'transition-[background-color,border-color,color,transform,box-shadow] duration-100 ease-out',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0',
        variants[variant],
        sizes[size],
        className,
      )}
      onClick={(e) => {
        sfx.click();
        onClick?.(e);
      }}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
      {trailing}
    </button>
  );
});
