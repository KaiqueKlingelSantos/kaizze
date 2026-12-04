import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import type { ZodType } from 'zod';
import { z } from 'zod';
import {
  chatSchema,
  createRoomSchema,
  guessSchema,
  joinRoomSchema,
  askSchema,
  answerSchema,
  reactionSchema,
  resumeSchema,
  settingsPatchSchema,
  targetSchema,
  type Ack,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@kaizze/shared';
import type { Origin } from '../config/env';
import type { LocationCatalog } from '../domain/locations/LocationCatalog';
import { toPrivateRole, toPublicState } from '../domain/game/serializer';
import { clientIp } from '../lib/clientIp';
import { GameError } from '../lib/errors';
import type { Logger } from '../lib/logger';
import { RateLimiter } from '../lib/rateLimiter';
import type { Clock } from '../lib/runtime';
import type { Broadcaster, JoinResult, RoomManager } from '../services/RoomManager';

interface SocketData {
  roomCode: string | null;
  playerId: string | null;
  ip: string;
}

type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
type ClientSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

const channel = (code: string) => `room:${code}`;
const empty = z.object({}).strict();

export interface SocketServerOptions {
  origins: Origin[];
  maxConnectionsPerIp: number;
  /** Quantos proxies de confiança há na frente do servidor (0 = nenhum). */
  trustProxy: number;
  logger: Logger;
  clock: Clock;
}

export function originAllowed(origin: string, allowed: Origin[]): boolean {
  const o = origin.replace(/\/$/, '');
  return allowed.some((a) => (typeof a === 'string' ? a === o : a.test(o)));
}

/** Ponte entre RoomManager e Socket.IO: a única parte que conhece sockets. */
export function createBroadcaster(getIo: () => IO, catalog: LocationCatalog, clock: Clock): Broadcaster {
  return {
    roomState(room) {
      getIo().to(channel(room.code)).emit('room:state', toPublicState(room, clock.now()));
    },
    privateRole(room, player) {
      if (!player.socketId) return;
      // Enviado SOMENTE para o socket do próprio jogador.
      const role = room.match ? toPrivateRole(room.match, player.id, catalog) : null;
      getIo().to(player.socketId).emit('game:role', role);
      const myVote = room.match?.voting?.votes.get(player.id) ?? null;
      getIo().to(player.socketId).emit('game:myVote', { targetId: myVote });
    },
    chat(room, msg) {
      getIo().to(channel(room.code)).emit('chat:message', msg);
    },
    reaction(room, event) {
      getIo().to(channel(room.code)).emit('room:reaction', event);
    },
    detach(socketId, roomCode, reason) {
      const socket = getIo().sockets.sockets.get(socketId);
      if (!socket) return;
      void socket.leave(channel(roomCode));
      socket.data.roomCode = null;
      socket.data.playerId = null;
      socket.emit('room:kicked', { reason });
    },
  };
}

export function attachSocketServer(
  httpServer: HttpServer,
  manager: RoomManager,
  opts: SocketServerOptions,
): { io: IO; broadcastPresence: () => void } {
  const io: IO = new Server(httpServer, {
    cors: { origin: opts.origins, credentials: true },
    maxHttpBufferSize: 16 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
    connectionStateRecovery: { maxDisconnectionDuration: 0 },
    // O CORS acima só vale para o polling: o WebSocket aceitaria qualquer site.
    // Navegadores sempre mandam Origin; outro site não pode usar os visitantes
    // dele para jogar ou abusar do servidor (KZ-004). Sem Origin = não é um
    // navegador (apps, testes) e não serve para esse abuso.
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      callback(null, !origin || originAllowed(origin, opts.origins));
    },
  });

  const limiter = new RateLimiter({
    action: { capacity: 12, refillPerSecond: 4 },
    join: { capacity: 6, refillPerSecond: 0.2 },
    chat: { capacity: 5, refillPerSecond: 0.5 },
    react: { capacity: 6, refillPerSecond: 1 },
    // Por IP: reconectar não zera o limite. Cresce com o número de conexões
    // que um IP pode ter, para caber um grupo inteiro na mesma rede (casa,
    // escola). Com o padrão de 20 conexões: 20 entradas de uma vez e 1 por
    // segundo depois; chat 30 e 4/s; reações 30 e 8/s.
    joinIp: { capacity: opts.maxConnectionsPerIp, refillPerSecond: opts.maxConnectionsPerIp / 20 },
    chatIp: { capacity: opts.maxConnectionsPerIp * 1.5, refillPerSecond: opts.maxConnectionsPerIp / 5 },
    reactIp: { capacity: opts.maxConnectionsPerIp * 1.5, refillPerSecond: opts.maxConnectionsPerIp / 2.5 },
  });
  const ipRule = { join: 'joinIp', chat: 'chatIp', react: 'reactIp' } as const;
  setInterval(() => limiter.sweep(), 60_000).unref();
  const connectionsPerIp = new Map<string, number>();

  let presenceQueued = false;
  const broadcastPresence = () => {
    if (presenceQueued) return;
    presenceQueued = true;
    setTimeout(() => {
      presenceQueued = false;
      io.emit('presence:count', { online: io.engine.clientsCount, rooms: manager.stats.rooms });
    }, 500).unref();
  };
  setInterval(broadcastPresence, 15_000).unref();

  io.use((socket, next) => {
    const ip = clientIp(socket.handshake.headers['x-forwarded-for'], socket.handshake.address, opts.trustProxy);
    const count = connectionsPerIp.get(ip) ?? 0;
    if (count >= opts.maxConnectionsPerIp) return next(new Error('too_many_connections'));
    connectionsPerIp.set(ip, count + 1);
    socket.data = { roomCode: null, playerId: null, ip };
    next();
  });

  io.on('connection', (socket: ClientSocket) => {
    broadcastPresence();

    /**
     * Registra um evento com: ack obrigatório, rate limit, validação
     * de payload com Zod e tradução de erros de domínio.
     */
    function on<P, R>(
      event: keyof ClientToServerEvents,
      schema: ZodType<P, unknown>,
      bucket: 'action' | 'join' | 'chat' | 'react',
      handler: (payload: P) => R | Promise<R>,
    ) {
      socket.on(event as never, (async (raw: unknown, ack: unknown) => {
        if (typeof ack !== 'function') return;
        const reply = ack as (res: Ack<unknown> | Ack) => void;
        const perIp = bucket === 'action' ? null : ipRule[bucket];
        if (!limiter.take(socket.id, bucket) || (perIp && !limiter.take(`ip|${socket.data.ip}`, perIp))) {
          return reply({ ok: false, error: { code: 'rate_limited', message: 'Muitas ações em pouco tempo. Aguarde um instante.' } });
        }
        const parsed = schema.safeParse(raw ?? {});
        if (!parsed.success) {
          return reply({
            ok: false,
            error: { code: 'invalid_payload', message: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
          });
        }
        try {
          const data = await handler(parsed.data);
          reply(data === undefined ? { ok: true } : ({ ok: true, data } as Ack<unknown>));
        } catch (err) {
          if (err instanceof GameError) {
            reply({ ok: false, error: { code: err.code, message: err.message } });
          } else {
            opts.logger.error({ err, event }, 'erro inesperado em evento');
            reply({ ok: false, error: { code: 'internal', message: 'Erro interno. Tente novamente.' } });
          }
        }
      }) as never);
    }

    const member = () => {
      const { roomCode, playerId } = socket.data;
      if (!roomCode || !playerId) throw new GameError('not_in_room');
      return { code: roomCode, playerId };
    };

    const enter = (result: JoinResult) => {
      // A conexão caiu enquanto o pedido esperava o banco (KZ-002): em vez de
      // deixar um jogador "online" sem ninguém por trás, conta como queda
      // normal, com o prazo de reconexão de sempre.
      if (!socket.connected) {
        manager.disconnect(result.room.code, result.player.id, socket.id);
        throw new GameError('not_in_room');
      }
      void socket.join(channel(result.room.code));
      socket.data.roomCode = result.room.code;
      socket.data.playerId = result.player.id;
      const state = toPublicState(result.room, opts.clock.now());
      // O broadcast da entrada ocorreu antes do join no canal: envia o estado direto.
      socket.emit('room:state', state);
      socket.emit('chat:history', result.room.chat);
      return { session: result.session, state };
    };

    const leaveCurrent = () => {
      const { roomCode, playerId } = socket.data;
      if (roomCode && playerId) {
        void socket.leave(channel(roomCode));
        manager.leave(roomCode, playerId);
      }
      socket.data.roomCode = null;
      socket.data.playerId = null;
    };

    // Um pedido de entrada por vez em cada conexão (KZ-001): dois "criar sala"
    // ao mesmo tempo deixariam uma sala órfã com um anfitrião "online".
    let entering = false;
    const oneAtATime = async <R>(work: () => Promise<R>): Promise<R> => {
      if (entering) throw new GameError('rate_limited', 'Seu pedido anterior ainda está em andamento.');
      entering = true;
      try {
        return await work();
      } finally {
        entering = false;
      }
    };

    on('room:create', createRoomSchema, 'join', (p) =>
      oneAtATime(async () => {
        leaveCurrent();
        return enter(await manager.createRoom(p, socket.id));
      }),
    );
    on('room:join', joinRoomSchema, 'join', (p) =>
      oneAtATime(async () => {
        leaveCurrent();
        return enter(await manager.joinRoom(p, socket.id));
      }),
    );
    on('room:resume', resumeSchema, 'join', (p) =>
      oneAtATime(async () => {
        if (socket.data.playerId && socket.data.playerId !== p.playerId) leaveCurrent();
        return enter(await manager.resume(p, socket.id));
      }),
    );
    on('room:leave', empty, 'action', () => leaveCurrent());
    on('room:kick', targetSchema, 'action', (p) => {
      const m = member();
      manager.kick(m.code, m.playerId, p.targetId);
    });
    on('room:settings', settingsPatchSchema, 'action', (p) => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.updateSettings(room, m.playerId, p));
    });
    on('room:toLobby', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.toLobby(room, m.playerId));
    });
    on('room:resetScores', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.resetScores(room, m.playerId));
    });
    on('game:react', reactionSchema, 'react', (p) => {
      const m = member();
      manager.react(m.code, m.playerId, p.emoji);
    });
    on('game:start', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.startMatch(room, m.playerId));
    });
    on('game:ready', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.markReady(room, m.playerId));
    });
    on('game:ask', askSchema, 'action', (p) => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.ask(room, m.playerId, p.targetId, p.text));
    });
    on('game:answered', answerSchema, 'action', (p) => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.answered(room, m.playerId, p.text));
    });
    on('game:pass', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.pass(room, m.playerId));
    });
    on('game:callVote', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.callVote(room, m.playerId));
    });
    on('game:vote', targetSchema, 'action', (p) => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.vote(room, m.playerId, p.targetId));
      socket.emit('game:myVote', { targetId: p.targetId });
    });
    on('game:guess', guessSchema, 'action', (p) => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.guess(room, m.playerId, p.locationId));
    });
    on('game:end', empty, 'action', () => {
      const m = member();
      manager.act(m.code, m.playerId, (e, room) => e.cancelMatch(room, m.playerId));
    });
    on('chat:send', chatSchema, 'chat', (p) => {
      const m = member();
      manager.chat(m.code, m.playerId, p.text);
    });

    socket.on('disconnect', () => {
      const { roomCode, playerId, ip } = socket.data;
      if (roomCode && playerId) manager.disconnect(roomCode, playerId, socket.id);
      limiter.forget(socket.id);
      const count = (connectionsPerIp.get(ip) ?? 1) - 1;
      if (count <= 0) connectionsPerIp.delete(ip);
      else connectionsPerIp.set(ip, count);
      broadcastPresence();
    });
  });

  return { io, broadcastPresence };
}
