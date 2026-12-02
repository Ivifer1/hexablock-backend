import { MongoClient } from 'mongodb';
import { inject } from 'vitest';

export class EnvironmentMother {
  static marker() {
    return { name: 'disposable-database-example' };
  }
}

export class EnvironmentTestAPI {
  async storeAndRead(example: { name: string }) {
    const configured = new URL(process.env.MONGODB_URI!);
    const provided = new URL(inject('mongoUri'));
    const client = new MongoClient(configured.toString());
    try {
      await client.connect();
      const collection = client
        .db()
        .collection<{ name: string }>('environment_probe');
      await collection.insertOne({ ...example });
      const stored = await collection.findOne({ name: example.name });
      return {
        temporaryServer: configured.host === provided.host,
        isolatedDatabase: configured.pathname.startsWith('/integration-'),
        testSigningSecret:
          process.env.JWT_SECRET === 'test-only-secret-with-32-bytes!!',
        storedName: stored?.name,
      };
    } finally {
      await client.close();
    }
  }
}
