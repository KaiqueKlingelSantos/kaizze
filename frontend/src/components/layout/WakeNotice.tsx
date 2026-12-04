import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useGame } from '@/store/game';
import { wakeNoticeAllowed } from '@/lib/wakeNotice';

/**
 * Aviso quando a conexão demora: no plano gratuito o servidor dorme sem
 * jogadores e leva até ~1 minuto para acordar. Evita o "Conectando…" mudo.
 */
export function WakeNotice() {
  const connection = useGame((s) => s.connection);
  const { pathname } = useLocation();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (connection === 'online' || connection === 'idle') {
      setSlow(false);
      return;
    }
    const t = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(t);
  }, [connection]);

  const show = wakeNoticeAllowed(pathname) && slow && connection !== 'online' && connection !== 'idle';
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="fixed inset-x-0 top-16 z-[90] mx-auto flex w-fit max-w-[calc(100%-32px)] items-start gap-3 rounded-[var(--radius-card)] bg-ink-850 px-4 py-3 text-[13.5px] leading-snug shadow-[0_18px_40px_rgb(0_0_0/0.45)] ring-1 ring-warn/30"
        >
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-warn" />
          {connection === 'reconnecting' ? (
            <span>
              <b className="text-warn">Reconectando…</b> Sua partida continua salva; você volta para ela assim que a conexão retornar.
            </span>
          ) : (
            <span>
              <b className="text-warn">Acordando o servidor…</b> Quando ninguém está jogando ele dorme, e leva até 1 minuto para acordar. Pode
              ir escolhendo seu apelido.
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
