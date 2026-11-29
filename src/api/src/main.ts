import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { buildOpenApi, configureApp } from './app.setup';
import { EnvConfig } from './config/env.validation';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();

  const config = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  // Only the listed web origins may call the API from a browser.
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }) });
  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    SwaggerModule.setup('docs', app, buildOpenApi(app)); // interactive docs at /docs outside production
  }
  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
