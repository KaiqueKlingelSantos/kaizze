import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import type { Phase } from '@kaizze/shared';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { cn, splitCode } from '@/lib/cn';
import { useGame } from '@/store/game';

const STEPS: { phase: Phase; label: string }[] = [
  { phase: 'lobby', label: 'Sala' },
  { phase: 'reveal', label: 'Revelação' },
  { phase: 'investigation', label: 'Investigação' },
  { phase: 'voting', label: 'Votação' },
  { phase: 'result', label: 'Resultado' },
];

export function RoomHeader({ code, phase }: { code: string; phase: Phase }) {
  const navigate = useNavigate();
  const leave = useGame((s) => s.leave);
  const [confirm, setConfirm] = useState(false);
  const inMatch = phase === 'reveal' || phase === 'investigation' || phase === 'voting' || phase === 'last_chance';
  const current = STEPS.findIndex((s) => s.phase === (phase === 'last_chance' ? 'voting' : phase));

  return (
    <>
      <AppHeader className="sticky top-0 z-40">
        {/* Linha do tempo da partida (informativa, não é navegação) */}
        <ol className="mr-auto hidden items-center pl-6 lg:flex" aria-label="Etapas da partida">
          {STEPS.map((s, i) => (
            <li key={s.phase} className="flex items-center" aria-current={i === current ? 'step' : undefined}>
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'size-2 rounded-full transition-colors',
                    i === current ? 'bg-brand-light ring-4 ring-brand-light/25' : i < current ? 'bg-fg-muted' : 'bg-paper/15',
                  )}
                />
                <span
                  className={cn(
                    'text-[13px] transition-colors',
                    i === current ? 'font-semibold text-fg' : i < current ? 'text-fg-muted' : 'text-fg-subtle',
                  )}
                >
                  {s.label}
                </span>
              </span>
              {i < STEPS.length - 1 && <span className={cn('mx-3 h-px w-6', i < current ? 'bg-fg-muted/50' : 'bg-paper/10')} />}
            </li>
          ))}
        </ol>
        <span className="hidden h-7 items-center rounded-[3px] bg-ink-950/70 px-2.5 font-code text-[12.5px] text-fg ring-1 ring-[var(--line-strong)] sm:inline-flex">
          {splitCode(code)}
        </span>
        <Button size="sm" variant="ghost" icon={<LogOut className="size-3.5" />} aria-label="Sair da sala" onClick={() => setConfirm(true)}>
          <span className="hidden sm:inline">Sair</span>
        </Button>
      </AppHeader>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Sair da sala?"
        description={
          inMatch
            ? 'A partida está em andamento. Sair conta como desistência: se você for o espião, os investigadores vencem.'
            : 'Você pode voltar depois com o código, se ainda houver vaga.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Ficar
            </Button>
            <Button
              variant={inMatch ? 'danger' : 'primary'}
              onClick={async () => {
                await leave();
                navigate('/jogar');
              }}
            >
              Sair da sala
            </Button>
          </>
        }
      />
    </>
  );
}
