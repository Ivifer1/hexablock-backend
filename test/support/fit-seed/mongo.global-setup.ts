import { MongoMemoryServer } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

export default async function setup(project: TestProject) {
  const server = await MongoMemoryServer.create();
  project.provide('fitSeedMongoUri', server.getUri('fit-seed-tests'));
  return async () => {
    await server.stop();
  };
}

declare module 'vitest' {
  export interface ProvidedContext {
    fitSeedMongoUri: string;
  }
}
