import { describe, expect, it } from 'vitest';
import { nicknameProblem, parseRoomCode } from './checks';
import { nicknameSchema, roomCodeSchema } from './schemas';

// As verificações leves do navegador precisam dar a mesma resposta que o servidor (Zod).
const NICKS = ['', ' ', 'a', 'ab', '  Kai  ', 'Kai​', 'João Pedro', 'x'.repeat(20), 'x'.repeat(21), 'kai!', 'ana_b.c-d', 'Zé 2', '🙂🙂', 'merda', 'Ｋａｉ', 'a\u0000b', 'Ana\n\nBeto'];
const CODES = ['', 'abc', 'ab3-def', 'AB3DEF', 'ab3 def', 'AB3DE', 'AB3DEFG', 'AB1DEF', 'aaaaaa', 'R9P HYV', 'r9p-hyv', 'IIIIII'];

describe('verificações leves iguais às do servidor', () => {
  it.each(NICKS)('apelido %j', (raw) => {
    const r = nicknameSchema.safeParse(raw);
    expect(nicknameProblem(raw)).toBe(r.success ? null : (r.error.issues[0]?.message ?? 'Apelido inválido'));
  });
  it.each(CODES)('código %j', (raw) => {
    const r = roomCodeSchema.safeParse(raw);
    expect(parseRoomCode(raw)).toBe(r.success ? r.data : null);
  });
});
