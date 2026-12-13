import type { IClock } from '../ports/clock.js';
import type { IUseCaseLogger } from '../ports/logger.js';
import type { IUseCase } from '../use-case.js';

/**
 * LoggingTimingUseCaseDecorator (GoF Decorator — Library-Free AOP)
 *
 * Wraps any `IUseCase<TInput, TOutput>` to record execution duration via an
 * injected `IClock` and emit structured start/success/failure logs via
 * `IUseCaseLogger`, keeping business use cases completely free of logging
 * and timing boilerplate.
 */
export class LoggingTimingUseCaseDecorator<TInput, TOutput>
  implements IUseCase<TInput, TOutput>
{
  constructor(
    private readonly inner: IUseCase<TInput, TOutput>,
    private readonly operationName: string,
    private readonly clock: IClock,
    private readonly logger: IUseCaseLogger,
  ) {}

  async execute(input: TInput): Promise<TOutput> {
    const startedAtMs = this.clock.now().getTime();
    this.logger.info('use_case.start', { operation: this.operationName });

    try {
      const result = await this.inner.execute(input);
      const durationMs = Math.max(0, this.clock.now().getTime() - startedAtMs);
      this.logger.info('use_case.success', {
        operation: this.operationName,
        durationMs,
      });
      return result;
    } catch (error) {
      const durationMs = Math.max(0, this.clock.now().getTime() - startedAtMs);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error('use_case.error', {
        operation: this.operationName,
        durationMs,
        error: errorMessage,
      });
      throw error;
    }
  }
}
