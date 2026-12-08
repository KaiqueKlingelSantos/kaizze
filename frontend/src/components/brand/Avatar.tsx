import { memo, useId } from 'react';
import type { AvatarId } from '@kaizze/shared';
import { cn } from '@/lib/cn';
import { CHARACTERS } from './characters';

export const avatarName = (id: AvatarId) => CHARACTERS[id]?.name ?? 'Agente';
export const avatarGroup = (id: AvatarId) => CHARACTERS[id]?.group ?? 'Agente';

interface AvatarProps {
  id: AvatarId | 'agente';
  size?: number;
  className?: string;
  dimmed?: boolean;
  /** Sem o fundo de ficha (para cenas ilustradas). */
  bare?: boolean;
}

/** Retrato desenhado. Memorizado (é puro) e com recorte de id único: o mesmo personagem pode aparecer duas vezes na tela. */
export const Avatar = memo(function Avatar({ id, size = 40, className, dimmed, bare }: AvatarProps) {
  const character = CHARACTERS[id] ?? CHARACTERS['et-verde'];
  const clip = `av-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn('shrink-0 transition-[opacity,filter]', dimmed && 'opacity-40 grayscale', className)}
      role="img"
      aria-label={character.name}
    >
      {bare ? (
        character.art
      ) : (
        <>
          <defs>
            <clipPath id={clip}>
              <rect width="64" height="64" rx="10" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            <rect width="64" height="64" fill={character.bg} />
            {character.art}
          </g>
        </>
      )}
    </svg>
  );
});
