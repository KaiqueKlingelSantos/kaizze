import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type CaseRole = 'investigator' | 'spy';

interface Props {
  role: CaseRole;
  /**
   * Nome do local. Para o espião de verdade, não passe: a carta mostra um
   * texto neutro sob a tarja e o nome nunca chega ao HTML.
   */
  location?: string;
  caseLine?: string;
  note?: ReactNode;
  stamp?: string;
  /** Linha extra sob o papel (função no modo com funções, por exemplo). */
  children?: ReactNode;
  className?: string;
}

const ROLE_TEXT: Record<CaseRole, string> = {
  investigator: 'Você é investigador. Descubra quem não sabe onde está.',
  spy: 'Você é o espião. Descubra o local sem se entregar.',
};

/**
 * Carta do caso em papel. A tarja (assinatura da marca) cobre o local para o
 * espião e se recolhe para a direita quando o papel é de investigador.
 */
export function CaseCard({ role, location, caseLine = 'Caso 0417, rodada 1', note, stamp, children, className }: Props) {
  const spy = role === 'spy';
  const shown = location ?? 'Local desconhecido';
  return (
    <div className={cn('doc relative mx-auto w-full max-w-[420px] -rotate-[1.4deg] px-5 pb-14 pt-5 sm:px-6', className)}>
      <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-ink-text/15 pb-2.5 text-[13px] text-[#4c5b5c]">
        <span>{caseLine}</span>
        <span>Só você vê</span>
      </div>
      <p className="mb-1.5 text-[14px] text-[#4c5b5c]">Local secreto</p>
      <TarjaText covered={spy} className="mb-4 text-[clamp(32px,4.4vw,46px)]">
        {shown}
      </TarjaText>
      <p className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug text-ink-text">
        <i aria-hidden className={cn('mt-[5px] inline-block size-2.5 shrink-0 rounded-[2px]', spy ? 'bg-violet-fill' : 'bg-[#2f7d63]')} />
        <span>{note ?? ROLE_TEXT[role]}</span>
      </p>
      {children}
      <span
        aria-hidden
        className="absolute bottom-3.5 right-4 -rotate-6 rounded-[3px] border-2 border-danger-fill px-1.5 py-0.5 font-code text-[12px] text-danger-fill opacity-85"
      >
        {stamp ?? (spy ? 'SEM ACESSO' : 'CONFIDENCIAL')}
      </span>
    </div>
  );
}

/**
 * Texto com a tarja por cima. `covered` decide se a tarja está esticada; ela
 * recolhe para a direita em 550 ms. Quem chama decide o que vai no texto: para
 * o espião real, nunca o nome do local.
 */
export function TarjaText({
  covered,
  children,
  className,
  textTestId,
}: {
  covered: boolean;
  children: ReactNode;
  className?: string;
  textTestId?: string;
}) {
  return (
    <div className={cn('relative inline-block font-display font-extrabold leading-none tracking-[-0.01em] text-ink-text', className)}>
      <span aria-hidden={covered || undefined} data-testid={textTestId}>
        {children}
      </span>
      <span
        aria-hidden
        data-testid="tarja"
        className={cn(
          'absolute -inset-x-2 -inset-y-1 origin-right rounded-[2px] bg-ink-text transition-transform duration-[550ms] ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none',
          covered ? 'scale-x-100' : 'scale-x-0',
        )}
      />
    </div>
  );
}
