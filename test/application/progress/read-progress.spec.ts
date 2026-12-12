import { PlayerProgressTestAPI } from '../../support/progress/player-progress.test-api.js';

describe('Read player progress business rules', () => {
  // A01
  it('should_start_with_zero_when_a_score_game_has_never_been_played', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenNoProgressForScoreGame();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api.thenScoreProgressShouldStartAt(0).thenReadingShouldNotChangeProgress();
  });

  // A02
  it('should_return_no_level_progress_when_fit_has_never_been_played', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenNoProgressForFit();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api
      .thenNoLevelProgressShouldBeReturned()
      .thenReadingShouldNotChangeProgress();
  });

  // A02
  it('should_return_no_level_progress_when_sort_has_never_been_played', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI().givenNoProgressForSort();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api
      .thenNoLevelProgressShouldBeReturned()
      .thenReadingShouldNotChangeProgress();
  });

  // A03
  it('should_return_the_saved_score_when_the_player_requests_that_game', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSavedScoreProgress(120, '2026-11-25T00:00:00.000Z')
      .givenSavedFitProgress({
        completed: true,
        stars: 2,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      })
      .givenPlayerRequestsScoreGameProgress();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api
      .thenSavedScoreShouldBe(120, '2026-11-25T00:00:00.000Z')
      .thenReadingShouldNotChangeProgress();
  });

  // A03
  it('should_return_the_saved_levels_when_the_player_requests_fit', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSavedScoreProgress(120, '2026-11-25T00:00:00.000Z')
      .givenSavedFitProgress({
        completed: true,
        stars: 2,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      })
      .givenPlayerRequestsFitProgress();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api
      .thenSavedFitProgressShouldBe({
        completed: true,
        stars: 2,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      })
      .thenReadingShouldNotChangeProgress();
  });

  // A03
  it('should_return_all_saved_game_progress_when_the_player_lists_their_progress', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSavedScoreProgress(120, '2026-11-25T00:00:00.000Z')
      .givenSavedFitProgress({
        completed: true,
        stars: 2,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      });

    // When (Act)
    await api.whenProgressIsListed();

    // Then (Assert)
    api
      .thenListedScoreShouldBe(120, '2026-11-25T00:00:00.000Z')
      .thenListedFitProgressShouldBe({
        completed: true,
        stars: 2,
        score: 90,
        time: '2026-11-25T00:00:00.000Z',
      })
      .thenListedGameCountShouldBe(2)
      .thenReadingShouldNotChangeProgress();
  });
});
