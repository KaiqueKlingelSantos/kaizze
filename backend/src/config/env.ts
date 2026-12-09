import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  /** Lista de origens permitidas separadas por vírgula. Ex.: https://kaizze.app,https://www.kaizze.app */
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  /** Opcional: sem ele o jogo funciona, mas perfis e histórico ficam desativados. */
  DATABASE_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** Número de proxies reversos à frente da aplicação (Render, Railway, Nginx...). */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  MAX_ROOMS: z.coerce.number().int().positive().default(2000),
  MAX_CONNECTIONS_PER_IP: z.coerce.number().int().positive().default(20),
  /** Opcional: chave para ler as métricas (GET /api/metrics). Sem ela, a leitura não existe. */
  METRICS_TOKEN: z.string().min(24, 'Use pelo menos 24 caracteres').max(128).optional().or(z.literal('').transform(() => undefined)),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}`);
  }
  return parsed.data;
}

export type Origin = string | RegExp;

/** Ambientes de desenvolvimento na nuvem (somente com NODE_ENV=development). */
const CLOUD_DEV_ORIGINS: RegExp[] = [
  /^https:\/\/[a-z0-9-]+-5173\.app\.github\.dev$/,
  /^https:\/\/5173-[a-z0-9-]+\.[a-z0-9.-]*gitpod\.io$/,
];

export function corsOrigins(env: Env): Origin[] {
  const list: Origin[] = env.CORS_ORIGINS.split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return env.NODE_ENV === 'development' ? [...list, ...CLOUD_DEV_ORIGINS] : list;
}
