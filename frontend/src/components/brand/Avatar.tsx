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
  /** Sem o fundo colorido (para cenas ilustradas). */
  bare?: boolean;
}

export function Avatar({ id, size = 40, className, dimmed, bare }: AvatarProps) {
  const character = CHARACTERS[id] ?? CHARACTERS['et-verde'];
  const clip = `av-${id}`;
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
              <rect width="64" height="64" rx="18" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            <rect width="64" height="64" fill={character.bg} />
            <circle cx="32" cy="30" r="24" fill="#fff" opacity=".06" />
            {character.art}
          </g>
        </>
      )}
    </svg>
  );
}
