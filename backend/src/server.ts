import { createServer as createHttpServer, type Server as HttpServer } from 'node:http';
import type { PrismaClient } from '@prisma/client';
import { corsOrigins, type Env } from './config/env';
import { GameEngine } from './domain/game/GameEngine';
import { LocationCatalog } from './domain/locations/LocationCatalog';
import { createApp } from './http/app';
import { logger as defaultLogger, type Logger } from './lib/logger';
import { cryptoRandom, systemClock, type Clock, type Random } from './lib/runtime';
import { DisabledMatchRecorder, DisabledProfileRepository, disabledBalance, disabledHealth, disabledRoomStore } from './persistence/disabled';
import {
  createPrismaClient,
  loadLocationsFromDb,
  PrismaMatchRecorder, PrismaRoomStore,
  PrismaProfileRepository,
  prismaBalance,
  prismaHealth,
} from './persistence/prisma';
import type { BalanceRepository, HealthProbe, MatchRecorder, ProfileRepository, RoomStore } from './persistence/repositories';
import { attachSocketServer, createBroadcaster } from './realtime/socketServer';
import { RoomManager } from './services/RoomManager';

export interface ServerOverrides {
  clock?: Clock;
  random?: Random;
  logger?: Logger;
  profiles?: ProfileRepository;
  recorder?: MatchRecorder;
  roomStore?: RoomStore;
  catalog?: LocationCatalog;
}

export interface KaizzeServer {
  httpServer: HttpServer;
  manager: RoomManager;
  close(): Promise<void>;
}

/** Raiz de composição: monta todas as dependências da aplicação. */
export async function createKaizzeServer(env: Env, overrides: ServerOverrides = {}): Promise<KaizzeServer> {
  const logger = overrides.logger ?? defaultLogger;
  const clock = overrides.clock ?? systemClock;
  const random = overrides.random ?? cryptoRandom;
  const origins = corsOrigins(env);

  let prisma: PrismaClient | null = null;
  let profiles: ProfileRepository = overrides.profiles ?? new DisabledProfileRepository();
  let recorder: MatchRecorder = overrides.recorder ?? new DisabledMatchRecorder();
  let roomStore: RoomStore = overrides.roomStore ?? disabledRoomStore;
  let health: HealthProbe = disabledHealth;
  let balance: BalanceRepository = disabledBalance;
  let catalog = overrides.catalog ?? LocationCatalog.bundled();

  if (env.DATABASE_URL && !overrides.profiles) {
    prisma = createPrismaClient(env.DATABASE_URL);
    profiles = new PrismaProfileRepository(prisma);
    recorder = new PrismaMatchRecorder(prisma);
    roomStore = overrides.roomStore ?? new PrismaRoomStore(prisma);
    health = prismaHealth(prisma, logger);
    balance = prismaBalance(prisma);
    try {
      const fromDb = await loadLocationsFromDb(prisma);
      if (fromDb && !overrides.catalog) {
        catalog = new LocationCatalog(fromDb.locations, fromDb.categories);
        logger.info({ locations: catalog.size }, 'locais carregados do banco');
      }
    } catch (err) {
      logger.warn({ err }, 'não foi possível ler locais do banco; usando catálogo embutido');
    }
  } else if (!env.DATABASE_URL) {
    logger.warn('DATABASE_URL não configurada: perfis e histórico desativados.');
  }

  const httpServer = createHttpServer();
  let ioRef: ReturnType<typeof attachSocketServer>['io'] | null = null;
  const broadcaster = createBroadcaster(() => ioRef!, catalog, clock);

  const manager = new RoomManager({
    engine: new GameEngine(catalog, random, clock),
    catalog,
    broadcaster,
    profiles,
    recorder,
    roomStore,
    clock,
    random,
    logger,
    maxRooms: env.MAX_ROOMS,
  });

  const { io } = attachSocketServer(httpServer, manager, {
    origins,
    maxConnectionsPerIp: env.MAX_CONNECTIONS_PER_IP,
    trustProxy: env.TRUST_PROXY,
    logger,
    clock,
  });
  ioRef = io;

  const app = createApp({
    origins,
    trustProxy: env.TRUST_PROXY,
    logger,
    catalog,
    profiles,
    health,
    presence: () => ({ online: io.engine.clientsCount, rooms: manager.stats.rooms }),
    publicRooms: () => manager.listPublic(),
    balance,
  });
  // O Socket.IO atende o próprio caminho; o Express não pode responder 404 nele,
  // senão a conexão de reserva (polling, para redes sem WebSocket) quebra (KZ-009).
  httpServer.on('request', (req, res) => {
    if (req.url?.startsWith('/socket.io/')) return;
    app(req, res);
  });
  manager.start();

  return {
    httpServer,
    manager,
    async close() {
      // Grava as salas antes de desconectar os jogadores: o próximo servidor continua de onde parou.
      await manager.shutdown();
      await new Promise<void>((resolve) => io.close(() => resolve()));
      if (httpServer.listening) await new Promise<void>((resolve) => httpServer.close(() => resolve()));
      await prisma?.$disconnect();
    },
  };
}
