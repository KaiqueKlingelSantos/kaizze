#!/usr/bin/env node
/**
 * Teste de carga do KAIZZE — SÓ contra um servidor local.
 *
 * Simula N jogadores em salas de até 10 (o limite do jogo), jogando de
 * verdade: criam a sala, entram, ficam prontos e fazem perguntas e
 * respostas em cadeia, com um pouco de chat. Mede o tempo de resposta do
 * servidor (ack) e quanto demora para os outros jogadores verem a mudança
 * (estado transmitido). Se passar o PID do servidor, mede CPU e memória.
 *
 * Recusa qualquer endereço que não seja localhost: não use contra produção.
 *
 *   node scripts/load-local.mjs --players 100 --seconds 60 --pid 1234
 *
 * O servidor precisa aceitar muitas conexões do mesmo IP:
 *   MAX_CONNECTIONS_PER_IP=600 LOG_LEVEL=warn node backend/dist/index.js
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { io } = require('socket.io-client');

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(' ')
    .split('--')
    .filter(Boolean)
    .map((s) => s.trim().split(/\s+/)),
);
const URL_ = args.url ?? 'http://localhost:4000';
const PLAYERS = Number(args.players ?? 10);
const SECONDS = Number(args.seconds ?? 60);
const PID = args.pid ? Number(args.pid) : null;
const ROOM_SIZE = 10;

const host = new URL(URL_).hostname;
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  console.error(`Recusado: ${URL_} não é local. Este teste só roda contra um servidor na sua máquina.`);
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const ackMs = [];
const seenMs = [];
const errors = new Map();
let sent = 0;

function emit(sock, event, payload) {
  const t0 = performance.now();
  sent++;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      errors.set('timeout', (errors.get('timeout') ?? 0) + 1);
      resolve(null);
    }, 10_000);
    sock.emit(event, payload, (res) => {
      clearTimeout(timer);
      ackMs.push(performance.now() - t0);
      if (!res?.ok) {
        const code = `${event}:${res?.error?.code ?? '?'}`;
        errors.set(code, (errors.get(code) ?? 0) + 1);
      }
      resolve(res);
    });
  });
}

function connect() {
  return new Promise((resolve, reject) => {
    const s = io(URL_, { transports: ['websocket'], reconnection: false, forceNew: true });
    s.once('connect', () => resolve(s));
    s.once('connect_error', reject);
  });
}

/** Leitura de CPU (tiques) e memória (kB) do processo do servidor. */
function sample(pid) {
  const stat = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ');
  const ticks = Number(stat[11]) + Number(stat[12]);
  const rss = Number(readFileSync(`/proc/${pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/)[1]);
  return { ticks, rss };
}

async function playRoom(index, size, stopAt, pending) {
  const clients = [];
  const hostSock = await connect();
  const created = await emit(hostSock, 'room:create', { nickname: `Host${index}`, avatar: 'et-verde' });
  if (!created?.ok) throw new Error(`não criou sala: ${JSON.stringify(created)}`);
  const code = created.data.state.code;
  clients.push({ sock: hostSock, id: created.data.session.playerId });
  await emit(hostSock, 'room:settings', { maxPlayers: ROOM_SIZE, roundMinutes: 15 });
  for (let i = 1; i < size; i++) {
    const s = await connect();
    const joined = await emit(s, 'room:join', { code, nickname: `J${index}x${i}`, avatar: 'et-verde' });
    if (joined?.ok) clients.push({ sock: s, id: joined.data.session.playerId });
    await sleep(40);
  }

  // Cada cliente reage ao estado como um jogador faria. Depois de cada ação
  // ele olha de novo o último estado, porque a próxima vez pode ter chegado
  // antes da confirmação.
  const react = (c) => {
    const state = c.state;
    const turn = state?.match?.turn;
    if (c.busy || Date.now() > stopAt || state?.phase !== 'investigation' || !turn) return;
    const act = async (event, payload, delay) => {
      c.busy = true;
      await sleep(delay);
      if (event === 'game:ask') pending.set(state.match.id + c.id, performance.now());
      await emit(c.sock, event, payload);
      c.busy = false;
      react(c);
    };
    if (turn.askerId === c.id && !turn.targetId) {
      const options = state.match.participantIds.filter((id) => id !== c.id && id !== turn.previousAskerId);
      act('game:ask', { targetId: options[Math.floor(Math.random() * options.length)] }, rand(300, 900));
    } else if (turn.targetId === c.id) {
      act('game:answered', {}, rand(400, 1200));
    }
  };
  for (const c of clients) {
    c.sock.on('room:state', (state) => {
      const turn = state.match?.turn;
      // Quem recebe a pergunta mede quanto ela levou para chegar.
      const key = state.match?.id + turn?.askerId;
      if (turn?.targetId === c.id && pending.has(key)) {
        seenMs.push(performance.now() - pending.get(key));
        pending.delete(key);
      }
      c.state = state;
      react(c);
    });
  }

  await emit(hostSock, 'game:start', {});
  await Promise.all(clients.map((c) => emit(c.sock, 'game:ready', {})));

  // Chat leve: cada jogador fala a cada 8–15 s.
  const chatLoop = async (c) => {
    while (Date.now() < stopAt) {
      await sleep(rand(8000, 15000));
      if (Date.now() < stopAt) await emit(c.sock, 'chat:send', { text: 'acho que é o mercado' });
    }
  };
  await Promise.all(clients.map(chatLoop));
  return clients;
}

const pct = (arr, p) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

const rooms = Math.ceil(PLAYERS / ROOM_SIZE);
const sizes = Array.from({ length: rooms }, (_, i) => Math.min(ROOM_SIZE, PLAYERS - i * ROOM_SIZE));
const pending = new Map();
const cpu = [];
let rssMax = 0;
let last = PID ? sample(PID) : null;
const rssStart = last?.rss ?? 0;
const hz = 100;
const sampler = PID
  ? setInterval(() => {
      const now = sample(PID);
      cpu.push(((now.ticks - last.ticks) / hz) * 100);
      rssMax = Math.max(rssMax, now.rss);
      last = now;
    }, 1000)
  : null;

const t0 = Date.now();
const stopAt = t0 + SECONDS * 1000;
const all = await Promise.all(sizes.map((size, i) => sleep(i * 150).then(() => playRoom(i, size, stopAt, pending))));
await sleep(2500);
if (sampler) clearInterval(sampler);
for (const room of all) for (const c of room) c.sock.close();

const result = {
  players: sizes.reduce((a, b) => a + b, 0),
  rooms,
  seconds: SECONDS,
  requests: sent,
  ack_ms: { p50: +pct(ackMs, 50).toFixed(1), p95: +pct(ackMs, 95).toFixed(1), p99: +pct(ackMs, 99).toFixed(1), max: +Math.max(0, ...ackMs).toFixed(1) },
  broadcast_ms: { p50: +pct(seenMs, 50).toFixed(1), p95: +pct(seenMs, 95).toFixed(1), p99: +pct(seenMs, 99).toFixed(1), n: seenMs.length },
  errors: Object.fromEntries(errors),
  ...(PID
    ? {
        server_cpu_pct: { avg: +(cpu.reduce((a, b) => a + b, 0) / Math.max(1, cpu.length)).toFixed(1), max: +Math.max(0, ...cpu).toFixed(1) },
        server_rss_mb: { start: +(rssStart / 1024).toFixed(1), max: +(rssMax / 1024).toFixed(1) },
      }
    : {}),
};
console.log(JSON.stringify(result, null, 2));
process.exit(0);
