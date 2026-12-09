import type { IClock } from '../../../application/ports/clock.js';
import { AuthRateLimitError } from './auth-rate-limit.error.js';

const WINDOW_MS = 60_000;
const GLOBAL_LIMIT = 30;

// One admission wrapper is shared by login and registration in each instance.
export class AuthAttemptLimiter {
  private inFlight = 0;
  private globalAttempts: number[] = [];

  constructor(private readonly clock: IClock) {}

  async run<T>(work: () => Promise<T>): Promise<T> {
    const now = this.clock.now().getTime();
    this.globalAttempts = this.globalAttempts.filter(
      (time) => time > now - WINDOW_MS,
    );
    if (this.globalAttempts.length >= GLOBAL_LIMIT) {
      const wait = this.globalAttempts[0]! + WINDOW_MS - now;
      throw new AuthRateLimitError(Math.max(1, Math.ceil(wait / 1000)));
    }
    if (this.inFlight >= 2) throw new AuthRateLimitError(1);
    // Reserve without awaiting; rejected requests never consume or extend quota.
    this.globalAttempts.push(now);
    this.inFlight += 1;
    try {
      return await work();
    } finally {
      // Keep the slot until actual work settles, even if the client disconnects.
      this.inFlight -= 1;
    }
  }
}
