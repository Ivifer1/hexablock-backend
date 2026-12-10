import { PlayerProgressTestAPI } from '../../support/progress/player-progress.test-api.js';

describe('Synchronize player progress business rules', () => {
  // A04
  it('should_return_the_confirmed_record_when_a_lower_score_is_synchronized', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenScoreToSynchronize(80)
      .givenConfirmedScoreProgress(120, '2026-11-25T00:00:00.000Z');

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api
      .thenSynchronizationShouldSucceed()
      .thenScoreAttemptShouldBeSubmitted(80)
      .thenSavedScoreShouldBe(120, '2026-11-25T00:00:00.000Z');
  });

  // A04
  it('should_return_all_confirmed_levels_when_one_level_is_synchronized', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenFitProgressToSynchronize({ completed: true, stars: 2, score: 90 })
      .givenFitLevelExists()
      .givenConfirmedFitProgress({
        completed: true,
        stars: 3,
        score: 120,
        time: '2026-11-25T00:00:00.000Z',
      })
      .givenAnotherConfirmedFitLevel({ completed: false, stars: 0, score: 30 });

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api
      .thenSynchronizationShouldSucceed()
      .thenFitAttemptShouldBeSubmitted({ completed: true, stars: 2, score: 90 })
      .thenConfirmedFitLevelShouldBe({
        completed: true,
        stars: 3,
        score: 120,
        time: '2026-11-25T00:00:00.000Z',
      })
      .thenAnotherConfirmedFitLevelShouldBe({
        completed: false,
        stars: 0,
        score: 30,
      })
      .thenConfirmedLevelCountShouldBe(2);
  });

  // A05
  it('should_reject_missing_score_when_a_score_game_is_synchronized', async () => {
    // Given (Arrange)
    const api =
      new PlayerProgressTestAPI().givenScoreGameHasNoScoreToSynchronize();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api.thenMissingScoreShouldBeRejected().thenNothingShouldBeSaved();
  });

  // A05
  it('should_reject_level_records_when_a_score_game_is_synchronized', async () => {
    // Given (Arrange)
    const api =
      new PlayerProgressTestAPI().givenLevelsAreSubmittedToScoreGame();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api.thenLevelsShouldBeRejectedForScoreGame().thenNothingShouldBeSaved();
  });

  // A05
  it('should_reject_a_global_score_when_a_level_game_is_synchronized', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenGlobalScoreIsSubmittedToLevelGame()
      .givenFitLevelExists();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api
      .thenGlobalScoreShouldBeRejectedForLevelGame()
      .thenNothingShouldBeSaved();
  });

  // A06
  it('should_accept_three_stars_when_fit_progress_is_synchronized', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenFitProgressToSynchronize({ completed: true, stars: 3, score: 90 })
      .givenFitLevelExists()
      .givenConfirmedFitProgress({
        completed: true,
        stars: 3,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      });

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api
      .thenSynchronizationShouldSucceed()
      .thenFitAttemptShouldBeSubmitted({ completed: true, stars: 3, score: 90 })
      .thenConfirmedFitLevelShouldBe({
        completed: true,
        stars: 3,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      })
      .thenConfirmedLevelCountShouldBe(1);
  });

  // A06
  it('should_accept_zero_stars_when_sort_progress_is_synchronized', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSortProgressToSynchronize({ completed: true, stars: 0, score: 90 })
      .givenSortLevelExists()
      .givenConfirmedSortProgress({
        completed: true,
        stars: 0,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      });

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api
      .thenSynchronizationShouldSucceed()
      .thenSortAttemptShouldBeSubmitted({
        completed: true,
        stars: 0,
        score: 90,
      })
      .thenConfirmedSortProgressShouldBe({
        completed: true,
        stars: 0,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      });
  });

  // A06
  it('should_reject_stars_when_sort_progress_contains_a_star_award', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSortProgressToSynchronize({ completed: true, stars: 1, score: 90 })
      .givenSortLevelExists();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api.thenStarsShouldBeRejected().thenNothingShouldBeSaved();
  });

  // A07
  it('should_reject_synchronization_when_the_level_does_not_exist', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenFitProgressToSynchronize({ completed: true, stars: 2, score: 90 })
      .givenAttemptedLevelDoesNotExist();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api.thenUnrecognizedLevelShouldBeRejected().thenNothingShouldBeSaved();
  });

  // A07
  it('should_reject_synchronization_when_the_level_belongs_to_another_game', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenFitProgressToSynchronize({ completed: true, stars: 2, score: 90 })
      .givenAttemptedLevelBelongsToAnotherGame();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api.thenUnrecognizedLevelShouldBeRejected().thenNothingShouldBeSaved();
  });

  // A08
  it('should_reject_synchronization_when_the_game_is_unregistered', async () => {
    // Given (Arrange)
    const api =
      new PlayerProgressTestAPI().givenUnregisteredGameProgressToSynchronize();

    // When (Act)
    await api.whenProgressIsSynced();

    // Then (Assert)
    api.thenUnknownGameShouldBeRejected().thenNothingShouldBeSaved();
  });

  // A08
  it('should_reject_progress_reading_when_the_game_is_unregistered', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenUnregisteredGameIsRequested();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api.thenUnknownGameShouldBeRejected().thenNothingShouldBeSaved();
  });
});
