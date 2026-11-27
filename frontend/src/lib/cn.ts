import { clsx, type ClassValue } from 'clsx';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m ? `${m}min ${String(s).padStart(2, '0')}s` : `${s}s`;
}

/** "K7Q2MX" → "K7Q · 2MX" para leitura em voz alta. */
export const splitCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
