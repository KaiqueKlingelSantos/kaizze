import type { ClientMetricEvent, MetricDevice } from '@kaizze/shared';

/**
 * Contagem de uso: o navegador manda só o nome do evento e o tipo de aparelho.
 * Sem cookie, sem identificador, sem apelido. Quem pede "não rastrear" não envia nada.
 */
export function deviceClass(width: number, coarse: boolean): MetricDevice {
  if (!coarse) return 'desktop';
  return width < 600 ? 'mobile' : 'tablet';
}

export const metricPayload = (event: ClientMetricEvent, device: MetricDevice) => JSON.stringify({ event, device });
