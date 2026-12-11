import mongoose, { type Connection } from 'mongoose';
import { inject } from 'vitest';
import {
  LEVEL_MODEL,
  LevelSchema,
  type LevelDocument,
} from '../../../src/adapters/persistence/mongo/level.schema.js';
import { createLevelRepository } from '../../../src/infrastructure/levels/create-level-repository.js';
import { runSeedFitLevels } from '../../../src/infrastructure/bootstrap/seed-fit-levels.command.js';
import { FitSeedMother } from './fit-seed.mother.js';

export class FitSeedMongoTestAPI {
  private connection!: Connection;
  private uri = '';
  private code: number | undefined;
  private output: string[] = [];
  private errors: string[] = [];
  async whenDatabaseStarts(): Promise<void> {
    this.uri = inject('fitSeedMongoUri');
    this.connection = await mongoose
      .createConnection(this.uri, { autoIndex: false, autoCreate: false })
      .asPromise();
  }
  async whenDatabaseStops(): Promise<void> {
    await this.connection.close();
  }
  async whenDatabaseIsReset(): Promise<void> {
    await this.connection.dropDatabase();
  }
  async givenPreparedLevelIndex(): Promise<void> {
    await this.connection
      .collection('levels')
      .createIndex({ gameId: 1, order: 1 }, { unique: true });
  }
  async givenUnrelatedIndexes(): Promise<void> {
    for (const name of ['levels', 'progress', 'personal_bests']) {
      await this.connection
        .collection(name)
        .createIndex({ sentinel: 1 }, { name: 'keep_operator_index' });
    }
  }
  async givenConflictingOrder(): Promise<void> {
    const model = this.connection.model<LevelDocument>(
      LEVEL_MODEL,
      LevelSchema,
    );
    await createLevelRepository(model).create(FitSeedMother.conflictingLevel());
  }
  async givenUnsuitableLevelIndex(
    kind: 'nonunique' | 'sparse' | 'partial' | 'collated',
  ): Promise<void> {
    await this.connection
      .collection('levels')
      .createIndex(
        { gameId: 1, order: 1 },
        FitSeedMother.unsuitableIndex(kind),
      );
  }
  async givenOlderLevel(): Promise<void> {
    const model = this.connection.model<LevelDocument>(
      LEVEL_MODEL,
      LevelSchema,
    );
    const replaced = await createLevelRepository(model).replace(
      FitSeedMother.olderLevel(),
    );
    if (!replaced) throw new Error('Prepared level is missing');
  }
  async givenWrongIndexKeyShape(kind: 'reversed' | 'extra'): Promise<void> {
    const key: Record<string, 1> =
      kind === 'reversed'
        ? { order: 1, gameId: 1 }
        : { gameId: 1, order: 1, extra: 1 };
    await this.connection
      .collection('levels')
      .createIndex(key, { unique: true });
  }
  async givenCustomNamedSimpleIndex(): Promise<void> {
    await this.connection.collection('levels').createIndex(
      { gameId: 1, order: 1 },
      {
        unique: true,
        name: 'operator_level_order',
        collation: { locale: 'simple' },
      },
    );
  }
  async givenPopulatedUnrelatedCollections(): Promise<void> {
    for (const name of ['progress', 'personal_bests']) {
      await this.connection
        .collection<ReturnType<typeof FitSeedMother.unrelatedRecord>>(name)
        .insertOne(FitSeedMother.unrelatedRecord());
    }
  }
  async givenLaterOrderConflict(): Promise<void> {
    await this.connection
      .collection<LevelDocument>('levels')
      .deleteMany({ _id: { $in: ['fit-001', 'fit-002', 'fit-003'] } });
    const model = this.connection.model<LevelDocument>(
      LEVEL_MODEL,
      LevelSchema,
    );
    await createLevelRepository(model).create(
      FitSeedMother.thirdOrderConflict(),
    );
  }
  async whenSeedRuns(): Promise<void> {
    await this.run(FitSeedMother.environment(this.uri));
  }
  async whenSeedRunsWithReplacement(): Promise<void> {
    await this.run(FitSeedMother.environment(this.uri), true);
  }
  async whenSeedRunsWithEnvironmentReplacement(): Promise<void> {
    await this.run({
      ...FitSeedMother.environment(this.uri),
      SEED_REPLACE: 'true',
    });
  }
  async whenSeedRunsWithoutConfiguration(): Promise<void> {
    await this.run({});
  }
  private async run(
    env: Readonly<Record<string, string>>,
    replaceExisting = false,
  ): Promise<void> {
    this.output = [];
    this.errors = [];
    this.code = await runSeedFitLevels(
      env,
      {
        out: (line) => this.output.push(line),
        err: (line) => this.errors.push(line),
      },
      { replaceExisting },
    );
  }
  exitCode(): number | undefined {
    return this.code;
  }
  stdout(): string {
    return this.output.join('\n');
  }
  stderr(): string {
    return this.errors.join('\n');
  }
  async storedIds(): Promise<string[]> {
    const levels = await this.connection
      .collection<LevelDocument>('levels')
      .find({})
      .toArray();
    return levels.map((level) => level._id).sort();
  }
  async storedName(): Promise<string | undefined> {
    const level = await this.connection
      .collection<LevelDocument>('levels')
      .findOne({ _id: 'fit-001' });
    return level?.name.en;
  }
  async databaseSnapshot(): Promise<string> {
    const names = (
      await this.connection
        .db!.listCollections({}, { nameOnly: true })
        .toArray()
    )
      .map((item) => item.name)
      .sort();
    return this.snapshotCollections(names);
  }
  async unrelatedSnapshot(): Promise<string> {
    return this.snapshotCollections(['progress', 'personal_bests']);
  }
  private async snapshotCollections(names: readonly string[]): Promise<string> {
    const snapshots = [];
    for (const name of names)
      snapshots.push({
        name,
        records: await this.connection.collection(name).find({}).toArray(),
        indexes: await this.connection.collection(name).listIndexes().toArray(),
      });
    return JSON.stringify(snapshots);
  }
  async operatorIndexesRemain(): Promise<boolean> {
    for (const name of ['levels', 'progress', 'personal_bests']) {
      const indexes = await this.connection
        .collection(name)
        .listIndexes()
        .toArray();
      if (!indexes.some((index) => index.name === 'keep_operator_index'))
        return false;
    }
    return true;
  }
}
