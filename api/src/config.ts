import 'dotenv/config';

export interface Config {
  env: string;
  port: number;
  mongoUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string[] | '*';
  seedOnEmpty: boolean;
  logLevel: string;
}

const DEV_SECRET = 'aqar-dev-secret-do-not-use-in-production';

function parseOrigins(raw: string | undefined): string[] | '*' {
  const list = (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length === 0 || list.includes('*') ? '*' : list;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const nodeEnv = env['NODE_ENV'] ?? 'development';
  let jwtSecret = env['JWT_SECRET']?.trim() ?? '';
  if (!jwtSecret) {
    if (nodeEnv === 'production') {
      throw new Error('JWT_SECRET must be set in production');
    }
    if (nodeEnv !== 'test') {
      console.warn('[aqar] JWT_SECRET is not set — using an insecure development default.');
    }
    jwtSecret = DEV_SECRET;
  }
  return {
    env: nodeEnv,
    port: Number(env['PORT'] ?? 4000) || 4000,
    mongoUri: env['MONGODB_URI']?.trim() ?? '',
    jwtSecret,
    jwtExpiresIn: env['JWT_EXPIRES_IN']?.trim() || '7d',
    corsOrigin: parseOrigins(env['CORS_ORIGIN']),
    seedOnEmpty: (env['SEED_ON_EMPTY'] ?? 'true').toLowerCase() !== 'false',
    logLevel: env['LOG_LEVEL'] ?? (nodeEnv === 'test' ? 'silent' : 'info'),
  };
}
