import { useCallback, useState } from 'react';
import { toast } from '@/components/ui/Toast';

/** Envolve uma ação assíncrona com estado de carregamento e feedback de erro. */
export function useAction<A extends unknown[]>(fn: (...args: A) => Promise<unknown>) {
  const [pending, setPending] = useState(false);
  const run = useCallback(
    async (...args: A) => {
      setPending(true);
      try {
        await fn(...args);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Algo deu errado.');
        return false;
      } finally {
        setPending(false);
      }
    },
    [fn],
  );
  return { run, pending };
}
