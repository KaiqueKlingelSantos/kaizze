import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';

/** Atrás de um proxy (TRUST_PROXY=1), como no Render. */
let server: KaizzeServer;
let url: string;
const sockets: Socket[] = [];

beforeAll(async () => {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: 'http://localhost:5173', MAX_CONNECTIONS_PER_IP: '2', TRUST_PROXY: '1' });
  server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }) });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
  await server.close();
});

/** Conecta com o X-Forwarded-For que um proxy entregaria. */
function attempt(forwarded: string): Promise<'ok' | string> {
  const s = connect(url, { transports: ['websocket'], forceNew: true, reconnection: false, extraHeaders: { 'x-forwarded-for': forwarded } });
  sockets.push(s);
  return new Promise((resolve) => {
    s.once('connect', () => resolve('ok'));
    s.once('connect_error', (e) => resolve(e.message));
  });
}

describe('limite de conexões por IP atrás de proxy', () => {
  it('inventar IPs no começo do X-Forwarded-For não burla o limite', async () => {
    // O proxy acrescenta o IP real (203.0.113.9) ao que o cliente mandou.
    expect(await attempt('1.1.1.1, 203.0.113.9')).toBe('ok');
    expect(await attempt('2.2.2.2, 203.0.113.9')).toBe('ok');
    expect(await attempt('3.3.3.3, 203.0.113.9')).toBe('too_many_connections');
  });

  it('outro IP real tem o próprio limite', async () => {
    expect(await attempt('198.51.100.4')).toBe('ok');
  });
});
