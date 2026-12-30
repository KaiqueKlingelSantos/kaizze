import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { CLIENT_METRIC_EVENTS, METRIC_DEVICES, profileUpdateSchema, createRoomSchema, type PublicRoomSummary } from '@kaizze/shared';
import { z } from 'zod';
import type { Origin } from '../config/env';
import type { LocationCatalog } from '../domain/locations/LocationCatalog';
import { PersistenceDisabledError } from '../lib/errors';
import type { Logger } from '../lib/logger';
import type { BalanceRepository, HealthProbe, ProfileRepository } from '../persistence/repositories';
import type { Metrics } from '../services/Metrics';

export interface AppDeps {
  origins: Origin[];
  trustProxy: number;
  logger: Logger;
  catalog: LocationCatalog;
  profiles: ProfileRepository;
  health: HealthProbe;
  presence: () => { online: number; rooms: number };
  publicRooms: () => PublicRoomSummary[];
  balance: BalanceRepository;
  metrics: Metrics;
  /** Chave para ler as métricas. Sem ela, a rota de leitura não existe. */
  metricsToken?: string;
}

const bearer = (req: Request): string | null => {
  const h = req.header('authorization');
  const token = h?.startsWith('Bearer ') ? h.slice(7).trim() : null;
  return token && token.length >= 20 && token.length <= 128 ? token : null;
};

/** Compara as chaves pelo hash: mesmo tempo para qualquer tamanho de entrada. */
const sameSecret = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

type Handler = (req: Request, res: Response) => Promise<unknown>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

export function createApp(deps: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  if (deps.trustProxy > 0) app.set('trust proxy', deps.trustProxy);

  app.use(helmet());
  app.use(cors({ origin: deps.origins, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use(
    pinoHttp({
      logger: deps.logger,
      autoLogging: { ignore: (req) => req.url === '/health' },
      serializers: {
        req: (req: { method: string; url: string }) => ({ method: req.method, url: req.url }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );

  app.get('/health', async (req, res) => {
    const db = await deps.health.status();
    const forwarded = req.headers['x-forwarded-for'];
    res.status(db === 'down' ? 503 : 200).json({
      status: db === 'down' ? 'degraded' : 'ok',
      // Versão no ar (commit do deploy no Render), para conferir se a atualização subiu.
      version: (process.env.RENDER_GIT_COMMIT ?? process.env.GIT_COMMIT ?? 'dev').slice(0, 7),
      uptime: Math.round(process.uptime()),
      database: db,
      // Quantas entradas chegaram no X-Forwarded-For (só a contagem, nunca os IPs).
      // Chamado sem esse cabeçalho, mostra quantos proxies há na frente do
      // servidor: é o valor certo de TRUST_PROXY.
      forwardedHops: typeof forwarded === 'string' ? forwarded.split(',').filter((e) => e.trim()).length : 0,
      trustProxy: deps.trustProxy,
      ...deps.presence(),
    });
  });

  const api = express.Router();
  api.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }));

  api.get('/stats', (_req, res) => {
    res.json({ ...deps.presence(), locations: deps.catalog.size, persistence: deps.profiles.enabled });
  });

  api.get('/rooms/public', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(deps.publicRooms());
  });

  api.get(
    '/stats/balance',
    wrap(async (req, res) => {
      const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
      const stats = await deps.balance.balance(days);
      if (!stats) return res.status(503).json({ error: 'Estatísticas exigem banco de dados.', code: 'persistence_disabled' });
      res.set('Cache-Control', 'public, max-age=120');
      res.json({ days, ...stats });
    }),
  );

  // Erros do navegador dos jogadores: vão para o log do servidor (sem dados pessoais).
  const clientErrorSchema = z
    .object({
      message: z.string().max(500),
      stack: z.string().max(4000).optional(),
      url: z.string().max(300).optional(),
      userAgent: z.string().max(300).optional(),
      release: z.string().max(60).optional(),
    })
    .strict();
  const clientErrorLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });
  api.post('/client-errors', clientErrorLimiter, (req, res) => {
    const parsed = clientErrorSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Relatório inválido.' });
    req.log.warn({ clientError: parsed.data }, 'erro no navegador de um jogador');
    // No painel entra só a contagem; a mensagem fica no log do servidor.
    deps.metrics.count('client_error');
    res.status(204).end();
  });

  // Métricas de uso: o navegador só manda eventos de uma lista fechada e o tipo de aparelho.
  // Nada de apelido, IP ou identificador. Sem banco, a contagem simplesmente não acontece.
  const metricEventSchema = z.object({ event: z.enum(CLIENT_METRIC_EVENTS), device: z.enum(METRIC_DEVICES) }).strict();
  const metricLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });
  api.post('/metrics', metricLimiter, (req, res) => {
    const parsed = metricEventSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Evento inválido.' });
    deps.metrics.count(parsed.data.event, parsed.data.device);
    res.status(204).end();
  });

  if (deps.metricsToken) {
    const key = deps.metricsToken;
    api.get(
      '/metrics',
      wrap(async (req, res) => {
        const h = req.header('authorization');
        const given = h?.startsWith('Bearer ') ? h.slice(7).trim() : '';
        if (!given || !sameSecret(given, key)) return res.status(401).json({ error: 'Chave inválida.' });
        if (!deps.metrics.enabled) return res.status(503).json({ error: 'Métricas exigem banco de dados.', code: 'persistence_disabled' });
        const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
        await deps.metrics.flush();
        const rows = await deps.metrics.daily(days);
        const totals: Record<string, number> = {};
        for (const r of rows) totals[r.event] = (totals[r.event] ?? 0) + r.count;
        res.set('Cache-Control', 'no-store');
        res.json({ days, timezone: 'America/Sao_Paulo', totals, rows });
      }),
    );
  }

  api.get('/locations/categories', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=300');
    res.json(deps.catalog.categoriesWithCounts());
  });

  api.get('/locations', (req, res) => {
    const ids = String(req.query.categories ?? '')
      .split(',')
      .filter(Boolean);
    const list = ids.length ? deps.catalog.inCategories(ids) : deps.catalog.inCategories(deps.catalog.categories.map((c) => c.id));
    res.set('Cache-Control', 'public, max-age=300');
    res.json(list.map((l) => ({ id: l.id, name: l.name, categoryId: l.categoryId })));
  });

  const rotateLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false });
  const createProfileLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

  api.post(
    '/profiles',
    createProfileLimiter,
    wrap(async (req, res) => {
      const parsed = createRoomSchema.pick({ nickname: true, avatar: true }).safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
      const { token, profile } = await deps.profiles.create(parsed.data);
      deps.metrics.count('user_registered');
      // Quem cria o perfil hoje também está ativo hoje (a visita seguinte, no mesmo dia, não conta de novo).
      deps.metrics.count('profile_active');
      res.status(201).json({ token, profile });
    }),
  );

  api.get(
    '/profiles/me',
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const [stats, visit] = await Promise.all([deps.profiles.stats(token), deps.profiles.markSeen(token)]);
      if (!stats) return res.status(404).json({ error: 'Perfil não encontrado.' });
      for (const event of visit) deps.metrics.count(event);
      res.json(stats);
    }),
  );

  api.patch(
    '/profiles/me',
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const parsed = profileUpdateSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
      const profile = await deps.profiles.update(token, parsed.data);
      if (!profile) return res.status(404).json({ error: 'Perfil não encontrado.' });
      res.json(profile);
    }),
  );

  api.post(
    '/profiles/me/rotate',
    rotateLimiter,
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const next = await deps.profiles.rotate(token);
      if (!next) return res.status(404).json({ error: 'Perfil não encontrado.' });
      res.json({ token: next });
    }),
  );

  api.delete(
    '/profiles/me',
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const removed = await deps.profiles.remove(token);
      if (!removed) return res.status(404).json({ error: 'Perfil não encontrado.' });
      res.status(204).end();
    }),
  );

  api.get(
    '/profiles/me/missions',
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const list = await deps.profiles.missions(token);
      if (!list) return res.status(404).json({ error: 'Perfil não encontrado.' });
      res.set('Cache-Control', 'no-store');
      res.json(list);
    }),
  );

  api.get(
    '/profiles/me/matches',
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const history = await deps.profiles.history(token, 20);
      if (!history) return res.status(404).json({ error: 'Perfil não encontrado.' });
      res.json(history);
    }),
  );

  app.use('/api', api);

  app.use((_req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof PersistenceDisabledError) {
      return res.status(503).json({ error: err.message, code: 'persistence_disabled' });
    }
    req.log?.error({ err }, 'erro não tratado');
    res.status(500).json({ error: 'Erro interno.' });
  });

  return app;
}
