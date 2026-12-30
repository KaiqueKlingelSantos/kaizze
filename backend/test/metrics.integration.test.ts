import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, ProfileStats, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';
import type { ProfileRepository } from '../src/persistence/repositories';
import type { MetricRow, MetricsStore } from '../src/services/Metrics';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
const RETURNING = 'token-de-quem-voltou-0123456789';
/** 31 partidas: libera a moldura de ouro, não a coroa (25 vitórias). */
const returningStats: ProfileStats = {
  nickname: 'Volta',
  avatar: 'robo',
  gamesPlayed: 31,
  gamesAsSpy: 6,
  winsInvestigator: 3,
  winsSpy: 1,
  winRate: 12.9,
  createdAt: new Date(0).toISOString(),
  correctVotes: 0,
  lastChanceGuesses: 0,
  winStreak: 0,
  bestWinStreak: 0,
  missionXp: 0,
};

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
  stats: async (t) => (t === RETURNING ? returningStats : null),
  rotate: async () => null,
  history: async () => [],
  remove: async () => false,
  markSeen: async (t) => (t === RETURNING ? ['profile_active', 'returned_d1'] : []),
  missions: async () => null,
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
    expect(total('profile_active')).toBe(1);
    expect(JSON.stringify(rows)).not.toMatch(/Beto|Caio|Anfitri|perfil-1|RETURNING|token/);
  });

  it('conta os enfeites que o servidor aceitou, não os que o navegador pediu', async () => {
    const before = rows.length;
    await send<JoinedPayload>(await client(), 'room:create', {
      nickname: 'Dora',
      avatar: 'robo',
      profileToken: RETURNING,
      cosmetics: { frame: 'ouro', sticker: 'coroa', title: 'nenhum' },
    });
    await server.metrics.flush();
    const fresh = rows.slice(before);
    const count = (event: string) => fresh.filter((r) => r.event === event).reduce((s, r) => s + r.count, 0);
    expect(count('cosmetic:frame:ouro')).toBe(1);
    expect(count('cosmetic:sticker:coroa')).toBe(0);
    expect(fresh.some((r) => r.event.startsWith('cosmetic:title'))).toBe(false);
  });

  it('conta erros do navegador sem guardar a mensagem', async () => {
    const res = await fetch(`${url}/api/client-errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Falhou em segredo-123', url: '/sala/ABC234' }),
    });
    expect(res.status).toBe(204);
    await server.metrics.flush();
    expect(total('client_error')).toBe(1);
    expect(JSON.stringify(rows)).not.toMatch(/segredo-123|ABC234/);
  });
});
