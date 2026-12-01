import type { ReactNode } from 'react';
import { locationArt } from '@/lib/locationArt';
import { cn } from '@/lib/cn';

interface ArtProps {
  id: string;
  /** Nome da categoria, usado só para locais fora do catálogo. */
  category?: string;
}

/**
 * Selo do local: degradê da categoria, padrão temático e ícone branco
 * com relevo — o mesmo "degrau" inferior dos botões do jogo.
 */
export function LocationBadge({ id, category, size = 40, muted = false, className }: ArtProps & { size?: number; muted?: boolean; className?: string }) {
  const { icon: Icon, palette } = locationArt(id, category);
  const step = Math.max(2, Math.round(size / 14));
  return (
    <span
      aria-hidden
      className={cn('relative inline-grid shrink-0 place-items-center overflow-hidden transition-[filter,opacity] duration-300', muted && 'opacity-55 grayscale', className)}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        background: `linear-gradient(155deg, ${palette.light}, ${palette.base} 52%, ${palette.deep})`,
        boxShadow: `0 ${step}px 0 ${palette.step}, inset 0 1px 0 rgb(255 255 255 / 0.28)`,
      }}
    >
      <span className="absolute inset-0 opacity-[0.16]" style={{ backgroundImage: palette.pattern }} />
      <Icon
        size={Math.round(size * 0.52)}
        strokeWidth={2.25}
        color="#fff"
        className="relative"
        style={{ filter: `drop-shadow(0 ${Math.max(1, step - 1)}px 0 ${palette.step})` }}
      />
    </span>
  );
}

/** Brilho de quatro pontas, usado como enfeite ao redor do medalhão. */
function Sparkle({ className, size = 14 }: { className?: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" width={size} height={size} className={cn('absolute', className)}>
      <path d="M8 0c.6 3.6 2.4 5.4 6 6-3.6.6-5.4 2.4-6 6-.6-3.6-2.4-5.4-6-6 3.6-.6 5.4-2.4 6-6z" fill="#fff" />
    </svg>
  );
}

/**
 * Cena ilustrada de um local: céu no degradê da categoria, padrão, o ícone
 * gigante ao fundo como silhueta e um medalhão em primeiro plano.
 */
export function LocationScene({
  id,
  category,
  medallion = 104,
  align = 'center',
  className,
  children,
}: ArtProps & {
  /** Tamanho do medalhão em px (0 para não desenhar). */
  medallion?: number;
  /** Onde o medalhão fica na cena. */
  align?: 'center' | 'end';
  className?: string;
  children?: ReactNode;
}) {
  const { icon: Icon, palette } = locationArt(id, category);
  return (
    <div
      className={cn('relative overflow-hidden', className)}
      style={{ background: `radial-gradient(130% 110% at 78% 100%, ${palette.light} 0%, ${palette.base} 40%, ${palette.deep} 82%)` }}
    >
      <div aria-hidden className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: palette.pattern }} />
      {/* Silhueta gigante ao fundo */}
      <Icon
        aria-hidden
        size={260}
        strokeWidth={1.4}
        color="#fff"
        className="pointer-events-none absolute -bottom-16 -right-14 rotate-[-12deg] opacity-[0.12]"
      />
      {medallion > 0 && (
        <div
          aria-hidden
          className={cn(
            'absolute',
            align === 'center' ? 'left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2' : 'bottom-5 right-5 rotate-[-6deg]',
          )}
        >
          {/* Luz atrás do medalhão */}
          <div className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.28),transparent_65%)]" />
          <div
            className="relative grid place-items-center rounded-full"
            style={{
              width: medallion,
              height: medallion,
              background: `radial-gradient(circle at 35% 28%, ${palette.light}, ${palette.base} 58%, ${palette.deep})`,
              boxShadow: `0 ${Math.round(medallion / 16)}px 0 ${palette.step}, 0 18px 30px rgb(0 0 0 / 0.28), inset 0 0 0 ${Math.max(3, Math.round(medallion / 26))}px rgb(255 255 255 / 0.22)`,
            }}
          >
            <Icon
              size={Math.round(medallion * 0.5)}
              strokeWidth={2.25}
              color="#fff"
              style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(medallion / 36))}px 0 ${palette.step})` }}
            />
          </div>
          <Sparkle className="-right-3 -top-2 opacity-80" size={Math.round(medallion * 0.17)} />
          <Sparkle className="-left-4 bottom-2 opacity-50" size={Math.round(medallion * 0.11)} />
        </div>
      )}
      {children}
    </div>
  );
}
