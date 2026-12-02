import type { PrivateRole } from '@kaizze/shared';
import { Eye, EyeOff } from 'lucide-react';
import { Tag } from '@/components/ui/primitives';
import { Avatar } from '@/components/brand/Avatar';
import { LocationScene } from '@/components/game/LocationArt';
import { isChampionId } from '@/lib/secret';
import { cn } from '@/lib/cn';

/** Frente do cartão: o papel do jogador, ilustrado como uma carta de jogo. */
export function RoleCardFace({ role, serial, className }: { role: PrivateRole; serial?: string; className?: string }) {
  const spy = role.role === 'spy';
  return (
    <div
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-[22px] border-2 bg-ink-850',
        spy ? 'border-violet/60' : 'border-signal/50',
        className,
      )}
    >
      {/* Faixa ilustrada: o agente sem rosto para o espião, a cena do local para o investigador */}
      {spy ? (
        <div className="relative flex h-[46%] items-end justify-center overflow-hidden bg-violet-deep">
          <div
            aria-hidden
            className="absolute inset-0 opacity-20"
            style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1.2px, transparent 0)', backgroundSize: '16px 16px' }}
          />
          <CardCorners spy serial={serial} />
          <Avatar id="agente" bare size={150} className="relative -mb-1" />
        </div>
      ) : (
        <LocationScene id={role.location.id} category={role.location.category} medallion={92} className="h-[46%]">
          <CardCorners spy={false} serial={serial} />
        </LocationScene>
      )}

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="label-file">{!spy && isChampionId(role.location.id) ? 'Campeão secreto' : 'Local secreto'}</div>
        {spy ? (
          <div className="mt-2" aria-label="Local desconhecido">
            <div className="flex flex-wrap gap-2">
              <span className="redact inline-block h-8 w-36" />
              <span className="redact inline-block h-8 w-16" />
            </div>
            <p className="mt-3 text-[14.5px] leading-relaxed text-fg-muted">
              Você é o infiltrado. Descubra onde todos estão sem levantar suspeitas.
            </p>
          </div>
        ) : (
          <>
            <h3 data-testid="location-name" className="mt-1 text-[30px] font-bold leading-[1.05] text-fg sm:text-[34px]">
              {role.location.name}
            </h3>
            <div className="mt-1 text-[13px] text-fg-subtle">{role.location.category}</div>
          </>
        )}

        <div className="mt-auto flex items-baseline justify-between gap-4 rounded-xl bg-ink-950/60 px-3.5 py-3">
          <span className="label-file shrink-0">{spy ? 'Objetivo' : isChampionId(role.location.id) ? 'Sua missão' : 'Sua função'}</span>
          <span className="text-right text-sm font-medium text-fg">
            {spy
              ? role.spyCount > 1
                ? `Vocês são ${role.spyCount} espiões — sem saber quem é o outro.`
                : 'Sobreviver à votação ou acertar o local.'
              : (isChampionId(role.location.id) ? 'Responda como esse campeão, sem dizer o nome' : (role.character ?? 'Livre — invente a sua'))}
          </span>
        </div>
      </div>
    </div>
  );
}

function CardCorners({ spy, serial }: { spy: boolean; serial?: string }) {
  return (
    <>
      <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
        <Tag tone={spy ? 'violet' : 'signal'} className="!border-white/20 !bg-ink-950/25 !text-white backdrop-blur-sm">
          {spy ? 'Espião' : 'Investigador'}
        </Tag>
      </div>
      <span className="absolute right-4 top-4 z-10 text-xs font-semibold text-white/70">Carta {serial ?? '—'}</span>
    </>
  );
}

/** Verso do cartão: estampa de interrogações e o agente ao centro. */
export function RoleCardBack({ className, hint = 'Toque para revelar' }: { className?: string; hint?: string }) {
  return (
    <div
      className={cn(
        'relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[22px] border-2 border-signal/50 bg-signal-deep',
        className,
      )}
    >
      <div aria-hidden className="absolute inset-0 grid grid-cols-6 place-items-center gap-y-3 p-3 font-display text-2xl font-extrabold text-white/[0.08]">
        {Array.from({ length: 48 }).map((_, i) => (
          <span key={i} style={{ transform: `rotate(${(i * 37) % 40 - 20}deg)` }}>?</span>
        ))}
      </div>
      <div className="relative grid size-36 place-items-center overflow-hidden rounded-full bg-ink-950/40 ring-4 ring-white/15">
        <Avatar id="agente" bare size={150} className="mt-6" />
      </div>
      <div className="relative mt-5 font-display text-lg font-bold text-white">Carta secreta</div>
      <div className="relative mt-1 text-sm text-white/70">{hint}</div>
    </div>
  );
}

/** Indicador compacto para a tela de investigação: espiar o próprio papel. */
export function RolePeek({ role, shown, onToggle }: { role: PrivateRole | null; shown: boolean; onToggle: () => void }) {
  if (!role) return null;
  const spy = role.role === 'spy';
  return (
    <button
      onClick={onToggle}
      className="group flex w-full items-center gap-3 rounded-xl border border-[var(--line)] bg-ink-950/50 px-3.5 py-3 text-left transition-colors hover:border-white/15"
      aria-pressed={shown}
    >
      <div className="min-w-0 flex-1">
        <div className="label-file">Seu papel</div>
        <div className="mt-1 truncate text-sm">
          {shown ? (
            spy ? (
              <span className="text-violet">Espião — local desconhecido</span>
            ) : (
              <span className="text-fg">
                {role.location.name}
                {role.character && <span className="text-fg-subtle"> · {role.character}</span>}
              </span>
            )
          ) : (
            <span className="redact inline-block h-3.5 w-36 align-middle opacity-70" />
          )}
        </div>
      </div>
      <span className="grid size-8 place-items-center rounded-lg text-fg-muted group-hover:text-fg">
        {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </span>
    </button>
  );
}
