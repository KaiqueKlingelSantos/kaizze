import { loadEnv } from './config/env';
import { logger } from './lib/logger';
import { createKaizzeServer } from './server';

async function main() {
  const env = loadEnv();
  const server = await createKaizzeServer(env);

  server.httpServer.listen(env.PORT, env.HOST, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'KAIZZE backend no ar');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'encerrando servidor');
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    await server.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (err) => logger.error({ err }, 'unhandledRejection'));
}

main().catch((err) => {
  logger.fatal({ err }, 'falha ao iniciar');
  process.exit(1);
});
