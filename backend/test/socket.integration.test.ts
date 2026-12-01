import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type {
  Ack,
  ClientToServerEvents,
  JoinedPayload,
  PrivateRole,
  PublicRoomState,
  ServerToClientEvents,
} from '@kaizze/shared';
import { loadEnv } from '../src/config/env';
import { createKaizzeServer, type KaizzeServer } from '../src/server';
import { logger } from '../src/lib/logger';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

interface TestPlayer {
  socket: Client;
  state: PublicRoomState | null;
  role: PrivateRole | null;
  /** Todo payload recebido, para auditoria de vazamento. */
  received: string[];
  session: JoinedPayload['session'] | null;
}

let server: KaizzeServer;
let url: string;
const sockets: Client[] = [];

beforeAll(async () => {
  const env = loadEnv({ NODE_ENV: 'test', CORS_ORIGINS: 'http://localhost:5173', MAX_CONNECTIONS_PER_IP: '200' });
  server = await createKaizzeServer(env, { logger: logger.child({}, { level: 'silent' }) });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});

afterEach(() => {
  while (sockets.length) sockets.pop()!.disconnect();
});

afterAll(async () => {
  await server.close();
});

function client(): TestPlayer {
  const socket: Client = connect(url, { transports: ['websocket'], forceNew: true, reconnection: false });
  sockets.push(socket);
  const p: TestPlayer = { socket, state: null, role: null, received: [], session: null };
  socket.onAny((_event, payload) => p.received.push(JSON.stringify(payload)));
  socket.on('room:state', (s) => (p.state = s));
  socket.on('game:role', (r) => (p.role = r));
  return p;
}

function emit<T = undefined>(p: TestPlayer, event: keyof ClientToServerEvents, payload: unknown): Promise<Ack<T>> {
  return new Promise((resolve) => (p.socket.emit as (...a: unknown[]) => void)(event, payload, resolve));
}

async function ok<T = undefined>(p: TestPlayer, event: keyof ClientToServerEvents, payload: unknown = {}) {
  const res = await emit<T>(p, event, payload);
  if (!res.ok) throw new Error(`${event} falhou: ${res.error.code} ${res.error.message}`);
  return res as { ok: true; data: T };
}

const waitFor = async (cond: () => boolean, ms = 3000) => {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > ms) throw new Error('timeout aguardando condição');
    await new Promise((r) => setTimeout(r, 15));
  }
};

async function createRoomWith(n: number) {
  const players = Array.from({ length: n }, client);
  const host = players[0]!;
  const created = await ok<JoinedPayload>(host, 'room:create', { nickname: 'Anfitriã', avatar: 'cavaleira' });
  host.session = created.data.session;
  const code = created.data.session.code;
  for (let i = 1; i < n; i++) {
    const joined = await ok<JoinedPayload>(players[i]!, 'room:join', { code, nickname: `Agente ${i}`, avatar: 'raposa' });
    players[i]!.session = joined.data.session;
  }
  await waitFor(() => players.every((p) => p.state?.players.length === n));
  return { players, host, code };
}

describe('salas', () => {
  it('cria sala com código válido e o criador é anfitrião', async () => {
    const p = client();
    const res = await ok<JoinedPayload>(p, 'room:create', { nickname: 'Alice', avatar: 'et-verde' });
    expect(res.data.session.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(res.data.state.hostId).toBe(res.data.session.playerId);
    expect(res.data.state.players[0]!.isHost).toBe(true);
  });

  it('valida entrada: código inexistente, apelido duplicado e payload malicioso', async () => {
    const { code } = await createRoomWith(2);
    const intruder = client();
    expect((await emit(intruder, 'room:join', { code: 'ZZZZZZ', nickname: 'Bob', avatar: 'et-verde' })).ok).toBe(false);
    const dup = await emit(intruder, 'room:join', { code, nickname: 'anfitriã', avatar: 'et-verde' });
    expect(dup.ok === false && dup.error.code).toBe('nickname_taken');
    const bad = await emit(intruder, 'room:join', { code, nickname: 'Bob', avatar: 'et-verde', isHost: true });
    expect(bad.ok === false && bad.error.code).toBe('invalid_payload');
    const xss = await emit(intruder, 'room:join', { code, nickname: '<img src=x>', avatar: 'et-verde' });
    expect(xss.ok === false && xss.error.code).toBe('invalid_payload');
  });

  it('apenas o anfitrião altera configurações e inicia', async () => {
    const { players, host } = await createRoomWith(3);
    const guest = players[1]!;
    const r1 = await emit(guest, 'room:settings', { roundMinutes: 5 });
    expect(r1.ok === false && r1.error.code).toBe('not_host');
    const r2 = await emit(guest, 'game:start', {});
    expect(r2.ok === false && r2.error.code).toBe('not_host');
    await ok(host, 'room:settings', { roundMinutes: 5 });
    await waitFor(() => guest.state?.settings.roundMinutes === 5);
  });

  it('salas simultâneas são isoladas', async () => {
    const a = await createRoomWith(3);
    const b = await createRoomWith(3);
    expect(a.code).not.toBe(b.code);
    await ok(a.host, 'chat:send', { text: 'mensagem da sala A' });
    await ok(a.host, 'game:start');
    await waitFor(() => a.players.every((p) => p.role !== null));
    await new Promise((r) => setTimeout(r, 100));
    for (const p of b.players) {
      expect(p.state!.phase).toBe('lobby');
      expect(p.role).toBeNull();
      expect(p.received.join()).not.toContain('mensagem da sala A');
      expect(p.state!.players.map((x) => x.id)).not.toContain(a.host.session!.playerId);
    }
  });

  it('bloqueia entrada durante partida e quando a sala está cheia', async () => {
    const { host, code } = await createRoomWith(3);
    await ok(host, 'room:settings', { maxPlayers: 3 });
    const late = client();
    const full = await emit(late, 'room:join', { code, nickname: 'Atrasado', avatar: 'et-verde' });
    expect(full.ok === false && full.error.code).toBe('room_full');
    await ok(host, 'room:settings', { maxPlayers: 6 });
    await ok(host, 'game:start');
    const during = await emit(late, 'room:join', { code, nickname: 'Atrasado', avatar: 'et-verde' });
    expect(during.ok === false && during.error.code).toBe('match_in_progress');
  });

  it('aplica rate limit no chat', async () => {
    const { host } = await createRoomWith(3);
    const results = await Promise.all(Array.from({ length: 10 }, () => emit(host, 'chat:send', { text: 'spam' })));
    expect(results.some((r) => r.ok === false && r.error.code === 'rate_limited')).toBe(true);
  });
});

describe('partida completa com 5 jogadores', () => {
  it('distribui papéis com sigilo, roda turnos, votação e resultado', async () => {
    const { players, host } = await createRoomWith(5);
    await ok(host, 'room:settings', { spyLastChance: false });
    await ok(host, 'game:start');
    await waitFor(() => players.every((p) => p.role !== null && p.state?.phase === 'reveal'));

    const spies = players.filter((p) => p.role!.role === 'spy');
    const investigators = players.filter((p) => p.role!.role === 'investigator');
    expect(spies).toHaveLength(1);
    expect(investigators).toHaveLength(4);
    const spy = spies[0]!;
    const location = (investigators[0]!.role as Extract<PrivateRole, { role: 'investigator' }>).location;
    // Todos os investigadores veem o mesmo local.
    for (const p of investigators) expect((p.role as { location: { id: string } }).location.id).toBe(location.id);

    for (const p of players) await ok(p, 'game:ready');
    await waitFor(() => players.every((p) => p.state?.phase === 'investigation'));

    // Turnos: quem tem a vez pergunta para alguém; o alvo responde e assume a vez.
    for (let i = 0; i < 4; i++) {
      const turn = host.state!.match!.turn!;
      const asker = players.find((p) => p.session!.playerId === turn.askerId)!;
      const target = players.find(
        (p) => p.session!.playerId !== turn.askerId && p.session!.playerId !== turn.previousAskerId,
      )!;
      await ok(asker, 'game:ask', { targetId: target.session!.playerId });
      await waitFor(() => host.state!.match!.turn!.targetId === target.session!.playerId);
      await ok(target, 'game:answered');
      await waitFor(() => host.state!.match!.turn!.askerId === target.session!.playerId);
    }
    expect(host.state!.match!.turn!.turnCount).toBe(4);

    // Votação antecipada: todos acusam o espião.
    await ok(investigators[0]!, 'game:callVote');
    await waitFor(() => players.every((p) => p.state?.phase === 'voting'));
    for (const p of investigators.slice(0, 3)) await ok(p, 'game:vote', { targetId: spy.session!.playerId });
    // Durante a votação ninguém sabe em quem cada um votou.
    await waitFor(() => spy.state!.match!.voting!.votedIds.length === 3);
    expect(spy.state!.match!.result).toBeNull();
    const selfVote = await emit(spy, 'game:vote', { targetId: spy.session!.playerId });
    expect(selfVote.ok === false && selfVote.error.code).toBe('invalid_target');
    await ok(spy, 'game:vote', { targetId: investigators[0]!.session!.playerId });
    await ok(investigators[3]!, 'game:vote', { targetId: spy.session!.playerId });

    await waitFor(() => players.every((p) => p.state?.phase === 'result'));
    const result = host.state!.match!.result!;
    expect(result.winner).toBe('investigators');
    expect(result.reason).toBe('spy_caught');
    expect(result.spyIds).toEqual([spy.session!.playerId]);
    expect(result.location.id).toBe(location.id);
    expect(result.tally[0]).toEqual({ playerId: spy.session!.playerId, votes: 4 });
    expect(result.stats.questions).toBe(4);

    // Auditoria: antes do resultado, o espião nunca recebeu o nome do local
    // fora da lista pública de opções.
    const beforeResult = spy.received.filter((m) => !m.includes('"result":{'));
    for (const msg of beforeResult) {
      const withoutPool = msg.replace(/"locationPool":\[[^\]]*\]/, '');
      expect(withoutPool).not.toContain(location.name);
      expect(withoutPool).not.toContain(`"${location.id}"`);
    }
    // E nenhum investigador recebeu o papel de outro jogador.
    for (const p of investigators) {
      expect(p.received.filter((m) => m.includes('"role":"spy"'))).toHaveLength(0);
    }

    // Jogar novamente gera nova partida com novos papéis.
    const previousMatch = host.state!.match!.id;
    await ok(host, 'game:start');
    await waitFor(() => players.every((p) => p.state?.phase === 'reveal' && p.role?.matchId !== previousMatch));
  });

  it('espião vence ao adivinhar o local', async () => {
    const { players, host } = await createRoomWith(4);
    await ok(host, 'game:start');
    await waitFor(() => players.every((p) => p.role));
    for (const p of players) await ok(p, 'game:ready');
    await waitFor(() => host.state?.phase === 'investigation');
    const spy = players.find((p) => p.role!.role === 'spy')!;
    const inv = players.find((p) => p.role!.role === 'investigator')!;
    const loc = (inv.role as { location: { id: string } }).location.id;
    const notSpy = await emit(inv, 'game:guess', { locationId: loc });
    expect(notSpy.ok === false && notSpy.error.code).toBe('not_spy');
    await ok(spy, 'game:guess', { locationId: loc });
    await waitFor(() => host.state?.phase === 'result');
    expect(host.state!.match!.result).toMatchObject({ winner: 'spies', reason: 'spy_guessed' });
  });
});

describe('novidades de jogo', () => {
  it('última chance: espião acusado tenta o local e o placar é atualizado', async () => {
    const { players, host } = await createRoomWith(4);
    await ok(host, 'room:settings', { poolSize: 12 });
    await ok(host, 'game:start');
    await waitFor(() => players.every((p) => p.role));
    expect(host.state!.match!.locationPool).toHaveLength(12);
    for (const p of players) await ok(p, 'game:ready');
    await waitFor(() => host.state?.phase === 'investigation');
    const spy = players.find((p) => p.role!.role === 'spy')!;
    const invs = players.filter((p) => p !== spy);
    const loc = (invs[0]!.role as { location: { id: string } }).location.id;
    await ok(invs[0]!, 'game:callVote');
    await waitFor(() => players.every((p) => p.state?.phase === 'voting'));
    for (const p of invs) await ok(p, 'game:vote', { targetId: spy.session!.playerId });
    await ok(spy, 'game:vote', { targetId: invs[0]!.session!.playerId });
    await waitFor(() => players.every((p) => p.state?.phase === 'last_chance'));
    expect(host.state!.match!.lastChance!.spyId).toBe(spy.session!.playerId);
    const notAccused = await emit(invs[1]!, 'game:guess', { locationId: loc });
    expect(notAccused.ok === false && notAccused.error.code).toBe('not_spy');
    await ok(spy, 'game:guess', { locationId: loc });
    await waitFor(() => host.state?.phase === 'result');
    expect(host.state!.match!.result).toMatchObject({ winner: 'spies', reason: 'spy_last_guess' });
    expect(host.state!.scores[spy.session!.playerId]).toBe(3);
  });

  it('reações chegam a todos da sala e emojis fora da lista são recusados', async () => {
    const { players, host } = await createRoomWith(3);
    const got: unknown[] = [];
    players[2]!.socket.on('room:reaction', (r) => got.push(r));
    await ok(players[1]!, 'game:react', { emoji: '😱' });
    await waitFor(() => got.length === 1);
    expect(got[0]).toMatchObject({ playerId: players[1]!.session!.playerId, emoji: '😱' });
    const bad = await emit(host, 'game:react', { emoji: '💣' });
    expect(bad.ok === false && bad.error.code).toBe('invalid_payload');
  });

  it('modo texto: pergunta e resposta escritas vão para o canal, limpas e limitadas', async () => {
    const { players, host } = await createRoomWith(3);
    const chats: string[] = [];
    players[2]!.socket.on('chat:message', (m) => chats.push(m.text));
    await ok(host, 'room:settings', { textMode: true });
    await ok(host, 'game:start');
    await waitFor(() => players.every((p) => p.role));
    for (const p of players) await ok(p, 'game:ready');
    await waitFor(() => host.state?.phase === 'investigation');
    const turn = host.state!.match!.turn!;
    const asker = players.find((p) => p.session!.playerId === turn.askerId)!;
    const target = players.find((p) => p !== asker)!;
    const long = await emit(asker, 'game:ask', { targetId: target.session!.playerId, text: 'x'.repeat(200) });
    expect(long.ok === false && long.error.code).toBe('invalid_payload');
    await ok(asker, 'game:ask', { targetId: target.session!.playerId, text: '  Você   trabalha\u200B aqui? ' });
    await waitFor(() => target.state!.match!.turn!.question === 'Você trabalha aqui?');
    await ok(target, 'game:answered', { text: 'Só nos fins de semana' });
    await waitFor(() => host.state!.match!.turn!.lastExchange?.answer === 'Só nos fins de semana');
    await waitFor(() => chats.some((t) => t.includes('Você trabalha aqui?')) && chats.some((t) => t.includes('fins de semana')));
  });

  it('sala pública aparece na lista e some quando a partida começa', async () => {
    const { host, code } = await createRoomWith(3);
    const list = async () => (await (await fetch(`${url}/api/rooms/public`)).json()) as { code: string }[];
    expect((await list()).some((r) => r.code === code)).toBe(false);
    await ok(host, 'room:settings', { isPublic: true });
    expect((await list()).find((r) => r.code === code)).toMatchObject({ players: 3, hostNickname: 'Anfitriã' });
    await ok(host, 'game:start');
    expect((await list()).some((r) => r.code === code)).toBe(false);
  });

  it('chat censura palavrões', async () => {
    const { players, host } = await createRoomWith(3);
    const got: string[] = [];
    players[1]!.socket.on('chat:message', (m) => got.push(m.text));
    await ok(host, 'chat:send', { text: 'que merda hein' });
    await waitFor(() => got.length > 0);
    expect(got[0]).toBe('que ***** hein');
  });

  it('somente o anfitrião zera o placar', async () => {
    const { players, host } = await createRoomWith(3);
    const r = await emit(players[1]!, 'room:resetScores', {});
    expect(r.ok === false && r.error.code).toBe('not_host');
    await ok(host, 'room:resetScores');
  });
});

describe('conexões', () => {
  it('reconecta com token válido e recupera o papel privado', async () => {
    const { players, host, code } = await createRoomWith(3);
    await ok(host, 'game:start');
    const target = players[2]!;
    await waitFor(() => target.role !== null);
    const originalRole = JSON.stringify(target.role);
    target.socket.disconnect();
    await waitFor(() => host.state!.players.find((p) => p.id === target.session!.playerId)?.connected === false);

    const again = client();
    const bad = await emit(again, 'room:resume', { ...target.session!, token: 'x'.repeat(43) });
    expect(bad.ok === false && bad.error.code).toBe('invalid_session');
    await ok(again, 'room:resume', target.session!);
    await waitFor(() => again.role !== null);
    expect(JSON.stringify(again.role)).toBe(originalRole);
    await waitFor(() => host.state!.players.find((p) => p.id === target.session!.playerId)?.connected === true);
    expect(code).toBe(again.state!.code);
  });

  it('não permite sequestrar a sessão de outro jogador', async () => {
    const { players } = await createRoomWith(3);
    const attacker = client();
    const res = await emit(attacker, 'room:resume', {
      code: players[1]!.session!.code,
      playerId: players[1]!.session!.playerId,
      token: players[2]!.session!.token,
    });
    expect(res.ok === false && res.error.code).toBe('invalid_session');
  });

  it('transfere o anfitrião quando ele sai', async () => {
    const { players, host } = await createRoomWith(3);
    await ok(host, 'room:leave');
    await waitFor(() => players[1]!.state!.players.length === 2);
    expect(players[1]!.state!.hostId).toBe(players[1]!.session!.playerId);
  });

  it('desistência do espião durante a partida encerra com vitória dos investigadores', async () => {
    const { players, host } = await createRoomWith(4);
    await ok(host, 'game:start');
    await waitFor(() => players.every((p) => p.role));
    const spy = players.find((p) => p.role!.role === 'spy')!;
    const observer = players.find((p) => p !== spy)!;
    await ok(spy, 'room:leave');
    await waitFor(() => observer.state?.phase === 'result');
    expect(observer.state!.match!.result!.reason).toBe('spy_left');
  });

  it('eventos de jogo exigem estar em uma sala', async () => {
    const p = client();
    const res = await emit(p, 'game:start', {});
    expect(res.ok === false && res.error.code).toBe('not_in_room');
  });
});
