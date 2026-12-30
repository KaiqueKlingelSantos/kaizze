import { describe, expect, it } from 'vitest';
import { toPrivateRole, toPublicState } from '../src/domain/game/serializer';
import { GameError } from '../src/lib/errors';
import { setupRoom, startInvestigation } from './helpers';
import { restoreRoom, snapshotRoom } from '../src/domain/game/snapshot';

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
  it('investigadores vencem ao acusar o espião (sem última chance)', () => {
    const ctx = setupRoom(5);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { spyLastChance: false });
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
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { spyLastChance: false });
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

describe('maioria na votação antecipada (G-01)', () => {
  const spyAndInnocents = (ctx: ReturnType<typeof setupRoom>) => {
    const m = ctx.room.match!;
    const spy = [...m.spyIds][0]!;
    return { m, spy, innocents: ctx.ids.filter((id) => !m.spyIds.has(id)) };
  };

  it('um voto sozinho num inocente não encerra a partida: a investigação continua', () => {
    const ctx = setupRoom(6);
    startInvestigation(ctx);
    const { m, spy, innocents } = spyAndInnocents(ctx);
    ctx.engine.callVote(ctx.room, spy);
    ctx.engine.vote(ctx.room, spy, innocents[0]!);
    ctx.clock.advance(ctx.room.settings.voteSeconds * 1000 + 1);
    ctx.engine.handleDeadline(ctx.room);
    expect(ctx.room.phase).toBe('investigation');
    expect(m.result).toBeNull();
  });

  it('metade exata dos votos não basta para acusar', () => {
    const ctx = setupRoom(6);
    startInvestigation(ctx);
    const { m, spy, innocents } = spyAndInnocents(ctx);
    const [a, b, c, d, e] = innocents as [string, string, string, string, string];
    ctx.engine.callVote(ctx.room, a);
    // 3 de 6 em "a" (exatamente a metade), o resto espalhado.
    ctx.engine.vote(ctx.room, b, a);
    ctx.engine.vote(ctx.room, c, a);
    ctx.engine.vote(ctx.room, spy, a);
    ctx.engine.vote(ctx.room, a, b);
    ctx.engine.vote(ctx.room, d, b);
    ctx.engine.vote(ctx.room, e, c);
    expect(ctx.room.phase).toBe('investigation');
    expect(m.result).toBeNull();
  });

  it('mais da metade num inocente ainda dá a vitória ao espião', () => {
    const ctx = setupRoom(5);
    startInvestigation(ctx);
    const { m, spy, innocents } = spyAndInnocents(ctx);
    const [a, b, c, d] = innocents as [string, string, string, string];
    ctx.engine.callVote(ctx.room, b);
    ctx.engine.vote(ctx.room, spy, a);
    ctx.engine.vote(ctx.room, b, a);
    ctx.engine.vote(ctx.room, c, a);
    ctx.engine.vote(ctx.room, a, d);
    ctx.engine.vote(ctx.room, d, b);
    expect(m.result!.winner).toBe('spies');
    expect(m.result!.reason).toBe('wrong_accusation');
  });

  it('mais da metade no espião pega o espião', () => {
    const ctx = setupRoom(5);
    startInvestigation(ctx);
    const { m, spy, innocents } = spyAndInnocents(ctx);
    const [a, b, c, d] = innocents as [string, string, string, string];
    ctx.engine.callVote(ctx.room, a);
    for (const voter of [a, b, c]) ctx.engine.vote(ctx.room, voter, spy);
    ctx.engine.vote(ctx.room, d, a);
    ctx.engine.vote(ctx.room, spy, a);
    // Com a "última chance" (padrão), pegar o espião abre o palpite final dele.
    expect(ctx.room.phase).toBe('last_chance');
    expect(m.lastChance!.spyId).toBe(spy);
  });

  it('na votação final continua valendo o mais votado', () => {
    const ctx = setupRoom(6);
    const m = startInvestigation(ctx);
    const { spy, innocents } = spyAndInnocents(ctx);
    ctx.clock.advance(ctx.room.settings.roundMinutes * 60_000 + 1);
    ctx.engine.handleDeadline(ctx.room);
    ctx.engine.vote(ctx.room, spy, innocents[0]!);
    ctx.clock.advance(ctx.room.settings.voteSeconds * 1000 + 1);
    ctx.engine.handleDeadline(ctx.room);
    expect(m.result!.reason).toBe('wrong_accusation');
  });
});

describe('partida curta não conta no perfil (G-02)', () => {
  it('palpite certo do espião em 20 s, sem perguntas: vale na sala, não no perfil', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    ctx.clock.advance(20_000);
    ctx.engine.guess(ctx.room, [...m.spyIds][0]!, m.location.id);
    expect(m.result!.winner).toBe('spies');
    expect(m.result!.points).not.toEqual({});
    expect(m.result!.countsForProfile).toBe(false);
  });

  it('com 1 minuto de investigação a partida conta', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    ctx.clock.advance(60_000);
    ctx.engine.guess(ctx.room, [...m.spyIds][0]!, m.location.id);
    expect(m.result!.countsForProfile).toBe(true);
  });

  it('com 3 perguntas respondidas a partida conta, mesmo rápida', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    for (let i = 0; i < 3; i++) {
      const turn = m.turn!;
      const target = m.participantIds.find((id) => id !== turn.askerId && id !== turn.previousAskerId)!;
      ctx.engine.ask(ctx.room, turn.askerId, target);
      ctx.engine.answered(ctx.room, target);
      ctx.clock.advance(5_000);
    }
    ctx.engine.guess(ctx.room, [...m.spyIds][0]!, m.location.id);
    expect(m.result!.stats.questions).toBe(3);
    expect(m.result!.countsForProfile).toBe(true);
  });
});

describe('volta depois de um reinício (KZ-003)', () => {
  /** Partida em votação com 1 de 4 votos; o servidor reinicia e todos voltam desconectados. */
  function restartedDuringVote() {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { spyLastChance: false });
    const m = startInvestigation(ctx);
    const spy = [...m.spyIds][0]!;
    const innocents = ctx.ids.filter((id) => id !== spy);
    ctx.engine.callVote(ctx.room, innocents[0]!);
    ctx.engine.vote(ctx.room, innocents[0]!, innocents[1]!);
    for (const p of ctx.room.players.values()) p.connected = false;
    ctx.room.holdUntil = ctx.clock.now() + 20_000;
    return { ...ctx, m, voter: innocents[0]! };
  }

  it('o primeiro a voltar não encerra a votação sozinho enquanto o grupo ainda pode voltar', () => {
    const ctx = restartedDuringVote();
    ctx.room.players.get(ctx.voter)!.connected = true;
    ctx.engine.onConnectionChange(ctx.room);
    expect(ctx.room.phase).toBe('voting');
    expect(ctx.m.result).toBeNull();
  });

  it('passado o tempo de espera, quem não voltou deixa de segurar a votação', () => {
    const ctx = restartedDuringVote();
    ctx.room.players.get(ctx.voter)!.connected = true;
    ctx.clock.advance(20_001);
    ctx.engine.onConnectionChange(ctx.room);
    expect(ctx.room.phase).toBe('result');
  });

  it('na revelação, também espera o grupo antes de abrir a investigação', () => {
    const ctx = setupRoom(3);
    ctx.engine.startMatch(ctx.room, ctx.room.hostId);
    ctx.engine.markReady(ctx.room, ctx.ids[0]!);
    for (const p of ctx.room.players.values()) p.connected = false;
    ctx.room.holdUntil = ctx.clock.now() + 20_000;
    ctx.room.players.get(ctx.ids[0]!)!.connected = true;
    ctx.engine.onConnectionChange(ctx.room);
    expect(ctx.room.phase).toBe('reveal');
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

/** Leva a partida até a última chance: todos acusam o espião. */
function catchSpy(ctx: ReturnType<typeof setupRoom>) {
  const m = startInvestigation(ctx);
  const spy = [...m.spyIds][0]!;
  const innocents = ctx.ids.filter((id) => id !== spy);
  ctx.engine.callVote(ctx.room, innocents[0]!);
  for (const id of ctx.ids) ctx.engine.vote(ctx.room, id, id === spy ? innocents[0]! : spy);
  return { m, spy, innocents };
}

describe('lista de locais da partida', () => {
  it('sorteia poolSize locais e sempre inclui o local secreto', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { poolSize: 12 });
    const m = startInvestigation(ctx);
    expect(m.pool).toHaveLength(12);
    expect(m.pool.some((l) => l.id === m.location.id)).toBe(true);
    expect(new Set(m.pool.map((l) => l.id)).size).toBe(12);
  });

  it('usa todos os locais quando as categorias têm menos que poolSize', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { categories: ['ficticios'], poolSize: 30 });
    expect(startInvestigation(ctx).pool).toHaveLength(10);
  });

  it('valida o tamanho da lista', () => {
    const ctx = setupRoom(3);
    expectCode(() => ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { poolSize: 5 }), 'invalid_payload');
    expectCode(() => ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { poolSize: 99 }), 'invalid_payload');
  });
});

describe('última chance do espião', () => {
  it('espião acusado entra na última chance; acertar dá vitória ao espião', () => {
    const ctx = setupRoom(5);
    const { m, spy } = catchSpy(ctx);
    expect(ctx.room.phase).toBe('last_chance');
    expect(m.lastChance?.spyId).toBe(spy);
    const pub = toPublicState(ctx.room, ctx.clock.now());
    expect(pub.match!.lastChance!.spyId).toBe(spy);
    expect(pub.match!.result).toBeNull();
    ctx.engine.guess(ctx.room, spy, m.location.id);
    expect(m.result).toMatchObject({ winner: 'spies', reason: 'spy_last_guess', accusedId: spy });
  });

  it('errar ou deixar o tempo acabar dá vitória aos investigadores', () => {
    const a = setupRoom(4, 3);
    const r1 = catchSpy(a);
    const wrong = r1.m.pool.find((l) => l.id !== r1.m.location.id)!;
    a.engine.guess(a.room, r1.spy, wrong.id);
    expect(r1.m.result).toMatchObject({ winner: 'investigators', reason: 'spy_caught', guessedLocationId: wrong.id });

    const b = setupRoom(4, 4);
    const r2 = catchSpy(b);
    b.clock.advance(31_000);
    b.engine.handleDeadline(b.room);
    expect(r2.m.result).toMatchObject({ winner: 'investigators', reason: 'spy_caught' });
  });

  it('só o espião acusado pode tentar, e só nessa fase', () => {
    const ctx = setupRoom(4);
    const { innocents } = catchSpy(ctx);
    expectCode(() => ctx.engine.guess(ctx.room, innocents[0]!, ctx.room.match!.location.id), 'not_spy');
    expectCode(() => ctx.engine.vote(ctx.room, innocents[0]!, innocents[1]!), 'invalid_phase');
  });

  it('se o espião acusado sai durante a última chance, os investigadores vencem', () => {
    const ctx = setupRoom(4);
    const { m, spy } = catchSpy(ctx);
    ctx.engine.removeFromMatch(ctx.room, spy);
    expect(m.result).toMatchObject({ winner: 'investigators', reason: 'spy_caught' });
  });
});

describe('placar da sala', () => {
  it('investigadores ganham 1 ponto e quem votou no espião ganha bônus', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { spyLastChance: false });
    const m = startInvestigation(ctx);
    const spy = [...m.spyIds][0]!;
    const [a, b, c] = ctx.ids.filter((id) => id !== spy) as [string, string, string];
    // Votação final: vale o mais votado (2 de 4 no espião).
    ctx.clock.advance(ctx.room.settings.roundMinutes * 60_000 + 1);
    ctx.engine.handleDeadline(ctx.room);
    ctx.engine.vote(ctx.room, a, spy);
    ctx.engine.vote(ctx.room, b, spy);
    ctx.engine.vote(ctx.room, c, b);
    ctx.engine.vote(ctx.room, spy, a);
    expect(m.result!.points).toEqual({ [a]: 2, [b]: 2, [c]: 1 });
    expect(toPublicState(ctx.room, ctx.clock.now()).scores).toEqual({ [a]: 2, [b]: 2, [c]: 1 });
  });

  it('espião que acerta o local ganha 3; que sobrevive ganha 2; placar acumula', () => {
    const ctx = setupRoom(4);
    const m1 = startInvestigation(ctx);
    const spy1 = [...m1.spyIds][0]!;
    ctx.engine.guess(ctx.room, spy1, m1.location.id);
    expect(m1.result!.points).toEqual({ [spy1]: 3 });

    ctx.engine.startMatch(ctx.room, ctx.room.hostId);
    for (const id of ctx.ids) ctx.engine.markReady(ctx.room, id);
    const m2 = ctx.room.match!;
    const spy2 = [...m2.spyIds][0]!;
    const innocent = ctx.ids.find((id) => id !== spy2)!;
    ctx.engine.callVote(ctx.room, innocent);
    // Todos acusam o mesmo inocente (que vota no espião): acusação errada.
    for (const id of ctx.ids) ctx.engine.vote(ctx.room, id, id === innocent ? spy2 : innocent);
    expect(m2.result).toMatchObject({ winner: 'spies', reason: 'wrong_accusation' });
    expect(m2.result!.points[spy2]).toBe(2);
    expect(ctx.room.scores.get(spy2)).toBe((spy1 === spy2 ? 3 : 0) + 2);
  });

  it('somente o anfitrião zera o placar', () => {
    const ctx = setupRoom(3);
    ctx.room.scores.set(ctx.ids[1]!, 5);
    expectCode(() => ctx.engine.resetScores(ctx.room, ctx.ids[1]!), 'not_host');
    ctx.engine.resetScores(ctx.room, ctx.room.hostId);
    expect(ctx.room.scores.size).toBe(0);
  });
});

describe('modo texto', () => {
  it('exige pergunta e resposta escritas e guarda a última troca', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { textMode: true });
    const m = startInvestigation(ctx);
    const asker = m.turn!.askerId;
    const target = ctx.ids.find((id) => id !== asker)!;
    expectCode(() => ctx.engine.ask(ctx.room, asker, target), 'invalid_payload');
    const ev = ctx.engine.ask(ctx.room, asker, target, 'Que cheiro tem aqui?');
    expect(m.turn!.question).toBe('Que cheiro tem aqui?');
    expect(ev).toContainEqual(expect.objectContaining({ type: 'say', playerId: asker }));
    expect(toPublicState(ctx.room, ctx.clock.now()).match!.turn!.question).toBe('Que cheiro tem aqui?');
    expectCode(() => ctx.engine.answered(ctx.room, target), 'invalid_payload');
    ctx.engine.answered(ctx.room, target, 'Cheiro de café');
    expect(m.turn!.question).toBeNull();
    expect(m.turn!.lastExchange).toEqual({ askerId: asker, targetId: target, question: 'Que cheiro tem aqui?', answer: 'Cheiro de café' });
    expect(m.turn!.askerId).toBe(target);
  });

  it('quem perguntou pode encerrar a vez sem resposta (jogador ausente)', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { textMode: true });
    const m = startInvestigation(ctx);
    const asker = m.turn!.askerId;
    const target = ctx.ids.find((id) => id !== asker)!;
    ctx.engine.ask(ctx.room, asker, target, 'Você vem sempre aqui?');
    ctx.engine.answered(ctx.room, asker);
    expect(m.turn!.lastExchange!.answer).toBeNull();
  });

  it('sem modo texto, o texto enviado é ignorado', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const asker = m.turn!.askerId;
    const target = ctx.ids.find((id) => id !== asker)!;
    expect(ctx.engine.ask(ctx.room, asker, target, 'oi')).toEqual([]);
    expect(m.turn!.question).toBeNull();
  });
});

describe('tempo por vez', () => {
  it('sem resposta a tempo, a vez segue para quem foi perguntado; sem escolha, passa adiante', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { turnSeconds: 30 });
    const m = startInvestigation(ctx);
    expect(m.turn!.endsAt).toBe(ctx.clock.now() + 30_000);
    const asker = m.turn!.askerId;
    const target = ctx.ids.find((id) => id !== asker)!;
    ctx.engine.ask(ctx.room, asker, target);
    ctx.clock.advance(30_001);
    ctx.engine.handleDeadline(ctx.room);
    expect(m.turn!.askerId).toBe(target);
    expect(m.turn!.targetId).toBeNull();
    const next = m.turn!.askerId;
    ctx.clock.advance(30_001);
    ctx.engine.handleDeadline(ctx.room);
    expect(m.turn!.askerId).not.toBe(next);
    expect(ctx.room.phase).toBe('investigation');
  });

  it('a votação pausa o tempo da vez e o fim da partida tem prioridade', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { turnSeconds: 90, roundMinutes: 3 });
    const m = startInvestigation(ctx);
    ctx.engine.callVote(ctx.room, ctx.ids[0]!);
    expect(m.turn!.endsAt).toBeNull();
    const ctx2 = setupRoom(4);
    ctx2.engine.updateSettings(ctx2.room, ctx2.room.hostId, { turnSeconds: 90, roundMinutes: 3 });
    startInvestigation(ctx2);
    ctx2.clock.advance(3 * 60_000 + 1);
    for (let i = 0; i < 3 && ctx2.room.phase === 'investigation'; i++) ctx2.engine.handleDeadline(ctx2.room);
    expect(ctx2.room.phase).toBe('voting');
  });

  it('recusa tempos fora da lista', () => {
    const ctx = setupRoom(3);
    expectCode(() => ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { turnSeconds: 17 }), 'invalid_payload');
  });
});

describe('histórico da rodada', () => {
  it('registra cada troca concluída, com rodada e desfecho', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const a = m.turn!.askerId;
    const b = ctx.ids.find((id) => id !== a)!;
    ctx.engine.ask(ctx.room, a, b);
    expect(m.history).toHaveLength(0);
    ctx.engine.answered(ctx.room, b);
    expect(m.history).toEqual([
      expect.objectContaining({ round: 1, askerId: a, targetId: b, question: null, answer: null, outcome: 'answered' }),
    ]);
    expect(toPublicState(ctx.room, ctx.clock.now()).match!.history).toHaveLength(1);
  });

  it('no modo texto guarda pergunta e resposta; tempo esgotado fica marcado', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { textMode: true, turnSeconds: 30 });
    const m = startInvestigation(ctx);
    const a = m.turn!.askerId;
    const b = ctx.ids.find((id) => id !== a)!;
    ctx.engine.ask(ctx.room, a, b, 'Que cheiro tem aqui?');
    ctx.engine.answered(ctx.room, b, 'Cheiro de café');
    const c = ctx.ids.find((id) => id !== a && id !== b)!;
    ctx.engine.ask(ctx.room, b, c, 'Está calor?');
    ctx.clock.advance(30_001);
    ctx.engine.handleDeadline(ctx.room);
    expect(m.history.map((h) => [h.question, h.answer, h.outcome])).toEqual([
      ['Que cheiro tem aqui?', 'Cheiro de café', 'answered'],
      ['Está calor?', null, 'timeout'],
    ]);
  });

  it('passar a vez não entra no histórico e a lista pública tem limite', () => {
    const ctx = setupRoom(3);
    const m = startInvestigation(ctx);
    ctx.engine.pass(ctx.room, m.turn!.askerId);
    expect(m.history).toHaveLength(0);
    for (let i = 0; i < 70; i++) {
      const a = m.turn!.askerId;
      const b = ctx.ids.find((id) => id !== a)!;
      ctx.engine.ask(ctx.room, a, b);
      ctx.engine.answered(ctx.room, b);
    }
    expect(m.history.length).toBeLessThanOrEqual(100);
    const pub = toPublicState(ctx.room, ctx.clock.now()).match!.history;
    expect(pub).toHaveLength(40);
    expect(pub.at(-1)).toEqual(m.history.at(-1));
  });
});

describe('sorteio equilibrado', () => {
  /** Joga N partidas seguidas (início + cancelamento) e devolve o espião de cada uma. */
  function simulate(fairDraw: boolean, n: number, seed = 11) {
    const ctx = setupRoom(5, seed);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { fairDraw });
    const spies: string[] = [];
    const locations: string[] = [];
    for (let i = 0; i < n; i++) {
      ctx.engine.startMatch(ctx.room, ctx.room.hostId);
      spies.push([...ctx.room.match!.spyIds][0]!);
      locations.push(ctx.room.match!.location.id);
      ctx.engine.cancelMatch(ctx.room, ctx.room.hostId);
    }
    const repeats = spies.filter((s, i) => i > 0 && spies[i - 1] === s).length / (n - 1);
    const counts = ctx.ids.map((id) => spies.filter((s) => s === id).length / n);
    return { repeats, counts, locations };
  }

  it('desligado: sorteio puro, ~20% de repetir o espião com 5 jogadores', () => {
    const { repeats, counts } = simulate(false, 3000);
    expect(repeats).toBeGreaterThan(0.16);
    expect(repeats).toBeLessThan(0.24);
    for (const c of counts) expect(Math.abs(c - 0.2)).toBeLessThan(0.03);
  });

  it('ligado: repetir o espião fica raro e todos seguem com a mesma chance no total', () => {
    const { repeats, counts } = simulate(true, 3000);
    expect(repeats).toBeLessThan(0.1);
    for (const c of counts) expect(Math.abs(c - 0.2)).toBeLessThan(0.03);
  });

  it('ligado: nenhum local repete dentro dos últimos 10 sorteios', () => {
    const { locations } = simulate(true, 300);
    for (let i = 0; i < locations.length; i++) {
      expect(locations.slice(Math.max(0, i - 10), i)).not.toContain(locations[i]);
    }
  });

  it('é o padrão nas salas novas, e League of Legends começa desligada', () => {
    const ctx = setupRoom(3);
    expect(ctx.room.settings.fairDraw).toBe(true);
    expect(ctx.room.settings.categories).not.toContain('lol');
    expect(ctx.room.settings.categories).toContain('brasil');
  });
});

describe('locais da sala', () => {
  it('o anfitrião joga só com locais próprios; o papel mostra a categoria da sala e função livre', () => {
    const ctx = setupRoom(4);
    const custom = ['Casa da vó', 'Churrasco do Zé', 'Escritório da firma', 'Quadra do condomínio', 'Bar do Seu Jorge'];
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { categories: [], customLocations: custom });
    const m = startInvestigation(ctx);
    expect(custom).toContain(m.location.name);
    expect(m.pool.map((p) => p.name).sort()).toEqual([...custom].sort());
    const investigator = ctx.ids.find((id) => !m.spyIds.has(id))!;
    const role = toPrivateRole(m, investigator, ctx.catalog);
    expect(role).toMatchObject({ role: 'investigator', location: { category: 'Locais da sala' }, character: null });
  });

  it('exige ao menos 5 locais no total e recusa nomes repetidos', () => {
    const ctx = setupRoom(3);
    expectCode(() => ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { categories: [], customLocations: ['A casa', 'O bar'] }), 'invalid_payload');
    expectCode(
      () => ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { customLocations: ['Casa da vó', 'casa da vó'] }),
      'invalid_payload',
    );
  });
});

describe('foto da sala (reinício do servidor)', () => {
  it('volta igual, com Map/Set preservados e prazos deslocados pelo tempo fora do ar', () => {
    const ctx = setupRoom(4);
    const m = startInvestigation(ctx);
    const saved = snapshotRoom(ctx.room, ctx.clock.now());
    const back = restoreRoom(JSON.parse(JSON.stringify(saved)), ctx.clock.now() + 60_000);
    expect(back.match!.spyIds).toBeInstanceOf(Set);
    expect([...back.match!.spyIds]).toEqual([...m.spyIds]);
    expect(back.players).toBeInstanceOf(Map);
    expect(back.players.size).toBe(4);
    expect(back.match!.endsAt).toBe(m.endsAt! + 60_000);
    expect(back.match!.location.id).toBe(m.location.id);
    expect(back.draw.lastSpyAt).toBeInstanceOf(Map);
  });
});

describe('League of Legends (fã)', () => {
  it('cada investigador recebe um campeão (ou posição) da região sorteada', () => {
    const ctx = setupRoom(6);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { categories: ['lol'] });
    const m = startInvestigation(ctx);
    expect(m.location.categoryId).toBe('lol');
    for (const id of ctx.ids.filter((x) => !m.spyIds.has(x))) {
      expect(m.location.roles).toContain(m.characters.get(id));
    }
  });
});

describe('modo Campeão secreto', () => {
  it('o segredo e a lista são campeões; ninguém recebe função; a carta mostra a região', () => {
    const ctx = setupRoom(5);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { mode: 'champions' });
    const m = startInvestigation(ctx);
    expect(m.location.id.startsWith('champ-')).toBe(true);
    expect(m.pool.every((p) => p.id.startsWith('champ-'))).toBe(true);
    expect(m.pool).toHaveLength(24);
    for (const id of ctx.ids) expect(m.characters.get(id) ?? null).toBeNull();
    const investigator = ctx.ids.find((id) => !m.spyIds.has(id))!;
    const role = toPrivateRole(m, investigator, ctx.catalog);
    expect(role).toMatchObject({ role: 'investigator', location: { name: m.location.name, category: `Campeão · ${m.location.description}` } });
  });

  it('são sempre 24 campeões na lista, mesmo com outro tamanho de lista nas regras', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { mode: 'champions', poolSize: 10 });
    const m = startInvestigation(ctx);
    expect(m.pool).toHaveLength(24);
    expect(m.pool.map((p) => p.id)).toContain(m.location.id);
  });

  it('a lista de 24 muda de uma partida para outra (sorteada entre todos os campeões)', () => {
    const pools = new Set<string>();
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const ctx = setupRoom(4, 100 + i);
      ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { mode: 'champions' });
      const m = startInvestigation(ctx);
      pools.add(m.pool.map((p) => p.id).join(','));
      for (const p of m.pool) seen.add(p.id);
    }
    expect(pools.size).toBeGreaterThan(1);
    expect(seen.size).toBeGreaterThan(80);
  });

  it('o espião vence se adivinhar o campeão', () => {
    const ctx = setupRoom(4);
    ctx.engine.updateSettings(ctx.room, ctx.room.hostId, { mode: 'champions' });
    const m = startInvestigation(ctx);
    const spy = [...m.spyIds][0]!;
    ctx.engine.guess(ctx.room, spy, m.location.id);
    expect(ctx.room.phase).toBe('result');
    expect(m.result).toMatchObject({ winner: 'spies', reason: 'spy_guessed' });
  });
});
