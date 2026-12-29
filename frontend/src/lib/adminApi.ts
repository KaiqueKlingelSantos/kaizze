import { SERVER_URL } from './config';
import type { MetricRow } from './adminMetrics';

export type MetricsFailure = 'wrong_key' | 'not_configured' | 'no_database' | 'offline';

export type MetricsResult = { ok: true; rows: MetricRow[] } | { ok: false; reason: MetricsFailure };

/**
 * Lê as métricas. A chave vai só no cabeçalho, para o servidor do jogo.
 * Espera até 75 s: no plano grátis o servidor pode estar acordando.
 */
export async function fetchMetrics(key: string, days: number): Promise<MetricsResult> {
  try {
    const res = await fetch(`${SERVER_URL}/api/metrics?days=${days}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(75_000),
    });
    if (res.status === 401) return { ok: false, reason: 'wrong_key' };
    // Sem METRICS_TOKEN no servidor, a rota de leitura nem existe.
    if (res.status === 404) return { ok: false, reason: 'not_configured' };
    if (res.status === 503) return { ok: false, reason: 'no_database' };
    if (!res.ok) return { ok: false, reason: 'offline' };
    const body = (await res.json()) as { rows: MetricRow[] };
    return { ok: true, rows: body.rows };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}

export interface Health {
  status: string;
  version: string;
  uptime: number;
  database: 'up' | 'down' | 'disabled';
  online: number;
  rooms: number;
}

export async function fetchHealth(): Promise<Health | null> {
  try {
    const res = await fetch(`${SERVER_URL}/health`, { cache: 'no-store', signal: AbortSignal.timeout(75_000) });
    return res.ok ? ((await res.json()) as Health) : null;
  } catch {
    return null;
  }
}
