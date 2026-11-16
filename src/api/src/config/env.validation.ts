export interface EnvConfig {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
}

/**
 * Validates environment variables at startup. Fails fast with a clear message
 * instead of starting with a missing or wrong value.
 * Secrets (DATABASE_URL, JWT_SECRET, LLM key) are added here when they are needed.
 */
export function validateEnv(raw: Record<string, unknown>): EnvConfig {
  const nodeEnv = String(raw.NODE_ENV ?? 'development');
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error(`NODE_ENV must be development, test, or production (got "${nodeEnv}")`);
  }

  const port = Number(raw.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer between 1 and 65535 (got "${String(raw.PORT)}")`);
  }

  return {
    NODE_ENV: nodeEnv as EnvConfig['NODE_ENV'],
    PORT: port,
  };
}
