import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AvatarId } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { track } from '@/lib/track';

const KEY = 'kaizze.tutorial.v1';

const STEPS: { title: string; text: string; art: (AvatarId | 'agente')[]; badge?: string }[] = [
  {
    title: 'Todos sabem o local. Menos um.',
    text: 'Você vai receber uma carta. Investigadores veem o local secreto; o espião vê só que é o espião.',
    art: ['raposa', 'agente', 'orc'],
    badge: '?',
  },
  {
    title: 'Na sua vez, pergunte',
    text: 'Toque em alguém na mesa e faça uma pergunta sobre o local. Quem responde passa a perguntar. Use “Como perguntar?” para ver exemplos.',
    art: ['elfa', 'mago'],
    badge: '💬',
  },
  {
    title: 'Desconfie e vote',
    text: 'Resposta esquisita? Convoque uma votação e aponte o espião. Pegou o espião, os investigadores vencem.',
    art: ['pirata'],
    badge: '!',
  },
  {
    title: 'É o espião? Blefe',
    text: 'Responda de forma vaga e preste atenção nas perguntas. Descobriu o local? Arrisque na lista e vença na hora.',
    art: ['agente'],
    badge: '🤫',
  },
];

export function useTutorialSeen() {
  const read = () => {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return true;
    }
  };
  const [seen, setSeen] = useState(read);
  const markSeen = () => {
    if (!read()) track('tutorial_completed');
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* armazenamento indisponível */
    }
    setSeen(true);
  };
  return { seen, markSeen };
}

/** Tutorial de 4 passos mostrado na primeira partida. */
export function Tutorial({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const last = i === STEPS.length - 1;
  return (
    <Dialog open={open} onClose={onClose} title="Primeira vez no KAIZZE?" className="max-w-md">
      <div className="relative mb-5 flex h-36 items-center justify-center overflow-hidden rounded-[var(--radius-card)] bg-ink-800">
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
            className="flex items-end gap-3"
          >
            {step.art.map((a, k) => (
              <div key={k} className="kz-idle relative" style={{ animationDelay: `${k * 0.3}s` }}>
                <Avatar id={a} size={a === 'agente' && step.art.length > 1 ? 84 : 72} />
                {k === step.art.length - 1 && step.badge && (
                  <span className="absolute -right-3 -top-3 grid min-w-8 place-items-center rounded-[8px] rounded-bl-[2px] bg-brand px-2 py-1 font-display font-extrabold text-on-brand">
                    {step.badge}
                  </span>
                )}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
      <h3 className="text-xl">{step.title}</h3>
      <p className="mt-2 text-[15px] text-fg-muted">{step.text}</p>
      <div className="mt-6 flex items-center justify-between">
        <div className="flex gap-1.5">
          {STEPS.map((_, k) => (
            <span key={k} className={cn('h-2 rounded-full transition-[width,background-color] duration-200', k === i ? 'w-6 bg-brand-light' : 'w-2 bg-paper/20')} />
          ))}
        </div>
        <div className="flex gap-2">
          {!last && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Pular
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? 'Entendi, vamos jogar' : 'Próximo'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
