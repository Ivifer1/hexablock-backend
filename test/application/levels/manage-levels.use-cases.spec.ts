import { describe, it } from 'vitest';
import { LevelOperationsTestAPI } from '../../support/levels/level-operations.test-api.js';

describe('UC-005 Manage level definitions', () => {
  it('should_store_and_return_the_definition_when_a_level_is_created', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenANewLevel();

    // When (Act)
    await levels.whenLevelIsCreated();

    // Then (Assert)
    levels.thenTheNewDefinitionShouldBeStoredAndReturned();
  });

  it('should_replace_and_return_the_definition_when_the_level_exists', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelIsReplaced();

    // Then (Assert)
    levels.thenOnlyTheSelectedDefinitionShouldBeReplaced();
  });

  it('should_report_not_found_without_creating_when_a_missing_level_is_replaced', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenTheLevelDoesNotExist();

    // When (Act)
    await levels.whenLevelIsReplaced();

    // Then (Assert)
    levels.thenTheMissingDefinitionShouldNotBeCreated();
  });

  it('should_remove_only_the_selected_level_when_it_exists', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenExistingLevels();

    // When (Act)
    await levels.whenLevelIsDeleted();

    // Then (Assert)
    levels.thenOnlyTheSelectedDefinitionShouldBeRemoved();
  });

  it('should_report_not_found_when_a_missing_level_is_deleted', async () => {
    // Given (Arrange)
    const levels = new LevelOperationsTestAPI().givenTheLevelDoesNotExist();

    // When (Act)
    await levels.whenLevelIsDeleted();

    // Then (Assert)
    levels.thenTheMissingDefinitionShouldNotBeRemoved();
  });
});
