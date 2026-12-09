import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: [
      'test/bootstrap/*.fit-unit-spec.ts',
      'test/bootstrap/*.fit-mongo-spec.ts',
    ],
    globalSetup: ['./test/support/fit-seed/mongo.global-setup.ts'],
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
