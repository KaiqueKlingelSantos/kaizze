import { metricDay, type MetricDevice, type MetricEvent } from '@kaizze/shared';
import type { Logger } from '../lib/logger';
import type { Clock } from '../lib/runtime';

/** Uma linha da tabela: quantas vezes um evento aconteceu num dia, num tipo de aparelho. */
export interface MetricRow {
  day: string;
  event: string;
  /** `all` para os eventos que o servidor conta (ele não sabe o aparelho). */
  device: MetricDevice | 'all';
  count: number;
}

export interface MetricsStore {
  readonly enabled: boolean;
  /** Soma as contagens às que já existem. */
  add(rows: MetricRow[]): Promise<void>;
  daily(sinceDays: number): Promise<MetricRow[]>;
}

const FLUSH_EVERY_MS = 60_000;

/**
 * Contador de uso. Soma na memória e grava em lote a cada minuto (e ao desligar):
 * nenhum evento do jogo espera o banco. Se a gravação falhar, as contagens voltam
 * para a fila e entram na próxima.
 */
export class Metrics {
  private pending = new Map<string, MetricRow>();
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly store: MetricsStore,
    private readonly clock: Clock,
    private readonly logger: Logger,
  ) {}

  get enabled(): boolean {
    return this.store.enabled;
  }

  count(event: MetricEvent, device: MetricDevice | 'all' = 'all'): void {
    if (!this.store.enabled) return;
    const day = metricDay(this.clock.now());
    const key = `${day}|${event}|${device}`;
    const row = this.pending.get(key);
    if (row) row.count += 1;
    else this.pending.set(key, { day, event, device, count: 1 });
  }

  async flush(): Promise<void> {
    if (!this.pending.size) return;
    const batch = [...this.pending.values()];
    this.pending = new Map();
    try {
      await this.store.add(batch);
    } catch (err) {
      for (const r of batch) {
        const key = `${r.day}|${r.event}|${r.device}`;
        const row = this.pending.get(key);
        if (row) row.count += r.count;
        else this.pending.set(key, r);
      }
      this.logger.warn({ err }, 'falha ao gravar métricas; tentando de novo no próximo minuto');
    }
  }

  daily(sinceDays: number): Promise<MetricRow[]> {
    return this.store.daily(sinceDays);
  }

  start(): void {
    if (!this.store.enabled || this.timer) return;
    this.timer = setInterval(() => void this.flush(), FLUSH_EVERY_MS);
    this.timer.unref();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    await this.flush();
  }
}
