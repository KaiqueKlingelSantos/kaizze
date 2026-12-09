import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';
import type { ProfileRepository } from '../src/persistence/repositories';
import type { MetricRow, MetricsStore } from '../src/services/Metrics';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
const RETURNING = 'token-de-quem-voltou-0123456789';

const rows: MetricRow[] = [];
const store: MetricsStore = {
  enabled: true,
  add: async (batch) => {
    rows.push(...batch);
  },
  daily: async () => rows,
};

/** Perfis em memória: quem tem o token "voltou no dia seguinte". */
const profiles: ProfileRepository = {
  enabled: true,
  create: async () => {
    throw new Error('não usado');
  },
  findByToken: async (t) => (t === RETURNING ? { id: 'perfil-1', nickname: 'Volta', avatar: 'robo' } : null),
  update: async () => null,
  stats: async () => null,
  rotate: async () => null,
  history: async () => [],
  remove: async () => false,
  markSeen: async (t) => (t === RETURNING ? 'returned_d1' : null),
};

let server: KaizzeServer;
let url: string;
const sockets: Client[] = [];

beforeAll(async () => {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: 'http://localhost:5173', MAX_CONNECTIONS_PER_IP: '50' });
  server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }), profiles, metricsStore: store });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
  await server.close();
});

async function client(): Promise<Client> {
  const s: Client = connect(url, { transports: ['websocket'], forceNew: true });
  sockets.push(s);
  await new Promise<void>((resolve) => s.once('connect', () => resolve()));
  return s;
}

function send<T>(s: Client, event: keyof ClientToServerEvents, payload: unknown = {}): Promise<T> {
  return new Promise((resolve, reject) =>
    (s.emit as (e: string, p: unknown, ack: (r: Ack<T>) => void) => void)(event, payload, (r) =>
      r.ok ? resolve((r as { data: T }).data) : reject(new Error(r.error.message)),
    ),
  );
}

const total = (event: string) => rows.filter((r) => r.event === event).reduce((s, r) => s + r.count, 0);

describe('métricas da sala', () => {
  it('conta sala criada, entradas, partida iniciada, abandonada e a volta do perfil, sem dado pessoal', async () => {
    const host = await client();
    const created = await send<JoinedPayload>(host, 'room:create', { nickname: 'Anfitriã', avatar: 'robo', profileToken: RETURNING });
    for (const nick of ['Beto', 'Caio']) {
      await send<JoinedPayload>(await client(), 'room:join', { code: created.session.code, nickname: nick, avatar: 'raposa' });
    }
    await send(host, 'game:start');
    await send(host, 'game:end');

    await server.metrics.flush();
    expect(total('room_created')).toBe(1);
    expect(total('room_joined')).toBe(2);
    expect(total('match_started')).toBe(1);
    expect(total('match_abandoned')).toBe(1);
    expect(total('match_completed')).toBe(0);
    expect(total('returned_d1')).toBe(1);
    expect(JSON.stringify(rows)).not.toMatch(/Beto|Caio|Anfitri|perfil-1|RETURNING|token/);
  });
});
