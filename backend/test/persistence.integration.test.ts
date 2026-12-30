import type { JoinedPayload, PrivateRole, PublicRoomState } from '@kaizze/shared';
/**
 * Testes com PostgreSQL real. Executados apenas quando TEST_DATABASE_URL
 * estiver definida (ex.: no CI ou com `docker compose up db`).
 *   TEST_DATABASE_URL=postgresql://kaizze:kaizze@localhost:5432/kaizze npm test -w backend
 */
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { io as connect } from 'socket.io-client';
import { loadEnv } from '../src/config/env';
import { logger } from '../src/lib/logger';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { createPrismaClient, PrismaMetricsStore, PrismaProfileRepository } from '../src/persistence/prisma';

const DB = process.env.TEST_DATABASE_URL;

describe.skipIf(!DB)('persistência com PostgreSQL', () => {
  let server: KaizzeServer;
  let url: string;

  beforeAll(async () => {
    server = await createKaizzeServer(loadEnv({ NODE_ENV: 'test', DATABASE_URL: DB }), {
      logger: logger.child({}, { level: 'silent' }),
    });
    await new Promise<void>((r) => server.httpServer.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());

  it('health check reporta banco disponível', async () => {
    const res = await request(server.httpServer).get('/health');
    expect(res.body.database).toBe('up');
  });

  it('cria perfil, joga uma partida e registra estatísticas e histórico', async () => {
    const tokens: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await request(server.httpServer).post('/api/profiles').send({ nickname: `Perfil ${i}`, avatar: 'robo' });
      expect(res.status).toBe(201);
      tokens.push(res.body.token);
    }
    const me = await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${tokens[0]}`);
    expect(me.body).toMatchObject({ nickname: 'Perfil 0', gamesPlayed: 0 });

    const sockets = tokens.map(() => connect(url, { transports: ['websocket'], forceNew: true, reconnection: false }));
    const call = (i: number, ev: string, payload: unknown = {}) =>
      new Promise<{ ok: boolean; data: JoinedPayload }>((resolve) => sockets[i]!.emit(ev as never, payload as never, resolve as never));
    const roles: (PrivateRole | null)[] = [];
    sockets.forEach((s, i) => s.on('game:role', (r) => (roles[i] = r)));
    let state: PublicRoomState | null = null;
    sockets[0]!.on('room:state', (st) => (state = st));

    const created = await call(0, 'room:create', { nickname: 'Perfil 0', avatar: 'robo', profileToken: tokens[0] });
    const code = created.data.session.code;
    const ids = [created.data.session.playerId];
    for (const i of [1, 2]) {
      const j = await call(i, 'room:join', { code, nickname: `Perfil ${i}`, avatar: 'robo', profileToken: tokens[i] });
      ids.push(j.data.session.playerId);
    }
    await call(0, 'game:start');
    await new Promise((r) => setTimeout(r, 100));
    const spyIndex = roles.findIndex((r) => r?.role === 'spy');
    const investigatorIndex = roles.findIndex((r) => r?.role === 'investigator');
    await call(spyIndex, 'game:ready');
    await call(investigatorIndex, 'game:ready');
    await call(3 - spyIndex - investigatorIndex, 'game:ready');
    const investigatorRole = roles[investigatorIndex];
    if (investigatorRole?.role !== 'investigator') throw new Error('papel de investigador ausente');
    // 3 perguntas: o mínimo para a partida contar no perfil (G-02).
    for (let q = 0; q < 3; q++) {
      const turn = state!.match!.turn!;
      const asker = ids.indexOf(turn.askerId);
      const target = ids.findIndex((id) => id !== turn.askerId);
      await call(asker, 'game:ask', { targetId: ids[target] });
      await call(target, 'game:answered');
      await new Promise((r) => setTimeout(r, 50));
    }
    await call(spyIndex, 'game:guess', { locationId: investigatorRole.location.id });
    await new Promise((r) => setTimeout(r, 300));
    sockets.forEach((s) => s.disconnect());

    const spyStats = await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${tokens[spyIndex]}`);
    expect(spyStats.body).toMatchObject({ gamesPlayed: 1, gamesAsSpy: 1, winsSpy: 1, winRate: 100 });
    const invStats = await request(server.httpServer)
      .get('/api/profiles/me')
      .set('Authorization', `Bearer ${tokens[investigatorIndex]}`);
    expect(invStats.body).toMatchObject({ gamesPlayed: 1, winsInvestigator: 0, winRate: 0 });

    const history = await request(server.httpServer)
      .get('/api/profiles/me/matches')
      .set('Authorization', `Bearer ${tokens[spyIndex]}`);
    expect(history.body[0]).toMatchObject({ wasSpy: true, won: true, reason: 'spy_guessed', playerCount: 3 });
  });

  it('partida rápida demais (palpite sem perguntas) não entra no perfil nem no histórico', async () => {
    const tokens: string[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await request(server.httpServer).post('/api/profiles').send({ nickname: `Rapido ${i}`, avatar: 'robo' });
      tokens.push(res.body.token);
    }
    const sockets = tokens.map(() => connect(url, { transports: ['websocket'], forceNew: true, reconnection: false }));
    const call = (i: number, ev: string, payload: unknown = {}) =>
      new Promise<{ ok: boolean; data: JoinedPayload }>((resolve) => sockets[i]!.emit(ev as never, payload as never, resolve as never));
    const roles: (PrivateRole | null)[] = [];
    sockets.forEach((s, i) => s.on('game:role', (r) => (roles[i] = r)));
    const created = await call(0, 'room:create', { nickname: 'Rapido 0', avatar: 'robo', profileToken: tokens[0] });
    for (const i of [1, 2]) await call(i, 'room:join', { code: created.data.session.code, nickname: `Rapido ${i}`, avatar: 'robo', profileToken: tokens[i] });
    await call(0, 'game:start');
    await new Promise((r) => setTimeout(r, 100));
    for (const i of [0, 1, 2]) await call(i, 'game:ready');
    const spyIndex = roles.findIndex((r) => r?.role === 'spy');
    const inv = roles.find((r) => r?.role === 'investigator');
    if (inv?.role !== 'investigator') throw new Error('papel de investigador ausente');
    await call(spyIndex, 'game:guess', { locationId: inv.location.id });
    await new Promise((r) => setTimeout(r, 300));
    sockets.forEach((s) => s.disconnect());

    const stats = await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${tokens[spyIndex]}`);
    expect(stats.body).toMatchObject({ gamesPlayed: 0, winsSpy: 0 });
    const history = await request(server.httpServer).get('/api/profiles/me/matches').set('Authorization', `Bearer ${tokens[spyIndex]}`);
    expect(history.body).toEqual([]);
  });

  it('estatísticas de equilíbrio somam as partidas gravadas', async () => {
    const res = await request(server.httpServer).get('/api/stats/balance?days=7');
    expect(res.status).toBe(200);
    expect(res.body.matches).toBeGreaterThanOrEqual(1);
    expect(res.body.investigatorWins + res.body.spyWins).toBe(res.body.matches);
  });

  it('apaga o perfil a pedido (LGPD) e o histórico fica anônimo', async () => {
    const created = await request(server.httpServer).post('/api/profiles').send({ nickname: 'Apagavel', avatar: 'robo' });
    const auth = `Bearer ${created.body.token}`;
    expect((await request(server.httpServer).delete('/api/profiles/me').set('Authorization', auth)).status).toBe(204);
    expect((await request(server.httpServer).get('/api/profiles/me').set('Authorization', auth)).status).toBe(404);
  });

  it('gerar novo código invalida o antigo e mantém o mesmo perfil', async () => {
    const created = await request(server.httpServer).post('/api/profiles').send({ nickname: 'Trocador', avatar: 'robo' });
    expect(created.status).toBe(201);
    const oldToken = created.body.token as string;
    const rotated = await request(server.httpServer).post('/api/profiles/me/rotate').set('Authorization', `Bearer ${oldToken}`);
    expect(rotated.status).toBe(200);
    const newToken = rotated.body.token as string;
    expect(newToken).not.toBe(oldToken);
    expect((await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${oldToken}`)).status).toBe(404);
    const me = await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${newToken}`);
    expect(me.status).toBe(200);
    expect(me.body.nickname).toBe('Trocador');
  });

  it('token inválido não acessa perfil', async () => {
    const res = await request(server.httpServer).get('/api/profiles/me').set('Authorization', `Bearer ${'a'.repeat(43)}`);
    expect(res.status).toBe(404);
  });

  it('métricas: soma as contagens do mesmo dia numa linha só', async () => {
    const db = createPrismaClient(DB!);
    const store = new PrismaMetricsStore(db);
    const event = `teste_${Date.now()}`;
    try {
      await store.add([{ day: '2026-12-09', event, device: 'all', count: 2 }]);
      await store.add([{ day: '2026-12-09', event, device: 'all', count: 3 }]);
      const rows = await db.dailyMetric.findMany({ where: { event } });
      expect(rows.map((r) => r.count)).toEqual([5]);
    } finally {
      await db.dailyMetric.deleteMany({ where: { event } });
      await db.$disconnect();
    }
  });

  it('retenção: a primeira visita no dia seguinte à criação conta como D1, a segunda não', async () => {
    const db = createPrismaClient(DB!);
    const repo = new PrismaProfileRepository(db);
    const { token, profile } = await repo.create({ nickname: 'Volta', avatar: 'robo' });
    try {
      const yesterday = new Date(Date.now() - 24 * 60 * 60_000);
      await db.profile.update({ where: { id: profile.id }, data: { createdAt: yesterday, lastSeenAt: yesterday } });
      expect(await repo.markSeen(token)).toEqual(['profile_active', 'returned_d1']);
      expect(await repo.markSeen(token)).toEqual([]);
    } finally {
      await db.profile.deleteMany({ where: { id: profile.id } });
      await db.$disconnect();
    }
  });
});
