import { useId } from 'react';
import { cn } from '@/lib/cn';
import { BRAND_MARK, MARK_BACK_SHIFT, MARK_BANDS, MARK_K, MARK_K_TRANSFORM, MARK_SLICE_SHIFT, WORD_LETTERS } from './mark';

/** Símbolo KAIZZE "Infiltrado" (Noite): K claro, cópia violeta e o corte deslocado. */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const k = (
    <g transform={MARK_K_TRANSFORM}>
      <path d={MARK_K} />
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <defs>
        {MARK_BANDS.map(([y, h], i) => (
          <clipPath key={i} id={`${uid}k${i}`}>
            <rect y={y} width="64" height={h} />
          </clipPath>
        ))}
      </defs>
      <rect width="64" height="64" rx="14" fill={BRAND_MARK.bg} />
      <rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke={BRAND_MARK.back} strokeOpacity="0.55" strokeWidth="2" />
      <g fill={BRAND_MARK.back} transform={MARK_BACK_SHIFT}>
        {k}
      </g>
      <g fill={BRAND_MARK.front}>
        {MARK_BANDS.map((_, i) => (
          <g key={i} clipPath={`url(#${uid}k${i})`} transform={i === 1 ? MARK_SLICE_SHIFT : undefined}>
            {k}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Logotipo tipográfico: letras em luz fria com a cópia violeta deslocada atrás. */
export function Wordmark({ className, height = 16 }: { className?: string; height?: number }) {
  const letters = WORD_LETTERS.map((d) => <path key={d} d={d} />);
  return (
    <svg
      viewBox="-2 -2 124 28"
      height={height}
      width={(height * 124) / 28}
      className={cn('text-fg', className)}
      role="img"
      aria-label="KAIZZE"
    >
      <g fill={BRAND_MARK.back} transform="translate(2 1.6)">
        {letters}
      </g>
      <g fill="currentColor">{letters}</g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={30} />
      <Wordmark height={17} />
    </span>
  );
}
