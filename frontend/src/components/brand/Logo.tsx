import { cn } from '@/lib/cn';

/**
 * Símbolo KAIZZE: um "Z" cuja diagonal é uma fenda azul —
 * a fresta pela qual o investigador observa.
 */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--color-ink-800)" />
      <rect x=".5" y=".5" width="31" height="31" rx="6.5" fill="none" stroke="white" strokeOpacity=".12" />
      <path d="M9 9h14v3.2H9zM9 19.8h14V23H9z" fill="var(--color-paper)" />
      <path d="M18.6 12.2H23L13.4 19.8H9z" fill="var(--color-signal)" />
    </svg>
  );
}

/**
 * Logotipo tipográfico desenhado em geometria própria (não é uma fonte).
 * As diagonais dos dois Z recebem a cor de sinal.
 */
export function Wordmark({ className, height = 16 }: { className?: string; height?: number }) {
  return (
    <svg
      viewBox="0 0 118 24"
      height={height}
      width={(height * 118) / 24}
      className={cn('text-fg', className)}
      role="img"
      aria-label="KAIZZE"
    >
      <g fill="currentColor">
        {/* K */}
        <path d="M0 0h4v24H0z" />
        <path d="M4 10.2 12.6 0h5L8.9 10.4 18 24h-5L6.3 13.7 4 16.3z" />
        {/* A */}
        <path d="M22.6 24 30.3 0h4.4l7.7 24h-4.2l-1.8-5.8h-8.1L26.6 24zm5.5-9.4h5.8L31 5.6z" />
        {/* I */}
        <path d="M46.4 0h4v24h-4z" />
        {/* Z */}
        <path d="M55 0h16v3.6H55zM55 20.4h16V24H55z" />
        {/* Z */}
        <path d="M75.4 0h16v3.6h-16zM75.4 20.4h16V24h-16z" />
        {/* E */}
        <path d="M96 0h4v24h-4zM96 0h14.5v3.6H96zM96 10.2h12v3.6H96zM96 20.4h14.5V24H96z" />
      </g>
      <g fill="var(--color-signal)">
        <path d="M66 3.6h5L60 20.4h-5z" />
        <path d="M86.4 3.6h5L80.4 20.4h-5z" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={26} />
      <Wordmark height={13} />
    </span>
  );
}
