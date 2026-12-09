import { randomUUID } from 'node:crypto';
import { inject } from 'vitest';

// Never read a developer's database URI or signing secret in integration tests.
const serverUri = inject('mongoUri').replace(/\/?$/, '/');
process.env.MONGODB_URI = `${serverUri}integration-${randomUUID()}`;
process.env.JWT_SECRET = 'test-only-secret-with-32-bytes!!';
process.env.SWAGGER_ENABLED = 'false';
