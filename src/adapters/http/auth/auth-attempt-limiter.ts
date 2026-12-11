import type { IClock } from '../../../application/ports/clock.js';
import { AuthRateLimitError } from './auth-rate-limit.error.js';

const WINDOW_MS = 60_000;
const USER_ROUTE_LIMIT = 5;
const GLOBAL_LIMIT = 30;
const MAX_IN_FLIGHT = 2;

// Technical HTTP admission control, shared by login and registration in one instance.
// Only admitted, well-formed attempts consume quota, regardless of their outcome.
export class AuthAttemptLimiter {
  private globalAttempts: number[] = [];
  private readonly attemptsByUserRoute = new Map<string, number[]>();
  private inFlight = 0;

  constructor(private readonly clock: IClock) {}

  async run<T>(
    route: 'login' | 'register',
    username: string,
    work: () => Promise<T>,
  ): Promise<T> {
    const now = this.clock.now().getTime();
    this.globalAttempts = this.recent(this.globalAttempts, now);
    for (const [key, attempts] of this.attemptsByUserRoute) {
      const remaining = this.recent(attempts, now);
      if (remaining.length === 0) this.attemptsByUserRoute.delete(key);
      else this.attemptsByUserRoute.set(key, remaining);
    }

    const key = `${route}:${username}`;
    const attempts = this.attemptsByUserRoute.get(key) ?? [];
    let retryMs = 0;
    if (attempts.length >= USER_ROUTE_LIMIT) {
      retryMs = attempts[0]! + WINDOW_MS - now;
    }
    if (this.globalAttempts.length >= GLOBAL_LIMIT) {
      retryMs = Math.max(retryMs, this.globalAttempts[0]! + WINDOW_MS - now);
    }
    if (this.inFlight >= MAX_IN_FLIGHT) retryMs = Math.max(retryMs, 1000);
    if (retryMs > 0) {
      throw new AuthRateLimitError(Math.max(1, Math.ceil(retryMs / 1000)));
    }

    // No await between checking and reserving: simultaneous requests cannot over-admit.
    this.globalAttempts.push(now);
    attempts.push(now);
    this.attemptsByUserRoute.set(key, attempts);
    this.inFlight += 1;
    try {
      return await work();
    } finally {
      // Keep the slot until the actual work settles, including errors or client disconnects.
      this.inFlight -= 1;
    }
  }

  private recent(attempts: number[], now: number): number[] {
    return attempts.filter((time) => time > now - WINDOW_MS);
  }
}
