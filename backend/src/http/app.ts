import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { profileUpdateSchema, createRoomSchema } from '@kaizze/shared';
import type { Origin } from '../config/env';
import type { LocationCatalog } from '../domain/locations/LocationCatalog';
import { PersistenceDisabledError } from '../lib/errors';
import type { Logger } from '../lib/logger';
import type { HealthProbe, ProfileRepository } from '../persistence/repositories';

export interface AppDeps {
  origins: Origin[];
  trustProxy: number;
  logger: Logger;
  catalog: LocationCatalog;
  profiles: ProfileRepository;
  health: HealthProbe;
  presence: () => { online: number; rooms: number };
}

const bearer = (req: Request): string | null => {
  const h = req.header('authorization');
  const token = h?.startsWith('Bearer ') ? h.slice(7).trim() : null;
  return token && token.length >= 20 && token.length <= 128 ? token : null;
};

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

  app.get('/health', async (_req, res) => {
    const db = await deps.health.status();
    res.status(db === 'down' ? 503 : 200).json({
      status: db === 'down' ? 'degraded' : 'ok',
      uptime: Math.round(process.uptime()),
      database: db,
      ...deps.presence(),
    });
  });

  const api = express.Router();
  api.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }));

  api.get('/stats', (_req, res) => {
    res.json({ ...deps.presence(), locations: deps.catalog.size, persistence: deps.profiles.enabled });
  });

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

  const createProfileLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

  api.post(
    '/profiles',
    createProfileLimiter,
    wrap(async (req, res) => {
      const parsed = createRoomSchema.pick({ nickname: true, avatar: true }).safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
      const { token, profile } = await deps.profiles.create(parsed.data);
      res.status(201).json({ token, profile });
    }),
  );

  api.get(
    '/profiles/me',
    wrap(async (req, res) => {
      const token = bearer(req);
      if (!token) return res.status(401).json({ error: 'Token ausente.' });
      const stats = await deps.profiles.stats(token);
      if (!stats) return res.status(404).json({ error: 'Perfil não encontrado.' });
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
