import { SERVER_URL } from './config';

/**
 * Envia erros do navegador ao servidor (aparecem no log do Render).
 * No máximo 5 por sessão, sem dados pessoais: mensagem, pilha e página.
 */
let sent = 0;
const seen = new Set<string>();

export function reportError(error: unknown, context?: string) {
  if (sent >= 5) return;
  const err = error instanceof Error ? error : new Error(String(error));
  const key = `${err.message}|${context ?? ''}`;
  if (seen.has(key)) return;
  seen.add(key);
  sent++;
  const body = JSON.stringify({
    message: `${context ? `[${context}] ` : ''}${err.message}`.slice(0, 500),
    stack: err.stack?.slice(0, 4000),
    url: window.location.pathname.slice(0, 300),
    userAgent: navigator.userAgent.slice(0, 300),
    release: '1.4',
  });
  fetch(`${SERVER_URL}/api/client-errors`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(
    () => undefined,
  );
}

export function installErrorReporting() {
  window.addEventListener('error', (e) => reportError(e.error ?? e.message, 'window'));
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason, 'promise'));
}
