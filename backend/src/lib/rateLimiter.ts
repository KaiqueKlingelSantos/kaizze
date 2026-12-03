interface Bucket {
  tokens: number;
  updatedAt: number;
}

export interface BucketRule {
  capacity: number;
  refillPerSecond: number;
}

/**
 * Token bucket em memória, chaveado por (identidade, regra).
 * Usado para limitar eventos Socket.IO por conexão e por IP.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly rules: Record<string, BucketRule>,
    private readonly now: () => number = Date.now,
  ) {}

  take(identity: string, ruleName: string): boolean {
    const rule = this.rules[ruleName];
    if (!rule) throw new Error(`Regra de rate limit desconhecida: ${ruleName}`);
    const key = `${identity}:${ruleName}`;
    const t = this.now();
    const bucket = this.buckets.get(key) ?? { tokens: rule.capacity, updatedAt: t };
    const elapsed = (t - bucket.updatedAt) / 1000;
    bucket.tokens = Math.min(rule.capacity, bucket.tokens + elapsed * rule.refillPerSecond);
    bucket.updatedAt = t;
    if (bucket.tokens < 1) {
      this.buckets.set(key, bucket);
      return false;
    }
    bucket.tokens -= 1;
    this.buckets.set(key, bucket);
    return true;
  }

  forget(identity: string): void {
    for (const key of this.buckets.keys()) {
      if (key.startsWith(`${identity}:`)) this.buckets.delete(key);
    }
  }

  /** Descarta baldes que já voltaram a encher: equivalem a um balde novo. */
  sweep(): void {
    const t = this.now();
    for (const [key, bucket] of this.buckets) {
      const rule = this.rules[key.slice(key.lastIndexOf(':') + 1)];
      if (!rule || bucket.tokens + ((t - bucket.updatedAt) / 1000) * rule.refillPerSecond >= rule.capacity) {
        this.buckets.delete(key);
      }
    }
  }

  get size(): number {
    return this.buckets.size;
  }
}
