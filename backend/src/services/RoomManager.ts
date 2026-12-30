import {
  LIMITS,
  RECONNECT_GRACE_MS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  askedNewCounts,
  cosmeticEvents,
  sanitizeCosmetics,
  type ChatMessage,
  type CreateRoomInput,
  type JoinRoomInput,
  type Progress,
  type PublicRoomSummary,
  type Reaction,
  type ReactionEvent,
  type SessionCredentials,
} from '@kaizze/shared';
import type { EngineEvent, GameEngine } from '../domain/game/GameEngine';
import { emptyDraw, type Player, type Room } from '../domain/game/model';
import { defaultSettings } from '../domain/game/settings';
import type { LocationCatalog } from '../domain/locations/LocationCatalog';
import { GameError } from '../lib/errors';
import type { Logger } from '../lib/logger';
import { generateToken, hashToken, safeEqualHex, type Clock, type Random } from '../lib/runtime';
import type { MatchRecorder, ProfileRepository, RoomStore } from '../persistence/repositories';
import type { Metrics } from './Metrics';
import { restoreRoom, snapshotRoom, type RoomSnapshotData } from '../domain/game/snapshot';

/** Saída de estado para a camada de transporte (Socket.IO). */
export interface Broadcaster {
  roomState(room: Room): void;
  privateRole(room: Room, player: Player): void;
  chat(room: Room, msg: ChatMessage): void;
  reaction(room: Room, event: ReactionEvent): void;
  /** Desliga um socket da sala (expulsão ou sessão assumida em outra aba). */
  detach(socketId: string, roomCode: string, reason: string): void;
}

export interface JoinResult {
  room: Room;
  player: Player;
  session: SessionCredentials;
}

interface Deps {
  engine: GameEngine;
  catalog: LocationCatalog;
  broadcaster: Broadcaster;
  profiles: ProfileRepository;
  recorder: MatchRecorder;
  /** Fotos das salas no banco (sobrevivem a reinícios). */
  roomStore: RoomStore;
  clock: Clock;
  random: Random;
  logger: Logger;
  maxRooms: number;
  /** Contagens de uso (sem dado pessoal). */
  metrics: Metrics;
}

const IDLE_ROOM_TTL_MS = 10 * 60_000;
const MAX_ROOM_AGE_MS = 12 * 60 * 60_000;
/** Gravação em lote das salas alteradas. */
const FLUSH_DELAY_MS = 1500;
/** Depois disso fora do ar, a sala não volta (o grupo já se dispersou). */
const RESTORE_MAX_AGE_MS = 30 * 60_000;
/** Depois de um reinício, quanto tempo a votação e a revelação esperam o grupo reconectar. */
const RESTORE_HOLD_MS = 20_000;

/**
 * Gerencia o ciclo de vida das salas: criação, entrada, reconexão,
 * desconexão, timers e persistência dos resultados.
 * Cada sala é isolada: nenhuma operação acessa estado de outra sala.
 */
export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly deadlineTimers = new Map<string, NodeJS.Timeout>();
  private readonly disconnectTimers = new Map<string, NodeJS.Timeout>();
  private readonly holdTimers = new Set<NodeJS.Timeout>();
  private sweeper: NodeJS.Timeout | null = null;
  private readonly dirty = new Set<string>();
  private flushTimer: NodeJS.Timeout | null = null;
  private readonly loading = new Map<string, Promise<Room | undefined>>();
  private lastPurge = 0;

  constructor(private readonly deps: Deps) {}

  start(): void {
    this.sweeper = setInterval(() => this.sweep(), 60_000);
    this.sweeper.unref();
  }

  /** Para os timers e grava todas as salas (chamado antes de desconectar os jogadores). */
  async shutdown(): Promise<void> {
    if (this.sweeper) clearInterval(this.sweeper);
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = null;
    for (const t of this.deadlineTimers.values()) clearTimeout(t);
    for (const t of this.disconnectTimers.values()) clearTimeout(t);
    for (const t of this.holdTimers) clearTimeout(t);
    this.holdTimers.clear();
    this.deadlineTimers.clear();
    this.disconnectTimers.clear();
    await this.flush(true);
  }

  /** Grava as salas alteradas (ou todas). Falhas não derrubam o jogo. */
  async flush(all = false): Promise<void> {
    if (!this.deps.roomStore.enabled) return;
    const codes = all ? [...this.rooms.keys()] : [...this.dirty];
    this.dirty.clear();
    const now = this.deps.clock.now();
    await Promise.all(
      codes.map(async (code) => {
        const room = this.rooms.get(code);
        try {
          if (room) await this.deps.roomStore.save(code, snapshotRoom(room, now));
          else await this.deps.roomStore.remove(code);
        } catch (err) {
          this.deps.logger.warn({ err, room: code }, 'falha ao gravar a sala');
        }
      }),
    );
  }

  private markDirty(room: Room): void {
    if (!this.deps.roomStore.enabled) return;
    this.dirty.add(room.code);
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      void this.flush();
    }, FLUSH_DELAY_MS);
    this.flushTimer.unref();
  }

  /** Sala em memória ou, depois de um reinício, recuperada do banco. */
  private async ensureRoom(code: string): Promise<Room | undefined> {
    const inMemory = this.rooms.get(code);
    if (inMemory || !this.deps.roomStore.enabled) return inMemory;
    let pending = this.loading.get(code);
    if (!pending) {
      pending = this.loadRoom(code).finally(() => this.loading.delete(code));
      this.loading.set(code, pending);
    }
    return pending;
  }

  private async loadRoom(code: string): Promise<Room | undefined> {
    let data: RoomSnapshotData | null;
    try {
      data = (await this.deps.roomStore.load(code)) as RoomSnapshotData | null;
    } catch (err) {
      this.deps.logger.warn({ err, room: code }, 'falha ao ler a sala do banco');
      return undefined;
    }
    if (!data) return undefined;
    const now = this.deps.clock.now();
    if (now - data.savedAt > RESTORE_MAX_AGE_MS) {
      void this.deps.roomStore.remove(code).catch(() => undefined);
      return undefined;
    }
    if (this.rooms.has(code)) return this.rooms.get(code);
    let room: Room;
    try {
      room = restoreRoom(data, now);
    } catch (err) {
      this.deps.logger.warn({ err, room: code }, 'foto da sala inválida');
      return undefined;
    }
    // Todos chegam desconectados e têm o prazo de reconexão de uma partida.
    for (const p of room.players.values()) {
      p.connected = false;
      p.socketId = null;
      p.disconnectedAt = now;
      this.startGrace(room, p.id, RECONNECT_GRACE_MS.match);
    }
    // Espera o grupo voltar antes de fechar votação ou revelação por conexão;
    // passado esse tempo, quem não voltou deixa de segurar a partida.
    room.holdUntil = now + RESTORE_HOLD_MS;
    const hold = setTimeout(() => {
      this.holdTimers.delete(hold);
      if (this.rooms.get(code) !== room) return;
      room.holdUntil = null;
      this.apply(room, this.deps.engine.onConnectionChange(room));
    }, RESTORE_HOLD_MS);
    hold.unref();
    this.holdTimers.add(hold);
    this.rooms.set(code, room);
    this.deps.logger.info({ room: code, downtimeMs: now - data.savedAt }, 'sala restaurada após reinício');
    this.systemMessage(room, 'O servidor reiniciou e a sala foi restaurada. A partida continua de onde parou.');
    this.scheduleDeadline(room);
    this.markDirty(room);
    return room;
  }

  get stats(): { rooms: number; players: number } {
    let players = 0;
    for (const r of this.rooms.values()) players += r.players.size;
    return { rooms: this.rooms.size, players };
  }

  /** Salas abertas na lista pública: em espera, com vaga e anfitrião online. */
  listPublic(limit = 30): PublicRoomSummary[] {
    const out: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (!room.settings.isPublic || room.phase !== 'lobby' || room.players.size >= room.settings.maxPlayers) continue;
      const host = room.players.get(room.hostId);
      if (!host?.connected) continue;
      out.push({
        code: room.code,
        hostNickname: host.nickname,
        hostAvatar: host.avatar,
        players: room.players.size,
        maxPlayers: room.settings.maxPlayers,
        mode: room.settings.mode,
        textMode: room.settings.textMode,
      });
      if (out.length >= limit) break;
    }
    return out.sort((a, b) => b.players - a.players);
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  // ───────────────────────── Entrada ─────────────────────────

  async createRoom(input: CreateRoomInput, socketId: string): Promise<JoinResult> {
    if (this.rooms.size >= this.deps.maxRooms) {
      throw new GameError('rate_limited', 'O servidor atingiu o limite de salas. Tente em instantes.');
    }
    const now = this.deps.clock.now();
    const room: Room = {
      code: this.generateCode(),
      hostId: '',
      phase: 'lobby',
      settings: defaultSettings(this.deps.catalog),
      players: new Map(),
      match: null,
      chat: [],
      scores: new Map(),
      draw: emptyDraw(),
      createdAt: now,
      lastActivityAt: now,
    };
    const result = await this.addPlayer(room, input, socketId);
    room.hostId = result.player.id;
    this.rooms.set(room.code, room);
    this.deps.logger.info({ room: room.code }, 'sala criada');
    this.deps.metrics.count('room_created');
    this.systemMessage(room, `${result.player.nickname} criou a sala.`);
    this.commit(room);
    return result;
  }

  async joinRoom(input: JoinRoomInput, socketId: string): Promise<JoinResult> {
    const room = await this.ensureRoom(input.code);
    if (!room) throw new GameError('room_not_found');
    this.assertCanJoin(room, input.nickname);
    const profile = await this.resolveProfile(input.profileToken);
    // Durante a consulta ao perfil outra pessoa pode ter entrado (última vaga,
    // mesmo apelido), a partida pode ter começado ou a sala pode ter fechado.
    // Daqui até a inserção não há mais espera: a checagem vale.
    if (this.rooms.get(room.code) !== room) throw new GameError('room_not_found');
    this.assertCanJoin(room, input.nickname);
    const result = this.insertPlayer(room, input, socketId, profile);
    this.systemMessage(room, `${result.player.nickname} entrou na sala.`);
    this.deps.metrics.count('room_joined');
    this.commit(room);
    return result;
  }

  async resume(creds: SessionCredentials, socketId: string): Promise<JoinResult> {
    const room = await this.ensureRoom(creds.code);
    const player = room?.players.get(creds.playerId);
    if (!room || !player || !safeEqualHex(hashToken(creds.token), player.tokenHash)) {
      throw new GameError('invalid_session');
    }
    if (player.socketId && player.socketId !== socketId) {
      this.deps.broadcaster.detach(player.socketId, room.code, 'Sua sessão foi retomada em outra aba.');
    }
    const wasDisconnected = !player.connected;
    player.socketId = socketId;
    player.connected = true;
    player.disconnectedAt = null;
    this.clearDisconnectTimer(player.id);
    if (wasDisconnected) this.systemMessage(room, `${player.nickname} reconectou.`);
    this.apply(room, this.deps.engine.onConnectionChange(room));
    if (room.match) this.deps.broadcaster.privateRole(room, player);
    return { room, player, session: creds };
  }

  // ───────────────────────── Saída e conexão ─────────────────────────

  leave(code: string, playerId: string): void {
    const room = this.rooms.get(code);
    if (room) this.removePlayer(room, playerId, 'saiu da sala');
  }

  kick(code: string, hostId: string, targetId: string): void {
    const room = this.requireRoom(code);
    if (room.hostId !== hostId) throw new GameError('not_host');
    if (room.phase !== 'lobby' && room.phase !== 'result') throw new GameError('invalid_phase');
    const target = room.players.get(targetId);
    if (!target || targetId === hostId) throw new GameError('invalid_target');
    if (target.socketId) this.deps.broadcaster.detach(target.socketId, code, 'Você foi removido pelo anfitrião.');
    this.removePlayer(room, targetId, 'foi removido pelo anfitrião');
  }

  /** Socket caiu: mantém o jogador por um período de tolerância. */
  disconnect(code: string, playerId: string, socketId: string): void {
    const room = this.rooms.get(code);
    const player = room?.players.get(playerId);
    if (!room || !player || player.socketId !== socketId) return;
    player.connected = false;
    player.socketId = null;
    player.disconnectedAt = this.deps.clock.now();
    this.startGrace(room, playerId, room.phase === 'lobby' ? RECONNECT_GRACE_MS.lobby : RECONNECT_GRACE_MS.match);
    this.apply(room, this.deps.engine.onConnectionChange(room));
  }

  /** Prazo para o jogador voltar antes de sair da sala. */
  private startGrace(room: Room, playerId: string, grace: number): void {
    this.clearDisconnectTimer(playerId);
    const timer = setTimeout(() => {
      this.disconnectTimers.delete(playerId);
      const current = this.rooms.get(room.code)?.players.get(playerId);
      if (current && !current.connected) this.removePlayer(room, playerId, 'não reconectou a tempo');
    }, grace);
    timer.unref();
    this.disconnectTimers.set(playerId, timer);
  }

  // ───────────────────────── Ações ─────────────────────────

  /** Executa uma ação de jogo validada pelo motor e propaga o resultado. */
  act(code: string, playerId: string, action: (engine: GameEngine, room: Room) => EngineEvent[]): void {
    const room = this.requireRoom(code);
    if (!room.players.has(playerId)) throw new GameError('not_in_room');
    this.apply(room, action(this.deps.engine, room));
  }

  chat(code: string, playerId: string, text: string): void {
    const room = this.requireRoom(code);
    const player = room.players.get(playerId);
    if (!player) throw new GameError('not_in_room');
    this.pushChat(room, {
      id: this.deps.random.uuid(),
      playerId,
      nickname: player.nickname,
      text,
      at: this.deps.clock.now(),
    });
    room.lastActivityAt = this.deps.clock.now();
  }

  /** Reação rápida (emoji) — efêmera, não entra no histórico. */
  react(code: string, playerId: string, emoji: Reaction): void {
    const room = this.requireRoom(code);
    if (!room.players.has(playerId)) throw new GameError('not_in_room');
    this.deps.broadcaster.reaction(room, { playerId, emoji, at: this.deps.clock.now() });
  }

  // ───────────────────────── Internos ─────────────────────────

  private assertCanJoin(room: Room, nickname: string): void {
    if (room.phase !== 'lobby' && room.phase !== 'result') throw new GameError('match_in_progress');
    if (room.players.size >= room.settings.maxPlayers) throw new GameError('room_full');
    const nick = nickname.toLocaleLowerCase('pt-BR');
    if ([...room.players.values()].some((p) => p.nickname.toLocaleLowerCase('pt-BR') === nick)) {
      throw new GameError('nickname_taken');
    }
  }

  private async addPlayer(room: Room, input: CreateRoomInput, socketId: string): Promise<JoinResult> {
    return this.insertPlayer(room, input, socketId, await this.resolveProfile(input.profileToken));
  }

  /** Síncrono de propósito: nada pode entrar entre a checagem e a inserção. */
  private insertPlayer(
    room: Room,
    input: CreateRoomInput,
    socketId: string,
    profile: { id: string | null; progress: Progress | null },
  ): JoinResult {
    const token = generateToken();
    const player: Player = {
      id: this.deps.random.uuid(),
      nickname: input.nickname,
      avatar: input.avatar,
      // Só entra o que o perfil já desbloqueou; convidados ficam com o padrão.
      cosmetics: sanitizeCosmetics(input.cosmetics, profile.progress),
      tokenHash: hashToken(token),
      profileId: profile.id,
      socketId,
      connected: true,
      joinedAt: this.deps.clock.now(),
      disconnectedAt: null,
    };
    room.players.set(player.id, player);
    // Uso de enfeites: conta o que o servidor aceitou (não o que foi pedido).
    for (const event of cosmeticEvents(player.cosmetics)) this.deps.metrics.count(event);
    return { room, player, session: { code: room.code, playerId: player.id, token } };
  }

  /** Perfil vinculado (para estatísticas) e progresso (para as conquistas). */
  private async resolveProfile(token: string | undefined): Promise<{ id: string | null; progress: Progress | null }> {
    if (!token || !this.deps.profiles.enabled) return { id: null, progress: null };
    try {
      const [record, stats, visit] = await Promise.all([
        this.deps.profiles.findByToken(token),
        this.deps.profiles.stats(token),
        this.deps.profiles.markSeen(token),
      ]);
      for (const event of visit) this.deps.metrics.count(event);
      return { id: record?.id ?? null, progress: record && stats ? stats : null };
    } catch (err) {
      this.deps.logger.warn({ err }, 'falha ao resolver perfil; seguindo como convidado');
      return { id: null, progress: null };
    }
  }

  private removePlayer(room: Room, playerId: string, reason: string): void {
    const player = room.players.get(playerId);
    if (!player) return;
    this.clearDisconnectTimer(playerId);
    player.connected = false;
    const events = this.deps.engine.removeFromMatch(room, playerId);
    room.players.delete(playerId);
    room.scores.delete(playerId);

    if (room.players.size === 0) {
      if (events.some((e) => e.type === 'matchAbandoned')) this.deps.metrics.count('match_abandoned');
      this.destroyRoom(room.code);
      return;
    }
    this.systemMessage(room, `${player.nickname} ${reason}.`);
    if (room.hostId === playerId) {
      const next = [...room.players.values()].sort(
        (a, b) => Number(b.connected) - Number(a.connected) || a.joinedAt - b.joinedAt,
      )[0]!;
      room.hostId = next.id;
      this.systemMessage(room, `${next.nickname} agora é o anfitrião.`);
    }
    this.apply(room, events);
  }

  private apply(room: Room, events: EngineEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'system':
          this.systemMessage(room, ev.text);
          break;
        case 'rolesAssigned':
        case 'rolesCleared':
          if (ev.type === 'rolesAssigned') this.deps.metrics.count('match_started');
          for (const p of room.players.values()) this.deps.broadcaster.privateRole(room, p);
          break;
        case 'matchAbandoned':
          this.deps.metrics.count('match_abandoned');
          break;
        case 'matchFinished':
          void this.record(room);
          break;
        case 'say': {
          const p = room.players.get(ev.playerId);
          this.pushChat(room, { id: this.deps.random.uuid(), playerId: ev.playerId, nickname: p?.nickname ?? 'Jogador', text: ev.text, at: this.deps.clock.now() });
          break;
        }
      }
    }
    this.commit(room);
  }

  private commit(room: Room): void {
    room.lastActivityAt = this.deps.clock.now();
    this.scheduleDeadline(room);
    this.deps.broadcaster.roomState(room);
    this.markDirty(room);
  }

  private scheduleDeadline(room: Room): void {
    const existing = this.deadlineTimers.get(room.code);
    if (existing) clearTimeout(existing);
    this.deadlineTimers.delete(room.code);
    const deadline = this.deps.engine.nextDeadline(room);
    if (deadline === null) return;
    const delay = Math.max(0, deadline - this.deps.clock.now()) + 25;
    const timer = setTimeout(() => {
      this.deadlineTimers.delete(room.code);
      if (this.rooms.get(room.code) !== room) return;
      try {
        this.apply(room, this.deps.engine.handleDeadline(room));
      } catch (err) {
        this.deps.logger.error({ err, room: room.code }, 'erro ao processar prazo');
      }
    }, delay);
    timer.unref();
    this.deadlineTimers.set(room.code, timer);
  }

  private async record(room: Room): Promise<void> {
    const match = room.match;
    if (!match?.result || match.recorded) return;
    match.recorded = true;
    this.deps.metrics.count('match_completed');
    const r = match.result;
    // G-02: partida curta vale na sala, mas não entra no perfil nem no histórico.
    // (Resultado antigo, de antes da regra, não tem o campo: conta como sempre contou.)
    if (r.countsForProfile === false) return;
    const askedNew = askedNewCounts(match.history);
    try {
      await this.deps.recorder.record({
        id: match.id,
        roomCode: room.code,
        location: r.location,
        mode: room.settings.mode,
        winner: r.winner,
        reason: r.reason,
        spyCount: match.spyIds.size,
        questions: r.stats.questions,
        votingRounds: r.stats.votingRounds,
        durationSec: r.stats.durationSec,
        startedAt: new Date(match.createdAt),
        participants: match.originalParticipants.map((p) => {
          const wasSpy = match.spyIds.has(p.id);
          const fresh = askedNew[p.id] ?? 0;
          const vote = r.votes[p.id];
          return {
            ...p,
            wasSpy,
            won: (r.winner === 'spies') === wasSpy,
            votedSpy: !wasSpy && !!vote && match.spyIds.has(vote),
            lastChanceHit: wasSpy && r.reason === 'spy_last_guess' && r.accusedId === p.id,
            askedNew: fresh,
          };
        }),
      });
    } catch (err) {
      this.deps.logger.error({ err, room: room.code }, 'falha ao registrar partida');
    }
  }

  private systemMessage(room: Room, text: string): void {
    this.pushChat(room, {
      id: this.deps.random.uuid(),
      playerId: 'system',
      nickname: 'KAIZZE',
      text,
      at: this.deps.clock.now(),
      system: true,
    });
  }

  private pushChat(room: Room, msg: ChatMessage): void {
    room.chat.push(msg);
    if (room.chat.length > LIMITS.chatHistory) room.chat.splice(0, room.chat.length - LIMITS.chatHistory);
    this.deps.broadcaster.chat(room, msg);
    this.markDirty(room);
  }

  private requireRoom(code: string): Room {
    const room = this.rooms.get(code);
    if (!room) throw new GameError('room_not_found');
    return room;
  }

  private clearDisconnectTimer(playerId: string): void {
    const t = this.disconnectTimers.get(playerId);
    if (t) clearTimeout(t);
    this.disconnectTimers.delete(playerId);
  }

  private destroyRoom(code: string): void {
    const t = this.deadlineTimers.get(code);
    if (t) clearTimeout(t);
    this.deadlineTimers.delete(code);
    const room = this.rooms.get(code);
    // Sala fechada no meio da partida (todos saíram ou ficou parada): partida abandonada.
    if (room?.match && !room.match.result) this.deps.metrics.count('match_abandoned');
    room?.players.forEach((p) => this.clearDisconnectTimer(p.id));
    this.rooms.delete(code);
    this.dirty.delete(code);
    if (this.deps.roomStore.enabled) void this.deps.roomStore.remove(code).catch(() => undefined);
    this.deps.logger.info({ room: code }, 'sala encerrada');
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_ALPHABET[this.deps.random.int(ROOM_CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new GameError('internal', 'Não foi possível gerar um código de sala.');
  }

  private sweep(): void {
    const now = this.deps.clock.now();
    for (const room of this.rooms.values()) {
      const anyoneOnline = [...room.players.values()].some((p) => p.connected);
      const idle = now - room.lastActivityAt;
      if ((!anyoneOnline && idle > IDLE_ROOM_TTL_MS) || now - room.createdAt > MAX_ROOM_AGE_MS) {
        // Quem ainda está conectado fica sabendo, em vez de receber "sala não encontrada" (KZ-005).
        for (const p of room.players.values()) {
          if (p.socketId) this.deps.broadcaster.detach(p.socketId, room.code, 'A sala foi encerrada depois de 12 horas. Crie uma nova para continuar jogando.');
        }
        this.destroyRoom(room.code);
      }
    }
    // Fotos antigas (salas que nunca foram retomadas) saem do banco de vez em quando.
    if (this.deps.roomStore.enabled && now - this.lastPurge > 30 * 60_000) {
      this.lastPurge = now;
      void this.deps.roomStore.purge(new Date(now - RESTORE_MAX_AGE_MS)).catch(() => undefined);
    }
  }
}
