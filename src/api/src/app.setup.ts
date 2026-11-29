import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

/** Shared by main.ts and the tests so both run with the same validation rules. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unknown properties
      forbidNonWhitelisted: true, // and reject them, so e.g. a "role" field in register is a 400
      transform: true,
    }),
  );
}

export function buildOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('WakeBuddy API')
    .setDescription('REST API for WakeBuddy: mission-based alarms for students with a buddy who is notified if you do not get up.')
    .setVersion('0.1.0')
    .addServer('http://localhost:8080', 'Local')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controller, method) => method,
  });
  // Public endpoints (@Public) have no bearer requirement. Say so explicitly in the contract.
  for (const path of Object.values(document.paths)) {
    for (const operation of Object.values(path) as { security?: unknown }[]) {
      if (operation && typeof operation === 'object' && operation.security === undefined) operation.security = [];
    }
  }
  return document;
}
