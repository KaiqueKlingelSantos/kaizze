import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { sfx } from '@/lib/sfx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'signal' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  // Botões de jogo: cor sólida com "degrau" inferior que afunda ao clicar.
  // Amarelo KAIZZE: a ação principal da tela (uma por tela).
  primary:
    'bg-brand text-on-brand shadow-[0_3px_0_var(--color-brand-deep)] hover:bg-[#ffd066] active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-brand-deep)] disabled:shadow-none',
  // Alternativa: contorno de papel sobre a noite.
  secondary:
    'bg-ink-950/40 text-fg shadow-[inset_0_0_0_1px_rgb(236_228_211/0.24)] hover:bg-paper/[0.07] hover:shadow-[inset_0_0_0_1px_rgb(236_228_211/0.4)] active:scale-[0.97]',
  ghost: 'text-fg-muted hover:text-fg hover:bg-paper/[0.06] active:scale-[0.97]',
  // Ultravioleta: jogada secreta (espião).
  signal:
    'bg-violet-fill text-white shadow-[0_3px_0_var(--color-violet-deep)] hover:bg-[#7a6af2] active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-violet-deep)] disabled:shadow-none',
  // Lacre: acusar, votar, sair.
  danger:
    'bg-danger-fill text-white shadow-[0_3px_0_#8f2328] hover:bg-[#cf3d43] active:translate-y-[2px] active:shadow-[0_1px_0_#8f2328] disabled:shadow-none',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[14px] gap-1.5 rounded-[8px]',
  md: 'h-11 px-4.5 text-[15px] gap-2 rounded-[8px]',
  lg: 'h-12 px-6 text-[16px] gap-2 rounded-[8px]',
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
        'group/btn relative inline-flex select-none items-center justify-center font-semibold [font-stretch:92%]',
        'transition-[background-color,color,transform,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]',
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
