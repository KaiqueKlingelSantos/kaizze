import pino from 'pino';

const level = process.env.LOG_LEVEL ?? 'info';
// Formato legível em desenvolvimento; JSON estruturado em produção e testes.
const pretty = !['production', 'test'].includes(process.env.NODE_ENV ?? 'development');

export const logger = pino({
  level,
  base: { service: 'kaizze-backend' },
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', '*.token', '*.profileToken'],
    censor: '[redacted]',
  },
  ...(pretty ? { transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } } } : {}),
});

export type Logger = typeof logger;
