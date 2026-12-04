import mongoose from 'mongoose';
import {
  LEVEL_MODEL,
  LevelSchema,
  type LevelDocument,
} from '../../adapters/persistence/mongo/level.schema.js';
import {
  PERSONAL_BEST_MODEL,
  PersonalBestSchema,
  type PersonalBestDocument,
} from '../../adapters/persistence/mongo/personal-best.schema.js';
import {
  PROGRESS_MODEL,
  ProgressSchema,
  type ProgressDocument,
} from '../../adapters/persistence/mongo/progress.schema.js';
import type { ILevelRepository } from '../../application/ports/level-repository.js';
import type { LevelValidator } from '../../domain/level/level-validator.js';
import type { Level } from '../../domain/level/level.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ErrorCode } from '../../domain/shared/error-code.js';
import { readDatabaseUri } from '../config/database.config.js';
import { createLevelRepository } from '../levels/create-level-repository.js';
import { createLevelValidator } from '../levels/create-level-validator.js';
import { buildDefaultSortLevels } from './default-sort-levels.js';

export interface SeedLevelsSummary {
  readonly inserted: number;
  readonly skipped: number;
}

export interface SeedIo {
  out(line: string): void;
  err(line: string): void;
}

export async function seedLevelsIdempotently(
  levels: readonly Level[],
  repository: ILevelRepository,
  validator: LevelValidator,
): Promise<SeedLevelsSummary> {
  let inserted = 0;
  let skipped = 0;

  for (const level of levels) {
    validator.validate(level);
    const existing = await repository.findById(level.id);
    if (existing.isPresent()) {
      skipped += 1;
      continue;
    }
    try {
      await repository.create(level);
      inserted += 1;
    } catch (error) {
      if (
        error instanceof DomainError &&
        (error.code === ErrorCode.LevelIdTaken ||
          error.code === ErrorCode.LevelOrderTaken)
      ) {
        skipped += 1;
        continue;
      }
      throw error;
    }
  }

  return { inserted, skipped };
}

export async function runSeedSortLevels(
  env: Readonly<Record<string, string | undefined>>,
  io: SeedIo,
): Promise<number> {
  let uri: string;
  try {
    uri = readDatabaseUri(env);
  } catch {
    io.err('Set MONGODB_URI before running npm run seed:sort.');
    return 2;
  }

  const connection = await mongoose.createConnection(uri).asPromise();
  try {
    const levelModel = connection.model<LevelDocument>(LEVEL_MODEL, LevelSchema);
    const progressModel = connection.model<ProgressDocument>(
      PROGRESS_MODEL,
      ProgressSchema,
    );
    const personalBestModel = connection.model<PersonalBestDocument>(
      PERSONAL_BEST_MODEL,
      PersonalBestSchema,
    );
    await Promise.all([
      levelModel.syncIndexes(),
      progressModel.syncIndexes(),
      personalBestModel.syncIndexes(),
    ]);
    const validator = createLevelValidator();
    const repository = createLevelRepository(levelModel, validator);
    const summary = await seedLevelsIdempotently(
      buildDefaultSortLevels(),
      repository,
      validator,
    );
    io.out(
      `Seeded Hexa Sort levels: ${summary.inserted} inserted, ${summary.skipped} skipped.`,
    );
    return 0;
  } finally {
    await connection.close();
  }
}
