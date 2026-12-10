import { FitLevelTestAPI } from '../../support/levels/fit-level.test-api.js';

describe('Fit star threshold business rules', () => {
  // D15
  it('should_accept_no_additional_star_thresholds_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI().givenNoStarThresholds();

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D15
  it('should_accept_a_two_star_threshold_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D15
  it('should_accept_a_three_star_threshold_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D15
  it('should_accept_two_ordered_star_thresholds_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D15
  it('should_accept_equal_move_and_time_limits_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 3, seconds: 30 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D15
  it('should_accept_equal_move_limits_with_stricter_time_for_three_stars_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 3, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D15
  it('should_accept_equal_time_limits_with_stricter_moves_for_three_stars_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 30 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenLevelShouldBeAccepted();
  });

  // D16
  it('should_reject_a_one_star_additional_award_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 1, moves: 2, seconds: 3 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_an_award_above_three_stars_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 4, moves: 2, seconds: 3 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_repeated_three_star_awards_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 3, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_repeated_two_star_awards_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 2, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_more_than_two_thresholds_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_a_zero_move_limit_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 0, seconds: 30 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_a_zero_time_limit_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 0 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_a_negative_move_limit_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: -1, seconds: 30 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenNegativeStarLimitShouldBeRejected();
  });

  // D16
  it('should_reject_a_negative_time_limit_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: -1 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenNegativeStarLimitShouldBeRejected();
  });

  // D16
  it('should_reject_two_stars_before_three_stars_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 })
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 30 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_more_moves_for_three_stars_than_for_two_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 7, seconds: 30 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });

  // D16
  it('should_reject_more_time_for_three_stars_than_for_two_when_the_fit_definition_is_validated', () => {
    // Given (Arrange)
    const api = new FitLevelTestAPI()
      .givenNoStarThresholds()
      .givenStarThreshold({ stars: 3, moves: 3, seconds: 91 })
      .givenStarThreshold({ stars: 2, moves: 6, seconds: 90 });

    // When (Act)
    api.whenLevelIsValidated();

    // Then (Assert)
    api.thenFitDefinitionShouldBeRejected();
  });
});
