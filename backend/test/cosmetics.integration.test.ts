import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, JoinedPayload, ProfileStats, ServerToClientEvents } from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';
import type { ProfileRepository } from '../src/persistence/repositories';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const VETERAN = 'token-do-veterano-0123456789';
const veteranStats: ProfileStats = {
  nickname: 'Vet',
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

/** Perfis em memória: só o token do veterano existe. */
const profiles: ProfileRepository = {
  enabled: true,
  create: async () => {
    throw new Error('não usado');
  },
  findByToken: async (t) => (t === VETERAN ? { id: 'perfil-vet', nickname: 'Vet', avatar: 'robo' } : null),
  update: async () => null,
  stats: async (t) => (t === VETERAN ? veteranStats : null),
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
  const s: Client = connect(url, { transports: ['websocket'], forceNew: true });
  sockets.push(s);
  await new Promise<void>((resolve) => s.once('connect', () => resolve()));
  return s;
}

function send<T>(s: Client, event: 'room:create' | 'room:join', payload: unknown): Promise<T> {
  return new Promise((resolve, reject) =>
    (s.emit as (e: string, p: unknown, ack: (r: Ack<T>) => void) => void)(event, payload, (r) =>
      r.ok ? resolve((r as { data: T }).data) : reject(new Error(r.error.message)),
    ),
  );
}

describe('personalização na sala', () => {
  it('o servidor mantém só os itens desbloqueados pelo perfil e mostra a todos', async () => {
    const vet = await client();
    const created = await send<JoinedPayload>(vet, 'room:create', {
      nickname: 'Veterano',
      avatar: 'robo',
      profileToken: VETERAN,
      cosmetics: { frame: 'ouro', sticker: 'coroa', title: 'detetive' },
    });
    // 31 partidas: ouro (30) sim; coroa pede 25 vitórias (tem 4): não; detetive pede 3 vitórias como investigador: sim.
    expect(created.state.players[0]!.cosmetics).toEqual({ frame: 'ouro', sticker: 'nenhum', title: 'detetive' });

    const guest = await client();
    const joined = await send<JoinedPayload>(guest, 'room:join', {
      code: created.session.code,
      nickname: 'Convidado',
      avatar: 'raposa',
      cosmetics: { frame: 'ouro', title: 'lenda' },
    });
    const byName = new Map(joined.state.players.map((p) => [p.nickname, p]));
    expect(byName.get('Convidado')!.cosmetics).toEqual({ frame: 'nenhuma', sticker: 'nenhum', title: 'nenhum' });
    expect(byName.get('Veterano')!.cosmetics.frame).toBe('ouro');
  });

  it('recusa itens desconhecidos no pedido', async () => {
    const s = await client();
    await expect(send(s, 'room:create', { nickname: 'Ana', avatar: 'robo', cosmetics: { frame: 'diamante' } })).rejects.toThrow();
  });
});
