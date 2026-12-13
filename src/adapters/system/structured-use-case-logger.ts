import type { IUseCaseLogger } from '../../application/ports/logger.js';

/**
 * StructuredUseCaseLogger (Adapters Layer)
 *
 * Writes structured JSON trace lines to stdout/stderr for AOP use-case
 * decorators without leaking NestJS or console calls into `application/`.
 */
export class StructuredUseCaseLogger implements IUseCaseLogger {
  info(message: string, context?: Readonly<Record<string, unknown>>): void {
    process.stdout.write(
      `${JSON.stringify({ level: 'info', message, ...context })}\n`,
    );
  }

  error(message: string, context?: Readonly<Record<string, unknown>>): void {
    process.stderr.write(
      `${JSON.stringify({ level: 'error', message, ...context })}\n`,
    );
  }
}
