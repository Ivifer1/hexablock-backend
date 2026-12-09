import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: [
      'test/bootstrap/*.seed-spec.ts',
      'test/bootstrap/*.mongo-spec.ts',
    ],
    globalSetup: ['./test/support/seed/mongo.global-setup.ts'],
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
