import { useEffect, useState } from 'react';
import { useGame } from '@/store/game';
import { wholeSeconds } from '@/lib/cn';

/**
 * Tempo restante até `endsAt` (relógio do servidor), em segundos inteiros.
 * Confere 4x por segundo, mas o valor só muda (e a tela só redesenha) quando vira o segundo.
 */
export function useCountdown(endsAt: number | null | undefined, frozenMs = 0): number {
  const offset = useGame((s) => s.clockOffset);
  const compute = () => wholeSeconds(endsAt ? endsAt - (Date.now() + offset) : frozenMs);
  const [ms, setMs] = useState(compute);

  useEffect(() => {
    setMs(compute());
    if (!endsAt) return;
    const id = window.setInterval(() => setMs(compute()), 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt, offset, frozenMs]);

  return ms;
}
