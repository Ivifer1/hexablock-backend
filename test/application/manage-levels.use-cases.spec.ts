import { describe, expect, it } from 'vitest';
import { LevelOperationsTestAPI } from '../support/level-operations/level-operations.test-api.js';

describe('UC-005 Manage level definitions', () => {
  it('should_store_and_return_the_definition_when_a_level_is_created', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI();

    // When (Act)
    await levels.whenLevelIsCreated();

    // Then (Assert)
    expect(levels.storedLevel()).toEqual({
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'First level', en: 'First level' },
    });
    expect(levels.resultSnapshot()).toEqual([
      {
        id: 'fit-001',
        gameId: 'hexa-fit',
        order: 1,
        name: { es: 'First level', en: 'First level' },
      },
    ]);
    expect(levels.operationSucceeded()).toBe(true);
    expect(levels.storedCount()).toBe(1);
  });

  it('should_replace_and_return_the_definition_when_the_level_exists', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelIsReplaced();

    // Then (Assert)
    expect(levels.storedLevel()).toEqual({
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'Updated level', en: 'Updated level' },
    });
    expect(levels.resultSnapshot()).toEqual([
      {
        id: 'fit-001',
        gameId: 'hexa-fit',
        order: 1,
        name: { es: 'Updated level', en: 'Updated level' },
      },
    ]);
    expect(levels.operationSucceeded()).toBe(true);
    expect(levels.storedCount()).toBe(2);
    expect(levels.storedLevel('sort-001')).toEqual({
      id: 'sort-001',
      gameId: 'hexa-sort',
      order: 1,
      name: { es: 'Sort level', en: 'Sort level' },
    });
  });

  it('should_report_not_found_without_creating_when_a_missing_level_is_replaced', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI();

    // When (Act)
    await levels.whenLevelIsReplaced();

    // Then (Assert)
    expect(levels.failureCode()).toBe('LEVEL_NOT_FOUND');
    expect(levels.operationSucceeded()).toBe(false);
    expect(levels.resultSnapshot()).toEqual([]);
    expect(levels.storedCount()).toBe(0);
  });

  it('should_remove_only_the_selected_level_when_it_exists', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelIsDeleted();

    // Then (Assert)
    expect(levels.operationSucceeded()).toBe(true);
    expect(levels.storedLevel()).toBeNull();
    expect(levels.storedCount()).toBe(1);
    expect(levels.storedLevel('sort-001')).toEqual({
      id: 'sort-001',
      gameId: 'hexa-sort',
      order: 1,
      name: { es: 'Sort level', en: 'Sort level' },
    });
  });

  it('should_report_not_found_when_a_missing_level_is_deleted', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI();

    // When (Act)
    await levels.whenLevelIsDeleted();

    // Then (Assert)
    expect(levels.failureCode()).toBe('LEVEL_NOT_FOUND');
    expect(levels.operationSucceeded()).toBe(false);
    expect(levels.storedCount()).toBe(0);
  });
});
