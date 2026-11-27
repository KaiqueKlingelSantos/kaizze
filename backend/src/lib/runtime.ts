import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

/** Abstrações injetáveis para tornar as regras determinísticas nos testes. */
export interface Clock {
  now(): number;
}

export interface Random {
  int(maxExclusive: number): number;
  uuid(): string;
}

export const systemClock: Clock = { now: () => Date.now() };

export const cryptoRandom: Random = {
  int: (max) => randomInt(max),
  uuid: () => randomUUID(),
};

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = random.int(i + 1);
    [arr[i], arr[j]] = [arr[j] as T, arr[i] as T];
  }
  return arr;
}

export function pick<T>(items: readonly T[], random: Random): T {
  if (items.length === 0) throw new Error('pick() em lista vazia');
  return items[random.int(items.length)] as T;
}

export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
