/**
 * Conquistas com PostgreSQL real: votos certos, última chance e sequência de
 * vitórias gravados no perfil. Roda só com TEST_DATABASE_URL (o CI define).
 */
import type { JoinedPayload, PrivateRole, ProfileStats, PublicRoomState } from '@kaizze/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { io as connect, type Socket } from 'socket.io-client';
import { loadEnv } from '../src/config/env';
import { logger } from '../src/lib/logger';
import { createKaizzeServer, type KaizzeServer } from '../src/server';

const DB = process.env.TEST_DATABASE_URL;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe.skipIf(!DB)('conquistas no perfil (PostgreSQL)', () => {
  let server: KaizzeServer;
  let url: string;

  beforeAll(async () => {
    server = await createKaizzeServer(loadEnv({ NODE_ENV: 'test', DATABASE_URL: DB }), { logger: logger.child({}, { level: 'silent' }) });
    await new Promise<void>((r) => server.httpServer.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());

  it('grava voto certo, acerto na última chance e a sequência de vitórias (que volta a zero ao perder)', async () => {
    const tokens: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await request(server.httpServer).post('/api/profiles').send({ nickname: `Conq ${i}`, avatar: 'robo' });
      tokens.push(res.body.token);
    }
    const sockets: Socket[] = tokens.map(() => connect(url, { transports: ['websocket'], forceNew: true, reconnection: false }));
    const call = (i: number, ev: string, payload: unknown = {}) =>
      new Promise<{ ok: boolean; data: JoinedPayload }>((resolve) => sockets[i]!.emit(ev, payload, resolve));
    const roles: (PrivateRole | null)[] = [];
    sockets.forEach((s, i) => s.on('game:role', (r: PrivateRole | null) => (roles[i] = r)));
    let state: PublicRoomState | null = null;
    sockets[0]!.on('room:state', (st: PublicRoomState) => (state = st));

    const created = await call(0, 'room:create', { nickname: 'Conq 0', avatar: 'robo', profileToken: tokens[0] });
    const ids = [created.data.session.playerId];
    for (const i of [1, 2]) {
      const j = await call(i, 'room:join', { code: created.data.session.code, nickname: `Conq ${i}`, avatar: 'robo', profileToken: tokens[i] });
      ids.push(j.data.session.playerId);
    }

    /** Partida que conta no perfil: 3 perguntas e depois o desfecho pedido. */
    async function play(end: 'caught_then_right' | 'wrong_guess') {
      await call(0, 'game:start');
      await wait(100);
      for (const i of [0, 1, 2]) await call(i, 'game:ready');
      await wait(50);
      for (let q = 0; q < 3; q++) {
        const turn = state!.match!.turn!;
        const asker = ids.indexOf(turn.askerId);
        const target = ids.findIndex((id) => id !== turn.askerId);
        await call(asker, 'game:ask', { targetId: ids[target] });
        await call(target, 'game:answered');
        await wait(30);
      }
      const spy = roles.findIndex((r) => r?.role === 'spy');
      const inv = roles.find((r) => r?.role === 'investigator');
      if (inv?.role !== 'investigator') throw new Error('papel ausente');
      const others = [0, 1, 2].filter((i) => i !== spy);
      if (end === 'caught_then_right') {
        // Os dois investigadores votam no espião (maioria); ele acerta o local na última chance.
        await call(others[0]!, 'game:callVote');
        for (const i of others) await call(i, 'game:vote', { targetId: ids[spy] });
        await call(spy, 'game:vote', { targetId: ids[others[0]!] });
        await wait(50);
        await call(spy, 'game:guess', { locationId: inv.location.id });
      } else {
        const wrong = state!.match!.locationPool.find((l) => l.id !== inv.location.id)!;
        await call(spy, 'game:guess', { locationId: wrong.id });
      }
      await wait(300);
      return spy;
    }
    const stats = async (i: number) =>
      (await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${tokens[i]}`)).body as ProfileStats & {
        correctVotes: number;
        lastChanceGuesses: number;
        winStreak: number;
        bestWinStreak: number;
      };

    const spy1 = await play('caught_then_right');
    for (let i = 0; i < 3; i++) {
      const s = await stats(i);
      if (i === spy1) expect(s).toMatchObject({ lastChanceGuesses: 1, correctVotes: 0, winStreak: 1, bestWinStreak: 1 });
      else expect(s).toMatchObject({ lastChanceGuesses: 0, correctVotes: 1, winStreak: 0, bestWinStreak: 0 });
    }

    await call(0, 'room:toLobby');
    const spy2 = await play('wrong_guess');
    for (let i = 0; i < 3; i++) {
      const s = await stats(i);
      const won1 = i === spy1;
      const won2 = i !== spy2;
      const streak = won2 ? (won1 ? 2 : 1) : 0;
      expect(s.winStreak).toBe(streak);
      expect(s.bestWinStreak).toBe(Math.max(won1 ? 1 : 0, streak));
    }
    sockets.forEach((s) => s.disconnect());
  });
});
