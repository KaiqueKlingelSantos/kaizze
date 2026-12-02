import { z } from 'zod';
import { AVATAR_IDS, GAME_MODES, LIMITS, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, TIE_RULES, TURN_SECONDS } from './constants';
import { REACTIONS } from './types';
import { censor, containsProfanity } from './moderation';
import { FRAMES, STICKERS, TITLES } from './cosmetics';

/** Remove caracteres de controle, de largura zero e normaliza espaços. */
export function sanitizeText(input: string): string {
  return input
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const roomCodeRegex = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

export const roomCodeSchema = z
  .string()
  .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ''))
  .pipe(z.string().regex(roomCodeRegex, 'Código de sala inválido'));

export const nicknameSchema = z
  .string()
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(LIMITS.nickname.min, `Use pelo menos ${LIMITS.nickname.min} caracteres`)
      .max(LIMITS.nickname.max, `Use no máximo ${LIMITS.nickname.max} caracteres`)
      .regex(/^[\p{L}\p{N} ._-]+$/u, 'Use apenas letras, números, espaço, ponto, hífen ou _')
      .refine((n) => !containsProfanity(n), 'Escolha outro apelido'),
  );

export const avatarSchema = z.enum(AVATAR_IDS, { error: 'Avatar inválido' });
const idSchema = z.string().uuid();
const tokenSchema = z.string().min(20).max(128);

/** Nome de local criado pelo anfitrião: texto limpo, sem palavrões. */
const customLocationName = z
  .string()
  .max(LIMITS.customLocations.nameMax * 2)
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(LIMITS.customLocations.nameMin, 'Nome de local muito curto')
      .max(LIMITS.customLocations.nameMax, `Use no máximo ${LIMITS.customLocations.nameMax} caracteres por local`)
      .refine((n) => !containsProfanity(n), 'Escolha outro nome de local'),
  );

export const settingsSchema = z
  .object({
    maxPlayers: z.number().int().min(LIMITS.players.min).max(LIMITS.players.max),
    spyCount: z.number().int().min(1).max(3),
    roundMinutes: z.number().int().min(LIMITS.roundMinutes.min).max(LIMITS.roundMinutes.max),
    categories: z.array(z.string().min(1).max(40)).max(40),
    mode: z.enum(GAME_MODES),
    allowEarlyVote: z.boolean(),
    voteSeconds: z.number().int().min(LIMITS.voteSeconds.min).max(LIMITS.voteSeconds.max),
    tieRule: z.enum(TIE_RULES),
    poolSize: z.number().int().min(LIMITS.poolSize.min).max(LIMITS.poolSize.max),
    spyLastChance: z.boolean(),
    textMode: z.boolean(),
    turnSeconds: z.number().int().refine((v) => TURN_SECONDS.includes(v as (typeof TURN_SECONDS)[number]), 'Tempo de vez inválido'),
    isPublic: z.boolean(),
    fairDraw: z.boolean(),
    customLocations: z
      .array(customLocationName)
      .max(LIMITS.customLocations.max, `No máximo ${LIMITS.customLocations.max} locais da sala`)
      .refine((xs) => new Set(xs.map((x) => x.toLocaleLowerCase('pt-BR'))).size === xs.length, 'Há locais repetidos'),
  })
  .strict();

export const settingsPatchSchema = settingsSchema.partial().strict();

/** Escolha de personalização; o servidor ainda confere se cada item foi desbloqueado. */
export const cosmeticsSchema = z
  .object({ frame: z.enum(FRAMES).optional(), sticker: z.enum(STICKERS).optional(), title: z.enum(TITLES).optional() })
  .strict();

export const createRoomSchema = z
  .object({
    nickname: nicknameSchema,
    avatar: avatarSchema,
    profileToken: tokenSchema.optional(),
    cosmetics: cosmeticsSchema.optional(),
  })
  .strict();

export const joinRoomSchema = createRoomSchema.extend({ code: roomCodeSchema }).strict();

export const resumeSchema = z
  .object({ code: roomCodeSchema, playerId: idSchema, token: tokenSchema })
  .strict();

export const targetSchema = z.object({ targetId: idSchema }).strict();

const qaText = z
  .string()
  .max(LIMITS.questionText.max * 2)
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(LIMITS.questionText.min, 'Escreva um pouco mais')
      .max(LIMITS.questionText.max, `Use no máximo ${LIMITS.questionText.max} caracteres`),
  )
  .transform(censor);

export const askSchema = z.object({ targetId: idSchema, text: qaText.optional() }).strict();
export const answerSchema = z.object({ text: qaText.optional() }).strict();
export const guessSchema = z.object({ locationId: z.string().min(1).max(60) }).strict();

export const chatSchema = z
  .object({
    text: z
      .string()
      .max(LIMITS.chatMessage.max * 2)
      .transform(sanitizeText)
      .pipe(z.string().min(1).max(LIMITS.chatMessage.max))
      .transform(censor),
  })
  .strict();

export const profileUpdateSchema = z
  .object({ nickname: nicknameSchema.optional(), avatar: avatarSchema.optional() })
  .strict();

export const reactionSchema = z.object({ emoji: z.enum(REACTIONS) }).strict();

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type SettingsPatch = z.infer<typeof settingsPatchSchema>;
