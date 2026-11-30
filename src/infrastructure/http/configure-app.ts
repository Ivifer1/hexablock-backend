import { INestApplication } from '@nestjs/common';
import { HttpErrorFilter } from '../../adapters/http/http-error.filter.js';
import { IClock } from '../../application/ports/clock.js';
import { CLOCK } from '../tokens.js';

// HTTP settings shared by the real server (main.ts) and the e2e tests, so
// tests exercise the same prefix, CORS headers, and error format as production.
export function configureApp(app: INestApplication): void {
  const corsOrigin = process.env.CORS_ORIGIN?.trim();
  app.enableCors({
    origin: corsOrigin ? corsOrigin.split(',').map((o) => o.trim()) : true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // API contract: every route lives under /api/v1 except GET /health.
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.useGlobalFilters(
    new HttpErrorFilter(app.get<IClock>(CLOCK, { strict: false })),
  );
}
