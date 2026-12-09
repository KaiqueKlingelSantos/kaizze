import { describe, expect, it } from 'vitest';
import { deviceClass, metricPayload } from '@/lib/metrics';

describe('métricas no navegador', () => {
  it('classifica o aparelho só pela largura e pelo tipo de toque', () => {
    expect(deviceClass(390, true)).toBe('mobile');
    expect(deviceClass(820, true)).toBe('tablet');
    expect(deviceClass(1280, false)).toBe('desktop');
    expect(deviceClass(820, false)).toBe('desktop');
  });

  it('envia só o evento e o tipo de aparelho', () => {
    expect(JSON.parse(metricPayload('invite_sent', 'mobile'))).toEqual({ event: 'invite_sent', device: 'mobile' });
  });
});
