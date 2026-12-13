import { describe, expect, it } from 'vitest';
import { LoggingTimingUseCaseDecorator } from '../../src/application/decorators/logging-timing-use-case.decorator.js';
import type { IClock } from '../../src/application/ports/clock.js';
import type { IUseCaseLogger } from '../../src/application/ports/logger.js';
import type { IUseCase } from '../../src/application/use-case.js';

class SteppingClock implements IClock {
  private index = 0;
  constructor(private readonly timestamps: readonly number[]) {}

  now(): Date {
    const ms =
      this.timestamps[Math.min(this.index, this.timestamps.length - 1)];
    this.index += 1;
    return new Date(ms);
  }
}

class RecordingLogger implements IUseCaseLogger {
  public readonly infos: Array<{
    readonly message: string;
    readonly context?: Readonly<Record<string, unknown>>;
  }> = [];
  public readonly errors: Array<{
    readonly message: string;
    readonly context?: Readonly<Record<string, unknown>>;
  }> = [];

  info(message: string, context?: Readonly<Record<string, unknown>>): void {
    this.infos.push({ message, context });
  }

  error(message: string, context?: Readonly<Record<string, unknown>>): void {
    this.errors.push({ message, context });
  }
}

describe('LoggingTimingUseCaseDecorator (AOP without libraries)', () => {
  it('should_log_start_and_success_with_elapsed_duration_when_use_case_succeeds', async () => {
    const inner: IUseCase<{ readonly value: number }, number> = {
      execute: async (input) => input.value * 2,
    };
    const clock = new SteppingClock([1000, 1042]);
    const logger = new RecordingLogger();
    const decorated = new LoggingTimingUseCaseDecorator(
      inner,
      'scores.submit',
      clock,
      logger,
    );

    const output = await decorated.execute({ value: 21 });

    expect(output).toBe(42);
    expect(logger.infos).toEqual([
      { message: 'use_case.start', context: { operation: 'scores.submit' } },
      {
        message: 'use_case.success',
        context: { operation: 'scores.submit', durationMs: 42 },
      },
    ]);
    expect(logger.errors).toEqual([]);
  });

  it('should_log_error_with_elapsed_duration_and_rethrow_when_use_case_fails', async () => {
    const inner: IUseCase<string, void> = {
      execute: async () => {
        throw new Error('upstream unavailable');
      },
    };
    const clock = new SteppingClock([2000, 2015]);
    const logger = new RecordingLogger();
    const decorated = new LoggingTimingUseCaseDecorator(
      inner,
      'auth.login',
      clock,
      logger,
    );

    await expect(decorated.execute('req')).rejects.toThrow(
      'upstream unavailable',
    );
    expect(logger.infos).toEqual([
      { message: 'use_case.start', context: { operation: 'auth.login' } },
    ]);
    expect(logger.errors).toEqual([
      {
        message: 'use_case.error',
        context: {
          operation: 'auth.login',
          durationMs: 15,
          error: 'upstream unavailable',
        },
      },
    ]);
  });
});
