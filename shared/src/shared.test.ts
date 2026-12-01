import { describe, expect, it } from 'vitest';
import { CATEGORIES, LOCATIONS } from './locations/catalog';
import { chatSchema, nicknameSchema, roomCodeSchema, sanitizeText, settingsSchema } from './schemas';
import { maxSpiesFor } from './constants';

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

  it('cobre todas as 12 categorias', () => {
    expect(new Set(LOCATIONS.map((l) => l.categoryId)).size).toBe(12);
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
