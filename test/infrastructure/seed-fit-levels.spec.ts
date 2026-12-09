import { describe, expect, it } from 'vitest';
import type { ILevelRepository } from '../../src/application/ports/level-repository.js';
import type { GameId } from '../../src/domain/game/game-id.js';
import type { LevelId } from '../../src/domain/level/level-id.js';
import type { Level } from '../../src/domain/level/level.js';
import { Optional } from '../../src/domain/shared/optional.js';
import { buildDefaultFitLevels } from '../../src/infrastructure/bootstrap/default-fit-levels.js';
import {
  runSeedFitLevels,
  seedFitLevelsIdempotently,
} from '../../src/infrastructure/bootstrap/seed-fit-levels.command.js';
import { createLevelValidator } from '../../src/infrastructure/levels/create-level-validator.js';

class InMemoryLevelRepository implements ILevelRepository {
  private readonly store = new Map<string, Level>();

  async list(gameId: GameId): Promise<readonly Level[]> {
    return [...this.store.values()].filter((level) =>
      level.gameId.equals(gameId),
    );
  }

  async findById(id: LevelId): Promise<Optional<Level>> {
    const found = this.store.get(id.toString());
    return found ? Optional.of(found) : Optional.empty();
  }

  async create(level: Level): Promise<void> {
    this.store.set(level.id.toString(), level);
  }

  async replace(level: Level): Promise<boolean> {
    if (!this.store.has(level.id.toString())) return false;
    this.store.set(level.id.toString(), level);
    return true;
  }

  async delete(id: LevelId): Promise<boolean> {
    return this.store.delete(id.toString());
  }
}

describe('Default Hexa Fit levels seed (UC-004, UC-005)', () => {
  it('should_validate_all_fifteen_default_fit_levels_against_level_validator', () => {
    // Given (Arrange)
    const validator = createLevelValidator();

    // When (Act)
    const levels = buildDefaultFitLevels();

    // Then (Assert)
    expect(levels).toHaveLength(15);
    for (let i = 0; i < levels.length; i += 1) {
      const level = levels[i];
      expect(level.id.toString()).toBe(`fit-${String(i + 1).padStart(3, '0')}`);
      expect(() => validator.validate(level)).not.toThrow();
    }
  });

  it('should_insert_missing_fit_levels_and_skip_existing_ones_when_run_twice', async () => {
    // Given (Arrange)
    const validator = createLevelValidator();
    const repository = new InMemoryLevelRepository();
    const levels = buildDefaultFitLevels();

    // When (Act)
    const first = await seedFitLevelsIdempotently(levels, repository, validator);
    const second = await seedFitLevelsIdempotently(levels, repository, validator);

    // Then (Assert)
    expect(first).toEqual({ inserted: 15, skipped: 0 });
    expect(second).toEqual({ inserted: 0, skipped: 15 });
  });

  it('should_replace_existing_fit_levels_when_replace_existing_option_is_enabled', async () => {
    // Given (Arrange)
    const validator = createLevelValidator();
    const repository = new InMemoryLevelRepository();
    const levels = buildDefaultFitLevels();
    await seedFitLevelsIdempotently(levels, repository, validator);

    // When (Act)
    const updated = await seedFitLevelsIdempotently(levels, repository, validator, {
      replaceExisting: true,
    });

    // Then (Assert)
    expect(updated).toEqual({ inserted: 0, updated: 15, skipped: 0 });
  });

  it('should_return_exit_code_2_and_error_message_when_database_uri_is_missing', async () => {
    // Given (Arrange)
    const errors: string[] = [];
    const io = {
      out: () => undefined,
      err: (line: string) => {
        errors.push(line);
      },
    };

    // When (Act)
    const exitCode = await runSeedFitLevels({}, io);

    // Then (Assert)
    expect(exitCode).toBe(2);
    expect(errors.length).toBeGreaterThan(0);
  });
});
