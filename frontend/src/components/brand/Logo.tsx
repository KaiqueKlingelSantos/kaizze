import { cn } from '@/lib/cn';

/** Geometria do K do logotipo: haste, perna e o braço (a "tarja" amarela). */
const K_STEM = 'M0 0h4.6v24H0z';
const K_LEG = 'M9.4 10.4 18.4 24H13L6.6 13.9z';
const K_ARM = 'M4.6 10.2 12.8 0h5.4L9.4 10.4 6.6 13.9 4.6 16.3z';

/** Símbolo KAIZZE: o K do logotipo sobre a noite, com o braço em amarelo. */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <rect width="64" height="64" rx="12" fill="var(--color-ink-700)" />
      <g transform="translate(18.2 14) scale(1.5)">
        <path d={K_STEM} fill="var(--color-paper)" />
        <path d={K_LEG} fill="var(--color-paper)" />
        <path d={K_ARM} fill="var(--color-brand)" />
      </g>
    </svg>
  );
}

/** Logotipo tipográfico em geometria própria; as diagonais dos Z em amarelo. */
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
        <path d="M0 0h4.6v24H0z" />
        <path d="M4.6 10.2 12.8 0h5.4L9.4 10.4 18.4 24H13L6.6 13.9 4.6 16.3z" />
        <path d="M22.4 24 30 0h5l7.6 24h-4.6l-1.7-5.6h-7.8L26.8 24zm6.2-9.6h5.6L31.5 5.8z" />
        <path d="M46.2 0h4.6v24h-4.6z" />
        <path d="M55 0h16v4H55zM55 20h16v4H55z" />
        <path d="M75.4 0h16v4h-16zM75.4 20h16v4h-16z" />
        <path d="M96 0h4.6v24H96zM96 0h14.6v4H96zM96 10h12v4H96zM96 20h14.6v4H96z" />
      </g>
      <g fill="var(--color-brand)">
        <path d="M65.6 4h5.4L60.4 20H55z" />
        <path d="M86 4h5.4L80.8 20h-5.4z" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={30} />
      <Wordmark height={15} />
    </span>
  );
}
