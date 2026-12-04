import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const SITE = 'http://localhost:5173';
let server: KaizzeServer;
let url: string;
const opened: Client[] = [];

beforeAll(async () => {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: SITE, MAX_CONNECTIONS_PER_IP: '50' });
  server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }) });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
  opened.forEach((s) => s.disconnect());
  await server.close();
});

/** Conecta e diz se deu certo (true) ou foi recusado (mensagem do erro). */
function tryConnect(opts: Parameters<typeof connect>[1]): Promise<{ socket: Client; ok: true } | { ok: false; error: string }> {
  const socket: Client = connect(url, { forceNew: true, reconnection: false, ...opts });
  opened.push(socket);
  return new Promise((resolve) => {
    socket.once('connect', () => resolve({ socket, ok: true }));
    socket.once('connect_error', (e) => resolve({ ok: false, error: e.message }));
  });
}

function emit<T = undefined>(s: Client, event: keyof ClientToServerEvents, payload: unknown): Promise<Ack<T>> {
  return new Promise((resolve) => (s.emit as (...a: unknown[]) => void)(event, payload, resolve));
}

describe('conexão de reserva sem WebSocket (KZ-009)', () => {
  it('o servidor atende o início da conexão por polling (não responde 404)', async () => {
    const res = await fetch(`${url}/socket.io/?EIO=4&transport=polling`, { headers: { Origin: SITE } });
    expect(res.status).toBe(200);
    expect(await res.text()).toMatch(/^0\{/);
  });

  it('dá para criar uma sala só com polling (redes que bloqueiam WebSocket)', async () => {
    const c = await tryConnect({ transports: ['polling'], extraHeaders: { Origin: SITE } });
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const created = await emit<JoinedPayload>(c.socket, 'room:create', { nickname: 'Escola', avatar: 'robo' });
    expect(created.ok).toBe(true);
  });
});

describe('origem da conexão em tempo real (KZ-004)', () => {
  it('recusa WebSocket aberto por outro site', async () => {
    const c = await tryConnect({ transports: ['websocket'], extraHeaders: { Origin: 'https://site-malicioso.example' } });
    expect(c.ok).toBe(false);
  });

  it('recusa polling aberto por outro site', async () => {
    const c = await tryConnect({ transports: ['polling'], extraHeaders: { Origin: 'https://site-malicioso.example' } });
    expect(c.ok).toBe(false);
  });

  it('aceita o site do jogo e clientes sem navegador (sem cabeçalho Origin)', async () => {
    expect((await tryConnect({ transports: ['websocket'], extraHeaders: { Origin: SITE } })).ok).toBe(true);
    expect((await tryConnect({ transports: ['websocket'] })).ok).toBe(true);
  });
});

describe('sala encerrada pelo limite de idade (KZ-005)', () => {
  it('quem ainda está na sala recebe um aviso em vez de erros sem explicação', async () => {
    const { FakeClock } = await import('./helpers');
    const clock = new FakeClock(Date.now());
    const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: SITE, MAX_CONNECTIONS_PER_IP: '50' });
    const aged = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }), clock });
    await new Promise<void>((resolve) => aged.httpServer.listen(0, '127.0.0.1', resolve));
    const agedUrl = `http://127.0.0.1:${(aged.httpServer.address() as AddressInfo).port}`;
    const s: Client = connect(agedUrl, { transports: ['websocket'], forceNew: true, reconnection: false });
    opened.push(s);
    await new Promise<void>((r) => s.once('connect', () => r()));
    const kicked = new Promise<string>((r) => {
      s.once('room:kicked', ({ reason }) => r(reason));
      setTimeout(() => r('nenhum aviso'), 1500);
    });
    const created = await emit<JoinedPayload>(s, 'room:create', { nickname: 'Maratona', avatar: 'robo' });
    expect(created.ok).toBe(true);
    clock.advance(12 * 60 * 60_000 + 1);
    (aged.manager as unknown as { sweep(): void }).sweep();
    expect(await kicked).toMatch(/encerrada/i);
    await aged.close();
  });
});
