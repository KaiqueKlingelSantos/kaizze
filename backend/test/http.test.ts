import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';
import { logger } from '../src/lib/logger';
import { createKaizzeServer, type KaizzeServer } from '../src/server';

let server: KaizzeServer;

beforeAll(async () => {
  server = await createKaizzeServer(loadEnv({ NODE_ENV: 'test' }), { logger: logger.child({}, { level: 'silent' }) });
});
afterAll(() => server.close());

describe('HTTP', () => {
  it('health check responde com status e presença', async () => {
    const res = await request(server.httpServer).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'disabled', rooms: 0 });
  });

  it('lista categorias com contagem de locais', async () => {
    const res = await request(server.httpServer).get('/api/locations/categories');
    expect(res.body).toHaveLength(12);
    expect(res.body.reduce((s: number, c: { count: number }) => s + c.count, 0)).toBeGreaterThanOrEqual(100);
  });

  it('perfis respondem 503 explícito sem banco configurado', async () => {
    const res = await request(server.httpServer).post('/api/profiles').send({ nickname: 'Ana', avatar: 'cipher' });
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('persistence_disabled');
  });

  it('aplica cabeçalhos de segurança e CORS restrito', async () => {
    const res = await request(server.httpServer).get('/api/stats').set('Origin', 'https://malicioso.example');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    const ok = await request(server.httpServer).get('/api/stats').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('rota inexistente retorna 404 JSON', async () => {
    const res = await request(server.httpServer).get('/nada');
    expect(res.status).toBe(404);
  });
});
