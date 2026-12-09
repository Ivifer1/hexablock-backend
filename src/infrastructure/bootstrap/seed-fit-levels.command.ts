import mongoose from 'mongoose';
import {
  LEVEL_MODEL,
  LevelSchema,
  type LevelDocument,
} from '../../adapters/persistence/mongo/level.schema.js';
import { MongoLevelWriteReadiness } from '../../adapters/persistence/mongo/mongo-level-write-readiness.js';
import type { ILevelRepository } from '../../application/ports/level-repository.js';
import type { LevelValidator } from '../../domain/level/level-validator.js';
import type { Level } from '../../domain/level/level.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ErrorCode } from '../../domain/shared/error-code.js';
import { readDatabaseUri } from '../config/database.config.js';
import { createLevelRepository } from '../levels/create-level-repository.js';
import { createLevelValidator } from '../levels/create-level-validator.js';
import { buildDefaultFitLevels } from './default-fit-levels.js';

export interface SeedFitLevelsSummary {
  readonly inserted: number;
  readonly updated?: number;
  readonly skipped: number;
}

export interface SeedFitLevelsOptions {
  readonly replaceExisting?: boolean;
}

class SeedFitLevelFailure extends Error {}

export interface SeedFitIo {
  out(line: string): void;
  err(line: string): void;
}

export async function seedFitLevelsIdempotently(
  levels: readonly Level[],
  repository: ILevelRepository,
  validator: LevelValidator,
  options: SeedFitLevelsOptions = {},
): Promise<SeedFitLevelsSummary> {
  const replaceExisting = options.replaceExisting === true;
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const level of levels) {
    validator.validate(level);
    const existing = await repository.findById(level.id);
    if (existing.isPresent()) {
      if (replaceExisting) {
        const replaced = await repository.replace(level);
        if (!replaced) {
          throw new SeedFitLevelFailure(
            `No replacement was confirmed for level '${level.id.toString()}'.`,
          );
        }
        updated += 1;
      } else {
        skipped += 1;
      }
      continue;
    }
    try {
      await repository.create(level);
      inserted += 1;
    } catch (error) {
      if (
        error instanceof DomainError &&
        error.code === ErrorCode.LevelOrderTaken
      ) {
        throw new SeedFitLevelFailure(
          `Cannot create level '${level.id.toString()}': order ${level.order.toNumber()} is occupied by another level.`,
        );
      }
      if (
        error instanceof DomainError &&
        error.code === ErrorCode.LevelIdTaken
      ) {
        const confirmed = await repository.findById(level.id);
        if (confirmed.isPresent()) {
          skipped += 1;
          continue;
        }
        throw new SeedFitLevelFailure(
          `Duplicate ID '${level.id.toString()}' was reported, but no existing level could be confirmed.`,
        );
      }
      throw error;
    }
  }

  return replaceExisting
    ? { inserted, updated, skipped }
    : { inserted, skipped };
}

export async function runSeedFitLevels(
  env: Readonly<Record<string, string | undefined>>,
  io: SeedFitIo,
  options: SeedFitLevelsOptions = {},
): Promise<number> {
  let uri: string;
  try {
    uri = readDatabaseUri(env);
  } catch {
    io.err('Set MONGODB_URI before running npm run seed:fit.');
    return 2;
  }

  const connection = mongoose.createConnection(uri, {
    autoIndex: false,
    autoCreate: false,
  });
  try {
    await connection.asPromise();
    const levelModel = connection.model<LevelDocument>(
      LEVEL_MODEL,
      LevelSchema,
    );
    try {
      await new MongoLevelWriteReadiness(levelModel).assertReady();
    } catch {
      throw new SeedFitLevelFailure(
        'Cannot confirm the required unique level order index. Prepare it separately before running seed:fit.',
      );
    }
    const validator = createLevelValidator();
    const repository = createLevelRepository(levelModel, validator);
    const replaceExisting =
      options.replaceExisting === true || env.SEED_REPLACE === 'true';
    const summary = await seedFitLevelsIdempotently(
      buildDefaultFitLevels(),
      repository,
      validator,
      { replaceExisting },
    );
    const updatedPart =
      summary.updated !== undefined ? `, ${summary.updated} updated` : '';
    io.out(
      `Seeded Hexa Fit levels: ${summary.inserted} inserted${updatedPart}, ${summary.skipped} skipped.`,
    );
    return 0;
  } catch (error) {
    const detail =
      error instanceof SeedFitLevelFailure
        ? error.message
        : 'Database or validation operation failed.';
    io.err(
      `Hexa Fit seed stopped: ${detail} Earlier writes may remain; no complete seed was confirmed.`,
    );
    return 1;
  } finally {
    await connection.close();
  }
}
