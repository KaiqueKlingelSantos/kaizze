import { randomUUID } from 'node:crypto';
import { DEFAULT_COSMETICS } from '@kaizze/shared';
import { GameEngine } from '../src/domain/game/GameEngine';
import { emptyDraw, type Player, type Room } from '../src/domain/game/model';
import { defaultSettings } from '../src/domain/game/settings';
import { LocationCatalog } from '../src/domain/locations/LocationCatalog';
import type { Clock, Random } from '../src/lib/runtime';

export class FakeClock implements Clock {
  constructor(public t = 1_700_000_000_000) {}
  now() {
    return this.t;
  }
  advance(ms: number) {
    this.t += ms;
  }
}

/** PRNG determinístico (mulberry32) para testes reprodutíveis. */
export function seededRandom(seed = 42): Random {
  let a = seed;
  return {
    int(max) {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * max);
    },
    uuid: () => randomUUID(),
  };
}

export function setupRoom(playerCount: number, seed = 7) {
  const clock = new FakeClock();
  const catalog = LocationCatalog.bundled();
  const engine = new GameEngine(catalog, seededRandom(seed), clock);
  const players = new Map<string, Player>();
  for (let i = 0; i < playerCount; i++) {
    const id = randomUUID();
    players.set(id, {
      id,
      nickname: `Agente ${i + 1}`,
      avatar: 'et-verde',
      cosmetics: { ...DEFAULT_COSMETICS },
      tokenHash: 'x',
      profileId: null,
      socketId: `s${i}`,
      connected: true,
      joinedAt: clock.now() + i,
      disconnectedAt: null,
    });
  }
  const ids = [...players.keys()];
  const room: Room = {
    code: 'ABCDEF',
    hostId: ids[0]!,
    phase: 'lobby',
    settings: defaultSettings(catalog),
    players,
    match: null,
    chat: [],
    scores: new Map(),
    draw: emptyDraw(),
    createdAt: clock.now(),
    lastActivityAt: clock.now(),
  };
  return { room, engine, clock, ids, catalog };
}

/** Inicia a partida e confirma todos como prontos. */
export function startInvestigation(ctx: ReturnType<typeof setupRoom>) {
  ctx.engine.startMatch(ctx.room, ctx.room.hostId);
  for (const id of ctx.ids) ctx.engine.markReady(ctx.room, id);
  return ctx.room.match!;
}
