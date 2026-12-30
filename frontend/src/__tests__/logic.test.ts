import { describe, expect, it } from 'vitest';
import { CHAMPIONS, DEFAULT_COSMETICS, LOCATIONS, type ExchangeEntry, type MatchResult, type PublicRoomState } from '@kaizze/shared';
import { locationArt } from '@/lib/locationArt';
import { pickMvp } from '@/lib/mvp';
import { isChampionId, secretTerms } from '@/lib/secret';
import { normalize } from '@/store/normalize';

const result = (over: Partial<MatchResult>): MatchResult => ({
  winner: 'investigators',
  reason: 'spy_caught',
  spyIds: ['s'],
  location: { id: 'banco', name: 'Agência bancária', category: 'Empresas' },
  accusedId: 's',
  guessedLocationId: null,
  tally: [],
  votes: {},
  points: {},
  stats: { durationSec: 300, questions: 0, turns: 0, rounds: 1, votingRounds: 1, earlyVotes: 0 },
  countsForProfile: true,
  ...over,
});
const ex = (askerId: string, targetId: string): ExchangeEntry => ({ round: 1, askerId, targetId, question: null, answer: null, outcome: 'answered', at: 0 });

describe('MVP da rodada', () => {
  const ids = ['a', 'b', 'c', 's'];

  it('investigadores vencem: quem votou no espião e mais perguntou', () => {
    const mvp = pickMvp(result({ votes: { a: 's', b: 's', c: 'a' } }), [ex('a', 'b'), ex('b', 'c'), ex('b', 's'), ex('c', 'a'), ex('c', 'b')], ids);
    // c perguntou mais, mas votou errado; entre quem acertou (a, b), b perguntou mais.
    expect(mvp).toMatchObject({ id: 'b', title: 'Melhor detetive' });
    expect(mvp!.reason).toContain('2 perguntas certeiras');
  });

  it('concordância no singular', () => {
    expect(pickMvp(result({ votes: { a: 's' } }), [ex('a', 'b')], ids)!.reason).toContain('1 pergunta certeira.');
  });

  it('espião vence: Mestre do disfarce, com o motivo certo', () => {
    expect(pickMvp(result({ winner: 'spies', reason: 'spy_guessed' }), [], ids)).toMatchObject({ id: 's', title: 'Mestre do disfarce', reason: 'Descobriu o local secreto e virou o jogo.' });
    expect(pickMvp(result({ winner: 'spies', reason: 'wrong_accusation' }), [ex('a', 's'), ex('b', 's')], ids)!.reason).toBe('Respondeu 2 perguntas sem se entregar.');
  });
});

/** Contraste WCAG entre duas cores hex. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

describe('arte dos locais', () => {
  it('todo local do catálogo tem ícone próprio, sem repetir, e na categoria certa', () => {
    const icons = LOCATIONS.map((l) => locationArt(l.id));
    expect(icons.every((a, i) => a.categoryId === LOCATIONS[i]!.categoryId)).toBe(true);
    expect(new Set(icons.map((a) => a.icon)).size).toBe(LOCATIONS.length);
  });

  it('ícone branco legível em toda paleta (contraste ≥ 3:1)', () => {
    const palettes = new Set(LOCATIONS.map((l) => locationArt(l.id).palette));
    for (const p of palettes) expect(contrast(p.base, '#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('campeões usam a arte da região; locais da sala, a paleta dourada; desconhecidos, o alfinete', () => {
    const jinx = CHAMPIONS.find((c) => c.name === 'Jinx')!;
    expect(locationArt(jinx.id).icon).toBe(locationArt('zaun').icon);
    expect(locationArt('sala-3').categoryId).toBe('sala');
    expect(locationArt('local-que-nao-existe').icon.displayName).toBe('MapPin');
  });
});

describe('regiões novas do elenco de campeões', () => {
  it('Targon, O Vazio, Ixtal e Runeterra têm arte própria, não o alfinete', () => {
    for (const name of ['Leona', "Kai'Sa", 'Milio', 'Ryze']) {
      const c = CHAMPIONS.find((x) => x.name === name)!;
      const art = locationArt(c.id);
      expect(art.categoryId).toBe('lol');
      expect(art.icon.displayName).not.toBe('MapPin');
    }
  });
});

describe('termos do modo Campeão secreto', () => {
  it('troca local por campeão só no modo de campeões', () => {
    expect(secretTerms('champions').listTitle).toBe('Campeões possíveis');
    expect(secretTerms('classic').listTitle).toBe('Locais possíveis');
    expect(isChampionId(CHAMPIONS[0]!.id)).toBe(true);
    expect(isChampionId('banco')).toBe(false);
  });
});

describe('estado vindo de um servidor antigo', () => {
  it('preenche os campos novos com valores seguros', () => {
    const old = {
      code: 'ABCDEF',
      hostId: 'a',
      phase: 'investigation',
      settings: { maxPlayers: 8, spyCount: 1, roundMinutes: 8, categories: [], mode: 'classic', allowEarlyVote: true, voteSeconds: 45, tieRule: 'revote' },
      players: [{ id: 'a', nickname: 'Ana', avatar: 'robo', isHost: true, connected: true, joinedAt: 0 }],
      match: { id: 'm', participantIds: ['a'], locationPool: [], readyIds: [], revealEndsAt: null, endsAt: null, remainingMs: 0, turn: { askerId: 'a', targetId: null, previousAskerId: null, turnCount: 0, round: 1 }, voting: null, earlyVoteUsedBy: [], result: null },
      serverNow: 0,
    } as unknown as PublicRoomState;
    const s = normalize(old);
    expect(s.scores).toEqual({});
    expect(s.settings).toMatchObject({ fairDraw: false, customLocations: [], textMode: false, poolSize: 24 });
    expect(s.players[0]!.cosmetics).toEqual(DEFAULT_COSMETICS);
    expect(s.match!.history).toEqual([]);
    expect(s.match!.turn).toMatchObject({ endsAt: null, question: null, lastExchange: null });
  });
});
