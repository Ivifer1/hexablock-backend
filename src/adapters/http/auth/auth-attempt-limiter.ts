import { AuthRateLimitError } from './auth-rate-limit.error.js';

// One admission wrapper is shared by login and registration in each instance.
export class AuthAttemptLimiter {
  private inFlight = 0;

  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.inFlight >= 2) throw new AuthRateLimitError(1);
    this.inFlight += 1;
    try {
      return await work();
    } finally {
      // Keep the slot until actual work settles, even if the client disconnects.
      this.inFlight -= 1;
    }
  }
}
