import { describe, it } from 'vitest';
import { LevelOperationsTestAPI } from '../../support/levels/level-operations.test-api.js';

describe('UC-004 Read level definitions', () => {
  it('should_reject_without_reading_when_the_game_does_not_support_levels', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenAGameWithoutLevels();

    // When (Act)
    await levels.whenLevelsAreListed();

    // Then (Assert)
    levels.thenTheGameWithoutLevelsShouldBeRejectedBeforeReading();
  });

  it('should_propagate_failure_without_a_result_when_the_level_list_cannot_be_read', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenUnavailableReads();
    // When (Act)
    await levels.whenLevelsAreListed();
    // Then (Assert)
    levels.thenTheUnavailableListShouldHaveNoResult();
  });

  it('should_propagate_failure_without_a_result_when_a_level_cannot_be_read', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenUnavailableReads();
    // When (Act)
    await levels.whenLevelIsRead();
    // Then (Assert)
    levels.thenTheUnavailableLevelShouldHaveNoResult();
  });

  it('should_return_only_the_requested_game_when_levels_are_listed', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelsAreListed();

    // Then (Assert)
    levels.thenOnlyTheRequestedGamesDefinitionsShouldBeReturned();
  });

  it('should_return_the_definition_when_the_level_exists', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelIsRead();

    // Then (Assert)
    levels.thenTheExistingDefinitionShouldBeReturned();
  });

  it('should_report_not_found_when_the_level_does_not_exist', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenTheLevelDoesNotExist();

    // When (Act)
    await levels.whenLevelIsRead();

    // Then (Assert)
    levels.thenTheMissingDefinitionShouldBeReported();
  });
});
