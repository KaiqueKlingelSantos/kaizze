import { describe, expect, it } from 'vitest';
import { toPrivateRole, toPublicState } from '../src/domain/game/serializer';
import { GameError } from '../src/lib/errors';
import { setupRoom, startInvestigation } from './helpers';

const expectCode = (fn: () => unknown, code: string) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(GameError);
    expect((e as GameError).code).toBe(code);
    return;
  }
  throw new Error(`esperava GameError ${code}`);
};

describe('início da partida', () => {
  it('exige anfitrião e pelo menos 3 jogadores', () => {
    const ctx = setupRoom(2);
    expectCode(() => ctx.engine.startMatch(ctx.room, ctx.ids[1]!), 'not_host');
    expectCode(() => ctx.engine.startMatch(ctx.room, ctx.room.hostId), 'not_enough_players');
  });

  it('sorteia um local das categorias escolhidas e a quantidade certa de espiões', () => {
    const ctx = setupRoom(8);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { categories: ['ficticios'], spyCount: 2 });
    ctx.engine.startMatch(ctx.room, ctx.room.hostId);
    const m = ctx.room.match!;
    expect(m.location.categoryId).toBe('ficticios');
    expect(m.spyIds.size).toBe(2);
    expect(ctx.room.phase).toBe('reveal');
    expect(m.pool.length).toBe(10);
  });

  it('limita espiões pelo número real de jogadores', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { spyCount: 2 });
    ctx.engine.startMatch(ctx.room, ctx.room.hostId);
    expect(ctx.room.match!.spyIds.size).toBe(1);
  });

  it('modo sem funções não atribui personagens', () => {
    const ctx = setupRoom(5);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { mode: 'no_roles' });
    ctx.engine.startMatch(ctx.room, ctx.room.hostId);
    const m = ctx.room.match!;
    for (const id of ctx.ids) {
      const role = toPrivateRole(m, id, ctx.catalog)!;
      if (role.role === 'investigator') expect(role.character).toBeNull();
    }
  });

  it('a investigação começa quando todos estão prontos ou no tempo limite', () => {
    const ctx = setupRoom(3);
    ctx.engine.startMatch(ctx.room, ctx.room.hostId);
    ctx.engine.markReady(ctx.room, ctx.ids[0]!);
    expect(ctx.room.phase).toBe('reveal');
    ctx.clock.advance(91_000);
    ctx.engine.handleDeadline(ctx.room);
    expect(ctx.room.phase).toBe('investigation');
    expect(ctx.room.match!.turn).not.toBeNull();
  });
});

describe('validação de configurações', () => {
  it('rejeita valores fora dos limites e categorias inexistentes', () => {
    const ctx = setupRoom(3);
    const host = ctx.room.hostId;
    expectCode(() => ctx.engine.updateSettings(ctx.room, host, { maxPlayers: 11 }), 'invalid_payload');
    expectCode(() => ctx.engine.updateSettings(ctx.room, host, { roundMinutes: 1 }), 'invalid_payload');
    expectCode(() => ctx.engine.updateSettings(ctx.room, host, { categories: ['nao-existe'] }), 'invalid_payload');
    expectCode(() => ctx.engine.updateSettings(ctx.room, host, { maxPlayers: 4, spyCount: 2 }), 'invalid_payload');
    expectCode(() => ctx.engine.updateSettings(ctx.room, ctx.ids[1]!, { roundMinutes: 5 }), 'not_host');
  });

  it('não permite reduzir o limite abaixo dos jogadores presentes', () => {
    const ctx = setupRoom(6);
    expectCode(() => ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { maxPlayers: 5 }), 'invalid_payload');
  });
});

describe('turnos', () => {
  it('somente quem está com a vez pergunta, e o alvo vira o próximo a perguntar', () => {
    const ctx = setupRoom(5);
    const m = startInvestigation(ctx);
    const asker = m.turn!.askerId;
    const other = ctx.ids.find((id) => id !== asker)!;
    expectCode(() => ctx.engine.ask(ctx.room, other, asker), 'not_your_turn');
    expectCode(() => ctx.engine.ask(ctx.room, asker, asker), 'invalid_target');
    ctx.engine.ask(ctx.room, asker, other);
    expect(m.turn!.targetId).toBe(other);
    ctx.engine.answered(ctx.room, other);
    expect(m.turn!.askerId).toBe(other);
    expect(m.turn!.previousAskerId).toBe(asker);
    expectCode(() => ctx.engine.ask(ctx.room, other, asker), 'invalid_target');
    expect(m.questions).toBe(1);
  });

  it('passar a vez avança para o próximo jogador conectado', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const order = m.participantIds;
    const asker = m.turn!.askerId;
    const next = order[(order.indexOf(asker) + 1) % order.length]!;
    ctx.room.players.get(next)!.connected = false;
    ctx.engine.pass(ctx.room, asker);
    expect(m.turn!.askerId).not.toBe(next);
    expect(m.turn!.askerId).not.toBe(asker);
  });
});

describe('votação', () => {
  it('investigadores vencem ao acusar o espião', () => {
    const ctx = setupRoom(5);
    const m = startInvestigation(ctx);
    const spy = [...m.spyIds][0]!;
    ctx.engine.callVote(ctx.room, ctx.ids[0]!);
    expect(ctx.room.phase).toBe('voting');
    for (const id of ctx.ids) {
      const target = id === spy ? ctx.ids.find((x) => x !== spy)! : spy;
      ctx.engine.vote(ctx.room, id, target);
    }
    expect(ctx.room.phase).toBe('result');
    expect(m.result!.winner).toBe('investigators');
    expect(m.result!.reason).toBe('spy_caught');
    expect(m.result!.accusedId).toBe(spy);
    expect(m.result!.tally[0]).toEqual({ playerId: spy, votes: 4 });
  });

  it('espião vence quando um inocente é acusado', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const innocent = ctx.ids.find((id) => !m.spyIds.has(id))!;
    ctx.engine.callVote(ctx.room, ctx.ids[0]!);
    for (const id of ctx.ids) {
      ctx.engine.vote(ctx.room, id, id === innocent ? ctx.ids.find((x) => x !== innocent)! : innocent);
    }
    expect(m.result!.winner).toBe('spies');
    expect(m.result!.reason).toBe('wrong_accusation');
  });

  it('não permite votar em si mesmo nem votar duas vezes', () => {
    const ctx = setupRoom(4);
    startInvestigation(ctx);
    ctx.engine.callVote(ctx.room, ctx.ids[0]!);
    expectCode(() => ctx.engine.vote(ctx.room, ctx.ids[0]!, ctx.ids[0]!), 'invalid_target');
    ctx.engine.vote(ctx.room, ctx.ids[0]!, ctx.ids[1]!);
    expectCode(() => ctx.engine.vote(ctx.room, ctx.ids[0]!, ctx.ids[2]!), 'already_voted');
  });

  it('votos individuais não aparecem no estado público durante a votação', () => {
    const ctx = setupRoom(4);
    startInvestigation(ctx);
    ctx.engine.callVote(ctx.room, ctx.ids[0]!);
    ctx.engine.vote(ctx.room, ctx.ids[0]!, ctx.ids[1]!);
    const pub = toPublicState(ctx.room, ctx.clock.now());
    expect(pub.match!.voting!.votedIds).toEqual([ctx.ids[0]]);
    expect(JSON.stringify(pub)).not.toContain(`"${ctx.ids[0]}":"${ctx.ids[1]}"`);
    expect(pub.match!.result).toBeNull();
  });

  it('empate gera nova votação restrita aos empatados', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { tieRule: 'revote' });
    const m = startInvestigation(ctx);
    const [a, b, c, d] = ctx.ids as [string, string, string, string];
    ctx.engine.callVote(ctx.room, a);
    ctx.engine.vote(ctx.room, a, b);
    ctx.engine.vote(ctx.room, b, a);
    ctx.engine.vote(ctx.room, c, a);
    ctx.engine.vote(ctx.room, d, b);
    expect(ctx.room.phase).toBe('voting');
    expect(m.voting!.round).toBe(2);
    expect(new Set(m.voting!.candidates)).toEqual(new Set([a, b]));
    expectCode(() => ctx.engine.vote(ctx.room, c, d), 'invalid_target');
  });

  it('empate em votação antecipada sem nova rodada retoma a investigação com o tempo restante', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { tieRule: 'spy_wins' });
    const m = startInvestigation(ctx);
    ctx.clock.advance(60_000);
    const remaining = m.endsAt! - ctx.clock.now();
    const [a, b, c, d] = ctx.ids as [string, string, string, string];
    ctx.engine.callVote(ctx.room, a);
    ctx.clock.advance(10_000);
    ctx.engine.vote(ctx.room, a, b);
    ctx.engine.vote(ctx.room, b, a);
    ctx.engine.vote(ctx.room, c, a);
    ctx.engine.vote(ctx.room, d, b);
    expect(ctx.room.phase).toBe('investigation');
    expect(m.endsAt! - ctx.clock.now()).toBe(remaining);
    expectCode(() => ctx.engine.callVote(ctx.room, a), 'early_vote_used');
  });

  it('fim do tempo abre a votação final; sem votos o espião vence', () => {
    const ctx = setupRoom(3);
    const m = startInvestigation(ctx);
    ctx.clock.advance(ctx.room.settings.roundMinutes * 60_000 + 1);
    ctx.engine.handleDeadline(ctx.room);
    expect(ctx.room.phase).toBe('voting');
    expect(m.voting!.kind).toBe('final');
    ctx.clock.advance(ctx.room.settings.voteSeconds * 1000 + 1);
    ctx.engine.handleDeadline(ctx.room);
    expect(m.result!.winner).toBe('spies');
    expect(m.result!.reason).toBe('no_consensus');
  });

  it('respeita votação antecipada desativada', () => {
    const ctx = setupRoom(3);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { allowEarlyVote: false });
    startInvestigation(ctx);
    expectCode(() => ctx.engine.callVote(ctx.room, ctx.ids[0]!), 'early_vote_disabled');
  });

  it('jogador desconectado não bloqueia o encerramento da votação', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const spy = [...m.spyIds][0]!;
    const innocents = ctx.ids.filter((id) => id !== spy);
    ctx.engine.callVote(ctx.room, innocents[0]!);
    ctx.engine.vote(ctx.room, innocents[0]!, spy);
    ctx.engine.vote(ctx.room, innocents[1]!, spy);
    ctx.engine.vote(ctx.room, spy, innocents[0]!);
    ctx.room.players.get(innocents[2]!)!.connected = false;
    ctx.engine.onConnectionChange(ctx.room);
    expect(m.result!.winner).toBe('investigators');
  });
});

describe('palpite do espião', () => {
  it('acerto dá vitória ao espião, erro aos investigadores', () => {
    const a = setupRoom(4, 1);
    const m1 = startInvestigation(a);
    const spy1 = [...m1.spyIds][0]!;
    a.engine.guess(a.room, spy1, m1.location.id);
    expect(m1.result).toMatchObject({ winner: 'spies', reason: 'spy_guessed' });

    const b = setupRoom(4, 2);
    const m2 = startInvestigation(b);
    const spy2 = [...m2.spyIds][0]!;
    const wrong = m2.pool.find((l) => l.id !== m2.location.id)!;
    b.engine.guess(b.room, spy2, wrong.id);
    expect(m2.result).toMatchObject({ winner: 'investigators', reason: 'spy_wrong_guess' });
  });

  it('somente o espião pode chutar o local', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const investigator = ctx.ids.find((id) => !m.spyIds.has(id))!;
    expectCode(() => ctx.engine.guess(ctx.room, investigator, m.location.id), 'not_spy');
  });
});

describe('desistências', () => {
  it('se o espião abandona, os investigadores vencem', () => {
    const ctx = setupRoom(5);
    const m = startInvestigation(ctx);
    ctx.engine.removeFromMatch(ctx.room, [...m.spyIds][0]!);
    expect(m.result).toMatchObject({ winner: 'investigators', reason: 'spy_left' });
  });

  it('cancela a partida quando restam menos de 3 jogadores', () => {
    const ctx = setupRoom(3);
    const m = startInvestigation(ctx);
    const investigator = ctx.ids.find((id) => !m.spyIds.has(id))!;
    ctx.engine.removeFromMatch(ctx.room, investigator);
    expect(ctx.room.phase).toBe('lobby');
    expect(ctx.room.match).toBeNull();
  });

  it('se quem estava com a vez sai, a vez passa adiante', () => {
    const ctx = setupRoom(6);
    const m = startInvestigation(ctx);
    let asker = m.turn!.askerId;
    if (m.spyIds.has(asker)) {
      ctx.engine.pass(ctx.room, asker);
      asker = m.turn!.askerId;
    }
    ctx.engine.removeFromMatch(ctx.room, asker);
    expect(m.turn!.askerId).not.toBe(asker);
    expect(m.participantIds).not.toContain(asker);
  });
});

describe('sigilo', () => {
  it('o estado público nunca contém local, funções ou espiões antes do resultado', () => {
    const ctx = setupRoom(6);
    const m = startInvestigation(ctx);
    const pub = toPublicState(ctx.room, ctx.clock.now());
    // A lista de locais possíveis é pública (todos precisam dela); fora dela, nada.
    const json = JSON.stringify({ ...pub, match: { ...pub.match, locationPool: [] } });
    expect(json).not.toContain(m.location.id);
    expect(json).not.toContain(m.location.name);
    expect(json).not.toContain('spyIds');
    expect(json).not.toContain('"role"');
    for (const ch of m.characters.values()) if (ch) expect(json).not.toContain(ch);
    expect(pub.match!.locationPool.length).toBe(m.pool.length);
  });

  it('o espião não recebe o local no papel privado', () => {
    const ctx = setupRoom(5);
    const m = startInvestigation(ctx);
    const spy = [...m.spyIds][0]!;
    const role = toPrivateRole(m, spy, ctx.catalog);
    expect(role).toEqual({ matchId: m.id, role: 'spy', spyCount: 1 });
    expect(JSON.stringify(role)).not.toContain(m.location.name);
  });
});
