import { HttpException, HttpStatus } from '@nestjs/common';

export class AuthRateLimitError extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    super('Too Many Requests', HttpStatus.TOO_MANY_REQUESTS);
  }
}
