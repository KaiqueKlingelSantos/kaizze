import { Prisma, PrismaClient } from '@prisma/client';
import { activeMissions, AVATAR_IDS, metricDay, missionEndsAt, missionProgress, visitEvents, type AvatarId, type Location, type LocationCategory, type ResultReason } from '@kaizze/shared';
import { generateToken, hashToken } from '../lib/runtime';
import type { Logger } from '../lib/logger';
import type { MetricRow, MetricsStore } from '../services/Metrics';
import type { BalanceRepository, HealthProbe, MatchRecorder, MatchSummary, ProfileRecord, ProfileRepository, RoomStore } from './repositories';

const asAvatar = (v: string): AvatarId => ((AVATAR_IDS as readonly string[]).includes(v) ? (v as AvatarId) : 'et-verde');

export function createPrismaClient(url: string): PrismaClient {
  return new PrismaClient({ datasources: { db: { url } } });
}

export class PrismaProfileRepository implements ProfileRepository {
  readonly enabled = true;
  constructor(private readonly db: PrismaClient) {}

  private toRecord(p: { id: string; nickname: string; avatar: string }): ProfileRecord {
    return { id: p.id, nickname: p.nickname, avatar: asAvatar(p.avatar) };
  }

  async create(input: { nickname: string; avatar: AvatarId }) {
    const token = generateToken();
    const p = await this.db.profile.create({ data: { ...input, tokenHash: hashToken(token) } });
    return { token, profile: this.toRecord(p) };
  }

  async findByToken(token: string) {
    const p = await this.db.profile.findUnique({ where: { tokenHash: hashToken(token) } });
    return p ? this.toRecord(p) : null;
  }

  async update(token: string, patch: { nickname?: string; avatar?: AvatarId }) {
    const tokenHash = hashToken(token);
    const exists = await this.db.profile.findUnique({ where: { tokenHash }, select: { id: true } });
    if (!exists) return null;
    const p = await this.db.profile.update({ where: { tokenHash }, data: patch });
    return this.toRecord(p);
  }

  async rotate(token: string) {
    const next = generateToken();
    const r = await this.db.profile.updateMany({ where: { tokenHash: hashToken(token) }, data: { tokenHash: hashToken(next) } });
    return r.count > 0 ? next : null;
  }

  async stats(token: string) {
    const p = await this.db.profile.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!p) return null;
    const wins = p.winsInvestigator + p.winsSpy;
    const missionXp = await this.db.profileMission.aggregate({ where: { profileId: p.id, completedAt: { not: null } }, _sum: { reward: true } });
    return {
      nickname: p.nickname,
      avatar: asAvatar(p.avatar),
      gamesPlayed: p.gamesPlayed,
      gamesAsSpy: p.gamesAsSpy,
      winsInvestigator: p.winsInvestigator,
      winsSpy: p.winsSpy,
      winRate: p.gamesPlayed ? Math.round((wins / p.gamesPlayed) * 1000) / 10 : 0,
      createdAt: p.createdAt.toISOString(),
      correctVotes: p.correctVotes,
      lastChanceGuesses: p.lastChanceGuesses,
      winStreak: p.winStreak,
      bestWinStreak: p.bestWinStreak,
      missionXp: missionXp._sum.reward ?? 0,
    };
  }

  async markSeen(token: string) {
    const tokenHash = hashToken(token);
    const p = await this.db.profile.findUnique({ where: { tokenHash }, select: { createdAt: true, lastSeenAt: true } });
    if (!p) return [];
    const now = new Date();
    const events = visitEvents(p.createdAt.getTime(), p.lastSeenAt.getTime(), now.getTime());
    // Só grava a visita quando muda o dia: no mesmo dia não há nada a atualizar.
    if (metricDay(p.lastSeenAt.getTime()) !== metricDay(now.getTime())) {
      await this.db.profile.updateMany({ where: { tokenHash }, data: { lastSeenAt: now } });
    }
    return events;
  }

  async missions(token: string) {
    const p = await this.db.profile.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true } });
    if (!p) return null;
    const now = Date.now();
    const active = activeMissions(now);
    const rows = await this.db.profileMission.findMany({
      where: { profileId: p.id, OR: active.map((m) => ({ missionId: m.id, period: m.period })) },
    });
    return active.map((m) => {
      const row = rows.find((r) => r.missionId === m.id && r.period === m.period);
      const progress = Math.min(m.target, row?.progress ?? 0);
      return {
        id: m.id,
        kind: m.kind,
        goal: m.goal,
        label: m.label,
        target: m.target,
        progress,
        done: !!row?.completedAt,
        reward: m.reward,
        endsAt: new Date(missionEndsAt(m.kind, now)).toISOString(),
      };
    });
  }

  async remove(token: string) {
    const r = await this.db.profile.deleteMany({ where: { tokenHash: hashToken(token) } });
    return r.count > 0;
  }

  async history(token: string, limit: number) {
    const p = await this.db.profile.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true } });
    if (!p) return null;
    const rows = await this.db.matchParticipant.findMany({
      where: { profileId: p.id },
      include: { match: true },
      orderBy: { match: { endedAt: 'desc' } },
      take: limit,
    });
    return rows.map((r) => ({
      id: r.matchId,
      endedAt: r.match.endedAt.toISOString(),
      locationName: r.match.locationName,
      wasSpy: r.wasSpy,
      won: r.won,
      winner: r.match.winner,
      reason: r.match.reason as ResultReason,
      playerCount: r.match.playerCount,
      durationSec: r.match.durationSec,
    }));
  }
}

export class PrismaMatchRecorder implements MatchRecorder {
  constructor(private readonly db: PrismaClient) {}

  async record(s: MatchSummary): Promise<void> {
    await this.db.$transaction(async (tx) => {
      await tx.match.create({
        data: {
          id: s.id,
          roomCode: s.roomCode,
          locationId: s.location.id,
          locationName: s.location.name,
          categoryName: s.location.category,
          mode: s.mode,
          winner: s.winner,
          reason: s.reason,
          playerCount: s.participants.length,
          spyCount: s.spyCount,
          questions: s.questions,
          votingRounds: s.votingRounds,
          durationSec: s.durationSec,
          startedAt: s.startedAt,
          participants: {
            create: s.participants.map((p) => ({
              nickname: p.nickname,
              profileId: p.profileId,
              wasSpy: p.wasSpy,
              won: p.won,
            })),
          },
        },
      });
      for (const p of s.participants) {
        if (!p.profileId) continue;
        await tx.profile.update({
          where: { id: p.profileId },
          data: {
            gamesPlayed: { increment: 1 },
            gamesAsSpy: { increment: p.wasSpy ? 1 : 0 },
            winsInvestigator: { increment: p.won && !p.wasSpy ? 1 : 0 },
            winsSpy: { increment: p.won && p.wasSpy ? 1 : 0 },
            correctVotes: { increment: p.votedSpy ? 1 : 0 },
            lastChanceGuesses: { increment: p.lastChanceHit ? 1 : 0 },
            lastSeenAt: new Date(),
          },
        });
        // Sequência numa instrução só (sem ler antes): no SET, "winStreak" ainda é o valor antigo.
        const next = Prisma.sql`CASE WHEN ${p.won} THEN "winStreak" + 1 ELSE 0 END`;
        await tx.$executeRaw`UPDATE "Profile" SET "winStreak" = ${next}, "bestWinStreak" = GREATEST("bestWinStreak", ${next}) WHERE id = ${p.profileId}`;

        // Missões: soma o que a partida rendeu nas missões do dia e da semana.
        const counters = { finished: 1, won: p.won ? 1 : 0, votedSpy: p.votedSpy ? 1 : 0, askedNew: p.askedNew };
        const now = new Date();
        for (const m of activeMissions(now.getTime())) {
          const add = missionProgress(m.goal, counters);
          if (add <= 0) continue;
          const key = { profileId: p.profileId, missionId: m.id, period: m.period };
          await tx.profileMission.upsert({
            where: { profileId_missionId_period: key },
            create: { ...key, progress: add },
            update: { progress: { increment: add } },
          });
          // Completa uma vez só: a condição "ainda não completa" vale dentro da mesma instrução.
          await tx.profileMission.updateMany({
            where: { ...key, completedAt: null, progress: { gte: m.target } },
            data: { completedAt: now, reward: m.reward },
          });
        }
      }
    });
  }
}

export function prismaBalance(db: PrismaClient): BalanceRepository {
  return {
    async balance(sinceDays) {
      const since = new Date(Date.now() - sinceDays * 86_400_000);
      const where = { endedAt: { gte: since } };
      const [total, byWinner, byReason, avg] = await Promise.all([
        db.match.count({ where }),
        db.match.groupBy({ by: ['winner'], where, _count: { _all: true } }),
        db.match.groupBy({ by: ['reason'], where, _count: { _all: true } }),
        db.match.aggregate({ where, _avg: { durationSec: true } }),
      ]);
      const wins = (w: string) => byWinner.find((r) => r.winner === w)?._count._all ?? 0;
      return {
        matches: total,
        investigatorWins: wins('investigators'),
        spyWins: wins('spies'),
        avgDurationSec: Math.round(avg._avg.durationSec ?? 0),
        byReason: Object.fromEntries(byReason.map((r) => [r.reason, r._count._all])),
      };
    },
  };
}

/** Registra o motivo da queda do banco no máximo uma vez por minuto (KZ-006). */
export function prismaHealth(db: PrismaClient, logger?: Logger, now: () => number = Date.now): HealthProbe {
  let lastWarn = -Infinity;
  return {
    async status() {
      try {
        await db.$queryRaw`SELECT 1`;
        return 'up';
      } catch (err) {
        if (logger && now() - lastWarn >= 60_000) {
          lastWarn = now();
          logger.warn({ err }, 'banco de dados indisponível no teste de saúde');
        }
        return 'down';
      }
    },
  };
}

/** Carrega locais ativos do banco. Retorna null se a tabela estiver vazia. */
export async function loadLocationsFromDb(
  db: PrismaClient,
): Promise<{ locations: Location[]; categories: LocationCategory[] } | null> {
  const [locations, categories] = await Promise.all([
    db.location.findMany({ where: { active: true } }),
    db.locationCategory.findMany({ orderBy: { order: 'asc' } }),
  ]);
  if (locations.length === 0 || categories.length === 0) return null;
  return {
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    locations: locations.map((l) => ({
      id: l.id,
      name: l.name,
      categoryId: l.categoryId,
      description: l.description ?? undefined,
      roles: l.roles,
    })),
  };
}

export class PrismaRoomStore implements RoomStore {
  readonly enabled = true;
  constructor(private readonly db: PrismaClient) {}

  async save(code: string, data: unknown) {
    const json = data as Prisma.InputJsonValue;
    await this.db.roomSnapshot.upsert({ where: { code }, create: { code, data: json }, update: { data: json } });
  }

  async load(code: string) {
    const row = await this.db.roomSnapshot.findUnique({ where: { code } });
    return row?.data ?? null;
  }

  async remove(code: string) {
    await this.db.roomSnapshot.deleteMany({ where: { code } });
  }

  async purge(olderThan: Date) {
    await this.db.roomSnapshot.deleteMany({ where: { updatedAt: { lt: olderThan } } });
  }
}

/** Contagens diárias: soma às existentes num único comando por linha, numa transação. */
export class PrismaMetricsStore implements MetricsStore {
  readonly enabled = true;
  constructor(private readonly db: PrismaClient) {}

  async add(rows: MetricRow[]): Promise<void> {
    if (!rows.length) return;
    await this.db.$transaction(
      rows.map(
        (r) => this.db.$executeRaw`
          INSERT INTO "DailyMetric" ("day", "event", "device", "count")
          VALUES (${r.day}::date, ${r.event}, ${r.device}, ${r.count})
          ON CONFLICT ("day", "event", "device") DO UPDATE SET "count" = "DailyMetric"."count" + EXCLUDED."count"`,
      ),
    );
  }

  async daily(sinceDays: number): Promise<MetricRow[]> {
    const since = new Date(Date.now() - sinceDays * 24 * 60 * 60_000);
    const rows = await this.db.dailyMetric.findMany({ where: { day: { gte: since } }, orderBy: [{ day: 'asc' }, { event: 'asc' }] });
    return rows.map((r) => ({ day: r.day.toISOString().slice(0, 10), event: r.event, device: r.device as MetricRow['device'], count: r.count }));
  }
}
