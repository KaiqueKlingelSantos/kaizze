/**
 * URL do backend. Em produção defina VITE_SERVER_URL (ex.: https://api.kaizze.app).
 * Sem ela, usa a mesma origem da página (útil atrás de um proxy reverso).
 */
const fromEnv = (import.meta.env.VITE_SERVER_URL as string | undefined)?.replace(/\/$/, '');

export const SERVER_URL =
  fromEnv || (import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin);
