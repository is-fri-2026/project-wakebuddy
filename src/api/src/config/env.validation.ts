export interface EnvConfig {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  /** Comma-separated browser origins allowed to call the API (the web app). */
  CORS_ORIGINS: string[];
}

const NODE_ENVS = ['development', 'test', 'production'] as const;

/** Validates raw environment variables at startup and returns typed config. Throws with a clear message. */
export function validateEnv(raw: Record<string, unknown>): EnvConfig {
  const nodeEnv = (raw.NODE_ENV ?? 'development') as string;
  if (!(NODE_ENVS as readonly string[]).includes(nodeEnv)) {
    throw new Error(`NODE_ENV must be one of ${NODE_ENVS.join(', ')} (got "${nodeEnv}")`);
  }

  const portRaw = raw.PORT ?? '8080';
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer between 1 and 65535 (got "${String(portRaw)}")`);
  }

  const databaseUrl = raw.DATABASE_URL;
  if (typeof databaseUrl !== 'string' || !/^postgres(ql)?:\/\//.test(databaseUrl)) {
    throw new Error('DATABASE_URL must be set to a postgresql:// connection string');
  }

  const jwtSecret = raw.JWT_SECRET;
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long');
  }

  const jwtExpiresIn = typeof raw.JWT_EXPIRES_IN === 'string' && raw.JWT_EXPIRES_IN ? raw.JWT_EXPIRES_IN : '1h';

  const corsOrigins = (typeof raw.CORS_ORIGINS === 'string' ? raw.CORS_ORIGINS : 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    NODE_ENV: nodeEnv as EnvConfig['NODE_ENV'],
    PORT: port,
    DATABASE_URL: databaseUrl,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    CORS_ORIGINS: corsOrigins,
  };
}
