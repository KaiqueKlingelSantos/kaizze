/**
 * Missões com PostgreSQL real: uma partida que conta soma no progresso das
 * missões do dia e da semana, missão completa dá experiência, e apagar o perfil
 * apaga as missões dele. Roda só com TEST_DATABASE_URL (o CI define).
 */
import { activeMissions, type JoinedPayload, type PrivateRole, type PublicRoomState } from '@kaizze/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { io as connect, type Socket } from 'socket.io-client';
import { loadEnv } from '../src/config/env';
import { logger } from '../src/lib/logger';
import { hashToken } from '../src/lib/runtime';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { createPrismaClient } from '../src/persistence/prisma';

const DB = process.env.TEST_DATABASE_URL;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface MissionView {
  id: string;
  kind: 'daily' | 'weekly';
  goal: string;
  target: number;
  progress: number;
  done: boolean;
  reward: number;
}

describe.skipIf(!DB)('missões no perfil (PostgreSQL)', () => {
  let server: KaizzeServer;
  let url: string;

  beforeAll(async () => {
    server = await createKaizzeServer(loadEnv({ NODE_ENV: 'test', DATABASE_URL: DB }), { logger: logger.child({}, { level: 'silent' }) });
    await new Promise<void>((r) => server.httpServer.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());

  it('uma partida soma nas missões ativas, missão completa vira experiência e some com o perfil', async () => {
    const tokens: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await request(server.httpServer).post('/api/profiles').send({ nickname: `Miss ${i}`, avatar: 'robo' });
      tokens.push(res.body.token);
    }
    const missions = async (i: number) =>
      (await request(server.httpServer).get('/api/profiles/me/missions').set('Authorization', `Bearer ${tokens[i]}`)).body as MissionView[];

    // Antes de jogar: as missões do dia e da semana, todas zeradas.
    const before = await missions(0);
    expect(before.map((m) => m.id)).toEqual(activeMissions(Date.now()).map((m) => m.id));
    expect(before.every((m) => m.progress === 0 && !m.done)).toBe(true);

    const sockets: Socket[] = tokens.map(() => connect(url, { transports: ['websocket'], forceNew: true, reconnection: false }));
    const call = (i: number, ev: string, payload: unknown = {}) =>
      new Promise<{ ok: boolean; data: JoinedPayload }>((resolve) => sockets[i]!.emit(ev, payload, resolve));
    const roles: (PrivateRole | null)[] = [];
    sockets.forEach((s, i) => s.on('game:role', (r: PrivateRole | null) => (roles[i] = r)));
    let state: PublicRoomState | null = null;
    sockets[0]!.on('room:state', (st: PublicRoomState) => (state = st));

    const created = await call(0, 'room:create', { nickname: 'Miss 0', avatar: 'robo', profileToken: tokens[0] });
    const ids = [created.data.session.playerId];
    for (const i of [1, 2]) {
      const j = await call(i, 'room:join', { code: created.data.session.code, nickname: `Miss ${i}`, avatar: 'robo', profileToken: tokens[i] });
      ids.push(j.data.session.playerId);
    }
    await call(0, 'game:start');
    await wait(100);
    for (const i of [0, 1, 2]) await call(i, 'game:ready');
    await wait(50);

    // 3 perguntas, contando quem perguntou a alguém ainda não perguntado.
    const asked = new Set<string>();
    const askedNew = [0, 0, 0];
    for (let q = 0; q < 3; q++) {
      const turn = state!.match!.turn!;
      const asker = ids.indexOf(turn.askerId);
      const target = ids.findIndex((id) => id !== turn.askerId);
      if (!asked.has(ids[target]!)) askedNew[asker]! += 1;
      asked.add(ids[target]!);
      await call(asker, 'game:ask', { targetId: ids[target] });
      await call(target, 'game:answered');
      await wait(30);
    }
    const spy = roles.findIndex((r) => r?.role === 'spy');
    const inv = roles.find((r) => r?.role === 'investigator');
    if (inv?.role !== 'investigator') throw new Error('papel ausente');
    const wrong = state!.match!.locationPool.find((l) => l.id !== inv.location.id)!;
    await call(spy, 'game:guess', { locationId: wrong.id }); // investigadores vencem
    await wait(300);
    sockets.forEach((s) => s.disconnect());

    for (let i = 0; i < 3; i++) {
      const won = i !== spy ? 1 : 0;
      const counters: Record<string, number> = { finish: 1, win: won, correctVote: 0, askNew: askedNew[i]! };
      const list = await missions(i);
      let xp = 0;
      for (const m of list) {
        const expected = Math.min(m.target, counters[m.goal]!);
        expect(m.progress, `${m.id} de Miss ${i}`).toBe(expected);
        expect(m.done).toBe(expected >= m.target);
        if (m.done) xp += m.reward;
      }
      const stats = await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${tokens[i]}`);
      expect(stats.body.missionXp).toBe(xp);
    }

    // LGPD: apagar o perfil apaga as missões dele.
    const db = createPrismaClient(DB!);
    const profile = await db.profile.findUnique({ where: { tokenHash: hashToken(tokens[0]!) } });
    expect(await db.profileMission.count({ where: { profileId: profile!.id } })).toBeGreaterThan(0);
    await request(server.httpServer).delete('/api/profiles/me').set('Authorization', `Bearer ${tokens[0]}`);
    expect(await db.profileMission.count({ where: { profileId: profile!.id } })).toBe(0);
    await db.$disconnect();
  });

  it('sem perfil válido, a rota de missões não responde nada', async () => {
    const res = await request(server.httpServer).get('/api/profiles/me/missions').set('Authorization', 'Bearer token-que-nao-existe-0123456789');
    expect(res.status).toBe(404);
  });
});
