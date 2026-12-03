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
    expect(res.body).toMatchObject({ status: 'ok', database: 'disabled', rooms: 0, forwardedHops: 0, trustProxy: 0 });
  });

  it('health conta as entradas do X-Forwarded-For sem expor os IPs', async () => {
    const res = await request(server.httpServer).get('/health').set('X-Forwarded-For', '203.0.113.7, 10.0.0.2');
    expect(res.body.forwardedHops).toBe(2);
    expect(JSON.stringify(res.body)).not.toContain('203.0.113.7');
  });

  it('lista categorias com contagem de locais', async () => {
    const res = await request(server.httpServer).get('/api/locations/categories');
    expect(res.body).toHaveLength(16);
    expect(res.body.reduce((s: number, c: { count: number }) => s + c.count, 0)).toBeGreaterThanOrEqual(100);
  });

  it('perfis respondem 503 explícito sem banco configurado', async () => {
    const res = await request(server.httpServer).post('/api/profiles').send({ nickname: 'Ana', avatar: 'et-verde' });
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

  it('lista salas públicas (vazia sem salas)', async () => {
    const res = await request(server.httpServer).get('/api/rooms/public');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('recebe erros do navegador e recusa formato inválido', async () => {
    const ok = await request(server.httpServer).post('/api/client-errors').send({ message: 'TypeError: x is undefined', url: '/sala/ABC' });
    expect(ok.status).toBe(204);
    const bad = await request(server.httpServer).post('/api/client-errors').send({ message: 'x', extra: 1 });
    expect(bad.status).toBe(400);
  });

  it('estatísticas de equilíbrio pedem banco', async () => {
    const res = await request(server.httpServer).get('/api/stats/balance');
    expect(res.status).toBe(503);
  });

  it('rota inexistente retorna 404 JSON', async () => {
    const res = await request(server.httpServer).get('/nada');
    expect(res.status).toBe(404);
  });
});

describe('origens permitidas', () => {
  it('aceita Codespaces/Gitpod apenas em desenvolvimento', async () => {
    const { corsOrigins } = await import('../src/config/env');
    const match = (env: 'development' | 'production', origin: string) =>
      corsOrigins(loadEnv({ NODE_ENV: env })).some((o) => (typeof o === 'string' ? o === origin : o.test(origin)));
    const cs = 'https://orange-goldfish-v6ppqww75qx6cw574-5173.app.github.dev';
    expect(match('development', cs)).toBe(true);
    expect(match('production', cs)).toBe(false);
    expect(match('development', 'https://evil-4000.app.github.dev')).toBe(false);
    expect(match('development', 'https://x-5173.app.github.dev.evil.com')).toBe(false);
  });
});
