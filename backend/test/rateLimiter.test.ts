import { describe, expect, it } from 'vitest';
import { RateLimiter } from '../src/lib/rateLimiter';

describe('RateLimiter', () => {
  const setup = () => {
    let t = 0;
    const limiter = new RateLimiter({ join: { capacity: 2, refillPerSecond: 1 } }, () => t);
    return { limiter, advance: (ms: number) => (t += ms) };
  };

  it('bloqueia ao esvaziar e libera conforme reabastece', () => {
    const { limiter, advance } = setup();
    expect(limiter.take('a', 'join')).toBe(true);
    expect(limiter.take('a', 'join')).toBe(true);
    expect(limiter.take('a', 'join')).toBe(false);
    expect(limiter.take('b', 'join')).toBe(true); // outra identidade, outro balde
    advance(1000);
    expect(limiter.take('a', 'join')).toBe(true);
  });

  it('sweep descarta só baldes que já encheram de novo', () => {
    const { limiter, advance } = setup();
    limiter.take('ip|::1', 'join');
    limiter.take('ip|::1', 'join');
    limiter.take('s1', 'join');
    advance(1000);
    limiter.take('s2', 'join');
    limiter.take('s2', 'join');
    limiter.sweep();
    // ::1 ainda está a 1 de 2; s1 já encheu; s2 acabou de esvaziar.
    expect(limiter.size).toBe(2);
    expect(limiter.take('ip|::1', 'join')).toBe(true);
    expect(limiter.take('ip|::1', 'join')).toBe(false);
  });
});
