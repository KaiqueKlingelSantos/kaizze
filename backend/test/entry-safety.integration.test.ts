import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';
import type { ProfileRepository } from '../src/persistence/repositories';

/**
 * Entrar numa sala espera a consulta do perfil ao banco. Nesse intervalo a
 * conexão pode cair ou o mesmo aparelho pode mandar outro pedido. Os perfis
 * abaixo demoram de propósito para abrir essa janela (KZ-001 e KZ-002).
 */
type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const slow = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 80));
const profiles: ProfileRepository = {
  enabled: true,
  create: async () => {
    throw new Error('não usado');
  },
  findByToken: () => slow(null),
  update: async () => null,
  stats: () => slow(null),
  rotate: async () => null,
  history: async () => [],
  remove: async () => false,
  markSeen: async () => [],
  missions: async () => null,
};
const TOKEN = 'x'.repeat(24);

let server: KaizzeServer;
let url: string;
const sockets: Client[] = [];

beforeAll(async () => {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: 'http://localhost:5173', MAX_CONNECTIONS_PER_IP: '50' });
  server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }), profiles });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterEach(() => {
  while (sockets.length) sockets.pop()!.disconnect();
});

afterAll(async () => {
  await server.close();
});

async function client(): Promise<Client> {
  const s: Client = connect(url, { transports: ['websocket'], forceNew: true, reconnection: false });
  sockets.push(s);
  await new Promise<void>((resolve) => s.once('connect', () => resolve()));
  return s;
}

function emit<T = undefined>(s: Client, event: keyof ClientToServerEvents, payload: unknown): Promise<Ack<T>> {
  return new Promise((resolve) => (s.emit as (...a: unknown[]) => void)(event, payload, resolve));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Jogadores com esse apelido em todas as salas do servidor. */
function named(nickname: string) {
  const rooms = (server.manager as unknown as { rooms: Map<string, { players: Map<string, { nickname: string; connected: boolean }> }> }).rooms;
  return [...rooms.values()].flatMap((r) => [...r.players.values()].filter((p) => p.nickname === nickname));
}

async function hostRoom() {
  const host = await client();
  const created = await emit<JoinedPayload>(host, 'room:create', { nickname: 'Anfitriã', avatar: 'cavaleira' });
  if (!created.ok) throw new Error(created.error.message);
  return created.data.session.code;
}

describe('queda durante a entrada (KZ-002)', () => {
  it('quem cai enquanto entra não fica "online": entra desconectado, com prazo para voltar', async () => {
    const code = await hostRoom();
    const ghost = await client();
    ghost.emit('room:join', { code, nickname: 'Fantasma', avatar: 'robo', profileToken: TOKEN }, () => undefined);
    await sleep(30); // o pedido já chegou; a consulta do perfil ainda não voltou
    ghost.disconnect();
    await sleep(250);
    const left = named('Fantasma');
    expect(left).toHaveLength(1); // entrou de fato (o teste não passa sem o pedido chegar)
    expect(left[0]!.connected).toBe(false);
  });

  it('quem cai enquanto cria a sala não deixa uma sala com anfitrião "online"', async () => {
    const s = await client();
    s.emit('room:create', { nickname: 'Sumiu', avatar: 'robo', profileToken: TOKEN }, () => undefined);
    await sleep(30);
    s.disconnect();
    await sleep(250);
    expect(named('Sumiu')).toHaveLength(1);
    expect(named('Sumiu')[0]!.connected).toBe(false);
  });
});

describe('pedidos de entrada simultâneos na mesma conexão (KZ-001)', () => {
  it('dois "criar sala" ao mesmo tempo criam uma sala só; o outro pedido é recusado', async () => {
    const before = server.manager.stats.rooms;
    const s = await client();
    const results = await Promise.all([
      emit<JoinedPayload>(s, 'room:create', { nickname: 'Duplo', avatar: 'robo', profileToken: TOKEN }),
      emit<JoinedPayload>(s, 'room:create', { nickname: 'Duplo', avatar: 'robo', profileToken: TOKEN }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(server.manager.stats.rooms - before).toBe(1);
  });

  it('criar e entrar ao mesmo tempo: o aparelho fica em uma sala só', async () => {
    const code = await hostRoom();
    const s = await client();
    await Promise.all([
      emit(s, 'room:join', { code, nickname: 'Indeciso', avatar: 'robo', profileToken: TOKEN }),
      emit(s, 'room:create', { nickname: 'Indeciso', avatar: 'robo', profileToken: TOKEN }),
    ]);
    expect(named('Indeciso')).toHaveLength(1);
  });

  it('o mesmo aparelho pode trocar de sala normalmente, um pedido depois do outro', async () => {
    const code = await hostRoom();
    const s = await client();
    expect((await emit(s, 'room:create', { nickname: 'Viajante', avatar: 'robo', profileToken: TOKEN })).ok).toBe(true);
    expect((await emit(s, 'room:join', { code, nickname: 'Viajante', avatar: 'robo', profileToken: TOKEN })).ok).toBe(true);
    const room = server.manager.getRoom(code)!;
    expect([...room.players.values()].some((p) => p.nickname === 'Viajante' && p.connected)).toBe(true);
  });
});
