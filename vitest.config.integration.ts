import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: [
      'test/integration/**/*.spec.ts',
      'test/auth-limits.e2e-spec.ts',
      'test/friends.e2e-spec.ts',
    ],
    globalSetup: ['./test/support/integration/database/mongo.global-setup.ts'],
    setupFiles: ['./test/support/integration/database/mongo.setup.ts'],
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
