import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Phase } from '@kaizze/shared';
import { cn } from '@/lib/cn';

export interface IntroCopy {
  title: string;
  subtitle: string;
  tone: 'signal' | 'violet' | 'warn';
}

const TONES = {
  signal: { bar: 'bg-signal', text: 'text-[#9db7ff]' },
  violet: { bar: 'bg-violet', text: 'text-[#c7b6ff]' },
  warn: { bar: 'bg-warn', text: 'text-warn' },
} as const;

/**
 * Vinheta cinematográfica exibida quando a fase da partida muda.
 * Não bloqueia cliques e some sozinha em ~1,8 s.
 */
export function PhaseIntro({ phase, copy, onShow }: { phase: Phase; copy: IntroCopy | null; onShow?: () => void }) {
  const previous = useRef<Phase | null>(null);
  const [shown, setShown] = useState<(IntroCopy & { key: number }) | null>(null);

  useEffect(() => {
    const changed = previous.current !== null && previous.current !== phase;
    previous.current = phase;
    if (!changed || !copy) return;
    setShown({ ...copy, key: Date.now() });
    onShow?.();
    const t = window.setTimeout(() => setShown(null), 1800);
    return () => window.clearTimeout(t);
    // copy é calculada no momento da troca de fase
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const tone = TONES[shown?.tone ?? 'signal'];

  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          key={shown.key}
          className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        >
          <motion.div
            className="absolute inset-x-0 h-[200px] bg-ink-950/90 backdrop-blur-sm sm:h-[230px]"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            exit={{ scaleY: 0 }}
            transition={{ duration: 0.35, ease: [0.7, 0, 0.3, 1] }}
          />
          <motion.span
            className={cn('absolute top-[calc(50%-100px)] h-1 w-full origin-left sm:top-[calc(50%-115px)]', tone.bar)}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1], delay: 0.1 }}
          />
          <motion.span
            className={cn('absolute top-[calc(50%+96px)] h-1 w-full origin-right sm:top-[calc(50%+111px)]', tone.bar)}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1], delay: 0.1 }}
          />
          <motion.div
            className="relative px-6 text-center"
            initial={{ x: -60, opacity: 0, filter: 'blur(8px)' }}
            animate={{ x: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ x: 60, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.25, 1, 0.5, 1], delay: 0.15 }}
          >
            <div className="font-display text-[clamp(36px,7vw,84px)] font-extrabold leading-none tracking-[-0.03em] text-white">
              {shown.title}
            </div>
            <div className={cn('mt-3 text-[15px] font-semibold sm:text-lg', tone.text)}>{shown.subtitle}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
