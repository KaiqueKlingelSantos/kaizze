/**
 * URL do backend.
 * - Produção: defina VITE_SERVER_URL (ex.: https://api.kaizze.app).
 * - Dev local: http://<host>:4000.
 * - GitHub Codespaces / Gitpod: cada porta tem um host próprio
 *   (…-5173.app.github.dev → …-4000.app.github.dev), detectado automaticamente.
 */
const fromEnv = (import.meta.env.VITE_SERVER_URL as string | undefined)?.replace(/\/$/, '');

function devServerUrl(): string {
  const { protocol, hostname } = window.location;
  // Codespaces: nome-5173.app.github.dev | Gitpod: 5173-nome.gitpod.io
  if (/-5173\./.test(hostname)) return `${protocol}//${hostname.replace('-5173.', '-4000.')}`;
  if (/^5173-/.test(hostname)) return `${protocol}//${hostname.replace(/^5173-/, '4000-')}`;
  return `${protocol}//${hostname}:4000`;
}

export const SERVER_URL = fromEnv || (import.meta.env.DEV ? devServerUrl() : window.location.origin);
