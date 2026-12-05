import { describe, expect, it } from 'vitest';
import type { ILevelRepository } from '../../src/application/ports/level-repository.js';
import type { GameId } from '../../src/domain/game/game-id.js';
import type { LevelId } from '../../src/domain/level/level-id.js';
import type { Level } from '../../src/domain/level/level.js';
import { Optional } from '../../src/domain/shared/optional.js';
import { buildDefaultSortLevels } from '../../src/infrastructure/bootstrap/default-sort-levels.js';
import { seedLevelsIdempotently } from '../../src/infrastructure/bootstrap/seed-sort-levels.command.js';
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

describe('Default Hexa Sort levels seed', () => {
  it('should_validate_all_ten_default_sort_levels_against_level_validator', () => {
    const validator = createLevelValidator();
    const levels = buildDefaultSortLevels();

    expect(levels).toHaveLength(10);
    for (const level of levels) {
      expect(() => validator.validate(level)).not.toThrow();
    }
  });

  it('should_skip_existing_levels_when_seeding_sort_levels_twice', async () => {
    const validator = createLevelValidator();
    const repository = new InMemoryLevelRepository();
    const levels = buildDefaultSortLevels();

    const first = await seedLevelsIdempotently(levels, repository, validator);
    const second = await seedLevelsIdempotently(levels, repository, validator);

    expect(first).toEqual({ inserted: 10, skipped: 0 });
    expect(second).toEqual({ inserted: 0, skipped: 10 });
  });

  it('should_carve_progressive_board_holes_across_the_ten_sort_levels', () => {
    const levels = buildDefaultSortLevels();
    const cellCounts = levels.map((level) => level.board.cells.length);

    expect(cellCounts).toEqual([19, 18, 18, 17, 17, 16, 16, 15, 15, 14]);
  });

  it('should_replace_existing_levels_when_replaceExisting_is_enabled', async () => {
    const validator = createLevelValidator();
    const repository = new InMemoryLevelRepository();
    const levels = buildDefaultSortLevels();

    await seedLevelsIdempotently(levels, repository, validator);
    const updated = await seedLevelsIdempotently(levels, repository, validator, {
      replaceExisting: true,
    });

    expect(updated).toEqual({ inserted: 0, updated: 10, skipped: 0 });
  });
});
