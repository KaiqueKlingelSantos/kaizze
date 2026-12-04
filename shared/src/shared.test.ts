import { describe, expect, it } from 'vitest';
import { CATEGORIES, CHAMPIONS, LOCATIONS } from './locations/catalog';
import { CATALOG_STATS, LOCATION_NAMES } from './locations/summary';
import { chatSchema, createRoomSchema, nicknameSchema, roomCodeSchema, sanitizeText, settingsSchema } from './schemas';
import { DEFAULT_COSMETICS, FRAME_RULES, STICKER_RULES, TITLE_RULES, isUnlocked, requirementText, sanitizeCosmetics } from './cosmetics';
import { CHAMPION_POOL_SIZE, maxSpiesFor } from './constants';

describe('catálogo de locais', () => {
  it('possui pelo menos 100 locais com ids únicos', () => {
    expect(LOCATIONS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(LOCATIONS.map((l) => l.id)).size).toBe(LOCATIONS.length);
  });

  it('cada local pertence a uma categoria existente e tem funções', () => {
    const ids = new Set(CATEGORIES.map((c) => c.id));
    for (const loc of LOCATIONS) {
      expect(ids.has(loc.categoryId)).toBe(true);
      expect(loc.roles.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('cobre todas as 16 categorias (Brasil, Esportes, Natureza e League of Legends incluídas)', () => {
    expect(new Set(LOCATIONS.map((l) => l.categoryId)).size).toBe(16);
    expect(CATEGORIES.map((c) => c.id)).toEqual(expect.arrayContaining(['brasil', 'esportes', 'natureza', 'lol']));
  });
});

describe('validação', () => {
  it('sanitiza caracteres invisíveis e espaços', () => {
    expect(sanitizeText('  Ana​   Clara\u0007 ')).toBe('Ana Clara');
  });

  it('normaliza código de sala', () => {
    expect(roomCodeSchema.parse('abc-def')).toBe('ABCDEF');
    expect(roomCodeSchema.safeParse('ABC10O').success).toBe(false);
  });

  it('rejeita apelidos inválidos', () => {
    expect(nicknameSchema.safeParse('a').success).toBe(false);
    expect(nicknameSchema.safeParse('<script>').success).toBe(false);
    expect(nicknameSchema.parse('  Agente 07 ')).toBe('Agente 07');
  });

  it('limita mensagens de chat', () => {
    expect(chatSchema.safeParse({ text: '   ' }).success).toBe(false);
    expect(chatSchema.safeParse({ text: 'x'.repeat(241) }).success).toBe(false);
  });

  it('rejeita campos extras nas configurações', () => {
    const base = {
      maxPlayers: 8, spyCount: 1, roundMinutes: 8, categories: ['publicos'],
      mode: 'classic', allowEarlyVote: true, voteSeconds: 45, tieRule: 'revote', poolSize: 24, spyLastChance: true, textMode: false, turnSeconds: 0, isPublic: false,
      fairDraw: true, customLocations: [],
    };
    expect(settingsSchema.safeParse(base).success).toBe(true);
    expect(settingsSchema.safeParse({ ...base, hack: true }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, maxPlayers: 11 }).success).toBe(false);
  });

  it('mantém espiões em minoria', () => {
    expect(maxSpiesFor(3)).toBe(1);
    expect(maxSpiesFor(5)).toBe(2);
    expect(maxSpiesFor(10)).toBe(3);
  });
});

import { censor, containsProfanity } from './moderation';

describe('moderação', () => {
  it('detecta palavrões com acento, maiúsculas e trocas de letras', () => {
    expect(containsProfanity('PORRA')).toBe(true);
    expect(containsProfanity('p0rr4')).toBe(true);
    expect(containsProfanity('seu b@baca')).toBe(true);
  });
  it('não pega palavras comuns que contêm trechos parecidos', () => {
    for (const ok of ['cuidado', 'computador', 'escuta', 'disputa', 'forte', 'Merdeka']) expect(containsProfanity(ok)).toBe(false);
  });
  it('censura mantendo o resto da frase', () => {
    expect(censor('que merda de pergunta')).toBe('que ***** de pergunta');
    expect(censor('tudo certo')).toBe('tudo certo');
  });
  it('recusa apelido ofensivo', () => {
    expect(nicknameSchema.safeParse('Babaca').success).toBe(false);
  });
});

describe('personalização desbloqueável', () => {
  const zero = { gamesPlayed: 0, gamesAsSpy: 0, winsInvestigator: 0, winsSpy: 0 };

  it('sem perfil (ou sem partidas) só os itens padrão ficam', () => {
    const want = { frame: 'ouro', sticker: 'coroa', title: 'lenda' } as const;
    expect(sanitizeCosmetics(want, null)).toEqual(DEFAULT_COSMETICS);
    expect(sanitizeCosmetics(want, zero)).toEqual(DEFAULT_COSMETICS);
    expect(sanitizeCosmetics(undefined, null)).toEqual(DEFAULT_COSMETICS);
  });

  it('libera cada item ao atingir a meta, item por item', () => {
    const p = { gamesPlayed: 10, gamesAsSpy: 4, winsInvestigator: 3, winsSpy: 1 };
    expect(sanitizeCosmetics({ frame: 'prata', sticker: 'mascara', title: 'detetive' }, p)).toEqual({
      frame: 'prata',
      sticker: 'mascara',
      title: 'detetive',
    });
    // Ouro pede 30 partidas: volta ao padrão, mas os outros itens continuam.
    expect(sanitizeCosmetics({ frame: 'ouro', sticker: 'mascara' }, p)).toEqual({ frame: 'nenhuma', sticker: 'mascara', title: 'nenhum' });
  });

  it('métricas compostas: total de vitórias e vitórias dos dois lados', () => {
    expect(isUnlocked(STICKER_RULES.coroa, { ...zero, winsInvestigator: 20, winsSpy: 5 })).toBe(true);
    expect(isUnlocked(TITLE_RULES['agente-duplo'], { ...zero, winsInvestigator: 30, winsSpy: 4 })).toBe(false);
    expect(isUnlocked(TITLE_RULES['agente-duplo'], { ...zero, winsInvestigator: 5, winsSpy: 5 })).toBe(true);
    expect(requirementText(TITLE_RULES['agente-duplo'])).toBe('Vença 5 vezes de cada lado');
    expect(requirementText(FRAME_RULES.bronze)).toBe('Jogue 1 partida');
  });

  it('o pedido de entrada aceita só itens conhecidos, sem campos extras', () => {
    const base = { nickname: 'Ana', avatar: 'robo' };
    expect(createRoomSchema.safeParse({ ...base, cosmetics: { frame: 'ouro' } }).success).toBe(true);
    expect(createRoomSchema.safeParse({ ...base, cosmetics: { frame: 'diamante' } }).success).toBe(false);
    expect(createRoomSchema.safeParse({ ...base, cosmetics: { frame: 'ouro', hack: 1 } }).success).toBe(false);
  });
});

describe('resumo leve do catálogo', () => {
  it('continua em sincronia com o catálogo completo', () => {
    expect(CATALOG_STATS).toEqual({ locations: LOCATIONS.length, categories: CATEGORIES.length, champions: CHAMPIONS.length });
    expect(LOCATION_NAMES).toEqual(LOCATIONS.map((l) => l.name));
  });
});

describe('campeões do modo Campeão secreto', () => {
  it('tem o elenco completo de LoL, sem nomes ou ids repetidos', () => {
    expect(CHAMPIONS.length).toBeGreaterThanOrEqual(170);
    expect(new Set(CHAMPIONS.map((c) => c.name)).size).toBe(CHAMPIONS.length);
    expect(new Set(CHAMPIONS.map((c) => c.id)).size).toBe(CHAMPIONS.length);
    const names = CHAMPIONS.map((c) => c.name);
    for (const n of ['Yunara', 'Mel', 'Ambessa', 'Aurora', 'Smolder', "Bel'Veth", 'Aurelion Sol', 'Nunu & Willump', 'Milio', 'Renata Glasc']) {
      expect(names).toContain(n);
    }
  });

  it('mantém os ids dos campeões que já existiam (salas salvas e sorteios recentes)', () => {
    const ids = CHAMPIONS.map((c) => c.id);
    for (const id of ['champ-zaun-jinx', 'champ-noxus-draven', 'champ-shurima-k-sante', 'champ-bandopolis-ziggs', 'champ-ionia-lee-sin']) {
      expect(ids).toContain(id);
    }
  });

  it('cada campeão diz de que região vem', () => {
    const regions = new Set(CHAMPIONS.map((c) => c.description));
    for (const r of ['Zaun', 'Ionia', 'Targon', 'O Vazio', 'Ixtal', 'Runeterra']) expect(regions).toContain(r);
    for (const c of CHAMPIONS) expect(c.description?.length).toBeGreaterThan(2);
  });

  it('a partida mostra 24 campeões', () => {
    expect(CHAMPION_POOL_SIZE).toBe(24);
  });
});
