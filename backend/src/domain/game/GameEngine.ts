import {
  LAST_CHANCE_MS,
  REVEAL_TIMEOUT_MS,
  CHAMPIONS,
  CHAMPION_POOL_SIZE,
  SCORING,
  countsForProfile,
  maxSpiesFor,
  type ExchangeEntry,
  type MatchResult,
  type ResultReason,
  type SettingsPatch,
  type VoteTallyEntry,
  type Winner,
} from '@kaizze/shared';
import { GameError } from '../../lib/errors';
import { pick, shuffle, type Clock, type Random } from '../../lib/runtime';
import type { LocationCatalog } from '../locations/LocationCatalog';
import type { Match, Room, Voting } from './model';
import { applySettingsPatch, customLocationsOf } from './settings';

/** Máximo de trocas guardadas por partida (memória limitada). */
const HISTORY_MAX = 100;

/** Efeitos colaterais que o motor pede para a camada de serviço executar. */
export type EngineEvent =
  | { type: 'system'; text: string }
  | { type: 'rolesAssigned' }
  | { type: 'rolesCleared' }
  | { type: 'matchFinished' }
  /** A partida acabou sem resultado (encerrada pelo anfitrião ou sem jogadores suficientes). */
  | { type: 'matchAbandoned' }
  /** Fala de um jogador no canal da sala (modo texto). */
  | { type: 'say'; playerId: string; text: string };

/**
 * Motor de regras do KAIZZE. Opera sobre o estado da sala em memória,
 * valida toda ação e é a autoridade sobre o andamento da partida.
 * Não conhece Socket.IO, HTTP ou banco de dados.
 */
export class GameEngine {
  constructor(
    private readonly catalog: LocationCatalog,
    private readonly random: Random,
    private readonly clock: Clock,
  ) {}

  // ───────────────────────── Sala ─────────────────────────

  updateSettings(room: Room, playerId: string, patch: SettingsPatch): EngineEvent[] {
    this.requireHost(room, playerId);
    this.requirePhase(room, 'lobby', 'result');
    room.settings = applySettingsPatch(room.settings, patch, {
      catalog: this.catalog,
      currentPlayers: room.players.size,
    });
    return [];
  }

  // ───────────────────────── Início ─────────────────────────

  startMatch(room: Room, playerId: string): EngineEvent[] {
    this.requireHost(room, playerId);
    this.requirePhase(room, 'lobby', 'result');

    const players = [...room.players.values()];
    if (players.some((p) => !p.connected)) {
      throw new GameError('invalid_phase', 'Aguarde todos os jogadores reconectarem.');
    }
    if (players.length < 3) {
      throw new GameError('not_enough_players', 'São necessários pelo menos 3 jogadores.');
    }

    // No modo "Campeão secreto" o segredo é um campeão de LoL; nos outros, um local.
    const pool =
      room.settings.mode === 'champions'
        ? CHAMPIONS
        : [...this.catalog.inCategories(room.settings.categories), ...customLocationsOf(room.settings)];
    if (pool.length === 0) throw new GameError('invalid_payload', 'Nenhum local nas categorias selecionadas.');

    const now = this.clock.now();
    const fair = room.settings.fairDraw;
    // Sorteio equilibrado: os locais recentes ficam de fora enquanto houver outros.
    const recent = new Set(room.draw.recentLocations);
    const fresh = fair ? pool.filter((l) => !recent.has(l.id)) : pool;
    const location = pick(fresh.length ? fresh : pool, this.random);
    // A lista da partida tem o local secreto + outros sorteados, até poolSize.
    // Campeões: sempre 24, sorteados de novo a cada partida entre o elenco todo.
    const listSize = room.settings.mode === 'champions' ? CHAMPION_POOL_SIZE : room.settings.poolSize;
    const decoys = shuffle(
      pool.filter((l) => l.id !== location.id),
      this.random,
    ).slice(0, Math.max(0, listSize - 1));
    const matchPool = [location, ...decoys];
    const ids = players.map((p) => p.id);
    const spyCount = Math.min(room.settings.spyCount, maxSpiesFor(ids.length));
    const spyIds = new Set(fair ? this.weightedSpies(room, ids, spyCount) : shuffle(ids, this.random).slice(0, spyCount));
    this.rememberDraw(room, ids, spyIds, location.id, pool.length);

    const characters = new Map<string, string | null>();
    const roles = shuffle(location.roles, this.random);
    let r = 0;
    for (const id of ids) {
      if (spyIds.has(id)) continue;
      characters.set(id, room.settings.mode === 'classic' ? (roles[r++ % roles.length] ?? null) : null);
    }

    room.match = {
      id: this.random.uuid(),
      location,
      pool: matchPool.map((l) => ({ id: l.id, name: l.name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      spyIds,
      characters,
      participantIds: shuffle(ids, this.random),
      originalParticipants: players.map((p) => ({ id: p.id, nickname: p.nickname, profileId: p.profileId })),
      readyIds: new Set(),
      revealEndsAt: now + REVEAL_TIMEOUT_MS,
      createdAt: now,
      investigationStartedAt: null,
      endsAt: null,
      remainingMs: room.settings.roundMinutes * 60_000,
      turn: null,
      history: [],
      questions: 0,
      voting: null,
      votingRounds: 0,
      earlyVotes: 0,
      earlyVoteUsedBy: new Set(),
      lastChance: null,
      lastVotes: new Map(),
      result: null,
      recorded: false,
    };
    room.phase = 'reveal';
    return [{ type: 'system', text: 'Partida iniciada. Revele seu papel com discrição.' }, { type: 'rolesAssigned' }];
  }

  markReady(room: Room, playerId: string): EngineEvent[] {
    this.requirePhase(room, 'reveal');
    const match = this.requireParticipant(room, playerId);
    match.readyIds.add(playerId);
    return this.allConnectedReady(room, match) ? this.beginInvestigation(room, match) : [];
  }

  // ───────────────────────── Turnos ─────────────────────────

  ask(room: Room, playerId: string, targetId: string, text?: string): EngineEvent[] {
    this.requirePhase(room, 'investigation');
    const match = this.requireParticipant(room, playerId);
    const turn = match.turn!;
    if (turn.askerId !== playerId) throw new GameError('not_your_turn');
    if (turn.targetId) throw new GameError('invalid_phase', 'Aguarde a resposta antes de outra pergunta.');
    if (targetId === playerId || !match.participantIds.includes(targetId)) throw new GameError('invalid_target');
    if (!room.players.get(targetId)?.connected) throw new GameError('invalid_target', 'Esse jogador está desconectado.');
    if (match.participantIds.length > 3 && targetId === turn.previousAskerId) {
      throw new GameError('invalid_target', 'Você não pode devolver a pergunta para quem acabou de te perguntar.');
    }
    if (room.settings.textMode && !text) throw new GameError('invalid_payload', 'Escreva a sua pergunta.');
    turn.targetId = targetId;
    turn.question = room.settings.textMode ? text! : null;
    match.questions += 1;
    this.resetTurnTimer(room, match);
    if (!turn.question) return [];
    const to = room.players.get(targetId)?.nickname ?? 'alguém';
    return [{ type: 'say', playerId, text: `❓ Para ${to}: ${turn.question}` }];
  }

  answered(room: Room, playerId: string, text?: string): EngineEvent[] {
    this.requirePhase(room, 'investigation');
    const match = this.requireParticipant(room, playerId);
    const turn = match.turn!;
    if (!turn.targetId) throw new GameError('invalid_phase', 'Nenhuma pergunta em andamento.');
    if (![turn.targetId, turn.askerId, room.hostId].includes(playerId)) throw new GameError('not_your_turn');
    // No modo texto, quem responde escreve; quem perguntou ou o anfitrião
    // ainda podem encerrar a vez sem texto (ex.: jogador ausente).
    const isTarget = playerId === turn.targetId;
    if (room.settings.textMode && isTarget && !text) throw new GameError('invalid_payload', 'Escreva a sua resposta.');
    const answer = room.settings.textMode && isTarget ? text! : null;
    const events: EngineEvent[] = answer ? [{ type: 'say', playerId, text: `💬 ${answer}` }] : [];
    if (turn.question) {
      turn.lastExchange = { askerId: turn.askerId, targetId: turn.targetId, question: turn.question, answer };
    }
    this.recordExchange(match, 'answered', answer);
    turn.question = null;
    turn.previousAskerId = turn.askerId;
    turn.askerId = turn.targetId;
    turn.targetId = null;
    this.advanceTurnCounter(match);
    this.resetTurnTimer(room, match);
    return events;
  }

  pass(room: Room, playerId: string): EngineEvent[] {
    this.requirePhase(room, 'investigation');
    const match = this.requireParticipant(room, playerId);
    const turn = match.turn!;
    const askerOffline = !room.players.get(turn.askerId)?.connected;
    if (turn.askerId !== playerId && room.hostId !== playerId && !askerOffline) {
      throw new GameError('not_your_turn');
    }
    const from = room.players.get(turn.askerId)?.nickname ?? 'Jogador';
    turn.askerId = this.nextConnected(room, match, turn.askerId);
    turn.targetId = null;
    turn.question = null;
    turn.previousAskerId = null;
    this.advanceTurnCounter(match);
    this.resetTurnTimer(room, match);
    return [{ type: 'system', text: `${from} passou a vez.` }];
  }

  // ───────────────────────── Votação ─────────────────────────

  callVote(room: Room, playerId: string): EngineEvent[] {
    this.requirePhase(room, 'investigation');
    const match = this.requireParticipant(room, playerId);
    if (!room.settings.allowEarlyVote) throw new GameError('early_vote_disabled');
    if (match.earlyVoteUsedBy.has(playerId)) throw new GameError('early_vote_used');
    match.earlyVoteUsedBy.add(playerId);
    match.earlyVotes += 1;
    const name = room.players.get(playerId)?.nickname ?? 'Alguém';
    return [
      { type: 'system', text: `${name} convocou uma votação antecipada.` },
      ...this.startVoting(room, match, 'early', [...match.participantIds], 1, playerId),
    ];
  }

  vote(room: Room, playerId: string, targetId: string): EngineEvent[] {
    this.requirePhase(room, 'voting');
    const match = this.requireParticipant(room, playerId);
    const voting = match.voting!;
    if (!voting.voterIds.includes(playerId)) throw new GameError('invalid_phase', 'Você não participa desta votação.');
    if (voting.votes.has(playerId)) throw new GameError('already_voted');
    if (targetId === playerId) throw new GameError('invalid_target', 'Você não pode votar em si mesmo.');
    if (!voting.candidates.includes(targetId)) throw new GameError('invalid_target');
    voting.votes.set(playerId, targetId);
    return this.allConnectedVoted(room, voting) ? this.closeVoting(room, match) : [];
  }

  guess(room: Room, playerId: string, locationId: string): EngineEvent[] {
    this.requirePhase(room, 'investigation', 'last_chance');
    const match = this.requireParticipant(room, playerId);
    if (!match.spyIds.has(playerId)) throw new GameError('not_spy');
    if (!match.pool.some((l) => l.id === locationId)) throw new GameError('invalid_payload', 'Local fora da lista.');
    const correct = locationId === match.location.id;

    if (room.phase === 'last_chance') {
      const last = match.lastChance!;
      if (last.spyId !== playerId) throw new GameError('not_spy', 'Apenas o espião acusado pode tentar agora.');
      return this.finish(room, match, correct ? 'spies' : 'investigators', correct ? 'spy_last_guess' : 'spy_caught', {
        accusedId: last.accusedId,
        guessedLocationId: locationId,
      });
    }
    return this.finish(room, match, correct ? 'spies' : 'investigators', correct ? 'spy_guessed' : 'spy_wrong_guess', {
      guessedLocationId: locationId,
    });
  }

  // ───────────────────────── Encerramento ─────────────────────────

  cancelMatch(room: Room, playerId: string): EngineEvent[] {
    this.requireHost(room, playerId);
    this.requirePhase(room, 'reveal', 'investigation', 'voting', 'last_chance');
    return this.resetToLobby(room, 'O anfitrião encerrou a partida.');
  }

  resetScores(room: Room, playerId: string): EngineEvent[] {
    this.requireHost(room, playerId);
    this.requirePhase(room, 'lobby', 'result');
    room.scores.clear();
    return [{ type: 'system', text: 'O anfitrião zerou o placar.' }];
  }

  toLobby(room: Room, playerId: string): EngineEvent[] {
    this.requireHost(room, playerId);
    this.requirePhase(room, 'result');
    return this.resetToLobby(room, null);
  }

  // ───────────────────────── Tempo e conexões ─────────────────────────

  nextDeadline(room: Room): number | null {
    const m = room.match;
    if (!m) return null;
    switch (room.phase) {
      case 'reveal':
        return m.revealEndsAt;
      case 'investigation': {
        const t = m.turn?.endsAt ?? null;
        if (m.endsAt === null) return t;
        return t === null ? m.endsAt : Math.min(m.endsAt, t);
      }
      case 'voting':
        return m.voting?.endsAt ?? null;
      case 'last_chance':
        return m.lastChance?.endsAt ?? null;
      default:
        return null;
    }
  }

  handleDeadline(room: Room): EngineEvent[] {
    const match = room.match;
    const deadline = this.nextDeadline(room);
    if (!match || deadline === null || this.clock.now() < deadline) return [];
    switch (room.phase) {
      case 'reveal':
        return this.beginInvestigation(room, match);
      case 'investigation':
        if (match.endsAt !== null && this.clock.now() >= match.endsAt) {
          return [
            { type: 'system', text: 'O tempo acabou. Votação final!' },
            ...this.startVoting(room, match, 'final', [...match.participantIds], 1, null),
          ];
        }
        return this.turnTimeout(room, match);
      case 'voting':
        return this.closeVoting(room, match);
      case 'last_chance':
        return [
          { type: 'system', text: 'O tempo da última chance acabou.' },
          ...this.finish(room, match, 'investigators', 'spy_caught', { accusedId: match.lastChance!.accusedId }),
        ];
      default:
        return [];
    }
  }

  /** Reavalia condições que dependem de quem está conectado. */
  onConnectionChange(room: Room): EngineEvent[] {
    const match = room.match;
    if (!match) return [];
    if (room.phase === 'reveal' && this.allConnectedReady(room, match)) return this.beginInvestigation(room, match);
    if (room.phase === 'voting' && match.voting && this.allConnectedVoted(room, match.voting)) {
      return this.closeVoting(room, match);
    }
    return [];
  }

  /** Remove definitivamente um jogador de uma partida em andamento (desistência). */
  removeFromMatch(room: Room, playerId: string): EngineEvent[] {
    const match = room.match;
    if (!match || room.phase === 'result' || !match.participantIds.includes(playerId)) return [];

    if (room.phase === 'last_chance' && match.lastChance?.spyId === playerId) {
      return this.finish(room, match, 'investigators', 'spy_caught', { accusedId: match.lastChance.accusedId });
    }

    const nextAsker = match.turn?.askerId === playerId ? this.nextConnected(room, match, playerId) : null;
    match.participantIds = match.participantIds.filter((id) => id !== playerId);
    match.readyIds.delete(playerId);

    const remainingSpies = match.participantIds.filter((id) => match.spyIds.has(id));
    if (remainingSpies.length === 0) {
      return this.finish(room, match, 'investigators', 'spy_left', {});
    }
    if (match.participantIds.length < 3) {
      return this.resetToLobby(room, 'Partida cancelada: jogadores insuficientes após desistências.');
    }

    if (match.turn) {
      if (nextAsker) {
        match.turn.askerId = nextAsker === playerId ? match.participantIds[0]! : nextAsker;
        match.turn.targetId = null;
        match.turn.question = null;
        this.resetTurnTimer(room, match);
      }
      if (match.turn.targetId === playerId) {
        match.turn.targetId = null;
        match.turn.question = null;
      }
      if (match.turn.previousAskerId === playerId) match.turn.previousAskerId = null;
    }

    const voting = match.voting;
    if (voting) {
      voting.voterIds = voting.voterIds.filter((id) => id !== playerId);
      voting.candidates = voting.candidates.filter((id) => id !== playerId);
      voting.votes.delete(playerId);
      for (const [voter, target] of voting.votes) if (target === playerId) voting.votes.delete(voter);
    }
    return this.onConnectionChange(room);
  }

  // ───────────────────────── Internos ─────────────────────────

  private beginInvestigation(room: Room, match: Match): EngineEvent[] {
    const now = this.clock.now();
    room.phase = 'investigation';
    match.investigationStartedAt = now;
    match.endsAt = now + match.remainingMs;
    const connected = match.participantIds.filter((id) => room.players.get(id)?.connected);
    const askerId = pick(connected.length ? connected : match.participantIds, this.random);
    match.turn = { askerId, targetId: null, previousAskerId: null, turnCount: 0, round: 1, endsAt: null, question: null, lastExchange: null };
    this.resetTurnTimer(room, match);
    const name = room.players.get(askerId)?.nickname ?? 'Alguém';
    return [{ type: 'system', text: `Investigação aberta. ${name} faz a primeira pergunta.` }];
  }

  private startVoting(
    room: Room,
    match: Match,
    kind: Voting['kind'],
    candidates: string[],
    round: number,
    calledBy: string | null,
  ): EngineEvent[] {
    const now = this.clock.now();
    if (match.endsAt !== null) {
      match.remainingMs = Math.max(0, match.endsAt - now);
      match.endsAt = null;
    }
    match.voting = {
      kind,
      round,
      calledBy,
      candidates,
      voterIds: match.participantIds.filter((id) => room.players.get(id)?.connected),
      votes: new Map(),
      endsAt: now + room.settings.voteSeconds * 1000,
    };
    match.votingRounds += 1;
    if (match.turn) match.turn.endsAt = null;
    room.phase = 'voting';
    return [];
  }

  private closeVoting(room: Room, match: Match): EngineEvent[] {
    const voting = match.voting!;
    match.lastVotes = new Map(voting.votes);

    const counts = new Map<string, number>(voting.candidates.map((id) => [id, 0]));
    for (const target of voting.votes.values()) counts.set(target, (counts.get(target) ?? 0) + 1);
    const max = Math.max(0, ...counts.values());

    if (max === 0) {
      return voting.kind === 'early'
        ? this.resumeInvestigation(room, match, 'Ninguém votou. A investigação continua.')
        : this.finish(room, match, 'spies', 'no_consensus', {});
    }

    const top = [...counts.entries()].filter(([, c]) => c === max).map(([id]) => id);
    if (top.length === 1) {
      const accusedId = top[0]!;
      // G-01: na votação antecipada, acusar exige mais da metade de quem
      // está votando. Sem isso, um voto sozinho (às vezes o do próprio espião)
      // encerrava a partida enquanto os outros ainda pensavam. Quem caiu e
      // não voltou deixa de contar, como no fechamento da votação.
      const electorate = voting.voterIds.filter((id) => voting.votes.has(id) || this.counts(room, id)).length;
      if (voting.kind === 'early' && max * 2 <= electorate) {
        return this.resumeInvestigation(room, match, 'Ninguém teve mais da metade dos votos. A investigação continua.');
      }
      const caught = match.spyIds.has(accusedId);
      if (caught && room.settings.spyLastChance) return this.startLastChance(room, match, accusedId);
      return this.finish(room, match, caught ? 'investigators' : 'spies', caught ? 'spy_caught' : 'wrong_accusation', {
        accusedId,
      });
    }

    if (room.settings.tieRule === 'revote' && voting.round === 1) {
      const names = top.map((id) => room.players.get(id)?.nickname).join(', ');
      return [
        { type: 'system', text: `Empate entre ${names}. Nova votação entre os empatados.` },
        ...this.startVoting(room, match, voting.kind, top, 2, voting.calledBy),
      ];
    }
    return voting.kind === 'early'
      ? this.resumeInvestigation(room, match, 'A votação terminou empatada. A investigação continua.')
      : this.finish(room, match, 'spies', 'no_consensus', {});
  }

  private startLastChance(room: Room, match: Match, spyId: string): EngineEvent[] {
    match.voting = null;
    match.lastChance = { spyId, accusedId: spyId, endsAt: this.clock.now() + LAST_CHANCE_MS };
    room.phase = 'last_chance';
    const name = room.players.get(spyId)?.nickname ?? 'O acusado';
    return [{ type: 'system', text: `${name} era o espião! Última chance de adivinhar o local.` }];
  }

  private resumeInvestigation(room: Room, match: Match, message: string): EngineEvent[] {
    match.voting = null;
    if (match.remainingMs <= 0) {
      return [
        { type: 'system', text: message },
        ...this.startVoting(room, match, 'final', [...match.participantIds], 1, null),
      ];
    }
    room.phase = 'investigation';
    match.endsAt = this.clock.now() + match.remainingMs;
    this.resetTurnTimer(room, match);
    return [{ type: 'system', text: message }];
  }

  private finish(
    room: Room,
    match: Match,
    winner: Winner,
    reason: ResultReason,
    extra: { accusedId?: string; guessedLocationId?: string },
  ): EngineEvent[] {
    const now = this.clock.now();
    const durationSec = Math.round((now - (match.investigationStartedAt ?? match.createdAt)) / 1000);
    const counts = new Map<string, number>();
    for (const target of match.lastVotes.values()) counts.set(target, (counts.get(target) ?? 0) + 1);
    const tally: VoteTallyEntry[] = match.originalParticipants
      .map((p) => ({ playerId: p.id, votes: counts.get(p.id) ?? 0 }))
      .sort((a, b) => b.votes - a.votes);

    const result: MatchResult = {
      winner,
      reason,
      spyIds: [...match.spyIds],
      location: {
        id: match.location.id,
        name: match.location.name,
        category: this.catalog.categoryOf(match.location),
      },
      accusedId: extra.accusedId ?? null,
      guessedLocationId: extra.guessedLocationId ?? null,
      tally,
      votes: Object.fromEntries(match.lastVotes),
      points: this.scorePoints(room, match, winner, reason),
      stats: {
        durationSec,
        questions: match.questions,
        turns: match.turn?.turnCount ?? 0,
        rounds: match.turn?.round ?? 1,
        votingRounds: match.votingRounds,
        earlyVotes: match.earlyVotes,
      },
      countsForProfile: countsForProfile(durationSec, match.questions),
    };
    match.result = result;
    for (const [id, pts] of Object.entries(result.points)) room.scores.set(id, (room.scores.get(id) ?? 0) + pts);
    match.voting = null;
    match.lastChance = null;
    match.endsAt = null;
    room.phase = 'result';
    const label = winner === 'investigators' ? 'Os investigadores venceram.' : 'O espião venceu.';
    return [{ type: 'system', text: label }, { type: 'matchFinished' }];
  }

  /** Pontos da partida — apenas para quem ainda está na sala. */
  private scorePoints(room: Room, match: Match, winner: Winner, reason: ResultReason): Record<string, number> {
    const points: Record<string, number> = {};
    const present = match.originalParticipants.map((p) => p.id).filter((id) => room.players.has(id));
    if (winner === 'spies') {
      const guessed = reason === 'spy_guessed' || reason === 'spy_last_guess';
      for (const id of present) {
        if (match.spyIds.has(id)) points[id] = guessed ? SCORING.spyGuess : SCORING.spySurvives;
      }
    } else {
      for (const id of present) {
        if (match.spyIds.has(id)) continue;
        let pts = SCORING.investigatorWin;
        const voted = match.lastVotes.get(id);
        if (reason === 'spy_caught' && voted && match.spyIds.has(voted)) pts += SCORING.correctVote;
        points[id] = pts;
      }
    }
    return points;
  }

  private resetToLobby(room: Room, message: string | null): EngineEvent[] {
    const abandoned = !!room.match && !room.match.result;
    room.match = null;
    room.phase = 'lobby';
    const events: EngineEvent[] = [{ type: 'rolesCleared' }];
    if (abandoned) events.push({ type: 'matchAbandoned' });
    if (message) events.unshift({ type: 'system', text: message });
    return events;
  }

  /** Reinicia o tempo da vez atual (se a sala usa limite de tempo). */
  private resetTurnTimer(room: Room, match: Match): void {
    if (!match.turn) return;
    const s = room.settings.turnSeconds;
    match.turn.endsAt = s > 0 && room.phase === 'investigation' ? this.clock.now() + s * 1000 : null;
  }

  /** Tempo da vez esgotado: a resposta conta como dada, ou a vez passa adiante. */
  private turnTimeout(room: Room, match: Match): EngineEvent[] {
    const turn = match.turn!;
    const who = room.players.get(turn.targetId ?? turn.askerId)?.nickname ?? 'Alguém';
    if (turn.targetId) {
      if (turn.question) turn.lastExchange = { askerId: turn.askerId, targetId: turn.targetId, question: turn.question, answer: null };
      this.recordExchange(match, 'timeout', null);
      turn.question = null;
      turn.previousAskerId = turn.askerId;
      turn.askerId = turn.targetId;
      turn.targetId = null;
    } else {
      turn.askerId = this.nextConnected(room, match, turn.askerId);
      turn.previousAskerId = null;
    }
    this.advanceTurnCounter(match);
    this.resetTurnTimer(room, match);
    return [{ type: 'system', text: `Tempo esgotado para ${who}. A vez seguiu.` }];
  }

  /**
   * Peso de cada jogador no sorteio do espião: quem foi espião na partida
   * anterior tem chance bem menor, na penúltima um pouco menor, e quem já
   * jogou algumas partidas sem nunca ser espião ganha um pouco mais.
   * Continua aleatório: só deixa sequências longas improváveis.
   */
  private spyWeight(room: Room, id: string): number {
    const m = room.draw.matches;
    const last = room.draw.lastSpyAt.get(id);
    if (last === m - 1) return 30;
    if (last === m - 2) return 65;
    if (last === undefined && (room.draw.played.get(id) ?? 0) >= 2) return 140;
    return 100;
  }

  private weightedSpies(room: Room, ids: string[], count: number): string[] {
    const left = [...ids];
    const chosen: string[] = [];
    while (chosen.length < count && left.length) {
      const weights = left.map((id) => this.spyWeight(room, id));
      let r = this.random.int(weights.reduce((a, b) => a + b, 0));
      let i = 0;
      while (r >= weights[i]!) r -= weights[i++]!;
      chosen.push(left.splice(i, 1)[0]!);
    }
    return chosen;
  }

  private rememberDraw(room: Room, ids: string[], spyIds: Set<string>, locationId: string, poolSize: number): void {
    const d = room.draw;
    for (const id of ids) d.played.set(id, (d.played.get(id) ?? 0) + 1);
    for (const id of spyIds) d.lastSpyAt.set(id, d.matches);
    d.matches += 1;
    d.recentLocations.push(locationId);
    // Evita repetir até metade da lista (no máximo os últimos 10).
    const keep = Math.min(10, Math.floor(poolSize / 2));
    if (d.recentLocations.length > keep) d.recentLocations.splice(0, d.recentLocations.length - keep);
  }

  /** Guarda a troca que acabou de terminar (chamar antes de avançar a vez). */
  private recordExchange(match: Match, outcome: ExchangeEntry['outcome'], answer: string | null): void {
    const turn = match.turn!;
    if (!turn.targetId) return;
    match.history.push({
      round: turn.round,
      askerId: turn.askerId,
      targetId: turn.targetId,
      question: turn.question,
      answer,
      outcome,
      at: this.clock.now(),
    });
    if (match.history.length > HISTORY_MAX) match.history.splice(0, match.history.length - HISTORY_MAX);
  }

  private advanceTurnCounter(match: Match): void {
    const turn = match.turn!;
    turn.turnCount += 1;
    turn.round = Math.floor(turn.turnCount / Math.max(1, match.participantIds.length)) + 1;
  }

  private nextConnected(room: Room, match: Match, fromId: string): string {
    const order = match.participantIds;
    const start = order.indexOf(fromId);
    for (let i = 1; i <= order.length; i++) {
      const candidate = order[(start + i + order.length) % order.length]!;
      if (candidate !== fromId && room.players.get(candidate)?.connected) return candidate;
    }
    return fromId;
  }

  /**
   * Quem conta para "todos prontos" e "todos votaram": os conectados e, logo
   * depois de um reinício, também quem ainda está voltando (KZ-003). Sem
   * isso, o primeiro a reconectar encerrava a votação sozinho.
   */
  private counts(room: Room, id: string): boolean {
    const player = room.players.get(id);
    if (!player) return false;
    return player.connected || (room.holdUntil ?? 0) > this.clock.now();
  }

  private allConnectedReady(room: Room, match: Match): boolean {
    const present = match.participantIds.filter((id) => this.counts(room, id));
    return present.length > 0 && present.every((id) => match.readyIds.has(id));
  }

  private allConnectedVoted(room: Room, voting: Voting): boolean {
    const eligible = voting.voterIds.filter((id) => this.counts(room, id));
    return eligible.every((id) => voting.votes.has(id));
  }

  private requireHost(room: Room, playerId: string): void {
    if (room.hostId !== playerId) throw new GameError('not_host');
  }

  private requirePhase(room: Room, ...phases: Room['phase'][]): void {
    if (!phases.includes(room.phase)) throw new GameError('invalid_phase');
  }

  private requireParticipant(room: Room, playerId: string): Match {
    const match = room.match;
    if (!match || !match.participantIds.includes(playerId)) {
      throw new GameError('invalid_phase', 'Você não participa desta partida.');
    }
    return match;
  }
}
