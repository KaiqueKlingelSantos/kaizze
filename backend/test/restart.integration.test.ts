import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, PrivateRole, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';
import type { RoomStore } from '../src/persistence/repositories';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Banco de fotos em memória, compartilhado entre o servidor "antigo" e o "novo". */
function memoryStore(): RoomStore & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>();
  return {
    rows,
    enabled: true,
    save: async (code, data) => void rows.set(code, JSON.parse(JSON.stringify(data))),
    load: async (code) => rows.get(code) ?? null,
    remove: async (code) => void rows.delete(code),
    purge: async () => undefined,
  };
}

const sockets: Client[] = [];
afterEach(() => {
  while (sockets.length) sockets.pop()!.disconnect();
});

async function boot(store: RoomStore) {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: 'http://localhost:5173', MAX_CONNECTIONS_PER_IP: '50' });
  const server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }), roomStore: store });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}` };
}

async function client(url: string): Promise<Client & { role?: PrivateRole | null }> {
  const s = connect(url, { transports: ['websocket'], forceNew: true, reconnection: false }) as Client & { role?: PrivateRole | null };
  s.on('game:role', (r) => (s.role = r));
  sockets.push(s);
  await new Promise<void>((resolve) => s.once('connect', () => resolve()));
  return s;
}

function send<T>(s: Client, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve, reject) =>
    (s.emit as (e: string, p: unknown, ack: (r: Ack<T>) => void) => void)(event, payload, (r) =>
      r.ok ? resolve((r as { data: T }).data) : reject(new Error(r.error.message)),
    ),
  );
}

const until = async (cond: () => boolean) => {
  for (let i = 0; i < 100 && !cond(); i++) await new Promise((r) => setTimeout(r, 20));
};

describe('reinício do servidor no meio da partida', () => {
  let servers: KaizzeServer[] = [];
  afterEach(async () => {
    for (const s of servers) await s.close().catch(() => undefined);
    servers = [];
  });

  it('o servidor novo retoma a sala, a partida e os papéis de onde pararam', async () => {
    const store = memoryStore();
    const a = await boot(store);
    servers.push(a.server);
    const host = await client(a.url);
    const created = await send<JoinedPayload>(host, 'room:create', { nickname: 'Ana', avatar: 'robo' });
    const code = created.session.code;
    const sessions = [created.session];
    const guests = [];
    for (const n of ['Bruno', 'Carla']) {
      const g = await client(a.url);
      sessions.push((await send<JoinedPayload>(g, 'room:join', { code, nickname: n, avatar: 'raposa' })).session);
      guests.push(g);
    }
    await send(host, 'game:start', {});
    for (const s of [host, ...guests]) await send(s, 'game:ready', {});
    await until(() => !!host.role);
    const roleBefore = host.role;

    // Deploy: o servidor antigo grava tudo e sai do ar.
    await a.server.close();
    servers = [];
    expect(store.rows.has(code)).toBe(true);

    const b = await boot(store);
    servers.push(b.server);
    const back = await client(b.url);
    const resumed = await send<JoinedPayload>(back, 'room:resume', sessions[0]);
    expect(resumed.state.phase).toBe('investigation');
    expect(resumed.state.players.map((p) => p.nickname).sort()).toEqual(['Ana', 'Bruno', 'Carla']);
    await until(() => !!back.role);
    expect(back.role).toEqual(roleBefore);
    // Os outros ainda não voltaram, mas continuam na sala (prazo de reconexão).
    expect(resumed.state.players.filter((p) => !p.connected)).toHaveLength(2);
  });

  it('reinício no meio da votação: quem volta primeiro não decide a partida sozinho (KZ-003)', async () => {
    const store = memoryStore();
    const a = await boot(store);
    servers.push(a.server);
    const socks = [await client(a.url), await client(a.url), await client(a.url), await client(a.url)];
    const created = await send<JoinedPayload>(socks[0]!, 'room:create', { nickname: 'Ana', avatar: 'robo' });
    const code = created.session.code;
    const sessions = [created.session];
    for (const [i, n] of ['Bruno', 'Carla', 'Davi'].entries()) {
      sessions.push((await send<JoinedPayload>(socks[i + 1]!, 'room:join', { code, nickname: n, avatar: 'raposa' })).session);
    }
    await send(socks[0]!, 'room:settings', { spyLastChance: false, voteSeconds: 60 });
    await send(socks[0]!, 'game:start', {});
    for (const s of socks) await send(s, 'game:ready', {});
    await until(() => socks.every((s) => !!s.role));
    const voterIdx = socks.findIndex((s) => s.role?.role === 'investigator');
    const victimIdx = socks.findIndex((s, i) => i !== voterIdx && s.role?.role === 'investigator');
    await send(socks[voterIdx]!, 'game:callVote', {});
    await send(socks[voterIdx]!, 'game:vote', { targetId: sessions[victimIdx]!.playerId });

    await a.server.close();
    servers = [];
    const b = await boot(store);
    servers.push(b.server);
    const back = await client(b.url);
    const resumed = await send<JoinedPayload>(back, 'room:resume', sessions[voterIdx]);
    await new Promise((r) => setTimeout(r, 150));
    expect(resumed.state.phase).toBe('voting');
    expect(b.server.manager.getRoom(code)!.phase).toBe('voting');
  });

  it('sem foto no banco, a sala não existe', async () => {
    const b = await boot(memoryStore());
    servers.push(b.server);
    const s = await client(b.url);
    await expect(send(s, 'room:resume', { code: 'ABCDEF', playerId: crypto.randomUUID(), token: 'x'.repeat(43) })).rejects.toThrow();
  });
});
