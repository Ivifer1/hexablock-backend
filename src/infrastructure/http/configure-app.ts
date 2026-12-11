import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { recordExactJsonNumber } from '../../adapters/http/json-numbers.js';
import { HttpErrorFilter } from '../../adapters/http/http-error.filter.js';
import { IClock } from '../../application/ports/clock.js';
import { CLOCK } from '../tokens.js';
import { configureOpenApi } from './configure-openapi.js';

function resolveCorsOrigin(raw: string | undefined): boolean | string[] {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed === '*') {
    return true;
  }
  return trimmed
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

// HTTP settings shared by the real server (main.ts) and the e2e tests, so
// tests exercise the same prefix and error format as production.
export function configureApp(app: INestApplication): void {
  const corsOrigin = process.env.CORS_ORIGIN?.trim();
  app.enableCors({
    origin: corsOrigin ? corsOrigin.split(',').map((o) => o.trim()) : true,
    credentials: true,
  });
  // Prefix business routes; keep the health check and optional docs unprefixed.
  (app as NestExpressApplication).useBodyParser('json', {
    reviver: recordExactJsonNumber,
  });
  app.enableCors({
    origin: resolveCorsOrigin(process.env.CORS_ORIGIN),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    exposedHeaders: ['Retry-After'],
  });
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.useGlobalFilters(
    new HttpErrorFilter(app.get<IClock>(CLOCK, { strict: false })),
  );
  if (process.env.SWAGGER_ENABLED === 'true') {
    configureOpenApi(app);
  }
}
