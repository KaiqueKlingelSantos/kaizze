// Métricas de uso: só contagens por dia. Nada de apelido, IP, conversa ou identificador.
import { DEFAULT_COSMETICS, FRAMES, STICKERS, TITLES, type Cosmetics } from './cosmetics';

/** Eventos que o próprio servidor conta (ele vê a sala e a partida acontecerem). */
export const SERVER_METRIC_EVENTS = [
  'user_registered',
  'room_created',
  'room_joined',
  'match_started',
  'match_completed',
  'match_abandoned',
  'returned_d1',
  'returned_d7',
  'returned_d30',
  /** Perfil que apareceu no dia (primeira visita do dia ou criação). Sem saber qual. */
  'profile_active',
  /** Erro relatado por um navegador (a mensagem fica só no log do servidor). */
  'client_error',
] as const;

/** Eventos que só o navegador vê. É a única lista que a rota pública aceita. */
export const CLIENT_METRIC_EVENTS = ['session_started', 'tutorial_completed', 'invite_sent', 'invite_accepted'] as const;

export const METRIC_DEVICES = ['mobile', 'tablet', 'desktop'] as const;

/** Uso de enfeites: um evento por item escolhido ao entrar numa sala. */
export type CosmeticMetricEvent =
  | `cosmetic:frame:${(typeof FRAMES)[number]}`
  | `cosmetic:sticker:${(typeof STICKERS)[number]}`
  | `cosmetic:title:${(typeof TITLES)[number]}`;

export type ServerMetricEvent = (typeof SERVER_METRIC_EVENTS)[number] | CosmeticMetricEvent;
export type ClientMetricEvent = (typeof CLIENT_METRIC_EVENTS)[number];
export type MetricEvent = ServerMetricEvent | ClientMetricEvent;
export type MetricDevice = (typeof METRIC_DEVICES)[number];

export const isClientMetricEvent = (v: unknown): v is ClientMetricEvent => (CLIENT_METRIC_EVENTS as readonly unknown[]).includes(v);
const COSMETIC_EVENTS = new Set<string>([
  ...FRAMES.map((id) => `cosmetic:frame:${id}`),
  ...STICKERS.map((id) => `cosmetic:sticker:${id}`),
  ...TITLES.map((id) => `cosmetic:title:${id}`),
]);
export const isCosmeticMetricEvent = (v: unknown): v is CosmeticMetricEvent => typeof v === 'string' && COSMETIC_EVENTS.has(v);

/** Enfeites escolhidos (fora os padrões), como eventos de contagem. */
export function cosmeticEvents(c: Cosmetics): CosmeticMetricEvent[] {
  const out: CosmeticMetricEvent[] = [];
  if (c.frame !== DEFAULT_COSMETICS.frame) out.push(`cosmetic:frame:${c.frame}`);
  if (c.sticker !== DEFAULT_COSMETICS.sticker) out.push(`cosmetic:sticker:${c.sticker}`);
  if (c.title !== DEFAULT_COSMETICS.title) out.push(`cosmetic:title:${c.title}`);
  return out;
}

export const isMetricDevice = (v: unknown): v is MetricDevice => (METRIC_DEVICES as readonly unknown[]).includes(v);

/** Brasília não tem horário de verão desde 2019: UTC−3 o ano todo. */
const BRT_OFFSET_MS = 3 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** Dia (AAAA-MM-DD) no horário de Brasília. */
export function metricDay(ms: number): string {
  return new Date(ms - BRT_OFFSET_MS).toISOString().slice(0, 10);
}

const dayIndex = (ms: number) => Math.floor((ms - BRT_OFFSET_MS) / DAY_MS);

/**
 * Retenção sem guardar quem é quem: na primeira visita do dia, quantos dias se passaram
 * desde que o perfil foi criado. Só os dias 1, 7 e 30 viram contagem.
 */
export function retentionEvent(createdMs: number, lastSeenMs: number, nowMs: number): ServerMetricEvent | null {
  if (dayIndex(lastSeenMs) === dayIndex(nowMs)) return null;
  const days = dayIndex(nowMs) - dayIndex(createdMs);
  if (days === 1) return 'returned_d1';
  if (days === 7) return 'returned_d7';
  if (days === 30) return 'returned_d30';
  return null;
}

/**
 * O que contar na visita de um perfil: na primeira visita do dia, "perfil ativo"
 * e, nos dias 1, 7 e 30, a retenção. Nada é guardado sobre quem visitou.
 */
export function visitEvents(createdMs: number, lastSeenMs: number, nowMs: number): ServerMetricEvent[] {
  if (dayIndex(lastSeenMs) === dayIndex(nowMs)) return [];
  const returned = retentionEvent(createdMs, lastSeenMs, nowMs);
  return returned ? ['profile_active', returned] : ['profile_active'];
}
