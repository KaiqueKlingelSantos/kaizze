import type { ClientMetricEvent } from '@kaizze/shared';
import { SERVER_URL } from './config';
import { deviceClass, metricPayload } from './metrics';

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1';
}

export function track(event: ClientMetricEvent): void {
  if (typeof window === 'undefined' || optedOut()) return;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  fetch(`${SERVER_URL}/api/metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: metricPayload(event, deviceClass(window.innerWidth, coarse)),
    keepalive: true,
  }).catch(() => undefined);
}

/** Uma vez por sessão do navegador (aba aberta até fechar). */
export function trackSessionStart(): void {
  try {
    if (sessionStorage.getItem('kaizze.session') === '1') return;
    sessionStorage.setItem('kaizze.session', '1');
  } catch {
    return;
  }
  track('session_started');
}
