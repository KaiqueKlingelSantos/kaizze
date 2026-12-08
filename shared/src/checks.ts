/**
 * Verificações leves, sem Zod, para o navegador conferir apelido e código antes
 * de enviar. O servidor continua validando tudo com os schemas de `schemas.ts`;
 * `checks.test.ts` garante que as duas dão a mesma resposta.
 */
import { LIMITS, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from './constants';
import { containsProfanity } from './moderation';

/** Remove caracteres de controle, de largura zero e normaliza espaços. */
export function sanitizeText(input: string): string {
  return input
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const ROOM_CODE_REGEX = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
export const NICKNAME_CHARS = /^[\p{L}\p{N} ._-]+$/u;

/** Código de sala normalizado (maiúsculas, sem espaço nem traço) ou nulo se não for válido. */
export function parseRoomCode(raw: string): string | null {
  const v = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return ROOM_CODE_REGEX.test(v) ? v : null;
}

/** O que há de errado com o apelido (a mesma frase do servidor) ou nulo se estiver certo. */
export function nicknameProblem(raw: string): string | null {
  const n = sanitizeText(raw);
  if (n.length < LIMITS.nickname.min) return `Use pelo menos ${LIMITS.nickname.min} caracteres`;
  if (n.length > LIMITS.nickname.max) return `Use no máximo ${LIMITS.nickname.max} caracteres`;
  if (!NICKNAME_CHARS.test(n)) return 'Use apenas letras, números, espaço, ponto, hífen ou _';
  if (containsProfanity(n)) return 'Escolha outro apelido';
  return null;
}
