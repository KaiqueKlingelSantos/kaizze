import { describe, expect, it } from 'vitest';
import { clientIp } from '../src/lib/clientIp';

describe('clientIp', () => {
  it('sem proxy de confiança usa o endereço da conexão', () => {
    expect(clientIp('1.1.1.1', '9.9.9.9', 0)).toBe('9.9.9.9');
  });

  it('com um proxy usa o IP que ele acrescentou (o último)', () => {
    expect(clientIp('203.0.113.7', '10.0.0.1', 1)).toBe('203.0.113.7');
  });

  it('ignora IPs inventados pelo cliente no começo da lista', () => {
    expect(clientIp('6.6.6.6, 7.7.7.7, 203.0.113.7', '10.0.0.1', 1)).toBe('203.0.113.7');
  });

  it('respeita a quantidade de proxies', () => {
    expect(clientIp('6.6.6.6, 203.0.113.7, 172.16.0.2', '10.0.0.1', 2)).toBe('203.0.113.7');
  });

  it('cabeçalho ausente, repetido ou curto demais cai no endereço da conexão', () => {
    expect(clientIp(undefined, '10.0.0.1', 1)).toBe('10.0.0.1');
    expect(clientIp(['1.1.1.1', '2.2.2.2'], '10.0.0.1', 1)).toBe('10.0.0.1');
    expect(clientIp('203.0.113.7', '10.0.0.1', 2)).toBe('10.0.0.1');
    expect(clientIp(' , ', '10.0.0.1', 1)).toBe('10.0.0.1');
  });
});
