import { useEffect, useState } from 'react';
import type { PrivateRole } from '@kaizze/shared';
import { Eye, EyeOff } from 'lucide-react';
import { Avatar } from '@/components/brand/Avatar';
import { LogoMark } from '@/components/brand/Logo';
import { LocationScene } from '@/components/game/LocationArt';
import { TarjaText } from '@/components/game/CaseCard';
import { isChampionId } from '@/lib/secret';
import { cn } from '@/lib/cn';

/**
 * Frente do cartão: um documento da noite. Para o investigador, a tarja sobre
 * o local recolhe logo depois de virar; para o espião, ela fica e o HTML nunca
 * recebe nome de local (o servidor nem manda).
 */
export function RoleCardFace({ role, serial, className }: { role: PrivateRole; serial?: string; className?: string }) {
  const spy = role.role === 'spy';
  const champion = !spy && isChampionId(role.location.id);
  // A tarja começa esticada e recolhe logo depois: é a "revelação".
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    if (spy) return;
    // Espera a carta terminar de virar para a tarja recolher à vista.
    const id = window.setTimeout(() => setLifted(true), 380);
    return () => window.clearTimeout(id);
  }, [spy]);

  return (
    <div className={cn('doc relative flex h-full flex-col overflow-hidden', className)}>
      {/* Foto presa ao documento: a cena do local, ou o agente sem rosto */}
      <div className="relative mx-3 mt-3 h-[38%] overflow-hidden rounded-[2px]">
        {spy ? (
          <div className="flex h-full items-end justify-center bg-ink-950">
            <Avatar id="agente" bare size={150} className="relative -mb-1 opacity-90" />
          </div>
        ) : (
          <LocationScene id={role.location.id} category={role.location.category} medallion={88} className="h-full" />
        )}
        <span className={cn('absolute left-2.5 top-2.5 rounded-[3px] px-2 py-0.5 text-[12.5px] font-bold text-white', spy ? 'bg-spy-fill' : 'bg-brand')}>
          {spy ? 'Espião' : 'Investigador'}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-4 pt-3.5">
        <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-[var(--line)] pb-2 text-[13px] text-fg-subtle">
          <span>Carta {serial ?? '—'}</span>
          <span>Só você vê</span>
        </div>
        <p className="text-[13.5px] text-fg-subtle">{champion ? 'Campeão secreto' : 'Local secreto'}</p>
        {spy ? (
          <>
            <TarjaText covered className="mt-1 text-[30px]">
              Local desconhecido
            </TarjaText>
            <p className="mt-3 text-[14.5px] font-semibold leading-snug text-fg">
              Você é o infiltrado. Descubra onde todos estão sem levantar suspeitas.
            </p>
          </>
        ) : (
          <>
            <TarjaText covered={!lifted} textTestId="location-name" className="mt-1 text-[30px] sm:text-[32px]">
              {role.location.name}
            </TarjaText>
            <div className="mt-1.5 text-[13px] text-fg-subtle">{role.location.category}</div>
          </>
        )}

        <div className="mt-auto flex items-baseline justify-between gap-4 border-t border-dashed border-[var(--line-strong)] pt-3">
          <span className="shrink-0 text-[13px] font-semibold text-fg-subtle">{spy ? 'Objetivo' : champion ? 'Sua missão' : 'Sua função'}</span>
          <span className="text-right text-[14px] font-semibold text-fg">
            {spy
              ? role.spyCount > 1
                ? `Vocês são ${role.spyCount} espiões, sem saber quem é o outro.`
                : 'Sobreviver à votação ou acertar o local.'
              : champion
                ? 'Responda como esse campeão, sem dizer o nome'
                : (role.character ?? 'Livre: invente a sua')}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Verso do cartão: envelope de segurança fechado com o selo do K. */
export function RoleCardBack({ className, hint = 'Toque para revelar' }: { className?: string; hint?: string }) {
  return (
    <div
      className={cn(
        'relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[var(--radius-doc)] bg-ink-800 text-fg shadow-[inset_0_0_0_1px_var(--color-doc-edge),0_18px_30px_-18px_rgb(0_0_0/0.75)]',
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'repeating-linear-gradient(45deg, #a396ff 0 2px, transparent 2px 9px)' }}
      />
      <div aria-hidden className="absolute inset-x-0 top-[38%] h-10 bg-ink-950/90" />
      <div className="relative grid size-[88px] place-items-center rounded-full bg-ink-800 ring-[6px] ring-ink-950">
        <LogoMark size={56} />
      </div>
      <div className="relative mt-6 font-display text-[24px] font-extrabold">Carta secreta</div>
      <div className="relative mt-1 text-[14px] text-fg-subtle">{hint}</div>
    </div>
  );
}

/** Indicador compacto para a tela de investigação: espiar o próprio papel. */
export function RolePeek({ role, shown, onToggle }: { role: PrivateRole | null; shown: boolean; onToggle: () => void }) {
  if (!role) return null;
  const spy = role.role === 'spy';
  return (
    <button
      type="button"
      onClick={onToggle}
      className="group flex w-full items-center gap-3 rounded-[var(--radius-control)] border border-[var(--line)] bg-ink-950/50 px-3.5 py-3 text-left transition-colors hover:border-paper/25"
      aria-pressed={shown}
    >
      <div className="min-w-0 flex-1">
        <div className="label-file">Seu papel</div>
        <div className="mt-1 truncate text-sm">
          {shown ? (
            spy ? (
              <span className="text-spy">Espião: local desconhecido</span>
            ) : (
              <span className="text-fg">
                {role.location.name}
                {role.character && <span className="text-fg-subtle">, {role.character}</span>}
              </span>
            )
          ) : (
            <span className="redact inline-block h-3.5 w-36 align-middle" />
          )}
        </div>
      </div>
      <span className="grid size-8 place-items-center rounded-[6px] text-fg-muted group-hover:text-fg">
        {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </span>
    </button>
  );
}
