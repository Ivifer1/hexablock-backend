import { LevelValidationTestAPI } from '../../support/levels/level-validation.test-api.js';

describe('Level section extension rules (FR-010, issue #29)', () => {
  it('should_reject_a_level_when_no_strategy_is_registered_for_its_game', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenGame('unknown-game');
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'UNKNOWN_GAME',
    });
  });

  it('should_accept_an_extension_level_when_its_registered_rules_accept_it', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI().givenExtensionGame();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({ accepted: true });
  });

  it('should_reject_an_extension_level_when_its_registered_rules_reject_it', () => {
    // Given (Arrange)
    const api = new LevelValidationTestAPI()
      .givenExtensionGame()
      .givenExtensionRulesRejectingLevel();
    // When (Act)
    api.whenLevelIsValidated();
    // Then (Assert)
    expect(api.observedOutcome()).toEqual({
      accepted: false,
      code: 'INVALID_FIT_SECTION',
    });
  });
});
