import { describe, expect, it } from 'vitest';
import { LevelOperationsTestAPI } from '../support/level-operations/level-operations.test-api.js';

describe('UC-004 Read level definitions', () => {
  it('should_reject_without_reading_when_the_game_does_not_support_levels', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI();

    // When (Act)
    await levels.whenLevelsAreListed('hexa-lines');

    // Then (Assert)
    expect(levels.failureCode()).toBe('UNKNOWN_GAME');
    expect(levels.operationSucceeded()).toBe(false);
    expect(levels.readWasAttempted()).toBe(false);
    expect(levels.resultSnapshot()).toEqual([]);
  });

  it.each(['whenLevelsAreListed', 'whenLevelIsRead'] as const)(
    'should_propagate_failure_without_a_result_when_%s_cannot_read',
    async (read) => {
      // Given (Arrange)
      const levels = new LevelOperationsTestAPI().givenUnavailableReads();

      // When (Act)
      await levels[read]();

      // Then (Assert)
      expect(levels.failureMessage()).toBe('Prepared level read failure');
      expect(levels.operationSucceeded()).toBe(false);
      expect(levels.resultSnapshot()).toEqual([]);
      expect(levels.storedCount()).toBe(0);
    },
  );

  it('should_return_only_the_requested_game_when_levels_are_listed', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelsAreListed();

    // Then (Assert)
    expect(levels.resultSnapshot()).toEqual([
      {
        id: 'fit-001',
        gameId: 'hexa-fit',
        order: 1,
        name: { es: 'First level', en: 'First level' },
      },
    ]);
    expect(levels.operationSucceeded()).toBe(true);
    expect(levels.storedCount()).toBe(2);
  });

  it('should_return_the_definition_when_the_level_exists', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelIsRead();

    // Then (Assert)
    expect(levels.resultSnapshot()).toEqual([
      {
        id: 'fit-001',
        gameId: 'hexa-fit',
        order: 1,
        name: { es: 'First level', en: 'First level' },
      },
    ]);
    expect(levels.operationSucceeded()).toBe(true);
    expect(levels.storedCount()).toBe(2);
  });

  it('should_report_not_found_when_the_level_does_not_exist', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI();

    // When (Act)
    await levels.whenLevelIsRead();

    // Then (Assert)
    expect(levels.failureCode()).toBe('LEVEL_NOT_FOUND');
    expect(levels.operationSucceeded()).toBe(false);
    expect(levels.resultSnapshot()).toEqual([]);
    expect(levels.storedCount()).toBe(0);
  });
});
