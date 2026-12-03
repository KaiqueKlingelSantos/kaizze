import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { SendHorizontal, X } from 'lucide-react';
import { LIMITS } from '@kaizze/shared';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

interface Props {
  label: string;
  placeholder: string;
  submitLabel: string;
  pending?: boolean;
  onSubmit: (text: string) => void;
  onCancel?: () => void;
  tone?: 'signal' | 'violet';
}

/** Caixa de pergunta/resposta do modo texto. */
export function QAComposer({ label, placeholder, submitLabel, pending, onSubmit, onCancel, tone = 'signal' }: Props) {
  const [text, setText] = useState('');
  const left = LIMITS.questionText.max - text.length;
  const valid = text.trim().length >= LIMITS.questionText.min;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid && !pending) onSubmit(text.trim());
  };

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className={cn(
        'mx-auto w-full max-w-[620px] rounded-[var(--radius-card)] bg-ink-850 p-4 shadow-[0_5px_0_rgb(4_6_14/0.6)] ring-2',
        tone === 'signal' ? 'ring-signal/50' : 'ring-violet/50',
      )}
    >
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor="qa-text" className="font-display text-[15px] font-bold">
          {label}
        </label>
        {onCancel && (
          <button type="button" onClick={onCancel} className="grid size-7 place-items-center rounded-lg text-fg-subtle hover:bg-paper/5 hover:text-fg" aria-label="Cancelar">
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <input
          id="qa-text"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={LIMITS.questionText.max}
          placeholder={placeholder}
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-[8px] border border-[var(--line-strong)] bg-ink-950/70 px-3.5 text-[16px] outline-none placeholder:text-fg-subtle focus:border-paper/60"
        />
        <Button type="submit" variant={tone === 'signal' ? 'primary' : 'signal'} size="lg" disabled={!valid} loading={pending} icon={<SendHorizontal className="size-4" />} aria-label={submitLabel}>
          <span className="hidden sm:inline">{submitLabel}</span>
        </Button>
      </div>
      <div className={cn('mt-1.5 text-right text-[12px] tabular-nums', left < 20 ? 'text-warn' : 'text-fg-subtle')}>{left} caracteres</div>
    </motion.form>
  );
}
