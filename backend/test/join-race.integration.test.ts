import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';
import type { ProfileRepository } from '../src/persistence/repositories';

/**
 * Entradas simultâneas na mesma sala. A consulta do perfil ao banco leva
 * algum tempo; enquanto ela não volta, outra entrada pode chegar. Os
 * perfis abaixo demoram de propósito para abrir essa janela.
 */
type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const slow = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 60));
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

let server: KaizzeServer;
let url: string;
const sockets: Client[] = [];

beforeAll(async () => {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: 'http://localhost:5173', MAX_CONNECTIONS_PER_IP: '50' });
  server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }), profiles });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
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

/** Sala de 3 vagas com o anfitrião e um convidado: sobra uma vaga. */
async function roomWithOneSeat() {
  const host = await client();
  const created = await emit<JoinedPayload>(host, 'room:create', { nickname: 'Anfitriã', avatar: 'cavaleira', profileToken: 'x'.repeat(24) });
  if (!created.ok) throw new Error(created.error.message);
  const code = created.data.session.code;
  expect((await emit(host, 'room:settings', { maxPlayers: 3 })).ok).toBe(true);
  const guest = await client();
  expect((await emit(guest, 'room:join', { code, nickname: 'Convidado', avatar: 'raposa' })).ok).toBe(true);
  return { code, room: () => server.manager.getRoom(code)! };
}

describe('entradas simultâneas', () => {
  it('duas pessoas disputando a última vaga: só uma entra', async () => {
    const { code, room } = await roomWithOneSeat();
    const [a, b] = await Promise.all([client(), client()]);
    const token = 'y'.repeat(24);
    const results = await Promise.all([
      emit(a, 'room:join', { code, nickname: 'Primeira', avatar: 'robo', profileToken: token }),
      emit(b, 'room:join', { code, nickname: 'Segunda', avatar: 'robo', profileToken: token }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const refused = results.find((r) => !r.ok);
    expect(refused && !refused.ok && refused.error.code).toBe('room_full');
    expect(room().players.size).toBe(3);
  });

  it('dois jogadores com o mesmo apelido ao mesmo tempo: só um entra', async () => {
    const { code, room } = await roomWithOneSeat();
    room().settings.maxPlayers = 8;
    const [a, b] = await Promise.all([client(), client()]);
    const token = 'z'.repeat(24);
    const results = await Promise.all([
      emit(a, 'room:join', { code, nickname: 'Gêmeo', avatar: 'robo', profileToken: token }),
      emit(b, 'room:join', { code, nickname: 'gêmeo', avatar: 'robo', profileToken: token }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const refused = results.find((r) => !r.ok);
    expect(refused && !refused.ok && refused.error.code).toBe('nickname_taken');
    const nicks = [...room().players.values()].map((p) => p.nickname.toLowerCase());
    expect(new Set(nicks).size).toBe(nicks.length);
  });
});
