// Writes docs/api/openapi.yaml from the controllers. Run with: npm run openapi
import { NestFactory } from '@nestjs/core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { stringify } from 'yaml';
import { AppModule } from './app.module';
import { buildOpenApi, configureApp } from './app.setup';

async function generate(): Promise<void> {
  // The document does not depend on these values; they only satisfy env validation.
  process.env.DATABASE_URL ??= 'postgresql://openapi:openapi@localhost:5432/openapi';
  process.env.JWT_SECRET ??= 'openapi-generation-only-secret-0123456789';

  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  const out = resolve(__dirname, '../../../docs/api/openapi.yaml');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, stringify(buildOpenApi(app), { lineWidth: 0 }));
  await app.close();
  console.log(`Wrote ${out}`);
}

void generate();
