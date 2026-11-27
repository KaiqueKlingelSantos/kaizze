import type { PrivateRole } from '@kaizze/shared';
import { Eye, EyeOff } from 'lucide-react';
import { CornerMarks, Tag } from '@/components/ui/primitives';
import { LogoMark } from '@/components/brand/Logo';
import { cn } from '@/lib/cn';

/** Frente do cartão: o papel do jogador, com a estética de ficha confidencial. */
export function RoleCardFace({ role, serial, className }: { role: PrivateRole; serial?: string; className?: string }) {
  const spy = role.role === 'spy';
  return (
    <div
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-[18px] border bg-ink-900 p-6 sm:p-7',
        spy ? 'border-violet/25' : 'border-signal/20',
        className,
      )}
    >
      <CornerMarks tone="signal" className="m-3" />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -right-24 -top-24 size-64 rounded-full blur-3xl',
          spy ? 'bg-violet/15' : 'bg-signal/12',
        )}
      />

      <div className="relative flex items-center justify-between">
        <span className="label-file">Ficha {serial ?? '—'}</span>
        <Tag tone={spy ? 'violet' : 'signal'}>{spy ? 'Espião' : 'Investigador'}</Tag>
      </div>

      <div className="relative mt-auto pt-10">
        <div className="label-file mb-2">Local</div>
        {spy ? (
          <div className="space-y-2" aria-label="Local desconhecido">
            <div className="flex flex-wrap gap-2">
              <span className="redact inline-block h-9 w-40 sm:h-10" />
              <span className="redact inline-block h-9 w-20 sm:h-10" />
            </div>
            <p className="pt-2 text-[15px] leading-relaxed text-fg-muted">
              Você é o infiltrado. Descubra onde todos estão sem levantar suspeitas.
            </p>
          </div>
        ) : (
          <>
            <h3 className="font-serif text-[40px] leading-[1.02] tracking-[-0.01em] text-fg sm:text-[46px]">
              {role.location.name}
            </h3>
            <div className="mt-2 text-[13px] text-fg-subtle">{role.location.category}</div>
          </>
        )}
      </div>

      <div className="relative mt-7 border-t border-dashed border-white/10 pt-4">
        {spy ? (
          <div className="flex items-baseline justify-between gap-4">
            <span className="label-file">Objetivo</span>
            <span className="text-right text-sm text-fg">
              {role.spyCount > 1 ? `Vocês são ${role.spyCount} espiões — sem saber quem é o outro.` : 'Sobreviver à votação ou acertar o local.'}
            </span>
          </div>
        ) : (
          <div className="flex items-baseline justify-between gap-4">
            <span className="label-file">Sua função</span>
            <span className="text-right text-sm text-fg">{role.character ?? 'Livre — invente a sua'}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Verso do cartão: padrão hachurado e o símbolo da marca. */
export function RoleCardBack({ className, hint = 'Toque para revelar' }: { className?: string; hint?: string }) {
  return (
    <div
      className={cn(
        'relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[18px] border border-white/10 bg-ink-900',
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'repeating-linear-gradient(135deg, white 0 1px, transparent 1px 9px)',
        }}
      />
      <div aria-hidden className="absolute inset-5 rounded-xl border border-white/[0.06]" />
      <CornerMarks className="m-3" />
      <LogoMark size={52} className="relative" />
      <div className="relative mt-5 label-file">Confidencial</div>
      <div className="relative mt-1.5 text-sm text-fg-muted">{hint}</div>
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
