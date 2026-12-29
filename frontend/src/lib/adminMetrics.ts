import { metricDay } from '@kaizze/shared';

/** Uma linha de `GET /api/metrics`: quantas vezes um evento aconteceu num dia. */
export interface MetricRow {
  day: string;
  event: string;
  device: 'mobile' | 'tablet' | 'desktop' | 'all';
  count: number;
}

export interface Retention {
  /** Perfis que voltaram no dia N depois de criados. */
  returned: number;
  /** Perfis criados nos dias que podiam voltar dentro do período. */
  base: number;
  rate: number | null;
}

export interface DayPoint {
  day: string;
  started: number;
  completed: number;
  abandoned: number;
  active: number;
  registered: number;
  errors: number;
}

export interface Summary {
  totals: Record<string, number>;
  completionRate: number | null;
  abandonRate: number | null;
  retention: { d1: Retention; d7: Retention; d30: Retention };
  devices: { device: 'mobile' | 'tablet' | 'desktop'; count: number; share: number }[];
  cosmetics: { kind: 'frame' | 'sticker' | 'title'; id: string; count: number }[];
  daily: DayPoint[];
}

const DAY_MS = 24 * 60 * 60_000;

/** Os últimos `n` dias (AAAA-MM-DD, horário de Brasília), terminando hoje. */
export function lastDays(n: number, nowMs = Date.now()): string[] {
  return Array.from({ length: n }, (_, i) => metricDay(nowMs - (n - 1 - i) * DAY_MS));
}

const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T12:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

/** Junta as linhas do servidor no que o painel mostra. Só dias dentro do período contam. */
export function summarize(rows: MetricRow[], days: number, nowMs = Date.now()): Summary {
  const range = lastDays(days, nowMs);
  const inRange = new Set(range);
  const byDay = new Map<string, Record<string, number>>(range.map((d) => [d, {}]));
  const totals: Record<string, number> = {};
  const devices = { mobile: 0, tablet: 0, desktop: 0 };
  const cosmetics = new Map<string, number>();

  for (const r of rows) {
    if (!inRange.has(r.day)) continue;
    totals[r.event] = (totals[r.event] ?? 0) + r.count;
    const day = byDay.get(r.day)!;
    day[r.event] = (day[r.event] ?? 0) + r.count;
    if (r.event === 'session_started' && r.device !== 'all') devices[r.device] += r.count;
    if (r.event.startsWith('cosmetic:')) cosmetics.set(r.event, (cosmetics.get(r.event) ?? 0) + r.count);
  }

  const on = (day: string, event: string) => byDay.get(day)?.[event] ?? 0;
  const retention = (n: 1 | 7 | 30): Retention => {
    let returned = 0;
    let base = 0;
    for (const day of range) {
      returned += on(day, `returned_d${n}`);
      const createdOn = shiftDay(day, -n);
      if (inRange.has(createdOn)) base += on(createdOn, 'user_registered');
    }
    return { returned, base, rate: ratio(returned, base) };
  };

  const started = totals.match_started ?? 0;
  const sessions = devices.mobile + devices.tablet + devices.desktop;
  return {
    totals,
    completionRate: ratio(totals.match_completed ?? 0, started),
    abandonRate: ratio(totals.match_abandoned ?? 0, started),
    retention: { d1: retention(1), d7: retention(7), d30: retention(30) },
    devices: (['mobile', 'tablet', 'desktop'] as const)
      .map((device) => ({ device, count: devices[device], share: sessions ? devices[device] / sessions : 0 }))
      .sort((a, b) => b.count - a.count),
    cosmetics: [...cosmetics.entries()]
      .map(([event, count]) => {
        const [, kind, id] = event.split(':') as [string, Summary['cosmetics'][number]['kind'], string];
        return { kind, id, count };
      })
      .sort((a, b) => b.count - a.count),
    daily: range.map((day) => ({
      day,
      started: on(day, 'match_started'),
      completed: on(day, 'match_completed'),
      abandoned: on(day, 'match_abandoned'),
      active: on(day, 'profile_active'),
      registered: on(day, 'user_registered'),
      errors: on(day, 'client_error'),
    })),
  };
}
