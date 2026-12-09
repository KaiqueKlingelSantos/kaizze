import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';
import { logger } from '../src/lib/logger';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { Metrics, type MetricRow, type MetricsStore } from '../src/services/Metrics';

const silent = logger.child({}, { level: 'silent' });

class MemoryStore implements MetricsStore {
  readonly enabled = true;
  rows: MetricRow[] = [];
  failNext = false;
  async add(rows: MetricRow[]) {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('banco fora');
    }
    for (const r of rows) {
      const hit = this.rows.find((x) => x.day === r.day && x.event === r.event && x.device === r.device);
      if (hit) hit.count += r.count;
      else this.rows.push({ ...r });
    }
  }
  async daily() {
    return this.rows;
  }
}

describe('contador de métricas', () => {
  const clock = { now: () => Date.parse('2026-12-09T15:00:00Z') };

  it('soma na memória e grava uma linha por evento, dia e aparelho', async () => {
    const store = new MemoryStore();
    const m = new Metrics(store, clock, silent);
    m.count('room_created');
    m.count('room_created');
    m.count('session_started', 'mobile');
    expect(store.rows).toEqual([]);
    await m.flush();
    expect(store.rows).toEqual(
      expect.arrayContaining([
        { day: '2026-12-09', event: 'room_created', device: 'all', count: 2 },
        { day: '2026-12-09', event: 'session_started', device: 'mobile', count: 1 },
      ]),
    );
  });

  it('se o banco falhar, guarda as contagens para a próxima gravação', async () => {
    const store = new MemoryStore();
    const m = new Metrics(store, clock, silent);
    m.count('match_started');
    store.failNext = true;
    await m.flush();
    m.count('match_started');
    await m.flush();
    expect(store.rows).toEqual([{ day: '2026-12-09', event: 'match_started', device: 'all', count: 2 }]);
  });
});

describe('rotas de métricas', () => {
  let server: KaizzeServer;
  let open: KaizzeServer;
  const TOKEN = 'token-de-teste-com-mais-de-24-caracteres';

  beforeAll(async () => {
    server = await createKaizzeServer(loadEnv({ NODE_ENV: 'test', METRICS_TOKEN: TOKEN }), { logger: silent });
    open = await createKaizzeServer(loadEnv({ NODE_ENV: 'test' }), { logger: silent });
  });
  afterAll(async () => {
    await server.close();
    await open.close();
  });

  it('o navegador só envia eventos da lista e um tipo de aparelho válido', async () => {
    const ok = await request(server.httpServer).post('/api/metrics').send({ event: 'invite_sent', device: 'mobile' });
    expect(ok.status).toBe(204);
    const serverOnly = await request(server.httpServer).post('/api/metrics').send({ event: 'match_completed', device: 'mobile' });
    expect(serverOnly.status).toBe(400);
    const extra = await request(server.httpServer).post('/api/metrics').send({ event: 'invite_sent', device: 'mobile', nickname: 'Ana' });
    expect(extra.status).toBe(400);
  });

  it('a leitura exige o token certo', async () => {
    expect((await request(server.httpServer).get('/api/metrics')).status).toBe(401);
    expect((await request(server.httpServer).get('/api/metrics').set('Authorization', 'Bearer errado-errado-errado-errado')).status).toBe(401);
    const res = await request(server.httpServer).get('/api/metrics').set('Authorization', `Bearer ${TOKEN}`);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('persistence_disabled');
  });

  it('sem METRICS_TOKEN configurado a leitura nem existe', async () => {
    const res = await request(open.httpServer).get('/api/metrics').set('Authorization', `Bearer ${TOKEN}`);
    expect(res.status).toBe(404);
  });
});
