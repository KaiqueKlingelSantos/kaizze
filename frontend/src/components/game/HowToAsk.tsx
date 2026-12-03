import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';

const EXAMPLES: { q: string; verdict: string; tone: string; why: string }[] = [
  { q: 'Que cheiro você sente aqui?', verdict: 'Boa', tone: 'text-ok', why: 'Quem sabe o local responde algo plausível, sem entregá-lo.' },
  { q: 'Você trouxe seu cachorro para vacinar?', verdict: 'Ruim', tone: 'text-danger', why: 'Entrega o local na hora — o espião acerta e vence.' },
  { q: 'Você gosta de lá?', verdict: 'Fraca', tone: 'text-warn', why: 'Qualquer um responde, até o espião. Não ajuda a descobrir nada.' },
];

/** Guia rápido: como fazer boas perguntas (exemplo: Hospital veterinário). */
export function HowToAsk() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-ink-950/70 px-3 py-1 text-[13px] font-semibold text-fg-muted ring-1 ring-paper/10 transition-colors hover:text-fg"
      >
        <HelpCircle className="size-3.5" /> Como perguntar?
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Como fazer boas perguntas"
        className="max-w-lg"
        description="A pergunta é livre. Todos sabem o local, menos o espião. Pergunte algo que só quem conhece o local responderia bem — sem deixar o local óbvio."
      >
        <div className="text-[13px] font-semibold text-fg-muted">Exemplo: o local é Hospital veterinário</div>
        <ul className="mt-3 space-y-2.5">
          {EXAMPLES.map((e) => (
            <li key={e.q} className="rounded-[8px] bg-ink-950/60 p-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[14.5px] font-medium">“{e.q}”</span>
                <span className={`shrink-0 font-display text-[13px] font-bold ${e.tone}`}>{e.verdict}</span>
              </div>
              <p className="mt-1 text-[13px] text-fg-muted">{e.why}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1.5 text-[13.5px] text-fg-muted">
          <p><b className="text-fg">Investigador:</b> responda de forma coerente, sem detalhar demais.</p>
          <p><b className="text-fg">Espião:</b> seja vago e convincente, e preste atenção nas perguntas dos outros para descobrir o local.</p>
          <p><b className="text-fg">Dica:</b> a função na sua carta ajuda a responder “no personagem”.</p>
        </div>
      </Dialog>
    </>
  );
}
