import { ProgressTestAPI } from '../../support/progress/progress.test-api.js';

describe('Progress rules (UC-008)', () => {
  it('should_start_with_zero_when_a_score_progress_record_is_created', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenScoreProgress();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    api.thenInitialScoreProgressShouldBe(0);
  });

  it('should_have_no_global_score_when_level_progress_is_created', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenEmptyLevelProgress();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    api.thenInitialLevelProgressShouldBeEmpty();
  });

  it('should_reject_progress_when_a_level_has_more_than_three_stars', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenTooManyStars();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    api.thenProgressShouldBeRejected();
  });

  it('should_reject_progress_when_a_level_is_repeated', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenRepeatedLevel();
    // When (Act)
    api.whenProgressIsCreated();
    // Then (Assert)
    api.thenProgressShouldBeRejected();
  });

  // D05
  it('should_keep_the_highest_score_when_device_progress_is_combined', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceScore(80)
      .givenSecondDeviceScore(120);

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api.thenBestScoreShouldBe(120).thenDeviceProgressShouldRemainUnchanged();
  });

  // D06
  it('should_keep_each_level_improvement_when_devices_improve_different_fields', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceSharedLevel(true, 1, 120)
      .givenSecondDeviceSharedLevel(false, 3, 80);

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api
      .thenSharedLevelShouldBe(true, 3, 120)
      .thenLevelCountShouldBe(1)
      .thenDeviceProgressShouldRemainUnchanged();
  });

  // D07
  it('should_keep_both_levels_when_devices_progress_on_different_levels', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceOnlyLevel(true, 1, 120)
      .givenSecondDeviceOnlyLevel(true, 2, 40);

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api
      .thenFirstDeviceOnlyLevelShouldBe(true, 1, 120)
      .thenSecondDeviceOnlyLevelShouldBe(true, 2, 40)
      .thenLevelCountShouldBe(2)
      .thenDeviceProgressShouldRemainUnchanged();
  });

  // D08
  it('should_keep_the_highest_score_when_devices_are_combined_in_reverse_order', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceScore(80)
      .givenSecondDeviceScore(120)
      .givenDevicesAreSynchronizedInReverseOrder();

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api.thenBestScoreShouldBe(120).thenDeviceProgressShouldRemainUnchanged();
  });

  // D08
  it('should_keep_all_improvements_when_devices_are_combined_in_normal_order', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceSharedLevel(true, 1, 120)
      .givenSecondDeviceSharedLevel(false, 3, 80)
      .givenFirstDeviceOnlyLevel(false, 0, 30)
      .givenSecondDeviceOnlyLevel(true, 2, 40);

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api
      .thenSharedLevelShouldBe(true, 3, 120)
      .thenFirstDeviceOnlyLevelShouldBe(false, 0, 30)
      .thenSecondDeviceOnlyLevelShouldBe(true, 2, 40)
      .thenLevelCountShouldBe(3)
      .thenDeviceProgressShouldRemainUnchanged();
  });

  // D08
  it('should_keep_all_improvements_when_devices_are_combined_in_reverse_order', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceSharedLevel(true, 1, 120)
      .givenSecondDeviceSharedLevel(false, 3, 80)
      .givenFirstDeviceOnlyLevel(false, 0, 30)
      .givenSecondDeviceOnlyLevel(true, 2, 40)
      .givenDevicesAreSynchronizedInReverseOrder();

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api
      .thenSharedLevelShouldBe(true, 3, 120)
      .thenFirstDeviceOnlyLevelShouldBe(false, 0, 30)
      .thenSecondDeviceOnlyLevelShouldBe(true, 2, 40)
      .thenLevelCountShouldBe(3)
      .thenDeviceProgressShouldRemainUnchanged();
  });

  // D08
  it('should_keep_all_improvements_when_devices_are_combined_in_the_same_progress_is_sent_again', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI()
      .givenFirstDeviceSharedLevel(true, 1, 120)
      .givenSecondDeviceSharedLevel(false, 3, 80)
      .givenFirstDeviceOnlyLevel(false, 0, 30)
      .givenSecondDeviceOnlyLevel(true, 2, 40)
      .givenSecondDeviceProgressIsSentAgain();

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api
      .thenSharedLevelShouldBe(true, 3, 120)
      .thenFirstDeviceOnlyLevelShouldBe(false, 0, 30)
      .thenSecondDeviceOnlyLevelShouldBe(true, 2, 40)
      .thenLevelCountShouldBe(3)
      .thenDeviceProgressShouldRemainUnchanged();
  });

  // D09
  it('should_reject_combination_when_devices_have_different_players', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenDevicesBelongToDifferentPlayers();

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api.thenCombinationShouldBeRejected();
  });

  // D09
  it('should_reject_combination_when_devices_have_different_games', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenDevicesHaveDifferentGames();

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api.thenCombinationShouldBeRejected();
  });

  // D09
  it('should_reject_combination_when_devices_have_different_progress_models', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI().givenDevicesUseDifferentProgressModels();

    // When (Act)
    api.whenProgressIsMerged();

    // Then (Assert)
    api.thenCombinationShouldBeRejected();
  });

  it('should_preserve_saved_values_when_input_and_exposed_values_are_changed', () => {
    // Given (Arrange)
    const api = new ProgressTestAPI();
    // When (Act)
    api.whenSourceAndExposedValuesAreChanged();
    // Then (Assert)
    api.thenSavedValuesShouldRemainUnchanged();
  });
});
