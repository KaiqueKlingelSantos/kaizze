import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { prismaHealth } from '../src/persistence/prisma';
import type { Logger } from '../src/lib/logger';

describe('teste de saúde do banco (KZ-006)', () => {
  it('quando o banco cai, registra o motivo (uma vez por minuto) além de responder "down"', async () => {
    const warnings: unknown[] = [];
    const log = { warn: (obj: unknown) => warnings.push(obj) } as unknown as Logger;
    const db = { $queryRaw: () => Promise.reject(new Error('conexão recusada')) } as unknown as PrismaClient;
    let t = 0;
    const health = prismaHealth(db, log, () => t);
    expect(await health.status()).toBe('down');
    expect(await health.status()).toBe('down');
    expect(warnings).toHaveLength(1);
    t += 61_000;
    await health.status();
    expect(warnings).toHaveLength(2);
  });
});
